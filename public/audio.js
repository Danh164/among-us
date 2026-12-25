// One continuous soundtrack, plus short cues from the pre-recorded signals file.
// Offsets and durations are seconds in signals.mp3.
const cues={
  tap:[0,.16], reward:[.2,.74], reveal:[1,2.4],
  meeting:[3.5,1.45], win:[5,1.95], lose:[7,1.95]
}
const mixes={
  home:.43, lobby:.48, reveal:.35, play:.82, puzzle:.45, fog:1.12,
  meeting:.28, countdown:.68, tally:.58, end:.15
}
const readLevel=(key,fallback)=>{
  const saved=localStorage.getItem(key)
  const value=Number(saved)
  return saved!=null&&Number.isInteger(value)&&value>=0&&value<=100?value:fallback
}
const levels={music:readLevel('music',34),effects:readLevel('effects',72)}
let muted=localStorage.muted==='yes'
let ctx,musicBus,effectsBus,loop,loading,scene='home'
const playing=new Set()
const buffers=new Map()
export const silent=()=>muted
export const volume=key=>levels[key]

function load(name){
  if(!buffers.has(name)) {
    const request=fetch('/art/'+name+'.mp3').then(r=>{
      if(!r.ok) throw Error('Audio unavailable')
      return r.arrayBuffer()
    }).then(data=>ctx.decodeAudioData(data))
    buffers.set(name,request.catch(()=>null))
  }
  return buffers.get(name)
}
function fade(bus,value,time){
  bus.gain.cancelScheduledValues(ctx.currentTime)
  bus.gain.setTargetAtTime(value,ctx.currentTime,time)
}
function mix(time=.24){
  if(!ctx) return
  fade(musicBus,muted?0:levels.music*mixes[scene]/100,time)
  fade(effectsBus,muted?0:levels.effects/100,.012)
}
function startMusic(){
  if(!ctx||loading||loop||muted||!levels.music||document.hidden) return
  loading=true
  load('pursuit').then(buffer=>{
    loading=false
    if(!buffer||muted||!levels.music||document.hidden) return
    loop=ctx.createBufferSource()
    loop.buffer=buffer
    loop.loop=true
    loop.connect(musicBus)
    musicBus.gain.setValueAtTime(0,ctx.currentTime)
    loop.start()
    mix(.35)
  })
}
function unlock(){
  if(muted||document.hidden) return
  if(!ctx){
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio) return
    try {
      ctx=new Audio()
      musicBus=ctx.createGain()
      effectsBus=ctx.createGain()
      musicBus.gain.value=0
      effectsBus.gain.value=levels.effects/100
      musicBus.connect(ctx.destination)
      effectsBus.connect(ctx.destination)
      load('signals')
      load('slash')
    } catch {return}
  }
  if(ctx.state!=='running') ctx.resume().catch(()=>{})
  startMusic()
}
function stopEffects(){
  for(const source of playing) source.stop()
  playing.clear()
}
for(const type of ['pointerdown','touchend','keydown','click']) {
  document.addEventListener(type,unlock,{capture:true,passive:true})
}
document.addEventListener('visibilitychange',()=>{
  if(!ctx) return
  if(document.hidden) {
    stopEffects()
    ctx.suspend().catch(()=>{})
  } else unlock()
})
export function audioScene(name){
  if(scene===name) return
  scene=name
  mix()
}
export function setVolume(key,value){
  if(!Object.hasOwn(levels,key)) return
  levels[key]=Math.max(0,Math.min(100,Math.round(value)))
  localStorage.setItem(key,levels[key])
  if(key==='music') startMusic()
  mix(.03)
}
export function toggleSound(){
  muted=!muted
  localStorage.muted=muted?'yes':'no'
  if(muted) stopEffects()
  else unlock()
  mix(.015)
  if(!muted) sound('tap')
}
export async function sound(name='tap'){
  if(!ctx||muted||!levels.effects||document.hidden) return
  const requested=performance.now()
  const slash=name==='slash'
  const buffer=await load(slash?'slash':'signals')
  if(!buffer||muted||document.hidden||!levels.effects||performance.now()-requested>(slash?120:name==='tap'?250:1300)) return
  const [offset,length]=slash?[0,buffer.duration]:cues[name]
  const source=ctx.createBufferSource()
  source.buffer=buffer
  source.connect(effectsBus)
  source.onended=()=>playing.delete(source)
  playing.add(source)
  source.start(0,offset,length)
}
