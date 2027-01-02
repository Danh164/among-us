import {roleButton,installRolePeek,hideRole} from './role.js'
import qr from '/qr.mjs'
import {animal,ghostAnimal,icon} from './art.js'
import {animals,skins,species,catSkins} from './animals.js'
import {$,btn,circle,esc,pins,toast,dialog,closeDialog,showTime} from './ui.js'
import {beginLoading,finishLoading,clearLoading,refreshLoading,trackAction,acknowledge,requestTimeout,loadHome,reconnecting,entryStatus} from './loading.js'
import {audioScene,sound,toggleSound,silent,setVolume,volume} from './audio.js'
import {MAX,MIN,maps,killSeconds,REVEAL_TIME} from './rules.js'
import {showDeck,pauseDeck,leaveDeck,deckAction,preloadStage,prepareStage} from './deck.js'
import {showStrike,closeStrike} from './strikes.js'
import {graphics,modes,setGraphics} from './graphics.js'

import {gameOrigin} from './network.js'
const app=$('#app')
const mapBadges={
  harbor:{symbol:'fish',color:'#006f78'},
  deck:{symbol:'anchor',color:'#155887'},
  orbit:{symbol:'planet',color:'#573b99'},
  canal:{symbol:'valve',color:'#196553'},
  glacier:{symbol:'snow',color:'#086da6'},
  lotus:{symbol:'fish',color:'#087965'},
  caldera:{symbol:'volcano',color:'#a53822'}
}
const seatName=()=>animals[skin].name
const invitation=(new URLSearchParams(location.search).get('room')||'').trim().toUpperCase().slice(0,5)
let state, ws, session, waiting, retry, connectTimer, offset=0, attempts=0, qrCache, qrUrl
let skin=skins.includes(Number(localStorage.skin))?Number(localStorage.skin):0
let coat=catSkins.includes(skin)?skin:0
let nickname=localStorage.nickname||seatName()
let joinScreen=!!invitation
let code=invitation
const now=()=>Date.now()+offset
installRolePeek(()=>state,now)
const player=id=>state.players.find(p=>p.id===id)
const me=()=>player(state.me)
const amHost=()=>state.me===state.host
// Remove obsolete analytics keys on the first visit after upgrading.
localStorage.removeItem('meoVisitor')
localStorage.removeItem('statsChoice')
try {session=JSON.parse(sessionStorage.session)} catch {}
if(invitation && invitation!==session?.code) session=null
function controls(){
  const full=document.fullscreenElement
  $('#controls').innerHTML=(state?circle('leave','Rời phòng','exit'):'')+
    btn('help','Cách chơi','help','navy')+
    circle('sound',silent()?'Âm thanh đang tắt · Cài đặt đồ họa và âm thanh':'Cài đặt đồ họa và âm thanh',silent()?'mute':'settings','navy','aria-haspopup="dialog"')+
    (document.fullscreenEnabled?circle('fullscreen',full?'Thu nhỏ':'Toàn màn hình',full?'shrink':'expand'):'')
}
document.addEventListener('fullscreenchange',controls)
function showQuality(){
  const mode=graphics()
  for(const option of document.querySelectorAll('.quality button')){
    option.setAttribute('aria-pressed',String(mode===option.dataset.id))
  }
  $('#quality-hint').textContent={
    auto:'Tự điều chỉnh theo độ mượt của từng máy.',
    high:'Ưu tiên độ nét, phản chiếu và bóng đổ.',
    low:'Giảm hiệu ứng và độ phân giải để chơi mượt hơn.'
  }[mode]
}
function settings(){
  const slider=(key,title,symbol)=>`<label>
    <span>${icon(symbol,20)}${title}<output for="${key}">${volume(key)}%</output></span>
    <input id="${key}" type="range" min="0" max="100" value="${volume(key)}" aria-label="${title}" ${silent()?'disabled':''}>
  </label>`
  dialog(`<h2>${icon('settings',27)} Cài đặt</h2>
    <fieldset class="quality"><legend>${icon('screen',20)} Đồ họa 3D</legend>
      <div>${Object.entries(modes).map(([id,name])=>`<button data-act="graphics" data-id="${id}" aria-pressed="${graphics()===id}">${name}</button>`).join('')}</div>
      <small id="quality-hint" aria-live="polite"></small>
    </fieldset>
    ${slider('music','Nhạc nền','music')}
    ${slider('effects','Hiệu ứng','bolt')}
    ${btn('mute',silent()?'Bật âm thanh':'Tắt tất cả',silent()?'sound':'mute',silent()?'aqua':'navy')}
    ${btn('close','Xong','check')}`,'audio-settings')
  showQuality()
  for(const input of document.querySelectorAll('.audio-settings input')){
    input.oninput=()=>{
      setVolume(input.id,input.valueAsNumber)
      input.previousElementSibling.querySelector('output').textContent=input.value+'%'
    }
    if(input.id==='effects') input.onchange=()=>sound('reward')
  }
}
function home() {
  audioScene('home')
  document.body.className='home'
  app.innerHTML=`<h1 class="sr">Ai Là Nội Gián? – Thế Giới Động Vật</h1>
    <div id="entry">
      <section class="paper profile">${pins}
        <div class="avatar-row">
          ${circle('prev','Loài trước','left','blue')}
          <button class="portrait" data-act="animals" aria-label="Chọn nhân vật" aria-haspopup="dialog">
            <span id="avatar" data-skin="${skin}">${animal(skin)}</span><i></i><i></i>
            <span class="species-label">${icon('grid',16)}<span aria-live="polite">${animals[skin].label}</span></span>
          </button>
          ${circle('next','Loài tiếp theo','right','blue')}
        </div>
        <label class="name-label" for="nick">${icon('paw',18)} Tên của bạn</label>
        <div class="field"><input id="nick" maxlength="16" autocomplete="nickname" placeholder="Nhập tên" value="${esc(nickname)}">
          <button data-act="random" title="Tên ngẫu nhiên" aria-label="Tên ngẫu nhiên">${icon('dice',27)}</button>
        </div>
        ${joinScreen?
          `<div class="field room-field"><input id="code" maxlength="5" placeholder="Mã phòng" value="${esc(code)}" autocomplete="off" autocapitalize="characters"></div>
          ${btn('join','Vào phòng','enter','aqua')}${btn('back','Quay lại','left','plain')}`:
          `${btn('create','Tạo phòng','plus')}${btn('showJoin','Vào phòng','enter','aqua')}`}
      </section>
      ${!joinScreen?btn('practice','Chơi thử với máy','bot','navy demo'):''}
    </div>`
  const portrait=$('#avatar')
  preloadStage().then(m=>m?.previewAnimal(portrait)).catch(()=>{})
  $('#sparkles').innerHTML=[[19.5,9.1],[49.1,9],[2.3,80],[14.5,95],[44.3,50.5],[38,24.4],[52,81]].map(([x,y],i)=>`<i style="left:${x}%;top:${y}%;animation-delay:-${i*.508}s"></i>`).join('')
  controls()
}
function choose(dir) {
  const i=species.indexOf(catSkins.includes(skin)?catSkins[0]:skin)
  const next=species[(i+dir+species.length)%species.length]
  selectAnimal(next===catSkins[0]?coat:next)
}
function selectAnimal(id) {
  if(!skins.includes(id))return
  if(state) {
    if(state.phase==='lobby'&&me().skin!==id)sendAction({type:'skin',skin:id})
    return
  }
  rememberAnimal(id)
  $('#avatar').dataset.skin=skin
  $('#avatar .animal').outerHTML=animal(skin)
  $('.species-label span').textContent=animals[skin].label
  $('#nick').value=nickname
}
function rememberAnimal(id) {
  const keep=nickname!==seatName() && !!nickname
  skin=id
  if(catSkins.includes(skin))coat=skin
  localStorage.skin=skin
  if(!keep) localStorage.nickname=nickname=seatName()
}
function animalPicker() {
  const current=state?me().skin:skin
  const used=new Set(state?.players.filter(p=>p.id!==state.me).map(p=>p.skin))
  const selectedCoat=catSkins.includes(current)?current:coat
  const cat=used.has(selectedCoat)?catSkins.find(i=>!used.has(i))??selectedCoat:selectedCoat
  const option=(i,swatch=false)=>{
    const a=animals[i],taken=used.has(i),active=current===i
    const title=a.name+(taken?' · Đã có người chọn':'')
    return `<button data-act="pick" data-id="${i}" title="${title}" aria-label="${title}" aria-pressed="${active}"
      ${taken?'disabled':''} style="--coat:${a.colors[0]}">
      ${swatch?'':animal(i)+'<span>'+a.label+'</span>'}
      ${active?icon('check',16):taken?icon('lock',15):''}
    </button>`
  }
  dialog(`<h2>${icon('paw',26)} Chọn nhân vật</h2>
    <div class="species-grid">${species.map(i=>option(i===catSkins[0]?cat:i)).join('')}</div>
    <h3>Màu lông mèo</h3>
    <div class="coat-grid">${catSkins.map(i=>option(i,true)).join('')}</div>`,'animal-picker')
}
function help(){
  dialog(`<h2>${icon('map',30)} Cách chơi</h2>
  <p>Chơi cùng <b>4–10 người</b>. Tạo phòng, chia sẻ mã QR hoặc liên kết để mời bạn bè. Thêm bot nếu thiếu người.</p>
  <p>Giữ nút <b>Giữ xem vai</b> hoặc phím H để xem vai và công dụng của Q, F. Thả tay để ẩn. Với thủy thủ, Q đi tới nhiệm vụ và F mở bản đồ.</p>
  <div class="tip">${animal(10)}<div><h3>Thủy thủ</h3>Làm nhiệm vụ tại các dấu <b>!</b> màu vàng. Mỗi trạm có hai trò. Mỗi ván, bạn nhận 3 đến 5 nhiệm vụ theo lựa chọn của chủ phòng. Cả đội làm xong hoặc loại hết nội gián là thắng. Khi thành ma, bạn vẫn làm được nhiệm vụ.</div></div>
  <div class="tip">${animal(11)}<div><h3>Nội gián</h3>Gây sương mù để che mắt, áp sát và hạ thủy thủ. Bạn thắng khi số nội gián còn sống bằng hoặc nhiều hơn thủy thủ. Từ 7 người sẽ có 2 nội gián. Chỉ nội gián có thể chui lỗ cống và dùng đường ngầm tím.</div></div>
  <p><b>Di chuyển</b> bằng WASD, phím mũi tên hoặc chạm điểm đến. Dùng cần điều khiển trên điện thoại. Chạm tên nhiệm vụ để tự tới trạm hoặc nhấn E khi đứng gần. Phím M mở bản đồ, phím cách giúp tăng tốc.</p>
  <p><b>Nội gián</b> đến gần thủy thủ. Khi hết hồi chiêu, game tự đánh dấu đỏ người gần nhất trong tầm. Nhấn Q hoặc chạm Ra tay để hạ mục tiêu. Lan can và khoảng trống sẽ chặn đòn. Nhấn F để tạo sương.</p>
  <p><b>Phá sương</b> · Thủy thủ nhấn G hoặc chạm Tới đèn để tự chạy về chuông. Đứng yên 2 giây để thắp đèn và xua sương cho cả đội. Di chuyển sẽ ngắt thao tác.</p>
  <p><b>Lối tắt</b> · Mở bản đồ (M), chọn Lối tắt rồi chạm một cửa để đi tới. Bấm V hoặc nút hành động để sang cửa cùng chữ. Cả hai phe đều có thể dùng cổng xanh trên Trạm Tinh Vân, Đảo Băng, Đầm Sen và Miệng Núi Lửa.</p>
  <p><b>Họp tàu</b> bằng cách báo dấu vết (R) hoặc rung chuông ở la bàn giữa tàu một lần mỗi ván. Chat và bỏ phiếu trong 45 giây. Nếu hòa hoặc đa số bỏ qua, không ai bị loại.</p>
  ${btn('close','Đã hiểu','check')}`,'help')
}
function send(m){
  if(ws?.readyState===1) ws.send(JSON.stringify(m))
  else if(!session) toast('Chưa kết nối được máy chủ.')
}
function sendAction(m,act=m.type,id) {
  if(ws?.readyState!==1||app.inert) return false
  if(m.type==='move') return send(m)
  if(m.type==='task'||m.type==='bell') act='use'
  const requestId=trackAction(act,id)
  if(!requestId) return false
  send({...m,requestId})
  return true
}
function entryFailed(message) {
  const rejoin=joinScreen&&!session
  exit(rejoin)
  if(rejoin) $('#code').select()
  toast(message)
}
let lastPacket=0
function checkConnection(){
  if(!session||connectTimer||ws?.readyState!==1) return
  const age=Date.now()-lastPacket
  if(age>10000) ws.recover()
  else if(age>2000) send({type:'ping'})
}
setInterval(checkConnection,3000)
window.addEventListener('online',checkConnection)
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden) checkConnection()
})
function connect(initial) {
  clearTimeout(retry)
  let sock
  try {
    sock=new WebSocket((gameOrigin||location.origin).replace(/^http/,'ws')+'/api/play')
  } catch {
    return entryFailed('Chưa kết nối được máy chủ. Hãy thử lại.')
  }
  ws=sock
  connectTimer=setTimeout(()=>{
    if(sock!==ws) return
    if(initial&&!session) entryFailed('Máy chủ chưa phản hồi. Hãy thử lại.')
    else sock.recover()
  },requestTimeout)
  sock.onopen=()=>{
    if(sock!==ws) return
    entryStatus(waiting,initial?.type==='join'?'Đang vào phòng…':'Đang tạo phòng…')
    send(session?{type:'resume',...session}:initial)
  }
  sock.onmessage=e=>{
    if(sock!==ws) return
    lastPacket=Date.now()
    const m=JSON.parse(e.data)
    acknowledge(m.acks)
    if(m.type==='session') {
      session={code:m.code,token:m.token,lan:m.lan}
      sessionStorage.session=JSON.stringify(session)
      entryStatus(waiting,initial?.practice?'Đang thêm bot vào phòng…':'Đang chuẩn bị phòng chờ…')
      if(initial?.practice) send({type:'start',fill:true})
      history.replaceState(null,'',location.pathname)
    } else if(m.type==='error') {
      if(m.entry||waiting) return entryFailed(m.message)
      acknowledge([m.requestId])
      toast(m.message)
    } else if(m.type==='exit') {
      exit()
      if(m.message) toast(m.message)
    } else if(m.type==='state') {
      // Practice creates a room first. Keep the home button busy until start.
      if(waiting?.act==='practice'&&m.phase==='lobby') return
      if(connectTimer) {
        clearTimeout(connectTimer)
        connectTimer=waiting=null
        attempts=0
        reconnecting(false)
      }
      offset=m.now-Date.now()
      update(m)
    } else if(m.type==='frame' && state?.phase==='play') {
      state.frame=m
    }
  }
  sock.onclose=sock.recover=()=>{
    if(sock!==ws) return
    hideRole()
    ws=null
    sock.close()
    clearTimeout(connectTimer)
    clearLoading()
    waiting=null
    if(session) {
      if(state?.phase==='play') pauseDeck()
      closeDialog()
      reconnecting(true,!!state)
      retry=setTimeout(()=>connect(),Math.min(3500,500+attempts++*500))
    } else {
      toast('Chưa kết nối được máy chủ. Hãy thử lại.')
    }
  }
}
function exit(rejoin=false) {
  hideRole()
  clearTimeout(retry)
  clearTimeout(connectTimer)
  clearLoading()
  if(ws?.readyState===1&&session) send({type:'leave'})
  const old=ws
  state=session=ws=null
  old?.close()
  waiting=null
  joinScreen=rejoin
  reconnecting(false)
  sessionStorage.removeItem('session')
  history.replaceState(null,'',location.pathname)
  closeDialog()
  closeStrike()
  leaveDeck()
  home()
}
function choosePracticeRole(){
  dialog(`<h2>Chọn vai</h2>
    <p>Chơi thử cùng 4 bot</p>
    ${btn('practiceRole','Nội gián','sword','red','data-id="spy"')}
    ${btn('practiceRole','Thủy thủ','anchor','blue','data-id="crew"')}
    ${btn('practiceRole','Ngẫu nhiên','bot','plain','data-id="random"')}`,'practice-roles')
}
function enter(kind,practiceRole) {
  if(waiting||session) return
  nickname=(window.gameShelfProfile?.name?.slice(0,16)||nickname).trim()
  if(!nickname) {
    toast('Nhập tên của bạn nhé!')
    $('#nick').focus()
    return
  }
  if(kind==='join'&&code.length!==5) {
    toast('Mã phòng gồm 5 ký tự.')
    $('#code').focus()
    return
  }
  if(!window.gameShelfProfile)localStorage.nickname=nickname
  localStorage.skin=skin
  waiting=beginLoading(kind)
  connect({type:kind==='join'?'join':'create',name:nickname,skin,code,practiceRole,practice:kind==='practice'})
}
function link() {
  return (session.lan||location.origin)+'/?room='+state.code
}
function qrImage() {
  if(link()!==qrUrl) {
    const q=qr(0,'M')
    qrUrl=link()
    q.addData(qrUrl)
    q.make()
    qrCache=q.createSvgTag({cellSize:4,margin:8,scalable:true})
  }
  return qrCache
}
async function copy(txt,act) {
  const request=beginLoading(act)
  if(!request) return
  try {
    if(navigator.clipboard) await navigator.clipboard.writeText(txt)
    else {
      const t=document.createElement('textarea')
      t.value=txt
      document.body.append(t)
      t.select()
      const copied=document.execCommand('copy')
      t.remove()
      if(!copied) throw Error()
    }
    toast('Đã sao chép!')
  } catch {
    dialog(`<h2>Liên kết mời</h2><input class="copy-path" readonly value="${esc(txt)}">`)
    $('.copy-path').select()
  } finally {
    finishLoading(request)
  }
}
function chat() {
  const locked=state.phase==='meeting'&&!me().alive
  return `<div class="chat">
    <div class="messages" role="log">${state.messages.map(m=>`<div><b>${esc(m.name)}</b> ${esc(m.message)}</div>`).join('')||
    `<small>${state.phase==='meeting'?'Bạn nghi ngờ ai?':'Chào cả hội một tiếng nào!'}</small>`}</div>
    ${locked?'<small>Hồn ma chỉ được theo dõi cuộc họp.</small>':`<form id="chatForm" class="field"><input id="chat" autocomplete="off" aria-label="Tin nhắn" maxlength="180" placeholder="Nhắn tin…"><button data-act="chat" aria-label="Gửi">${icon('send')}</button></form>`}
  </div>`
}
function lobby(){
  const selected=state.randomMap?'random':state.mapId
  const total=state.players.length
  const host=amHost()
  return `<section class="paper room">
    <h2>${icon(mapBadges[state.mapId].symbol,32)} Phòng chờ</h2>
    <div class="lobby-grid">
      <div class="friends">
        <h3>${icon('team')} Thủy thủ đoàn <span>${total} / ${MAX}</span></h3>
        <div class="roster">${state.players.map(p=>`<div class="member ${p.id===state.me?'self':''}">
          ${p.id===state.me?`<button data-act="animals" aria-label="Đổi nhân vật" title="Đổi nhân vật" aria-haspopup="dialog">${animal(p.skin)}${icon('grid',15)}</button>`:animal(p.skin)}
          <div><b>${esc(p.name)}</b><small>${!p.online?'Mất kết nối':p.bot?'Máy':p.id===state.host?'Chủ phòng':'Thủy thủ'}${p.id===state.me?' • Bạn':''}</small></div>
          ${p.id===state.host?icon('crown',19):host?circle('kick','Mời rời phòng','close','mini',`data-id="${p.id}"`):''}
        </div>`).join('')}
        ${host&&total<MAX?btn('bot','Thêm bot','plus','add'):''}</div>
        <section class="settings">
          <div class="map-options">${Object.entries({...maps,random:{name:'Ngẫu nhiên'}}).map(([id,map])=>`<button data-act="map" data-id="${id}" aria-pressed="${selected===id}" ${host?'':'disabled'}><span>${selected===id?icon('check',18):''}${map.name}</span></button>`).join('')}</div>
          <div class="task-count"><b>Nhiệm vụ mỗi người</b>${[3,4,5].map(n=>`<button data-act="count" data-id="${n}" aria-pressed="${state.taskCount===n}" ${host?'':'disabled'}>${n}</button>`).join('')}</div>
          <div class="cooldown">
            <label for="killCooldown">${icon('sword',22)} Hồi chiêu Ra tay</label>
            <output for="killCooldown">${state.killCooldown} giây</output>
            ${host?`<div class="cooldown-track">
              <button data-step="-1" aria-label="Giảm 1 giây">−</button>
              <input type="range" id="killCooldown" min="${killSeconds[0]}" max="${killSeconds.at(-1)}" value="${state.killCooldown}">
              <button data-step="1" aria-label="Tăng 1 giây">+</button>
            </div>`:''}
          </div>
        </section>
        ${chat()}
      </div>
      <aside class="invite">
        <button class="big-code" data-act="copyCode" title="Sao chép mã phòng"><small>Mã phòng</small><strong>${state.code}${icon('copy')}</strong></button>
        <div class="qr">${qrImage()}</div>
        <p>${session.lan?'Bạn bè cùng Wi-Fi có thể quét mã QR để vào phòng.':'Quét mã QR hoặc mở liên kết mời để vào phòng.'}</p>
        ${btn('copy','Sao chép liên kết','copy','blue')}
      </aside>
    </div>
    <div class="room-bottom"><span>${total<MIN?'Cần ít nhất 4 người. Có thể thêm bot.':(total>=7?'2 nội gián':'1 nội gián')+' • '+state.taskCount+' nhiệm vụ mỗi thủy thủ'}</span>
      ${host?btn('start',total<MIN?'Bắt đầu với bot':'Bắt đầu','play'): '<b>Đang chờ chủ phòng bắt đầu…</b>'}
    </div></section>`
}
function reveal(){
  const p=me()
  const elapsed=Math.max(0,REVEAL_TIME-(state.until-now()))
  return `<section class="paper scene">
    <small>Vai bí mật của bạn</small>
    <div class="portrait">${animal(p.skin)}<i></i><i></i></div>
    ${roleButton()}
    <p>Thả tay để ẩn. Có thể xem lại trong ván.</p>
    <div class="departure">
      <div>${icon(mapBadges[state.mapId].symbol,21)}${maps[state.mapId].name}</div>
      <b>Ra khơi sau <span class="time"></span> giây</b>
      <div class="tide-bar" aria-hidden="true"><i style="animation-duration:${REVEAL_TIME}ms;animation-delay:-${elapsed}ms"></i></div>
    </div></section>`
}
function meeting() {
  const who=esc(player(state.caller).name)
  const info=state.reported?who+' đã phát hiện dấu vết của '+esc(player(state.reported).name)+' ở '+state.place+'.':who+' đã rung chuông gọi họp.'
  const canVote=me().alive&&!state.vote
  return `<section class="paper room meeting">
    <h2>${icon('bell',29)} Họp toàn tàu <span class="time"></span></h2>
    <p>${info}</p>
    <div class="lobby-grid">
      <div class="vote"><h3>${!me().alive?'Theo dõi biểu quyết':state.vote?'Đã chọn '+(state.vote==='skip'?'bỏ qua':esc(player(state.vote).name)):'Ai là nội gián?'}</h3>
      <div class="roster">${state.players.map(p=>`
      <button class="member ${!p.alive?'dead':''} ${state.vote===p.id?'self':''}" data-act="vote" data-id="${p.id}" ${p.alive&&canVote?'':'disabled'}>
        ${p.alive?animal(p.skin):ghostAnimal(p.skin)}<div><b>${esc(p.name)}</b><small>${!p.alive?'Đã bị loại':p.voted?'Đã bỏ phiếu':p.id===state.me?'Bạn':'Đang nghĩ…'}</small></div>
        ${p.voted?icon('check',15):''}
      </button>`).join('')}</div>
      ${canVote?btn('vote','Bỏ qua','','blue','data-id="skip"'):''}</div>
      ${chat()}
    </div></section>`
}
function tally(){
  const out=player(state.out)
  const map=maps[state.mapId]
  const badge=mapBadges[state.mapId]
  return `<section class="paper scene tally-result" style="--accent:${badge.color}">
    <div class="map-badge">${icon(badge.symbol,28)}${map.name}</div>
    ${out?animal(out.skin):''}
    <h2>${out?esc(out.name)+' bị loại':'Không ai bị loại'}</h2>
    <p>${out?out.spy?'Đó là một nội gián!':'Đó là một thủy thủ.':'Hòa phiếu hoặc bỏ qua.'}</p>
    <div class="counts">${Object.entries(state.counts).map(([id,n])=>`<span>${id==='skip'?'Bỏ qua':esc(player(id).name)} · ${n}</span>`).join('')}</div>
    <span class="time"></span></section>`
}
function end(){
  const spy=state.winner==='spy'
  return `<section class="paper scene ${spy?'enemy':''}"><small>Ván ${state.round} • Kết thúc</small>
    <h2>${spy?'Nội gián':'Thủy thủ'} thắng!</h2><p>${state.reason}</p>
    <h3>Danh tính nội gián</h3>
    <div class="spies">${state.players.filter(p=>p.spy).map(p=>`<div>${animal(p.skin)}<b>${esc(p.name)}</b></div>`).join('')}</div>
    ${amHost()?btn('reset','Chơi tiếp','play'):'<b>Đang chờ chủ phòng mở ván mới…</b>'}
    ${btn('exit','Rời phòng','exit','plain')}</section>`
}
function timer() {
  if(!state) return
  const t=now()
  if(state.phase==='play') audioScene(state.fogEnd>t?'fog':state.puzzle?'puzzle':'play')
  else if(state.phase==='meeting'&&state.until-t<=10000) audioScene('countdown')
  else audioScene(state.phase)
  const el=$('.time')
  if(el) el.textContent=showTime(state.until-t)+(state.phase==='meeting'?'s':'')
}
function update(next){
  const change=next.phase!==state?.phase
  const old=state
  state=next
  if(state.phase==='lobby') {
    if(!old&&me().skin!==skin)toast('Nhân vật đã có người chọn. Chạm ảnh của bạn để đổi.')
    if(!change&&me().skin!==old.players.find(p=>p.id===next.me)?.skin)rememberAnimal(me().skin)
    if(!change&&$('#modal.animal-picker[open]')&&
      (old.players.length!==next.players.length||next.players.some((p,i)=>p.skin!==old.players[i].skin))) animalPicker()
  }
  const hits=old?.phase==='play'&&!document.hidden?next.strikes:null
  if(hits?.length) {
    sound('slash')
    const hit=hits.find(h=>h.id===state.me)||(change&&hits.find(h=>h.mine))
    if(hit) {
      closeDialog()
      showStrike(player(hit.id).skin,hit.mine)
    }
  }
  if(state.mapId!==old?.mapId) {
    $('#backdrop').style.setProperty('--map-image',`url("${maps[state.mapId].image}")`)
  }
  if(change||state.puzzle) hideRole()
  if(change) {
    clearLoading()
    if(!hits?.length&&['lobby','reveal'].includes(state.phase)) closeStrike()
    if(old?.phase==='play'||(old?.phase==='reveal'&&state.phase!=='play'))leaveDeck()
    closeDialog()
    document.body.className=state.phase
    if(state.phase==='lobby')preloadStage()
    if(state.phase==='reveal')prepareStage(state.mapId)
    controls()
    const cue=state.phase==='end'?((state.winner==='spy')===me().spy?'win':'lose'):
      ['reveal','meeting'].includes(state.phase)?state.phase:null
    if(cue&&hits?.length) setTimeout(()=>{if(state?.phase===next.phase) sound(cue)},720)
    else if(cue) sound(cue)
  }
  if(state.phase==='play') {
    timer()
    return showDeck(state,old,sendAction,now)
  }
  const writing=$('#chat')
  const focus=writing && document.activeElement===writing
  const view=$('.messages')
  const scroll=view && view.scrollHeight-view.scrollTop-view.clientHeight>12?view.scrollTop:null
  const form={lobby,reveal,meeting,tally,end}[state.phase]
  const active=document.activeElement
  const step=active?.dataset.step
  const rangeFocus=active?.id==='killCooldown'
  const dragging=rangeFocus&&active.matches(':active')
  const value=dragging?active.value:null
  app.innerHTML=form()
  if($('#killCooldown')){
    if(value!==null) $('#killCooldown').value=value
    paintCooldown()
    if(rangeFocus) $('#killCooldown').focus({preventScroll:true})
    else if(step) document.querySelector(`.cooldown [data-step="${step}"]`)?.focus({preventScroll:true})
  }
  refreshLoading()
  if($('#chat')&&writing&&!change) {
    $('#chat').replaceWith(writing)
    if(focus) writing.focus({preventScroll:true})
  }
  if($('.messages')) $('.messages').scrollTop=scroll??100000
  timer()
}
function paintCooldown(){
  const slider=$('#killCooldown')
  const seconds=slider.valueAsNumber
  slider.style.setProperty('--progress',100*(seconds-slider.min)/(slider.max-slider.min)+'%')
  slider.setAttribute('aria-valuetext',seconds+' giây')
  $('.cooldown output').value=seconds+' giây'
  for(const button of document.querySelectorAll('.cooldown button')){
    button.disabled=!killSeconds.includes(seconds+Number(button.dataset.step))
  }
}
function saveCooldown(){
  if(state?.phase!=='lobby'||!amHost()||ws?.readyState!==1) return
  send({type:'settings',killCooldown:$('#killCooldown').valueAsNumber})
}
document.addEventListener('click',e=>{
  const button=e.target.closest('.cooldown button')
  if(!button||button.disabled) return
  $('#killCooldown').valueAsNumber+=Number(button.dataset.step)
  paintCooldown()
  saveCooldown()
})
document.addEventListener('change',e=>{
  if(e.target.id==='killCooldown') saveCooldown()
})
document.addEventListener('input',e=>{
  if(e.target.id==='killCooldown') paintCooldown()
  if(e.target.id==='nick') nickname=e.target.value
  if(e.target.id==='code') e.target.value=code=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'')
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  if(e.target.id==='chatForm'&&$('#chat').value.trim()) {
    if(sendAction({type:'chat',message:$('#chat').value})) $('#chat').value=''
  }
})
document.addEventListener('keydown',e=>{
  if(e.isComposing||$('#modal').open||waiting||session) return
  if(!state&&e.key==='Enter'&&e.target.matches('#nick,#code')) enter(joinScreen?'join':'create')
  if(!state&&e.key==='Escape'&&joinScreen) {joinScreen=false;home()}
})
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-act]')
  if(!button||button.disabled) return
  const {act,id}=button.dataset
  if(act!=='mute'&&act!=='kill') sound()
  switch(act) {
    case 'prev':choose(-1);break
    case 'next':choose(1);break
    case 'animals':animalPicker();break
    case 'pick':closeDialog();selectAnimal(Number(id));break
    case 'random':{
      const list=['Sen Bé','Sếp Nhỏ','Đậu Đỏ','Cá Viên','Bánh Bao','Chíp','Gà Rán','Sứa Biển','Xí Muội','Mướp','Khoai Tây','Chanh Dây'].filter(n=>n!==nickname)
      $('#nick').value=nickname=list[Math.floor(Math.random()*list.length)]
      break
    }
    case 'showJoin':joinScreen=true;home();$('#code').focus();break
    case 'back':joinScreen=false;home();break
    case 'create':case 'join':enter(act);break
    case 'practice':choosePracticeRole();break
    case 'practiceRole':closeDialog();enter('practice',id);break
    case 'help':help();break
    case 'close':closeDialog();break
    case 'leave':dialog(`<h2>Rời phòng?</h2><p>${state.phase==='lobby'?'Bạn có thể tham gia lại trước khi tàu khởi hành.':'Bạn sẽ không thể quay lại ván này.'}</p>${btn('exit','Rời phòng','exit','red')}${btn('close','Ở lại','','plain')}`);break
    case 'cancelWaiting':exit(waiting?.act==='join');break
    case 'exit':exit();break
    case 'sound':settings();break
    case 'graphics':setGraphics(id);showQuality();break
    case 'mute':toggleSound();controls();settings();$('#modal [data-act="mute"]').focus();break
    case 'fullscreen':{
      const request=beginLoading(act)
      if(request) (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
        .catch(()=>toast('Thiết bị chưa hỗ trợ toàn màn hình.')).finally(()=>finishLoading(request))
      break
    }
    case 'copyCode':copy(state.code,act);break
    case 'copy':copy(link(),act);break
    case 'kick':case 'vote':case 'reset':case 'bot':sendAction({type:act,id},act,id);break
    case 'map':sendAction({type:'settings',mapId:id},act,id);break
    case 'count':sendAction({type:'settings',taskCount:Number(id)},act,id);break
    case 'start':sendAction({type:act,fill:true});break
    default:if(state?.phase==='play') deckAction(act,button)
  }
})
setInterval(timer,200)
home()
if(session) {
  reconnecting(true)
  connect()
} else loadHome()

(function(){if(parent===window)return;const origin='https://game-shelf-brown.vercel.app';window.addEventListener('message',e=>{if(e.origin!==origin||e.source!==parent||e.data?.type!=='GAME_SHELF_PROFILE'||e.data.version!==1)return;const p=e.data.profile;if(p!==null&&typeof p?.name!=='string')return;window.gameShelfProfile=p;const field=document.getElementById('nick');nickname=p?p.name.slice(0,16):(localStorage.nickname||seatName());if(field){field.value=nickname;field.readOnly=!!p} });parent.postMessage({type:'GAME_SHELF_PROFILE_REQUEST',version:1},origin)})();
