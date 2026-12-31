import {roleButton} from './role.js'
import {animal,ghostAnimal,icon} from './art.js'
import {$,btn,circle,esc,toast,showTime} from './ui.js'
import {sound} from './audio.js'
import {maps,killTarget,dist,clamp,REACH,REPORT,SIGHT,FOG,LIGHT_TIME,snap,nearPlace,clearLine,canPass,passageNames} from './rules.js'
import {LocalMotion,RemoteMotion} from './motion.js'
import {Puzzle} from './puzzles.js'
import {taskAt} from './tasks.js'
import {startFall,remains} from './strikes.js'

let s,self,send,now,raf,world,shade,controls,pos,destination,puzzle,near,target,gate
let map,local,others,previousFrame,chart,stick,stickId,stickX,stickY,view
let stage,shortcuts=false,depth=1
let module3D,prepared
export function preloadStage(){
  module3D??=import('./stage.js').catch(()=>null)
  return module3D
}
// Compile the shaders and bake static lighting during the role reveal.
// Never show the spare canvas until the server actually starts the round.
export function prepareStage(mapId){
  discardPrepared()
  const nextMap=maps[mapId]
  const job=prepared={map:nextMap}
  preloadStage().then(module=>{
    if(!module||prepared!==job)return
    job.timer=setTimeout(()=>{
      if(prepared!==job)return
      try{
        const canvas=job.canvas=document.createElement('canvas')
        const ready=job.stage=module.createStage(canvas,nextMap)
        if(!ready)return
        const {x,y}=nextMap.center
        ready.draw(320,200,1,160-x,100-y*ready.depth,0,0,new Map())
      }catch{
        discardPrepared()
      }
    },450)
  })
}
function discardPrepared(){
  clearTimeout(prepared?.timer)
  prepared?.stage?.dispose()
  prepared=null
}
function attachStage(canvas){
  preloadStage().then(module=>{
    if(!canvas.isConnected||!module)return
    const fallback=()=>{
      if(!canvas.isConnected)return
      depth=1
      stage?.dispose()
      stage=null
      view.sea.classList.remove('in-3d')
    }
    try{
      if(prepared?.stage&&prepared.map===map&&!prepared.canvas.getContext('webgl2')?.isContextLost()){
        prepared.canvas.id=canvas.id
        prepared.canvas.setAttribute('aria-hidden','true')
        canvas.replaceWith(prepared.canvas)
        canvas=prepared.canvas
        stage=prepared.stage
        prepared=null
      }else{
        discardPrepared()
        stage=module.createStage(canvas,map)
      }
      if(!stage)return
      depth=stage.depth
      view.sea.classList.add('in-3d')
      canvas.addEventListener('webglcontextlost',fallback,{once:true})
    }catch(err){console.warn('3D',err);fallback()}
  })
}
let zoom=1,tx=0,ty=0,lastTime=0,lastMove=0,lastPrediction=0,selection=null
const actors=new Map()
const falls=new Map()
const keys=new Set()
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const byId=id=>s.players.find(q=>q.id===id)
const task=i=>taskAt(map,i,s.variants)
const coords=p=>'left:'+p.x+'px;top:'+p.y+'px;'
const pct=p=>'left:'+100*p.x/map.width+'%;top:'+100*p.y/map.height+'%;'
const canMove=()=>local&&!s.puzzle&&!$('#modal').open&&chart.hidden
const navKeys=['a','w','s','d','arrowdown','arrowup','arrowright','arrowleft']
const actionKeys=[
  {act:'report',key:'R',symbol:'flag',style:'red'},
  {act:'light',key:'G',symbol:'lantern',style:'aqua'},
  {act:'use',key:'E',symbol:'bell',style:'gold'},
  {act:'passage',key:'V',symbol:'enter',style:'navy'},
  {act:'boost',key:'Space',symbol:'bolt',style:'gold'},
  {act:'fog',key:'F',symbol:'',style:'blue'},
  {act:'kill',key:'Q',symbol:'',style:'blue'}
]
// Integrate each direction up to the actual input event, even between draws.
function predict(at,t) {
  const player={alive:self.alive,boostEnd:s.boostEnd}
  pos=local.update(clamp((at-lastPrediction)/1000,0,.08),player,t)
  lastPrediction=at
  return player
}
function input(msg) {
  lastMove=performance.now()
  predict(lastMove,now())
  send(local.input(msg,lastMove))
}
function move() {
  if(!local) return
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b))
  const x=stickId!=null?stickX:pressed('d','arrowright')-pressed('a','arrowleft')
  const y=stickId!=null?stickY:pressed('s','arrowdown')-pressed('w','arrowup')
  const last=local.motion
  if(last&&!last.path&&Math.hypot(x-last.x,y-last.y)<.01&&performance.now()-lastMove<200) return
  input({x,y})
  destination=selection=null
}
function resetStick(){
  stickId=null
  stickX=stickY=0
  if(stick) stick.firstElementChild.style.transform=''
}
function stop() {
  if(keys.size||destination||stickId!=null) {
    keys.clear()
    resetStick()
    move()
  }
}
function steer(e) {
  if(stickId!==e.pointerId) return
  const r=stick.getBoundingClientRect()
  const dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2
  const len=Math.hypot(dx,dy), max=r.width*.32
  const k=len>6?1/len:0
  stickX=dx*k;stickY=dy*k
  stick.firstElementChild.style.transform=`translate(${stickX*Math.min(max,len)}px,${stickY*Math.min(max,len)}px)`
  if(e.type==='pointerdown'||performance.now()-lastMove>=45) move()
}
function initStick(){
  stick=$('#stick')
  resetStick()
  stick.onpointerdown=e=>{
    if(!canMove()||stickId!=null) return
    stickId=e.pointerId
    stick.setPointerCapture(stickId)
    steer(e)
  }
  stick.onpointermove=steer
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
    if(stickId===e.pointerId) {resetStick();move()}
  }
}
window.addEventListener('blur',stop)
window.addEventListener('keydown',e=>{
  if(!local||$('#modal').open||e.metaKey||e.altKey||e.ctrlKey) return
  const key=e.key.toLowerCase()
  if(key==='escape') {
    if(s.puzzle) return send({type:'cancel'})
    if(!chart.hidden) return toggleChart()
    return stop()
  }
  if(key==='m'&&!s.puzzle&&!e.repeat) return toggleChart()
  if(!canMove()) return
  if(navKeys.includes(key)) {
    e.preventDefault()
    if(!keys.has(key)) {keys.add(key);move()}
  } else if(!e.repeat) {
    const pressed=key===' ' ? 'Space' : e.code==='KeyQ'?'Q':key.toUpperCase()
    const shortcut=actionKeys.find(a=>a.key===pressed)
    if(shortcut) {e.preventDefault();deckAction(shortcut.act)}
  }
})
window.addEventListener('keyup',e=>{if(keys.delete(e.key.toLowerCase())) move()})
function go(p,i=null) {
  keys.clear()
  resetStick()
  destination=snap(p,map)
  selection=i
  input({to:true,...destination})
  view.mark.style.cssText=coords(destination)
  view.mark.hidden=false
}
function clickWorld(e) {
  if(!canMove()) return
  const marker=e.target.closest('[data-station]')
  if(marker) {
    const i=Number(marker.dataset.station)
    go(map.stations[i],i)
    return
  }
  const passage=e.target.closest('[data-tunnel]')
  if(passage) {
    const point=map.passages[Number(passage.dataset.tunnel)]
    if(!canPass(self,point)) return toast('Chỉ nội gián dùng được lối này.')
    if(gate===point) return deckAction('passage')
    return go(point)
  }
  if(e.target.closest('.bell-mark')) return go(map.center)
  go({x:(e.clientX-tx)/zoom,y:(e.clientY-ty)/(zoom*depth)})
}
function toggleChart(){
  if(chart.hidden) {
    stop()
    shortcuts=false
    drawChart()
    chart.hidden=false
  } else chart.hidden=true
}
function drawChart(){
  const todo=i=>s.assigned?.includes(i)&&!s.done.includes(i)
  const poi=[...map.stations,map.center]
  const labels=poi.map((p,i)=>`<button style="${pct(p)}" class="map-pin ${p.y/map.height>.8?'south ':''}${todo(i)?'active':''}" data-act="pin" data-i="${i}">
    ${icon(p.icon||'bell',18)}${p.place}</button>`).join('')
  const gates=self.alive?map.passages.map((g,i)=>({...g,i})):[]
  const letters=[...new Set(gates.map(g=>Math.min(g.i,g.to)))]
  const label=g=>String.fromCharCode(65+letters.indexOf(Math.min(g.i,g.to)))
  const name=g=>passageNames[g.kind]+' '+label(g)
  const links=gates.filter(g=>g.i<g.to).map(g=>{
    const e=map.passages[g.to]
    return `<line x1="${g.x}" y1="${g.y}" x2="${e.x}" y2="${e.y}" class="${g.kind}"/>`
  }).join('')
  const routes=`<svg class="links" viewBox="0 0 ${map.width} ${map.height}">${links}</svg>`+
    gates.map(g=>`<button class="shortcut ${g.kind}" style="${pct(g)}" data-act="shortcut" data-i="${g.i}" title="${name(g)}" aria-label="${name(g)}">${label(g)}</button>`).join('')
  const toggle=$('#routes')
  toggle.hidden=!gates.length
  if(!gates.length)shortcuts=false
  toggle.textContent=shortcuts?'Các trạm':'Lối tắt'
  $('#chart-tip').textContent=shortcuts?'Cổng xanh dùng chung. Hầm và cống dành cho nội gián.':'Chạm một khu để đi tới đó · Chấm xanh là bạn'
  view.chart.innerHTML=(shortcuts?routes:labels)+'<i class="dot me"></i>'
  view.mini.innerHTML=poi.map((p,i)=>todo(i)||p===map.center?
    `<i class="dot ${p===map.center?'home-dot':''}" style="${pct(p)}"></i>`:'').join('')+
    gates.filter(g=>g.kind==='portal').map(g=>`<i class="dot ${g.kind}" style="${pct(g)}"></i>`).join('')+'<i class="dot me"></i>'
  view.dots=[view.chart.querySelector('.me'),view.mini.querySelector('.me')]
  view.dotPosition=null
}
function setup(){
  const ramps=map.ramps.map(([x,y,height])=>`<div class="ramp" style="left:${x*2}px;top:${y*2}px;height:${height*2}px"></div>`).join('')
  const background=`background-image:url(${map.image});aspect-ratio:${map.width}/${map.height}`
  $('#app').innerHTML=`<div id="sea">
    <canvas id="playfield" aria-hidden="true"></canvas>
    <div id="world" style="${background};width:${map.width}px;height:${map.height}px">
      ${ramps}<svg id="trail" width="${map.width}" height="${map.height}"><polyline/></svg>
      <div id="beacon" aria-hidden="true" style="${coords(map.center)}">${icon('lantern',30)}</div>
      <div id="markers"></div><div id="evidence"></div><i id="destination" hidden></i>
    </div>
    <div id="shade"></div><div id="sea-mist" aria-hidden="true"></div>
    <section id="objectives"><div id="mission-list"></div>${roleButton()}</section>
    <button id="mini" data-act="chart" aria-label="Bản đồ (M)" aria-keyshortcuts="M"><span style="${background}"></span>
      <b>${icon('map',16)}<span id="place"></span><kbd>M</kbd></b></button>
    <div id="stick" aria-label="Cần điều khiển"><i></i></div>
    <div id="actions">
      ${actionKeys.map(({act,key,symbol,style})=>btn(act,
        `<span></span><kbd aria-hidden="true">${key}</kbd>`,symbol,style,
        `hidden aria-keyshortcuts="${key}"`)).join('')}
      <div id="mist"></div>
      <div id="walk-tip">Chạm để di chuyển <span> · WASD hoặc phím mũi tên</span></div>
    </div>
    <div id="puzzle" hidden></div>
    <div id="chart" hidden><section class="paper">
      ${circle('chart','Đóng bản đồ','close','red')}<h2>${icon('map',27)}${map.name}</h2>
      <div class="chart-map" style="${background}"></div>
      <button id="routes" data-act="routes" hidden></button>
      <p id="chart-tip"></p>
    </section></div>
  </div>`
  world=$('#world')
  shade=$('#shade')
  chart=$('#chart')
  view={chart:$('.chart-map'),mini:$('#mini>span'),place:$('#place'),trail:$('#trail polyline'),
    mark:$('#destination'),mist:$('#mist'),evidence:$('#evidence'),sea:$('#sea'),panel:$('#objectives')}
  controls=Object.fromEntries([...document.querySelectorAll('#actions button')].map(b=>[b.dataset.act,b]))
  world.addEventListener('click',clickWorld)
  view.chart.onclick=e=>{
    if(!local||e.target.closest('button')) return
    const r=view.chart.getBoundingClientRect()
    toggleChart()
    go({x:(e.clientX-r.x)*map.width/r.width,y:(e.clientY-r.y)*map.height/r.height})
  }
  initStick()
  attachStage($('#playfield'))
}
// Reuse the 3D scene on reconnect, but discard input from the old socket.
function resumeMotion(){
  near=target=gate=previousFrame=null
  local=new LocalMotion(map,s.frame,s.me)
  others=new RemoteMotion()
  pos=local.pos
  lastTime=0
  lastPrediction=performance.now()
  raf=requestAnimationFrame(loop)
}
function refreshObjectives(){
  const role=self.alive?'Nhiệm vụ':'Hồn ma'
  const progress=s.progress
  const tasks=(s.assigned||[]).map(i=>{
      const p=task(i),done=s.done.includes(i)
      return `<button data-act="locate" data-i="${i}" title="${p.place}" ${done?'disabled':''}>${icon(done?'check':p.icon,17)}${p.name}${done?'':icon('right',14)}</button>`
    }).join('')
  view.sea.classList.toggle('afterlife',!self.alive)
  $('#mission-list').innerHTML=`<button data-act="collapse" class="role">${icon(self.alive?'paw':'ghost',18)}${role}<small>${progress.done} / ${progress.total}</small>${icon('left',15)}</button>
    <div class="meter" title="Tiến độ chung"><div style="width:${progress.done*100/Math.max(1,progress.total)}%"></div></div>
    <div class="task-list">${tasks}</div>`
  if(!s.done?.length) $('#walk-tip').textContent='Chạm tên nhiệm vụ để đi tới trạm'
  const portals=map.passages.map((p,i)=>self.alive?
    `<button data-tunnel="${i}" class="gate ${p.kind}" style="${coords(p)}" aria-label="${passageNames[p.kind]}" title="${passageNames[p.kind]} (V)">V</button>`:'').join('')
  $('#markers').innerHTML=(s.assigned||[]).filter(i=>!s.done.includes(i)).map(i=>{
    const p=task(i)
    return `<button class="marker" data-station="${i}" aria-label="${p.name}" style="${coords({...p,y:p.y+p.offset})}">!</button>`
  }).join('')+portals+
    (self.alive&&s.bell?`<button style="${coords(map.center)}" class="bell-mark" title="Đi tới chuông" aria-label="Đi tới chuông">${icon('bell',24)}</button>`:'')
  drawChart()
}
export function showDeck(next,old,dispatch,clock) {
  if(s&&map!==maps[next.mapId]) leaveDeck()
  const start=!s
  if(next.cover) Object.assign(next,next.cover)
  s=next
  send=dispatch
  now=clock
  self=byId(s.me)
  map=maps[s.mapId]
  if(start) setup()
  if(!local) resumeMotion()
  if(!start) for(const hit of s.strikes||[]) {
    if(hit.id===s.me||falls.has(hit.id)) continue
    const body=s.frame.bodies.find(b=>b.id===hit.id)
    if(!body) continue
    const fall=startFall(world,body,byId(hit.id).skin)
    if(fall) falls.set(hit.id,fall)
  }
  if(!start&&old.players.find(q=>q.id===s.me)?.alive&&!self.alive) {
    toast('Bạn đã thành hồn ma. Hãy làm nốt nhiệm vụ!')
    stop()
    chart.hidden=true
  }
  if(!start&&old.done?.length<s.done?.length) {
    toast('Hoàn thành nhiệm vụ!')
    sound('reward')
    if(!reducedMotion.matches){
      const station=task(s.done.at(-1))
      for(let i=0;i<10;i++){
        const angle=i*Math.PI/5
        const el=document.createElement('i')
        el.className='reward-star'
        el.style.cssText=coords(station)+`--dx:${Math.cos(angle)*98}px;--dy:${Math.sin(angle)*72-52}px;animation-delay:${i%3*55}ms`
        el.onanimationend=()=>el.remove()
        world.append(el)
      }
    }
  }
  if(!start&&old.fogEnd>s.now&&s.fogEnd===0){
    view.litUntil=s.now+2100
    sound('reward')
    const el=view.sea
    el.classList.add('relit')
    setTimeout(()=>el.classList.remove('relit'),1050)
  }
  if(!start&&old.passageReady<s.passageReady) {
    stop()
    // Only the server can confirm a teleport. A large delay is not a portal.
    local.halt()
    Object.assign(local.pos,s.frame.positions.find(p=>p.id===s.me))
    sound('reward')
    const sea=view.sea
    sea.classList.add('warp')
    setTimeout(()=>sea.classList.remove('warp'),550)
    toast('Đã tới '+nearPlace(s.frame.positions.find(p=>p.id===s.me),map))
  }
  refreshObjectives()
  if(puzzle&&puzzle.data.since!==s.puzzle?.since) {
    puzzle.destroy()
    puzzle=null
  }
  if(s.puzzle&&!puzzle) {
    stop()
    chart.hidden=true
    local.halt()
    puzzle=new Puzzle(s.puzzle,task(s.puzzle.i),send)
  }
}
export function pauseDeck() {
  cancelAnimationFrame(raf)
  for(const fall of falls.values()) fall.el.remove()
  falls.clear()
  keys.clear()
  resetStick()
  local=destination=selection=null
}
export function leaveDeck() {
  discardPrepared()
  pauseDeck()
  stage?.dispose()
  stage=null
  depth=1
  shortcuts=false
  puzzle?.destroy()
  actors.clear()
  s=world=pos=puzzle=previousFrame=others=stick=view=null
}
// Place labels in projected map units. Check the two sides as well when
// a crowd would put both vertical positions over another animal's face.
const tagSlots=['above','below','right','left']
function placeTags(){
  const placed=[]
  for(const a of actors.values()){
    a.feet=a.y*depth-(a.ghost?32:0)
    a.halfWidth??=a.el.lastElementChild.offsetWidth/2
  }
  for(const a of actors.values()){
    let best=Infinity,slot,shift
    for(const side of tagSlots){
      const dx=side==='right'?1:side==='left'?-1:0
      let x=a.x+dx*(a.halfWidth+40)
      const y=side==='above'?a.feet-(stage?98:83):side==='below'?a.y*depth+22*depth+11:a.feet-45
      let penalty=0
      // Offset a wide tag just enough for adjacent names on the same row.
      if(!dx)for(const b of placed){
        const overlap=a.halfWidth+b.halfWidth+4-Math.abs(x-b.tagX)
        if(Math.abs(y-b.tagY)<23&&overlap>0&&overlap<a.halfWidth-8){
          x+=Math.sign(x-b.tagX)*overlap
          break
        }
      }
      for(const b of actors.values()){
        if(a!==b&&Math.abs(x-b.x)<a.halfWidth+30&&Math.abs(y-b.feet+44)<40)penalty+=3
      }
      for(const b of placed){
        if(Math.abs(x-b.tagX)<a.halfWidth+b.halfWidth+3&&Math.abs(y-b.tagY)<23)penalty+=2
      }
      if(penalty<best){
        best=penalty;slot=side;a.tagX=x;a.tagY=y
        shift=dx?0:x-a.x
      }
      if(!best)break
    }
    if(a.slot!==slot){a.slot=slot;a.el.dataset.tag=slot}
    if(a.shift!==shift){
      a.shift=shift
      a.el.style.setProperty('--offset',shift+'px')
    }
    placed.push(a)
  }
}
function updateActors(at,t) {
  for(const [id,fall] of falls) {
    if(!fall.update(at)) {
      fall.el.remove()
      falls.delete(id)
    }
  }
  const player=predict(at,t)
  if(previousFrame!==s.frame) {
    others.push(s.frame,at)
    local.correct(s.frame,player,at)
    previousFrame=s.frame
  }
  const points=others.sample(at).filter(p=>p.id!==s.me)
  points.push(pos)
  const seen=new Set()
  for(const p of points) {
    if(falls.has(p.id)) continue
    const q=byId(p.id)
    if(!q) continue
    seen.add(p.id)
    let a=actors.get(p.id)
    const isMe=p.id===s.me
    if(!a) {
      const el=document.createElement('div')
      el.className='actor'+(isMe?' local':'')
      el.innerHTML=`<i></i><div class="sprite"></div><strong>${esc(q.name)}${isMe?' • Bạn':''}</strong>`
      world.append(el)
      a={...p,el,movingUntil:0,skin:q.skin,local:isMe}
      actors.set(p.id,a)
    }
    const ghost=q.alive===false
    if(a.ghost!==ghost){
      a.ghost=ghost
      a.el.classList.toggle('ghost',ghost)
      a.el.querySelector('.sprite').innerHTML=ghost?ghostAnimal(q.skin):animal(q.skin)
    }
    a.boosting=isMe&&!ghost&&s.boostEnd>t
    const moved=dist(p,a)
    if(a.boosting&&!reducedMotion.matches&&at>(a.nextPrint||0)&&moved>.25&&moved<65){
      const print=document.createElement('span')
      const angle=Math.atan2(p.x-a.x,a.y-p.y)
      a.foot=a.foot===1?-1:1
      print.className='boost-paw'
      print.style.cssText=coords(a)+`--turn:${angle}rad;--step:${a.foot*9}px`
      print.innerHTML=icon('paw',20)
      print.onanimationend=()=>print.remove()
      world.append(print)
      a.nextPrint=at+80
    }
    a.el.classList.toggle('boosting',a.boosting)
    if(Math.abs(p.x-a.x)>.25) a.el.classList.toggle('flipped',p.x<a.x)
    if(moved>.6) a.movingUntil=at+95
    a.running=at<a.movingUntil
    a.el.classList.toggle('running',a.running)
    a.x=p.x;a.y=p.y
    a.el.style.transform='translate3d('+a.x+'px,'+a.y+'px,0)'
    a.el.style.zIndex=Math.round(a.y)
  }
  for(const [id,a] of actors) if(!seen.has(id)) {a.el.remove();actors.delete(id)}
  placeTags()
  const traces=s.frame.bodies.filter(b=>!falls.has(b.id))
  const bodies=traces.map(p=>p.id).join(',')
  if(view.evidence.dataset.ids!==bodies) {
    view.evidence.dataset.ids=bodies
    view.evidence.replaceChildren(...traces.map(b=>{
      const el=remains(byId(b.id).skin)
      el.style.cssText=coords(b)
      el.insertAdjacentHTML('beforeend',icon('flag',30))
      return el
    }))
  }
  if(!self.alive)traces.forEach((b,i)=>{
    const covered=points.some(p=>actors.get(p.id)?.ghost&&dist(b,p)<76)
    view.evidence.children[i].classList.toggle('under-ghost',covered)
  })
}
function setHidden(el,hidden){
  if(el.hidden!==hidden)el.hidden=hidden
}
function camera(fog,dt,w,h){
  zoom=Math.max(w/map.width,h/map.height,Math.min(w/1080,h/710),Math.min(1,w/470,h/535))
  if(stage) zoom=clamp(Math.min(w/1060,h/660),Math.min(.9,w/430,h/435),1.7)
  const cx=stage?w/2-pos.x*zoom:clamp(w/2-pos.x*zoom,w-map.width*zoom,0)
  const cy=stage?h*.54-pos.y*zoom*depth:clamp(h*.54-pos.y*zoom,h-map.height*zoom,0)
  const f=!lastTime||Math.hypot(cx-tx,cy-ty)>280?1:1-Math.exp(-dt*13)
  tx+=(cx-tx)*f
  ty+=(cy-ty)*f
  world.style.transform='translate3d('+tx+'px,'+ty+'px,0) scale('+zoom+','+zoom*depth+')'
  // Anchor the light on the animal's body above its ground position.
  const x=tx+pos.x*zoom,y=ty+(pos.y*depth-36)*zoom
  if(view.shadeZoom!==zoom||view.depth!==depth) {
    view.depth=depth
    shade.style.setProperty('--depth',depth)
    shade.style.setProperty('--sight',zoom*SIGHT+'px')
    shade.style.setProperty('--fog',zoom*FOG+'px')
    view.shadeZoom=zoom
  }
  shade.classList.toggle('fog',fog)
  setHidden(shade,!self.alive)
  shade.style.transform=`translate3d(${x}px,${y}px,0)`
  const dotPosition=pct(pos)
  if(view.dotPosition!==dotPosition) {
    for(const dot of view.dots) dot.style.cssText=dotPosition
    view.dotPosition=dotPosition
  }
  if(view.placeX!==pos.x||view.placeY!==pos.y){
    const place=nearPlace(pos,map)
    if(view.place.textContent!==place) view.place.textContent=place
    view.placeX=pos.x;view.placeY=pos.y
  }
}
function actionButton(act,show,label,disabled=false,symbol){
  const b=controls[act]
  setHidden(b,!show)
  if(!show) return
  const blocked=disabled||b.hasAttribute('data-pending')
  if(b.disabled!==blocked)b.disabled=blocked
  if(b.dataset.label!==label) {
    b.dataset.label=label
    b.querySelector('span').textContent=label
  }
  if(symbol&&b.dataset.symbol!==symbol) {
    b.dataset.symbol=symbol
    b.querySelector('svg').outerHTML=icon(symbol,24)
  }
}
function actions(t) {
  const alive=self.alive
  const frame=s.frame
  const current=frame.positions.find(p=>p.id===s.me)||pos
  const inRange=(p,n)=>dist(current,p)<=n&&clearLine(current,p,map)
  near=s.assigned?.find(i=>!s.done.includes(i)&&inRange(map.stations[i],REACH))
  target=null
  if(self.spy&&alive) {
    const crew=frame.positions.filter(p=>!byId(p.id)?.spy)
    // Match the on-screen positions first, with the latest frame for a
    // player who has just entered range during interpolation.
    target=killTarget(pos,crew.map(p=>actors.get(p.id)??p),map)??killTarget(pos,crew,map)
  }
  const found=frame.bodies.some(b=>inRange(b,REPORT))
  const bell=alive&&s.bell&&inRange(map.center,REACH)
  const bellTime=showTime(s.bellReady-t)
  actionButton('report',alive&&found,'Báo dấu vết')
  actionButton('use',(!alive||!found)&&(near!=null||bell),near!=null?task(near).name:bellTime?'Chuông · '+bellTime+'s':'Gọi họp',near==null&&bellTime>0,near!=null?'paw':'bell')
  const killTime=showTime(s.ready-t)
  const peeking=self.spy&&!!$('#private-role')
  if(self.spy) for(const actor of actors.values()){
    actor.target=peeking&&!killTime&&target?.id===actor.id
    actor.el.classList.toggle('target',actor.target)
  }
  const boost=showTime(s.boostReady-t)
  actionButton('boost',alive,boost?'Tăng tốc · '+boost+'s':'Tăng tốc',boost>0)
  actionButton('fog',alive,'F')
  actionButton('kill',alive,'Q')
  gate=map.passages.find(p=>canPass(self,p)&&inRange(p,REACH))
  const passage=showTime(s.passageReady-t)
  actionButton('passage',gate,passage?'Chờ '+passage+'s':gate?.kind==='portal'?'Qua cổng':gate?.kind==='drain'?'Chui cống':'Qua hầm',passage>0)
  const mist=s.fogEnd-t,lighting=s.lightUntil>t
  const canLight=alive&&!self.spy&&mist>LIGHT_TIME
  const atLight=canLight&&inRange(map.center,REACH)
  const text=lighting?'Đứng yên · '+((s.lightUntil-t)/1000).toFixed(1)+'s':
    mist>0?'Sương mù · '+showTime(mist)+'s':view.litUntil>t?'Đèn đã sáng! Sương tan rồi.':''
  if(view.mist.textContent!==text) view.mist.textContent=text
  view.sea.classList.toggle('misty',mist>0)
  view.sea.classList.toggle('lighting',lighting)
  if(lighting)view.mist.style.setProperty('--lit',clamp(1-(s.lightUntil-t)/LIGHT_TIME,0,1)*360+'deg')
  actionButton('light',canLight||lighting,lighting?'Đang thắp…':atLight?'Thắp đèn':selection==='light'?'Đang tới…':'Tới đèn',lighting||selection==='light')
  if(selection==='light'&&!canLight)stop()
  if(destination) {
    if(selection!==null&&inRange(destination,REACH-8)) {
      if(selection==='light'){
        stop()
        send({type:'light'})
      }else send({type:'task',i:selection})
      selection=null
    }
    if(destination&&dist(current,destination)<5&&selection===null) destination=null
  }
  setHidden(view.mark,!destination)
  const points=local.motion?.path?[pos,...local.motion.path].map(p=>p.x+','+p.y).join(' '):''
  if(view.trail.getAttribute('points')!==points) view.trail.setAttribute('points',points)
}
function loop(time) {
  if(!s) return
  raf=requestAnimationFrame(loop)
  if(!canMove()) stop()
  if((keys.size||stickId!=null)&&time-lastMove>(stickId!=null?65:210)) move()
  const t=now(),dt=lastTime?clamp((time-lastTime)/1000,0,.08):0
  const w=view.sea.clientWidth,h=view.sea.clientHeight
  updateActors(performance.now(),t)
  camera(self.alive&&!self.spy&&s.fogEnd>t,dt,w,h)
  actions(t)
  // Only slow down the obscured 3D scene. Input and puzzles keep full speed.
  const covered=puzzle||!chart.hidden||$('#modal').open
  if(stage&&(!covered||falls.size||w!==view.w||h!==view.h||time-view.drawn>=80)){
    const elapsed=view.drawn?Math.min(.12,(time-view.drawn)/1000):dt
    stage.draw(w,h,zoom,tx,ty,elapsed,time/1000,actors,falls,covered)
    view.drawn=time;view.w=w;view.h=h
  }
  puzzle?.update()
  lastTime=time
}
export function deckAction(act,b) {
  if(!local) return
  if((act==='fog'||act==='kill')&&(!canMove()||!self.alive)) return
  if(!self.spy&&act==='fog') return toggleChart()
  if(!self.spy&&act==='kill'){
    const i=s.assigned.filter(i=>!s.done.includes(i)).sort((a,b)=>dist(pos,map.stations[a])-dist(pos,map.stations[b]))[0]
    if(i==null) return toast('Bạn đã làm xong nhiệm vụ.')
    return go(map.stations[i],i)
  }
  if(self.spy&&(act==='kill'||act==='fog')){
    const wait=showTime((act==='kill'?s.ready:s.fogReady)-now())
    if(wait) return toast('Chờ '+wait+' giây.')
  }
  if(act==='kill') {
    // Don't drop Q if the last render hasn't acquired a target yet.
    return send({type:act,auto:true,id:target?.id})
  }
  if(controls[act]?.disabled||controls[act]?.hidden) return
  if(act==='cancel') return send({type:'cancel'})
  if(act==='tile') return puzzle?.select(Number(b.dataset.i))
  if(s.puzzle) return
  if(act==='chart') return toggleChart()
  if(act==='routes'){shortcuts=!shortcuts;drawChart();return}
  if(act==='shortcut'){
    if(!canPass(self,map.passages[Number(b.dataset.i)])) return toast('Chỉ nội gián dùng được lối này.')
    toggleChart()
    return go(map.passages[Number(b.dataset.i)])
  }
  if(act==='pin'){
    toggleChart()
    const i=Number(b.dataset.i)
    return go(map.stations[i]||map.center,s.assigned?.includes(i)&&!s.done.includes(i)?i:null)
  }
  if(!canMove()) return
  if(act==='light'){
    const current=s.frame.positions.find(p=>p.id===s.me)||pos
    if(dist(current,map.center)>REACH||!clearLine(current,map.center,map))return go(map.center,'light')
    stop()
    return send({type:'light'})
  }
  if(act==='collapse') view.panel.classList.toggle('collapsed')
  if(act==='locate') {
    const i=Number(b.dataset.i)
    go(map.stations[i],i)
  }
  if(act==='use') {
    if(near!=null) send({type:'task',i:near})
    else send({type:'bell'})
  }
  if(['report','fog','boost','passage'].includes(act)) send({type:act})
}
