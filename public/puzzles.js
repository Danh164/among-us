import {icon} from './art.js'
import {$,circle,toast} from './ui.js'
import {isLoading} from './loading.js'
import {sound} from './audio.js'
import {instructions,heatPosition} from './tasks.js'
import {activities} from './activities.js'

const symbols=['fish','anchor','coin','paw']
const tile=(i,face,style='gold',done=false,label='')=>
  `<button data-act="tile" data-i="${i}" class="btn ${style}" ${done?'disabled':''} ${label?'aria-label="'+label+'"':''}>${face}</button>`

export class Puzzle {
  constructor(data,station,send) {
    this.data=data
    this.kind=station.puzzle
    this.station=station
    this.send=send
    this.start()
  }
  start() {
    this.submitted=this.busy=false
    this.started=performance.now()
    this.answer=this.kind==='dial'?[0,0,0,0]:[]
    this.flips=[]
    this.draw()
    if(this.kind==='signal') this.playSequence()
  }
  destroy() {
    clearTimeout(this.timer)
    $('#puzzle').hidden=true
    $('#puzzle').replaceChildren()
  }
  draw(){
    const {station,kind}=this
    const root=$('#puzzle')
    if(root.hidden) {
      root.innerHTML=`<section class="paper challenge" role="dialog" aria-label="${station.name}">
        ${circle('cancel','Dừng nhiệm vụ','close','red')}
        <small>${station.place}</small>
        <h2>${icon(station.icon,26)}${station.name}</h2>
        <p>${instructions[kind]}</p><div class="game-board"></div>
        <div class="challenge-foot" aria-live="polite"></div></section>`
      root.hidden=false
    }
    const board=$('.game-board')
    board.className='game-board tiles '+kind
    const {tiles}=this.data, a=this.answer
    if(activities[kind]){
      this.activity=activities[kind](board,tiles,(count,total,answer)=>{
        if(this.busy)return
        if(count===total)this.answer=[...answer]
        this.progress(count,total)
      })
      return
    }
    let html='',progress='',count=a.length,total=tiles.length
    if(kind==='route'||kind==='dial'||kind==='pairs'){
      html=tiles.map((val,k)=>{
        const done=kind==='dial'?a[k]+val===4:a.includes(k)
        const hidden=kind==='pairs'&&!done&&!this.flips.includes(k)
        const face=kind==='route'?val:kind==='pairs'?icon(hidden?'help':symbols[val],31):
          `<span style="transform:rotate(${(val+a[k]-1)*90}deg)">${icon('arrow',34)}</span>`
        return tile(k,face,done?'aqua':hidden?'blue':'gold',done,kind==='route'?'':'Ô '+(k+1))
      }).join('')
      if(kind==='dial') count=a.filter((n,i)=>n+tiles[i]===4).length
      if(kind==='pairs') {count/=2;total/=2}
    }
    if(kind==='sum'){
      const value=a.reduce((v,i)=>v+tiles[i],0)
      total=3
      html=`<div class="sum-count">${icon('coin')} ${value} / ${tiles[6]}</div>`+
        tiles.slice(0,6).map((n,i)=>tile(i,n,a.includes(i)?'aqua':'gold')).join('')
    }
    if(kind==='signal'){
      html=symbols.map((v,i)=>tile(i,icon(v,35),'tone t'+i,this.busy,'Đèn '+(i+1))).join('')+
        tile(-1,'Xem lại','plain replay',this.busy)
      if(this.busy) progress='Quan sát đèn báo…'
    }
    if(kind==='pump'){
      html=`<div class="chain"><div style="height:${100-90*count/total}%">${icon('anchor',35)}</div></div>`+
        [0,1].map(i=>tile(i,i?'Phải':'Trái',tiles[count]===i?'gold':'navy')).join('')
    }
    if(kind==='heat'){
      const t=tiles[count]??50
      html=`<div class="gauge"><i style="left:${t-13}%"></i><b></b></div>`+tile(0,'Chốt lửa','gold',count===total)
    }
    if(kind==='rope'){
      const plug=(left,index)=>{
        const v=left?index:tiles[index]
        const fixed=a[v]!=null
        const active=this.plug?.index===index&&this.plug.left===left
        return tile(index+(left?0:4),icon(symbols[v],24),'tone t'+v+(active?' lit':''),fixed,(left?'Trái ':'Phải ')+(index+1))
      }
      count=a.filter(n=>n!=null).length
      html=`<svg class="cables" viewBox="0 0 100 100" preserveAspectRatio="none">${a.map((k,j)=>k==null?'':`<path class="t${j}" d="M0 ${12.5+j*25} C45 ${12.5+j*25} 55 ${12.5+k*25} 100 ${12.5+k*25}"/>`).join('')}</svg>`+
        tiles.map((_,i)=>plug(true,i)+plug(false,i)).join('')
    }
    board.innerHTML=html
    if(kind==='heat') this.needle=board.querySelector('.gauge b')
    this.progress(count,total,progress)
  }
  progress(count,total,progress){
    $('.challenge-foot').innerHTML=progress||`<span class="pips">${Array.from({length:total},(_,i)=>`<i class="${i<count?'lit':''}"></i>`).join('')}</span>${count} / ${total}`
    if(count===total) this.finish()
  }
  update(){
    // A successful submission closes the puzzle with the same server update.
    if(this.submitted&&!isLoading('solve')) {
      this.destroy()
      this.start()
    }
    if(this.needle) this.needle.style.left=heatPosition(performance.now()-this.started)+'%'
    if(!this.busy) this.activity?.update?.()
  }
  finish(){
    this.busy=true
    $('.game-board').inert=true
    const foot=$('.challenge-foot')
    foot.textContent='Đang kiểm tra…'
    foot.setAttribute('aria-busy','true')
    this.timer=setTimeout(()=>{
      this.submitted=true
      this.send({type:'solve',answer:this.answer})
    },Math.max(240,510+this.started-performance.now()))
  }
  playSequence(){
    this.busy=true
    this.answer=[]
    this.draw()
    const chips=$$('.signal .tone')
    const next=i=>{
      if(i===this.data.tiles.length) {
        this.busy=false
        this.draw()
        return
      }
      const chip=chips[this.data.tiles[i]]
      chip.classList.add('lit')
      sound()
      this.timer=setTimeout(()=>{
        chip.classList.remove('lit')
        this.timer=setTimeout(()=>next(i+1),180)
      },450)
    }
    this.timer=setTimeout(()=>next(0),600)
  }
  select(i){
    if(this.busy) return
    if(this.activity) return this.activity.select(i)
    const {kind,flips,answer:a}=this
    const {tiles}=this.data
    if(kind==='dial') a[i]++
    if(kind==='route') {
      if(tiles[i]!==a.length+1) return toast('Tiếp theo là số '+(a.length+1)+'.')
      a.push(i)
    }
    if(kind==='pairs'&&!flips.includes(i)) {
      flips.push(i)
      if(flips.length===2) {
        if(tiles[flips[0]]===tiles[flips[1]]) {
          a.push(...flips)
          flips.length=0
        } else {
          this.busy=true
          this.timer=setTimeout(()=>{flips.length=0;this.busy=false;this.draw()},650)
        }
      }
    }
    if(kind==='signal'||kind==='pump'){
      if(i===-1) return this.playSequence()
      if(tiles[a.length]!==i) {
        if(kind==='signal') {toast('Sai thứ tự, xem lại đèn nhé!');return this.playSequence()}
        a.pop()
        toast('Trượt tay! Neo tụt một nấc.')
      } else a.push(i)
    }
    if(kind==='rope') {
      const p={left:i<4,index:i%4}
      if(!this.plug||this.plug.left===p.left) this.plug=p
      else {
        const [l,r]=p.left?[p,this.plug]:[this.plug,p]
        if(l.index===tiles[r.index]) a[l.index]=r.index
        else toast('Hai đầu dây chưa khớp.')
        this.plug=null
      }
    }
    if(kind==='sum'){
      if(a.includes(i)) a.splice(a.indexOf(i),1)
      else a.push(i)
      if(a.length===3&&a.reduce((n,k)=>n+tiles[k],0)!==tiles[6]) {
        a.pop()
        toast('Tổng chưa đúng. Chọn lại đồng khác nhé!')
      }
    }
    if(kind==='heat'){
      const elapsed=Math.round(performance.now()-this.started)
      if(elapsed-(a.at(-1)??-1000)<180) return
      if(Math.abs(heatPosition(elapsed)-tiles[a.length])>13) return toast('Hãy chờ kim vào vùng xanh!')
      a.push(elapsed)
    }
    this.draw()
  }
}
function $$(selector) {return document.querySelectorAll(selector)}
