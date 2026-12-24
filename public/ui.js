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
