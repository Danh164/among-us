import {$,esc,showTime} from './ui.js'
import {icon} from './art.js'

export function roleButton(){
  return `<button type="button" class="peek-role" aria-keyshortcuts="H" aria-label="Nhấn giữ để xem vai">${icon('paw',17)} Giữ xem vai <kbd>H</kbd></button>`
}

let held,delay,limit,countdown
export function hideRole(){
  clearTimeout(delay)
  clearTimeout(limit)
  clearInterval(countdown)
  held=null
  $('#private-role')?.remove()
}
export function installRolePeek(current,now){
  function show(){
    const s=current()
    if(!s||!['reveal','play'].includes(s.phase)||!$('.peek-role')||$('#modal').open||s.puzzle) return hideRole()
    const me=s.players.find(p=>p.id===s.me)
    const partner=s.players.find(p=>p.spy&&p.id!==s.me)
    const wait=end=>end>now()?' · '+showTime(end-now())+'s':''
    const card=document.createElement('div')
    card.id='private-role'
    card.setAttribute('role','status')
    const skills=()=>me.spy?`Q · Ra tay${wait(current()?.ready)}　F · Sương${wait(current()?.fogReady)}`:'Q · Tới trạm　F · Bản đồ'
    card.innerHTML=`<b>${me.spy?'Nội gián':'Thủy thủ'}</b>
      <span>${me.alive?skills():'Bạn đã thành hồn ma'}</span>
      <span>${me.spy?(partner?'Cùng phe · '+esc(partner.name):'Nhiệm vụ chỉ để ngụy trang'):'Hoàn thành nhiệm vụ của bạn'}</span>`
    document.body.append(card)
    if(me.alive&&me.spy&&s.phase==='play'){
      const line=card.querySelector('span')
      countdown=setInterval(()=>{
        const text=skills()
        if(line.textContent!==text) line.textContent=text
      },250)
    }
    limit=setTimeout(hideRole,3500)
  }
  function begin(key){
    hideRole()
    held=key
    delay=setTimeout(show,250)
  }
  document.addEventListener('pointerdown',e=>{
    const button=e.target.closest('.peek-role')
    if(!button||e.button!==0) return
    button.setPointerCapture(e.pointerId)
    begin(e.pointerId)
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    document.addEventListener(event,e=>{if(held===e.pointerId) hideRole()},true)
  }
  document.addEventListener('contextmenu',e=>{if(e.target.closest('.peek-role')) e.preventDefault()})
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||!$('.peek-role')) return
    if(e.code==='KeyH'||(e.target.matches?.('.peek-role')&&['Enter','Space'].includes(e.code))){
      e.preventDefault()
      e.stopPropagation()
      begin(e.code)
    }
  },true)
  window.addEventListener('keyup',e=>{if(held===e.code)hideRole()},true)
  window.addEventListener('blur',hideRole)
  document.addEventListener('visibilitychange',hideRole)
  window.addEventListener('pagehide',hideRole)
}
