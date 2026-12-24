import {cat,icon} from './art.js'
import {$,btn,circle,esc,toast,sound,showTime} from './ui.js'
import {stations,center,nearest,dist,clamp,KILL,REACH,REPORT,SIGHT,FOG} from './rules.js'

let s, self, send, now, raf, world, shade, controls, pos, destination, puzzle, near, body, target
let zoom=1, tx=0, ty=0, lastTime=0, lastMove=0, selection=null
const actors=new Map()
const keys=new Set()
const byId=id=>s.players.find(q=>q.id===id)
const coords=p=>'left:'+p.x+'px;top:'+p.y+'px;'
const canMove=()=>s&&!s.puzzle&&!$('#modal').open
const navKeys=['a','w','s','d','arrowdown','arrowup','arrowright','arrowleft']
function move() {
  if(!s) return
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b))
  const x=pressed('d','arrowright')-pressed('a','arrowleft')
  const y=pressed('s','arrowdown')-pressed('w','arrowup')
  send({type:'move',x,y})
  lastMove=performance.now()
  destination=selection=null
}
function stop() {
  if(keys.size||destination) {
    keys.clear()
    move()
  }
}
window.addEventListener('blur',stop)
window.addEventListener('keydown',e=>{
  if(!s || $('#modal').open || e.metaKey || e.altKey || e.ctrlKey) return
  const key=e.key.toLowerCase()
  if(key==='escape'&&s.puzzle) return send({type:'cancel'})
  if(!canMove()) return
  if(navKeys.includes(key)) {
    e.preventDefault()
    if(!keys.has(key)) {keys.add(key);move()}
  } else if(!e.repeat) {
    const act={q:'kill',e:'use',r:'report',f:'fog'}[key]
    if(act) deckAction(act)
  }
})
window.addEventListener('keyup',e=>{if(keys.delete(e.key.toLowerCase())) move()})
function go(p,i=null) {
  keys.clear()
  destination={x:p.x,y:p.y}
  selection=i
  send({type:'move',to:true,...destination})
  const mark=$('#destination')
  mark.style.cssText=coords(destination)
  mark.hidden=false
}
function clickWorld(e) {
  if(!canMove()) return
  const marker=e.target.closest('[data-station]')
  if(marker) {
    const i=Number(marker.dataset.station)
    if(dist(pos,stations[i])<REACH-3) return send({type:'task',i})
    go(stations[i],i)
    return
  }
  if(e.target.closest('.bell-mark')) return go(center)
  const point={x:clamp((e.clientX-tx)/zoom,174,1492),y:clamp((e.clientY-ty)/zoom,302,590)}
  go(point)
}
function setup(){
  $('#app').innerHTML=`<div id="sea">
    <div id="world"><div id="markers"></div><div id="evidence"></div><i id="destination" hidden></i></div>
    <div id="shade"></div>
    <section id="objectives"></section><div id="mist"></div>
    <div id="actions">
      ${btn('report','Báo dấu vết','flag','red','hidden')}
      ${btn('use','','bell','gold','hidden')}
      ${btn('fog','','fog','blue','hidden')}
      ${btn('kill','','sword','red','hidden')}
    </div>
    <div id="walk-tip">Chạm để di chuyển <span> · WASD hoặc phím mũi tên</span></div>
    <div id="puzzle" hidden></div>
  </div>`
  world=$('#world')
  shade=$('#shade')
  controls=Object.fromEntries([...document.querySelectorAll('#actions button')].map(b=>[b.dataset.act,b]))
  world.addEventListener('click',clickWorld)
  near=target=body=null
  pos=null
  lastTime=0
  raf=requestAnimationFrame(loop)
}
export function showDeck(next,old,dispatch,clock) {
  const start=!s
  s=next
  send=dispatch
  now=clock
  self=byId(s.me)
  if(start) setup()
  if(!start&&old.players.find(q=>q.id===s.me)?.alive&&!self.alive) {
    toast('Bạn đã thành mèo ma. Hãy làm nốt nhiệm vụ!')
    stop()
  }
  if(!start&&old.done?.length<s.done?.length) {toast('Hoàn thành nhiệm vụ!');sound(1)}
  const role=self.alive?(self.spy?'Nội gián':'Thủy thủ'):'Mèo ma'
  const progress=s.progress
  $('#objectives').innerHTML=`<div class="role ${self.spy?'spy':''}">${icon('paw',18)}${role}<small>${progress.done} / ${progress.total}</small></div>
    <div class="meter"><div style="width:${progress.done*100/Math.max(1,progress.total)}%"></div></div>
    ${self.spy?`<p>${self.alive?'Hạ thủy thủ khi không ai thấy.':'Theo dõi diễn biến trên tàu.'}</p>
      ${s.players.filter(q=>q.id!==s.me&&q.spy).map(q=>`<p>Đồng đội · ${esc(q.name)}</p>`).join('')}`:
    s.assigned.map(i=>`<button data-act="locate" data-i="${i}" title="Đi tới trạm" ${s.done.includes(i)?'disabled':''}>${icon(s.done.includes(i)?'check':stations[i].icon,17)}${stations[i].name}${s.done.includes(i)?'':icon('right',14)}</button>`).join('')}`
  if(!self.spy && s.done.length===0) $('#walk-tip').textContent='Chạm tên nhiệm vụ để đi tới trạm'
  $('#markers').innerHTML=(s.assigned||[]).filter(i=>!s.done.includes(i)).map(i=>`
    <button class="marker" data-station="${i}" aria-label="${stations[i].name}" style="${coords({...stations[i],y:stations[i].y+(i<3?-35:32)})}">!</button>`).join('')+
    (self.alive&&s.bell?`<button style="${coords(center)}" class="bell-mark" title="Đi tới chuông" aria-label="Đi tới chuông">${icon('bell',24)}</button>`:'')
  if(!s.puzzle) {
    puzzle=null
    $('#puzzle').hidden=true
    $('#puzzle').innerHTML=''
  } else if(puzzle?.since!==s.puzzle.since) {
    stop()
    puzzle={...s.puzzle,answer:[],flips:[],busy:false}
    if(stations[puzzle.i].puzzle==='dial') puzzle.answer=[0,0,0,0]
    drawPuzzle()
  }
}
export function leaveDeck() {
  cancelAnimationFrame(raf)
  actors.clear()
  keys.clear()
  s=world=pos=puzzle=destination=selection=null
}
function updateActors(dt) {
  const seen=new Set()
  for(const p of s.frame.positions) {
    const q=byId(p.id)
    if(!q) continue
    seen.add(p.id)
    let a=actors.get(p.id)
    const isMe=p.id===s.me
    if(!a) {
      const el=document.createElement('div')
      el.className='actor'+(isMe?' local':'')+(q.spy?' bad':'')
      el.innerHTML=`<i></i><div class="sprite">${cat(q.skin)}</div><strong>${esc(q.name)}${isMe?' • Bạn':''}</strong>`
      world.append(el)
      a={...p,el}
      actors.set(p.id,a)
    }
    a.el.classList.toggle('ghost',q.alive===false)
    const dx=p.x-a.x
    const moving=dist(p,a)>2
    if(Math.abs(dx)>1) a.el.classList.toggle('flipped',dx<0)
    a.el.classList.toggle('running',moving)
    a.x+=dx*dt
    a.y+=(p.y-a.y)*dt
    a.el.style.transform='translate3d('+a.x+'px,'+a.y+'px,0)'
    a.el.style.zIndex=Math.round(a.y)
    if(isMe) pos=a
  }
  for(const [id,a] of actors) {
    if(!seen.has(id)) {a.el.remove();actors.delete(id)}
  }
  const evidence=$('#evidence')
  const bodies=s.frame.bodies.map(p=>p.id).join(',')
  if(evidence.dataset.ids!==bodies) {
    evidence.dataset.ids=bodies
    evidence.innerHTML=s.frame.bodies.map(p=>`<div class="trace" style="${coords(p)}">${cat(byId(p.id).skin)}${icon('flag',30)}</div>`).join('')
  }
}
function camera(fog){
  const w=world.parentNode.clientWidth, h=world.parentNode.clientHeight
  zoom=Math.max(w/1672,h/941,Math.min(w/1000,h/659))
  tx=clamp(w/2-pos.x*zoom,w-1672*zoom,0)
  ty=clamp(h*.52-pos.y*zoom,h-941*zoom,0)
  world.style.transform='translate3d('+tx+'px,'+ty+'px,0) scale('+zoom+')'
  const x=tx+pos.x*zoom,y=ty+(pos.y-21)*zoom
  const radius=zoom*(fog?FOG:SIGHT)
  shade.style.background=self.alive?
    `radial-gradient(circle ${radius}px at ${x}px ${y}px, transparent 58%, ${fog?'#62849b88 88%, #46647af7 117%':'#12203a12 93%, #102b5055 135%'})`:'none'
}
function actionButton(act,show,label,disabled=false){
  const b=controls[act]
  b.hidden=!show
  if(!show) return
  b.disabled=disabled
  if(label&&b.dataset.label!==label) {
    b.dataset.label=label
    b.innerHTML=icon(({use:near?'paw':'bell',kill:'sword',fog:'fog'})[act],22)+esc(label)
  }
}
function actions(t) {
  const alive=self.alive
  const view=s.frame
  const current=view.positions.find(p=>p.id===s.me)||pos
  near=s.assigned?.find(i=>!s.done.includes(i)&&dist(current,stations[i])<=REACH)
  if(near!==undefined) near=stations[near]
  target=self.spy&&alive?nearest(current,view.positions.filter(p=>!byId(p.id)?.spy),KILL):null
  body=nearest(current,view.bodies,REPORT)
  const bell=alive&&s.bell&&dist(current,center)<=REACH
  const bellTime=showTime(s.bellReady-t)
  actionButton('report',alive&&body)
  actionButton('use',!body&&(near||bell)||!alive&&near,near?near.name:bellTime?'Chuông · '+bellTime+'s':'Gọi họp',!near&&bellTime>0)
  const fogTime=showTime(s.fogReady-t),killTime=showTime(s.ready-t)
  if(self.spy) for(const actor of actors.values()) {
    actor.el.classList.toggle('target',!killTime&&target?.id===actor.id)
  }
  actionButton('fog',alive&&self.spy,fogTime?'Sương · '+fogTime+'s':'Sương mù',fogTime>0)
  actionButton('kill',alive&&self.spy,killTime?'Ra tay · '+killTime+'s':'Ra tay',!target||killTime>0)
  const mist=$('#mist')
  const text=t<s.fogEnd?'Sương mù · '+showTime(s.fogEnd-t)+'s':''
  if(mist.textContent!==text) mist.textContent=text
  if(destination) {
    if(selection!==null&&dist(current,destination)<REACH-10) {
      send({type:'task',i:selection})
      selection=null
    }
    if(dist(pos,destination)<8) destination=null
  }
  $('#destination').hidden=!destination
}
function loop(time) {
  if(!s) return
  raf=requestAnimationFrame(loop)
  if(!canMove()) stop()
  if(keys.size&&time-lastMove>210) move()
  updateActors(1-Math.exp(-(time-lastTime)/44))
  lastTime=time
  if(!pos) return
  const t=now()
  camera(self.alive&&!self.spy&&s.fogEnd>t)
  actions(t)
}
export function deckAction(act,b) {
  if(!s) return
  if(act==='cancel') return send({type:'cancel'})
  if(act==='tile') return selectTile(Number(b.dataset.i))
  if(!canMove()) return
  if(act==='locate') {
    const i=Number(b.dataset.i)
    go(stations[i],i)
  }
  if(act==='use') {
    if(near) send({type:'task',i:stations.indexOf(near)})
    else send({type:'bell'})
  }
  if(act==='report'||act==='fog') send({type:act})
  if(act==='kill'&&target) send({type:act,id:target.id})
}
function drawPuzzle() {
  const {i,tiles,answer,flips}=puzzle
  const station=stations[i], kind=station.puzzle
  const instruction={route:'Chạm các số từ 1 đến 6 theo thứ tự.',dial:'Xoay cả bốn mũi tên hướng lên trên.',pairs:'Lật thẻ để tìm bốn cặp giống nhau.'}[kind]
  const symbols=i===3?['fish','paw','coin','box']:['anchor','map','sword','target']
  const cards=tiles.map((val,k)=>{
    const done=kind==='dial'?answer[k]+val===4:answer.includes(k)
    const face=kind==='route'?val:kind==='pairs'?
      icon(done||flips.includes(k)?symbols[val]:'help',32):
      `<span style="transform:rotate(${(val+answer[k]-1)*90}deg)">${icon('arrow',36)}</span>`
    return `<button class="btn ${done?'aqua':kind==='pairs'&&!flips.includes(k)?'blue':'gold'}" data-act="tile" data-i="${k}" ${done?'disabled':''}>${face}</button>`
  }).join('')
  $('#puzzle').hidden=false
  $('#puzzle').innerHTML=`<section class="paper">${circle('cancel','Dừng nhiệm vụ','close','red')}
    <h2>${icon(station.icon,26)}${station.name}</h2><p>${instruction}</p>
    <div class="tiles ${kind}">${cards}</div></section>`
}
function selectTile(i) {
  if(!puzzle||puzzle.busy) return
  const {tiles,flips,answer}=puzzle
  const kind=stations[puzzle.i].puzzle
  if(kind==='dial') answer[i]++
  if(kind==='route') {
    if(tiles[i]!==answer.length+1) return toast('Tiếp theo là số '+(answer.length+1)+'.')
    answer.push(i)
  }
  if(kind==='pairs'&&!flips.includes(i)) {
    flips.push(i)
    if(flips.length===2) {
      if(tiles[flips[0]]===tiles[flips[1]]) {
        answer.push(...flips)
        flips.length=0
      } else {
        puzzle.busy=true
        const current=puzzle
        setTimeout(()=>{
          if(puzzle===current) {
            flips.length=0
            puzzle.busy=false
            drawPuzzle()
          }
        },650)
      }
    }
  }
  drawPuzzle()
  if(kind==='dial'?tiles.every((n,j)=>n+answer[j]===4):tiles.length===answer.length) {
    puzzle.busy=true
    const current=puzzle
    setTimeout(()=>{if(current===puzzle) send({type:'solve',answer})},Math.max(250,500+current.since-now()))
  }
}
