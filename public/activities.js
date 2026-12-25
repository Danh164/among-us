import {icon} from './art.js'
import {toast} from './ui.js'
import {sound} from './audio.js'
import {reefStep,targetAt,turnPipe,pipeFlow} from './tasks.js'

// Each board owns its interaction state until the puzzle dialog is closed.
// Controls use the same delegated clicks as the other station puzzles.
const button=(i,label,face,style='')=>
  `<button data-act="tile" data-i="${i}" aria-label="${label}" class="${style}">${face}</button>`
const svg=(box,body)=>`<svg viewBox="0 0 ${box}" aria-hidden="true">${body}</svg>`
const row=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')

const ship=svg('64 64',`<g stroke="#142e4d" stroke-width="3" stroke-linejoin="round">
  <path d="M32 46V5l16 5-16 5" fill="#ff6751"/><path d="M27 13 6 39h21ZM37 19l19 20H37Z" fill="#fff7ca"/>
  <path d="M4 44h56L48 56H15Z" fill="#fc683a"/><path d="M9 47h46" stroke="#ffdd67"/></g>`)
const rock=svg('64 64',`<ellipse cx="32" cy="49" rx="29" ry="8" fill="#71deef"/>
  <path d="M5 45 13 23l19-13 13 9 14 27-21 5-21-1Z" stroke="#102b49" stroke-width="3" fill="#384773"/>
  <path d="m13 24 19-13 13 9-21 5-14 15Z" fill="#a5c2d5"/><path d="m23 26 16 24-19-2Z" fill="#526d98"/>`)
const star=svg('64 64',`<path fill="#ffce20" stroke="#fffaab" stroke-linejoin="round" stroke-width="4" d="m32 5 8 17 19 3-14 13 4 19-17-9-17 9 4-19L5 25l19-3Z"/><path fill="#fff9ba" d="m32 14-2 18-15-5 12-2Z"/>`)

function reef(board,tiles,progress){
  const path=[]
  const [start,port,s1,s2]=tiles
  const position=()=>path.at(-1)??start
  const collected=()=>Number(path.includes(s1))+Number(path.includes(s2))
  function draw(){
    board.innerHTML=row(20,i=>{
      const active=reefStep(tiles,position(),i)
      let face='',label='Biển',style=active?'reach':''
      if(i===position()){face=ship;label='Thuyền'}
      else if(tiles.includes(i,4)){face=rock;label='Đá ngầm'}
      else if(i===port){face=icon('flag',29);label='Bến đích';style+=' port'}
      else if((i===s1||i===s2)&&!path.includes(i)){face=star;label='Sao'}
      else if(path.includes(i)||i===start)face='<i></i>'
      return button(i,label+' '+(i+1),face,style)
    })
    progress(collected()+Number(position()===port&&collected()===2),3,path)
  }
  draw()
  return {select(i){
    if(!reefStep(tiles,position(),i)) return
    if(path.length===80){path.length=0;draw();return toast('Thuyền quay về điểm xuất phát.')}
    path.push(i)
    if(i===port&&collected()<2)toast('Nhặt đủ hai sao rồi quay về cờ nhé!')
    draw()
  }}
}

function bullseye(board,tiles,progress){
  const shots=[],start=performance.now()
  const time=()=>Math.round(performance.now()-start)
  const target=svg('80 80',`<circle cx="40" cy="40" r="36" fill="#ed4841" stroke="#152849" stroke-width="4"/>
    <circle cx="40" cy="40" r="25" fill="none" stroke="#fff8da" stroke-width="10"/>
    <circle cx="40" cy="40" r="10" fill="#ffde49" stroke="#fff8da" stroke-width="4"/>`)
  board.innerHTML=row(6,i=>button(i,'Phao '+(i+1),target))
  const cells=[...board.children]
  let active
  function update(){
    const next=targetAt(tiles,shots.length/2,time())
    if(active===next)return
    if(active!=null){
      cells[active].classList.remove('marked')
      cells[active].ariaLabel='Phao '+(active+1)
    }
    active=next
    cells[active].classList.add('marked')
    cells[active].ariaLabel='Bia đỏ'
  }
  update()
  progress(0,5,shots)
  return {update,select(i){
    const ms=time()
    if(ms-(shots.at(-1)??-100)<100||i!==targetAt(tiles,shots.length/2,ms))return
    shots.push(i,ms)
    cells[i].classList.remove('marked')
    cells[i].ariaLabel='Phao '+(i+1)
    active=null
    if(shots.length<10)update()
    progress(shots.length/2,5,shots)
  }}
}

function fish(n){
  const color=['#ff832e','#39edc2','#ee6999'][n%3]
  const pattern=n<3?'<path d="m43 15-4 30m16-31-4 32" stroke-width="6" stroke="#fff6d5"/>':
    '<g fill="#fff6d5" stroke="none"><circle cx="44" cy="24" r="5"/><circle cx="56" cy="31" r="5"/><circle cx="41" cy="37" r="3"/></g>'
  return svg('96 60',`<g fill="${color}" stroke="#112542" stroke-width="3" stroke-linejoin="round">
    <path d="M40 17Q42 -3 ${[63,48,74][n%3]} 7L65 20M27 29 5 14l3 16-3 16Z"/>
    <path d="M19 30C36 0 77 4 92 30 77 56 36 60 19 30Z"/>
    ${pattern}<path d="M28 30Q48 52 82 36Q59 60 28 30" fill="#173966" opacity=".23" stroke="none"/>
    <circle cx="75" cy="26" r="8" fill="white"/><circle cx="77" cy="26" r="4" fill="#112542"/>
    <path d="${['M59 38l-8 15 15-9Z','M59 38q-8 22 9 5Z','M59 38l1 15 4-6 5 3-1-9Z'][n%3]}"/>
    </g>`)
}
const fishName=n=>['Cá cam','Cá xanh','Cá hồng'][n%3]+(n<3?' sọc':' đốm')
function shoal(board,tiles,progress){
  const picks=[]
  function draw(){
    const group=tiles[picks.length]
    if(group)board.innerHTML=`<div class="sample">Mẫu ${fish(group[6])}<span class="sr">${fishName(group[6])}</span></div>`+
      row(6,i=>button(i,fishName(group[i]),fish(group[i])))
    progress(picks.length,tiles.length,picks)
  }
  draw()
  return {select(i){
    const group=tiles[picks.length]
    if(group[i]!==group[6])return toast('Nhìn kỹ màu và hoa văn của cá nhé!')
    picks.push(i)
    draw()
  }}
}

function radio(board,tiles,progress){
  const settings=[1,1]
  const wave=([frequency,amplitude])=>Array.from({length:241},(_,i)=>
    i+','+(48-8*amplitude*Math.sin(i*frequency*Math.PI/120)).toFixed(1)).join(' ')
  board.innerHTML=svg('240 96',`<polyline points="${wave(tiles)}"/><polyline/>`)+
    ['Tần số','Biên độ'].map((name,i)=>`<label><span>${name}</span><input aria-label="${name}" type="range" min="1" max="5" value="1"><output>1</output></label>`).join('')
  const inputs=board.querySelectorAll('input')
  const signal=board.querySelector('polyline:last-child')
  function tune(){
    signal.setAttribute('points',wave(settings))
    let count=0
    inputs.forEach((input,i)=>{
      const match=settings[i]===tiles[i]
      input.nextElementSibling.textContent=match?'✓':settings[i]
      input.parentElement.classList.toggle('tuned',match)
      if(match)count++
    })
    progress(count,2,settings)
  }
  inputs.forEach((input,i)=>input.oninput=()=>{
    settings[i]=input.valueAsNumber
    if(settings[i]===tiles[i])sound()
    tune()
  })
  tune()
}

function pipe(mask){
  const d=({3:'M30 0V12Q30 30 48 30H60',6:'M60 30H48Q30 30 30 48V60',
    12:'M30 60V48Q30 30 12 30H0',9:'M0 30H12Q30 30 30 12V0',5:'M30 0V60',10:'M0 30H60'})[mask]
  return svg('60 60',`<g fill="none"><path d="${d}" stroke="#101e35" stroke-width="30"/>
    <path d="${d}" stroke="#b4c3ce" stroke-width="24"/><path d="${d}" stroke="#557088" stroke-width="17"/>
    <path d="${d}" stroke="currentColor" stroke-width="12"/><path d="${d}" stroke="#fff" opacity=".4" stroke-width="3"/></g>`)
}
function pipes(board,tiles,progress){
  const turns=Array(9).fill(0)
  function draw(){
    const {wet,done}=pipeFlow(tiles,turns)
    board.innerHTML=row(9,i=>{
      const mask=turnPipe(tiles[i],turns[i])
      const ends=['trên','phải','dưới','trái'].filter((_,j)=>mask&(1<<j))
      return button(i,'Ống '+(i+1)+', '+ends.join(' và '),pipe(mask),wet.includes(i)?'wet':'')
    })
    board.classList.toggle('flowing',done)
    progress(done?2:wet.length?1:0,2,turns)
  }
  draw()
  return {select(i){turns[i]=(turns[i]+1)%4;draw()}}
}

function scrub(board,tiles,progress){
  const cleaned=[]
  const stain=svg('50 50',`<path fill="#361f24" d="M3 26Q4 17 12 13T29 9Q44 10 40 20 51 31 39 36T23 40Q5 46 9 34Z"/>
    <g fill="#995027"><ellipse cx="23" cy="24" rx="12" ry="9"/><circle cx="33" cy="30" r="5"/><circle cx="35" cy="5" r="3"/><circle cx="5" cy="13" r="3"/></g>
    <path d="M16 24Q18 16 27 18" stroke="#e39447" stroke-width="3" fill="none" stroke-linecap="round"/>`)
  board.innerHTML=`<div class="pan">${icon('paw',80)}${row(16,i=>tiles.includes(i)?button(i,'Vết cháy '+(i+1),stain):'<span></span>')}</div>`
  const pan=board.firstElementChild
  function clean(i){
    if(!tiles.includes(i)||cleaned.includes(i))return
    const spot=pan.querySelector('[data-i="'+i+'"]')
    spot.disabled=true
    spot.innerHTML=star
    cleaned.push(i)
    progress(cleaned.length,tiles.length,cleaned)
  }
  function wipe(e){
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-i]')
    if(target&&pan.contains(target)&&!target.disabled){
      sound()
      clean(Number(target.dataset.i))
    }
  }
  pan.onpointerdown=e=>{
    pan.setPointerCapture(e.pointerId)
    wipe(e)
  }
  pan.onpointermove=e=>{if(pan.hasPointerCapture(e.pointerId))wipe(e)}
  progress(0,tiles.length,cleaned)
  return {select:clean}
}

function safe(board,tiles,progress){
  const digits=[5,5,5]
  function draw(){
    const control=(i,up)=>button(i+(up?0:3),(up?'Tăng':'Giảm')+' chốt '+(i+1),icon('right'),up?'up':'down')
    board.innerHTML=row(3,i=>{
      const d=tiles[i]-digits[i]
      return `<div class="lock ${d?'':'open'}">${control(i,true)}
        <strong>${digits[i]}</strong><span>${!d?icon('check',18):d>0?'↑ Tăng':'↓ Giảm'}</span>
        ${control(i,false)}</div>`
    })
    for(const b of board.querySelectorAll('.open button'))b.disabled=true
    progress(digits.filter((n,i)=>tiles[i]===n).length,3,digits)
  }
  draw()
  return {select(i){
    const j=i%3
    digits[j]=(digits[j]+(i<3?1:9))%10
    draw()
  }}
}

function chains(board,tiles,progress){
  const order=tiles.map((_,i)=>i)
  let selected=null
  function draw(){
    const link=(j,i)=>{
      const x=10+tiles[j]*20,u=10+i*20
      return `<path class="${x===u?'straight':''}" d="M${x} 0L${u} 50"/>`
    }
    board.innerHTML=row(5,i=>`<b>${i+1}</b>`)+
      `<svg viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true">${order.map(link).join('')}</svg>`+
      row(5,i=>button(i,'Mỏ neo '+(tiles[order[i]]+1),icon('anchor',28)+'<small>'+(tiles[order[i]]+1)+'</small>',
        i===selected?'picked':tiles[order[i]]===i?'straight':''))
    progress(order.filter((j,i)=>tiles[j]===i).length,5,order)
  }
  draw()
  return {select(i){
    if(selected==null)selected=i
    else{
      const other=order[selected]
      order[selected]=order[i]
      order[i]=other
      selected=null
    }
    draw()
  }}
}

export const activities={reef,bullseye,shoal,radio,pipes,scrub,safe,chains}
