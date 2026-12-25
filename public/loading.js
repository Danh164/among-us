import {$,toast} from './ui.js'

const labels={
  create:'Đang tạo phòng…',join:'Đang vào phòng…',practice:'Đang chuẩn bị…',
  bot:'Đang thêm…',start:'Đang bắt đầu…',reset:'Đang mở phòng…',copy:'Đang sao chép…'
}
const pending=new Map()
let sequence=0
export const requestTimeout=12000
export const isLoading=act=>pending.has(act)

function showVoyage(mode,message,canLeave=false) {
  const screen=$('#voyage')
  screen.dataset.mode=mode
  $('#voyage-status').textContent=message
  const cancel=$('#voyage button')
  cancel.hidden=mode==='start'
  cancel.dataset.act=canLeave?'leave':'cancelWaiting'
  cancel.textContent=canLeave?'Rời phòng':'Hủy'
  $('#app').inert=$('#controls').inert=true
  screen.hidden=false
}

function hideVoyage(mode) {
  const screen=$('#voyage')
  if(screen.dataset.mode!==mode) return
  screen.hidden=true
  $('#app').inert=$('#controls').inert=false
}

export async function loadHome() {
  const screen=$('#voyage')
  const cover=new Image()
  cover.src='/art/ai-la-noi-gian.webp'
  $('#voyage-status').textContent='Đang chuẩn bị thủy thủ đoàn…'
  // Don't hold the menu hostage to a missing font or slow background.
  let timeout
  await Promise.race([
    Promise.allSettled([cover.decode(),document.fonts.ready]),
    new Promise(resolve=>{timeout=setTimeout(resolve,3000)})
  ])
  clearTimeout(timeout)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const fade=screen.animate({opacity:[1,0]},{
      delay:Math.max(0,650-performance.now()),duration:300,easing:'ease-in'
    })
    const skip=()=>fade.finish()
    screen.addEventListener('click',skip)
    await fade.finished
    screen.removeEventListener('click',skip)
  }
  hideVoyage('boot')
}

export function reconnecting(active,canLeave) {
  if(active) showVoyage('resume','Đang kết nối lại…',canLeave)
  else hideVoyage('resume')
}

export function entryStatus(request,message) {
  if(!request||pending.get(request.act)!==request) return
  request.message=message
  if($('#voyage').dataset.mode===request.act) $('#voyage-status').textContent=message
}

function display({act,id}) {
  const entry=['create','join','practice'].includes(act)
  const selector=entry?'#entry button, #entry input':`button[data-act="${act}"]`
  for(const el of document.querySelectorAll(selector)) {
    if(el.disabled) continue
    el.disabled=true
    el.dataset.pending=act
    if(el.dataset.act!==act||el.dataset.id!==id) continue
    el.setAttribute('aria-busy','true')
    if(labels[act]) {
      el.dataset.originalLabel=el.lastChild.textContent
      el.lastChild.textContent=labels[act]
    }
  }
}

// Lobby and meeting updates replace the buttons, even for unrelated messages.
export function refreshLoading() {
  for(const request of pending.values()) display(request)
}

export function beginLoading(act,id) {
  if(pending.has(act)) return
  const request={act,id,requestId:++sequence}
  pending.set(act,request)
  display(request)
  if(['create','join','practice','start'].includes(act)) {
    // Fast replies only need the button spinner. Never cover a live round.
    request.message=act==='start'?'Đang chia vai bí mật…':'Đang kết nối máy chủ…'
    request.screenTimer=setTimeout(()=>{
      if(!$('#modal').open) showVoyage(act,request.message)
    },250)
  }
  return request
}

export function finishLoading(request) {
  if(!request||pending.get(request.act)!==request) return
  const {act,timer,screenTimer}=request
  clearTimeout(timer)
  if(screenTimer) {
    clearTimeout(screenTimer)
    hideVoyage(act)
  }
  pending.delete(act)
  for(const el of document.querySelectorAll(`[data-pending="${act}"]`)) {
    el.disabled=false
    delete el.dataset.pending
    el.removeAttribute('aria-busy')
    if(el.dataset.originalLabel!==undefined) {
      el.lastChild.textContent=el.dataset.originalLabel
      delete el.dataset.originalLabel
    }
  }
}

export function clearLoading() {
  for(const request of pending.values()) finishLoading(request)
}

export function acknowledge(ids) {
  if(!ids) return
  for(const request of pending.values()) {
    if(ids.includes(request.requestId)) finishLoading(request)
  }
}

export function trackAction(act,id) {
  const request=beginLoading(act,id)
  if(!request) return
  request.timer=setTimeout(()=>{
    finishLoading(request)
    toast('Máy chủ chưa phản hồi. Hãy thử lại.')
  },requestTimeout)
  return request.requestId
}
