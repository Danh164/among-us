import {toast} from './ui.js'

const labels={
  create:'Đang tạo phòng…',join:'Đang vào phòng…',practice:'Đang chuẩn bị…',
  bot:'Đang thêm…',start:'Đang bắt đầu…',reset:'Đang mở phòng…',copy:'Đang sao chép…'
}
const pending=new Map()
let sequence=0
export const requestTimeout=12000
export const isLoading=act=>pending.has(act)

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
  return request
}

export function finishLoading(request) {
  if(!request||pending.get(request.act)!==request) return
  const {act,timer}=request
  clearTimeout(timer)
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
