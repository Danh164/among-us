import {cat,icon} from './art.js'
import {maps} from './rules.js'
import {$,esc} from './ui.js'

const time=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
const date=n=>time.format(n)
const number=n=>n.toLocaleString('vi-VN')
function duration(ms){
  const seconds=Math.floor(ms/1000),minutes=Math.floor(seconds/60),hours=Math.floor(minutes/60)
  return hours?hours+'g '+minutes%60+'p':minutes?minutes+'p '+seconds%60+'s':seconds+'s'
}
const status=p=>p.playing===1?'Trong ván':p.playing===0?'Đang mở':'Ngoại tuyến'
const code=p=>p.visitor.slice(0,8).toUpperCase()
const label=p=>p.name||'Khách'
const heading=['Tên mèo','Mã','Trạng thái','Lượt vào','Lần vào phòng','Ván','Giây chơi','Giây mở game','Lần đầu','Lần cuối']
const csvField=x=>'"'+String(x).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"'
let key='',offset=0,search='',serial=0,detailRequest=0,players=[],pending
$('#captain').innerHTML=cat(5)
$('#paw').innerHTML=icon('paw',22)
function notice(text=''){
  $('#notice').textContent=text
  $('#notice').hidden=!text
}
function logout(){
  ++serial
  ++detailRequest
  clearTimeout(pending)
  key=''
  players=[]
  search=$('#search').value=''
  $('#details').close()
  for(const sel of ['#people','#totals','#history','#first','#who','#pagination','#more'])$(sel).replaceChildren()
  $('#login').hidden=false
  $('#dashboard').hidden=$('#logout').hidden=true
  $('#refresh').disabled=$('#unlock').disabled=false
  $('#key').value=''
  notice()
}
async function request(params){
  const res=await fetch('/api/stats?'+new URLSearchParams(params),{
    headers:{Authorization:'Bearer '+key},cache:'no-store',signal:AbortSignal.timeout(12000)})
  if(res.status===401)throw Error('Khóa quản trị chưa đúng.')
  if(!res.ok)throw Error('Chưa đọc được thống kê. Kiểm tra kết nối cơ sở dữ liệu và khóa quản trị trên máy chủ.')
  return res.json()
}
function failure(err){
  notice(err.name==='TimeoutError'?'Máy chủ phản hồi chậm. Thử lại nhé.':err.message)
}
function pager(sel,page,more,load){
  const el=$(sel)
  el.replaceChildren()
  if(!page&&!more)return
  const add=(text,on,step)=>{
    const btn=document.createElement('button')
    btn.textContent=text
    btn.disabled=!on
    btn.onclick=()=>load(page+step)
    el.append(btn)
  }
  add('Trang trước',page>0,-50)
  el.append('Trang '+(page/50+1))
  add('Trang sau',more,50)
}
function render(data){
  const {totals:t}=data
  $('#totals').innerHTML=[
    ['team','Người chơi',number(t.players)],['paw','Lượt truy cập',number(t.visits)],
    ['anchor','Lượt tham gia ván',number(t.games)],['play','Thời gian chơi',duration(t.playMs)],
    ['bolt','Đang mở game',number(t.online)]
  ].map(([sym,title,value])=>`<div class="metric"><i>${icon(sym,21)}</i><span>${title}</span><b>${value}</b></div>`).join('')
  $('#updated').textContent='Cập nhật lúc '+date(Date.now())
  players=data.players
  $('#people').innerHTML=players.map((p,i)=>`<tr>
    <td><button class="person" data-index="${i}"><span>${esc(label(p))}<small>#${code(p)}</small></span></button></td>
    <td><span class="badge ${p.playing==null?'':p.playing?'playing':'live'}">${status(p)}</span></td>
    <td>${number(p.visits)}</td><td>${number(p.rooms)}</td><td>${number(p.games)}</td>
    <td>${duration(p.playMs)}</td><td>${date(p.lastSeen)}</td></tr>`).join('')||
    '<tr><td class="empty" colspan="7">'+(search?'Không có kết quả phù hợp.':'Chưa có lượt truy cập nào.')+'</td></tr>'
  pager('#pagination',offset,data.more,n=>load(n))
}
async function load(page=0){
  const current=++serial
  notice()
  $('#refresh').disabled=$('#unlock').disabled=true
  $('#refresh').textContent='Đang tải…'
  $('#unlock').textContent='Đang kiểm tra…'
  const q=$('#search').value.trim().replace(/^#/,'')
  try{
    const data=await request({offset:page,q})
    if(current!==serial)return
    offset=page
    search=q
    render(data)
    $('#login').hidden=true
    $('#key').value=''
    $('#dashboard').hidden=$('#logout').hidden=false
  }catch(e){
    if(current===serial)failure(e)
  }finally{
    if(current===serial||!key){
      $('#refresh').disabled=$('#unlock').disabled=false
      $('#refresh').textContent='Làm mới'
      $('#unlock').textContent='Xem thống kê'
    }
  }
}
async function detail(person,page=0){
  const dialog=$('#details')
  $('#who').textContent=label(person)+' · #'+code(person)
  $('#first').textContent='Lần đầu '+date(person.firstSeen)+' · Tổng thời gian mở game '+duration(person.activeMs)
  $('#history').innerHTML='<tr><td colspan="7" class="empty">Đang tải…</td></tr>'
  $('#more').replaceChildren()
  if(!dialog.open)dialog.showModal()
  const current=++detailRequest
  try{
    const data=await request({visitor:person.visitor,offset:page})
    if(current!==detailRequest)return
    $('#history').innerHTML=data.visits.map(v=>`<tr>
      <td>${date(v.started)}<br>${esc(v.name||'Khách')}</td><td>${date(v.seen)}</td>
      <td>${duration(v.activeMs)}</td><td>${duration(v.playMs)}</td>
      <td>${v.rooms}</td><td>${v.games}</td>
      <td>${esc(v.maps?.split(',').map(k=>maps[k]?.name).join(', ')||'—')}</td></tr>`).join('')
    pager('#more',page,data.more,n=>detail(person,n))
  }catch(e){
    if(current===detailRequest){dialog.close();failure(e)}
  }
}
async function download(){
  const btn=$('#export'),q=search
  btn.disabled=true
  btn.textContent='Đang xuất…'
  try{
    const rows=[heading]
    for(let start=0;key;start+=50){
      const data=await request({offset:start,q})
      if(!key)return
      for(const p of data.players)rows.push([label(p),code(p),status(p),p.visits,p.rooms,p.games,Math.floor(p.playMs/1000),Math.floor(p.activeMs/1000),date(p.firstSeen),date(p.lastSeen)])
      if(!data.more)break
    }
    const csv='\ufeff'+rows.map(row=>row.map(csvField).join(',')).join('\r\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    a.download='meo-noi-gian.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  }catch(e){failure(e)}
  finally{btn.disabled=false;btn.textContent='Xuất CSV'}
}
$('#login').onsubmit=e=>{e.preventDefault();key=$('#key').value.trim();load()}
$('#logout').onclick=logout
$('#close').onclick=()=>$('#details').close()
$('#details').onclose=()=>{++detailRequest}
$('#refresh').onclick=()=>load(offset)
$('#export').onclick=download
$('#search').oninput=()=>{clearTimeout(pending);pending=setTimeout(()=>load(),300)}
$('#people').onclick=e=>{
  const button=e.target.closest('.person')
  if(button)detail(players[Number(button.dataset.index)])
}
window.addEventListener('pagehide',logout)
