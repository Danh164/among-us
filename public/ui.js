import {icon} from './art.js'
export const $=s=>document.querySelector(s)
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const btn=(action,txt,symbol,style='gold',extra='')=>`<button data-act="${action}" class="btn ${style}" ${extra}>${symbol?icon(symbol,24):''}${txt}</button>`
export const circle=(action,label,symbol,style='navy',extra='')=>`<button data-act="${action}" class="circle ${style}" aria-label="${label}" title="${label}" ${extra}>${icon(symbol)}</button>`
export const pins='<i class="pin"></i>'.repeat(4)
let timer
export function toast(message) {
  clearTimeout(timer)
  $('#toast').textContent=message
  $('#toast').className='show'
  timer=setTimeout(()=>$('#toast').className='',3200)
}
export function dialog(content,name='') {
  const modal=$('#modal')
  modal.className='paper '+name
  modal.innerHTML=circle('close','Đóng','close','red')+content
  if(!modal.open) modal.showModal()
}
export const closeDialog=()=>$('#modal').close()
export const showTime=t=>Math.max(0,Math.ceil(t/1000))
let audio, clip
let muted = localStorage.muted==='yes'
export const silent=()=>muted
export function toggleSound() {
  muted=!muted
  localStorage.muted=muted?'yes':'no'
  if(!muted) sound(1)
}
export function sound(reward=0) {
  if(muted || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if(audio.state==='suspended') audio.resume()
    clip ??= fetch('/art/sounds.wav').then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b))
    clip.then(buffer=>{
      if(muted) return
      const source=audio.createBufferSource()
      source.buffer=buffer
      source.connect(audio.destination)
      source.start(0,reward?2.98:0.09,reward?0.75:0.37)
    }).catch(()=>{})
  } catch {}
}
