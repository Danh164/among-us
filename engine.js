import { randomInt, randomUUID } from 'node:crypto'
import { maps, killSeconds, canPass, passageDelay, MAX, MIN, TASKS, REACH, KILL, REPORT, SIGHT, FOG, LIGHT_TIME, REVEAL_TIME, SPEED, nearest,
  dist, nearPlace, route, advance, remaining, movement, step, snap, travelDistance, clearLine, killTarget } from './public/rules.js'
import {taskAt,turnPipe,validSolution} from './public/tasks.js'
import {animals,skins,species} from './public/animals.js'

const pick = a => a[randomInt(a.length)]
function shuffle(values) {
  const a = [...values]
  for(let i=a.length-1; i>0; i--) {
    const j = randomInt(i+1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const clean = (s,max) => typeof s === 'string' ? Array.from(s.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu,'').trim().replace(/\s+/g,' ')).slice(0,max).join('') : ''
const botNames = ['Cá Khô','Mít','Bông','Mực','Sữa','Đậu','Mắm','Bắp','Xíu','Bơ','Bánh Bao','Gạo']
const roster = p => ({id:p.id, name:p.name, skin:p.skin, bot:p.bot, online:p.online})
const position = p => ({id:p.id, x:Math.round(p.x), y:Math.round(p.y)})
const fail = message => { throw new Error(message) }
const active = p => p.alive && !p.left
const defaultCooldown = 21
const botKillRange = 82
function challenge(kind) {
  switch(kind) {
    case 'pairs': return shuffle([0,0,1,1,2,2,3,3])
    case 'route': return shuffle([1,2,3,4,5,6])
    case 'dial': return Array.from({length:4},()=>randomInt(1,4))
    case 'signal': return Array.from({length:5},()=>randomInt(4))
    case 'rope': return shuffle([0,1,2,3])
    case 'sum': {
      const coins=shuffle([2,3,4,5,6,7,8,9,10,12,15]).slice(0,6)
      return [...coins, shuffle(coins).slice(0,3).reduce((a,b)=>a+b)]
    }
    case 'heat':return [randomInt(24,43),randomInt(61,81),randomInt(31,56)]
    case 'pump':return Array.from({length:10},()=>randomInt(2))
    case 'reef': {
      // Reserve a clear course through both stars before scattering rocks.
      const path=pick([[15,10,11,12,7,2,3,4],[15,16,17,12,13,8,9,4],
        [15,10,5,6,7,8,3,4],[15,16,11,6,7,12,13,14,9,4],[15,10,11,6,1,2,7,8,9,4]])
      const rocks=shuffle(Array.from({length:20},(_,i)=>i).filter(i=>!path.includes(i))).slice(0,6)
      const flipX=randomInt(2),flipY=randomInt(2)
      return [15,4,path[randomInt(1,4)],path.at(-randomInt(2,5)),...rocks].map(i=>
        (flipY?3-Math.floor(i/5):Math.floor(i/5))*5+(flipX?4-i%5:i%5))
    }
    case 'bullseye':return shuffle([0,1,2,3,4,5])
    case 'shoal':return shuffle([0,1,2,3,4,5]).slice(0,3).map(fish=>[...shuffle([0,1,2,3,4,5]),fish])
    case 'radio':return [randomInt(2,6),randomInt(2,6)]
    case 'pipes': {
      // Scramble a solved course. Zeroes are spare pipe fittings.
      const layout=pick([[6,10,12,9,0,3,0,0,0],[0,0,0,12,0,6,3,10,9],
        [6,12,0,9,3,10,0,0,0],[0,6,12,10,9,3,0,0,0],[6,12,0,9,5,6,0,3,9]])
      return layout.map((mask,i)=>{
        if(i===3) return mask===10?5:pick([3,6])
        return turnPipe(mask||pick([3,5]),randomInt(1,mask===10||mask===5?2:4))
      })
    }
    case 'scrub':return shuffle([1,2,4,5,6,7,8,9,10,11,13,14]).slice(0,9)
    case 'safe':return Array.from({length:3},()=>pick([0,1,2,3,4,6,7,8,9]))
    case 'chains': {
      // One shuffle cycle leaves all five anchors out of place.
      const anchors=[0,1,2,3,4]
      for(let i=anchors.length-1;i>0;i--){
        const j=randomInt(i)
        ;[anchors[i],anchors[j]]=[anchors[j],anchors[i]]
      }
      return anchors
    }
  }
}

export class Room {
  constructor(code) {
    this.code = code
    this.mapId = 'harbor'
    this.randomMap = false
    this.killCooldown = defaultCooldown
    this.taskCount = TASKS
    this.players = []
    this.phase = 'lobby'
    this.messages = []
    this.strikes = []
    this.host = null
    this.round = 0
    this.until = 0
    this.dirty = true
  }

  get map() { return maps[this.mapId] }
  close(p,q,range) {return dist(p,q)<=range && clearLine(p,q,this.map)}
  uniqueName(name,except) {
    const taken=s=>this.players.some(p=>p!==except&&p.name.toLowerCase()===s.toLowerCase())
    if(!taken(name)) return name
    const base=Array.from(name).slice(0,13).join('')
    let i=2
    while(taken(base+' '+i)) i++
    return base+' '+i
  }
  join(data, bot=false) {
    if (this.phase !== 'lobby') fail('Tàu đã khởi hành. Hãy chờ ván tiếp theo.')
    if (this.players.length >= MAX) fail('Phòng đã đủ 10 người.')
    const requested=clean(data.name,16)
    if (!requested) fail('Nhập tên của bạn nhé!')
    const available=skins.filter(i=>!this.players.some(p=>p.skin===i))
    // Give bots different silhouettes, independent of the number of cat coats.
    const unused=species.filter(i=>!this.players.some(p=>animals[p.skin].kind===animals[i].kind))
    const skin=available.includes(data.skin)?data.skin:pick(unused.length?unused:available)
    const autoName=skins.includes(data.skin)&&animals[data.skin].name===requested
    const name=this.uniqueName(autoName?animals[skin].name:requested)
    const p = {id:randomUUID().slice(0,8), token:randomUUID(), name, autoName, skin, bot, online:true, left:false, lastText:0}
    if(!bot){
      this.practiceRole=!this.players.length&&data.type==='create'&&data.practice===true&&
        ['spy','crew'].includes(data.practiceRole)?data.practiceRole:null
    }
    this.players.push(p)
    if (!this.host) this.host = p.id
    this.dirty = true
    return p
  }
  addBot() {
    this.join({name:pick(botNames.filter(n=>!this.players.some(p=>p.name===n)))}, true)
  }
  remove(p, now) {
    p.online = false
    p.left = true
    p.alive = false
    p.motion = null
    if (this.phase==='lobby') this.players=this.players.filter(q=>q!==p)
    if (p.id===this.host) this.transferHost()
    this.checkWin(now)
    this.dirty = true
  }
  transferHost() {
    this.host = (this.players.find(p=>!p.bot&&p.online) || this.players.find(p=>!p.bot&&!p.left))?.id
  }
  disconnect(p,now) {
    p.online=false
    p.offlineSince=now
    p.motion=null
    p.lightUntil=0
    this.dirty=true
  }
  say(p, message) {
    this.messages.push({id:p.id, name:p.name, skin:p.skin, message})
    if (this.messages.length>60) this.messages.shift()
    this.dirty = true
  }
  reset() {
    this.players = this.players.filter(p=>!p.left)
    this.phase = 'lobby'
    this.until = 0
    this.messages = []
    this.dirty = true
  }
  start(now) {
    if (this.players.length<MIN) fail('Cần ít nhất 4 người để ra khơi.')
    if (this.players.some(p=>!p.online)) fail('Một người đang kết nối lại. Hãy chờ hoặc mời người đó rời phòng.')
    if(this.randomMap) this.mapId=pick(Object.keys(maps).filter(id=>!this.round||id!==this.mapId))
    this.round++
    this.phase = 'reveal'
    this.until = now+REVEAL_TIME
    this.messages = []
    this.bodies = []
    this.strikes = []
    const spies = shuffle(this.players).slice(0, this.players.length>=7?2:1)
    const human=this.players.find(p=>!p.bot)
    if(this.practiceRole&&human&&this.players.every(p=>p===human||p.bot)){
      if(this.practiceRole==='spy'&&!spies.includes(human)) spies[0]=human
      if(this.practiceRole==='crew'&&spies.includes(human)){
        spies[spies.indexOf(human)]=pick(this.players.filter(p=>p.bot&&!spies.includes(p)))
      }
    }
    this.spyCount = spies.length
    for(const p of this.players) {
      const assigned=shuffle(this.map.stations.map((_,i)=>i)).slice(0,this.taskCount)
      Object.assign(p,{spy:spies.includes(p),alive:true,bell:1,vote:null,suspect:null,
        assigned,variants:shuffle(assigned).slice(0,Math.ceil(this.taskCount/2)),done:[]})
    }
    this.spawn(this.until)
    this.dirty = true
  }
  spawn(now) {
    const {center}=this.map
    this.fogEnd=0
    this.fogReady=now+14500
    this.bellReady=now+10000
    this.players.forEach((p,i)=>{
      const angle = 2*Math.PI*i/this.players.length
      Object.assign(p,{x:center.x+135*Math.cos(angle),y:center.y+88*Math.sin(angle),
        motion:null, seq:0, puzzle:null, ready:now+Math.min(12500,(this.killCooldown??defaultCooldown)*1000), goal:null, botPath:[], wait:0, reportAt:0, suspect:null,
        boostEnd:0,boostReady:now,passageReady:now+6000,lightUntil:0,chase:null,repath:0,
        vote:null, think:now+randomInt(500,2100)})
    })
  }
  progress() {
    const crew=this.players.filter(q=>!q.spy&&!q.left)
    return {done:crew.reduce((n,q)=>n+q.done.length,0), total:this.taskCount*crew.length}
  }
  checkWin(now) {
    if (['lobby','end'].includes(this.phase)) return
    const live=this.players.filter(active)
    const bad=live.filter(p=>p.spy).length
    const {done,total}=this.progress()
    let reason
    if (!bad) reason='Tất cả nội gián đã bị loại.'
    else if (bad*2>=live.length) reason='Nội gián đã chiếm quyền kiểm soát tàu.'
    else if (done===total) reason='Thủy thủ đã hoàn thành mọi nhiệm vụ.'
    else return
    this.winner=bad && bad*2>=live.length?'spy':'crew'
    this.reason=reason
    this.phase='end'
    this.until=0
    this.dirty=true
  }
  inSight(viewer,point,now) {
    return !viewer.alive||dist(viewer,point)<=(this.fogEnd>now&&!viewer.spy?FOG:SIGHT)
  }
  attack(p,target,now) {
    if(!p.spy || !active(p) || now<p.ready || !target || target.spy || !active(target) || !this.close(p,target,KILL)) return
    // Capture sight at impact, even if a meeting or victory follows in this tick.
    const witnesses=this.players.filter(q=>!q.bot&&q.online&&this.inSight(q,target,now))
    this.strikes.push({id:target.id,attacker:p,witnesses})
    target.alive=false
    target.lightUntil=0
    target.motion=null
    target.puzzle=null
    p.ready=now+(this.killCooldown??defaultCooldown)*1000
    this.bodies.push({...position(target),time:now})
    for(const b of this.players) {
      if(b.bot && !b.spy && active(b) && this.close(b,p,this.fogEnd>now?115:220)) b.suspect=p.id
    }
    this.dirty=true
    this.checkWin(now)
  }
  meet(p,body,now) {
    this.phase='meeting'
    this.until=now+45000
    this.messages=[]
    this.caller=p.id
    this.reported=body?.id||null
    this.place=body?nearPlace(body,this.map):null
    this.bodies=[]
    this.players.forEach(q=>{
      q.vote=null
      q.motion=null
      q.puzzle=null
      q.lightUntil=0
      q.speakAt=now+randomInt(1000,4000)
      q.voteAt=now+randomInt(6500,13000)
    })
    this.dirty=true
  }
  tally(now) {
    const counts={skip:0}
    for(const p of this.players.filter(active)) {
      if(p.vote && (p.vote==='skip'||this.players.some(q=>active(q)&&q.id===p.vote))) {
        counts[p.vote]=(counts[p.vote]||0)+1
      }
    }
    const ranks=Object.entries(counts).sort((a,b)=>b[1]-a[1])
    this.counts=counts
    this.out = ranks[0][0]!=='skip' && ranks[0][1]>(ranks[1]?.[1]||0)?ranks[0][0]:null
    if(this.out) this.players.find(q=>q.id===this.out).alive=false
    this.phase='tally'
    this.until=now+4900
    this.dirty=true
  }
  beginPuzzle(p,i,now) {
    if (p.puzzle || !p.assigned.includes(i) || p.done.includes(i)) return
    const station=taskAt(this.map,i,p.variants)
    if(!this.close(p,station,REACH)) return
    p.motion=null
    p.puzzle={i,tiles:challenge(station.puzzle),since:now}
    this.dirty=true
  }
  solve(p,answer,now) {
    if(!p.puzzle) return
    const {i,tiles,since}=p.puzzle
    const station=taskAt(this.map,i,p.variants)
    if(!this.close(p,station,REACH)||p.done.includes(i)) return
    if(!validSolution(station.puzzle,tiles,answer,now-since)) fail('Thử lại nhiệm vụ nhé!')
    p.puzzle=null
    p.done.push(i)
    this.dirty=true
    this.checkWin(now)
  }
  // Finish the old direction up to receipt of the next command. Several
  // key presses can arrive between two 50 ms snapshots.
  moveUntil(p,now) {
    const m=p.motion
    if(!m) return
    if(!m.path&&now-m.since>650) {
      p.motion=null
      return
    }
    const from=m.updated??m.since
    if(now<=from) return
    p.motion=step(p,m,travelDistance(p,from,now),this.map)
    m.updated=now
  }
  action(p,m,now) {
    if(!p.online || p.left) return
    const host=p.id===this.host
    const type=m.type
    if(type==='chat' && (this.phase==='lobby'||(this.phase==='meeting'&&p.alive))) {
      const msg=clean(m.message,180)
      if(msg && now-p.lastText>=450) {
        p.lastText=now
        this.say(p,msg)
      }
      return
    }
    if(this.phase==='lobby'&&type==='skin') {
      if(!skins.includes(m.skin)) return
      if(this.players.some(q=>q!==p&&q.skin===m.skin)) fail('Nhân vật này đã có người chọn.')
      p.skin=m.skin
      if(p.autoName)p.name=this.uniqueName(animals[m.skin].name,p)
      this.dirty=true
      return
    }
    if (this.phase==='lobby' && host) {
      if(type==='settings') {
        if(m.mapId==='random') this.randomMap=true
        else if(typeof m.mapId==='string'&&Object.hasOwn(maps,m.mapId)){
          this.randomMap=false
          this.mapId=m.mapId
        }
        if(killSeconds.includes(m.killCooldown)) this.killCooldown=m.killCooldown
        if([3,4,5].includes(m.taskCount)) this.taskCount=m.taskCount
        this.dirty=true
      }
      if(type==='bot') this.addBot()
      if(type==='start') {
        if(m.fill && this.players.length<MIN) while(this.players.length<5) this.addBot()
        this.start(now)
      }
      if(type==='kick') {
        const q=this.players.find(q=>q.id===m.id && q!==p)
        if(q) this.remove(q,now)
      }
      return
    }
    if (this.phase==='end' && host && type==='reset') return this.reset()
    if(this.phase==='meeting' && type==='vote' && active(p) && !p.vote) {
      if (m.id==='skip'||this.players.some(q=>q.id===m.id&&active(q))) {
        p.vote=m.id
        this.dirty=true
      }
      return
    }
    if(this.phase!=='play') return
    if(type==='move' && !p.puzzle && Number.isFinite(m.x) && Number.isFinite(m.y) && Math.max(Math.abs(m.x),Math.abs(m.y))<=4096) {
      if(Number.isSafeInteger(m.seq)) {
        if(m.seq<=p.seq) return
        p.seq=m.seq
      }
      this.moveUntil(p,now)
      p.motion=movement(p,m,this.map,now)
      if(p.motion&&p.lightUntil){
        p.lightUntil=0
        this.dirty=true
      }
    }
    if(type==='task') this.beginPuzzle(p,m.i,now)
    if(type==='cancel') {p.puzzle=null;this.dirty=true}
    if(type==='solve') this.solve(p,m.answer,now)
    if(!active(p)) return
    if(type==='boost'&&!p.puzzle&&now>=p.boostReady) {
      this.moveUntil(p,now)
      p.boostEnd=now+2300
      p.boostReady=now+14000
      this.dirty=true
    }
    if(type==='passage'&&!p.puzzle&&now>=p.passageReady) {
      const gate=nearest(p,this.map.passages.filter(g=>canPass(p,g)),REACH)
      if(gate&&this.close(p,gate,REACH)) {
        const exit=this.map.passages[gate.to]
        p.x=exit.x
        p.y=exit.y
        p.motion=null
        p.passageReady=now+passageDelay(gate)
        p.ready=Math.max(p.ready,now+2000)
        this.dirty=true
      }
    }
    if(type==='kill'&&p.spy) {
      if(now<p.ready) {
        if(m.requestId!=null) fail('Ra tay đang hồi. Còn '+Math.ceil((p.ready-now)/1000)+' giây.')
        return
      }
      // Resolve at key-down between ticks, including targets running past.
      for(const q of this.players) if(!q.bot&&q.online&&active(q)) this.moveUntil(q,now)
      const target=m.auto===true||m.id==null
        ?killTarget(p,this.players,this.map,m.id)
        :this.players.find(q=>q.id===m.id)
      if(!target&&m.requestId!=null) fail('Hãy đến gần một thủy thủ ở cùng phía lan can.')
      this.attack(p,target,now)
    }
    if(type==='fog' && p.spy && now>=this.fogReady) {
      this.fogEnd=now+10000
      this.fogReady=now+37000
      this.dirty=true
    }
    if(type==='light'&&!p.spy&&!p.puzzle&&!p.lightUntil&&this.fogEnd>now+LIGHT_TIME) {
      this.moveUntil(p,now)
      if(this.close(p,this.map.center,REACH)){
        p.motion=null
        p.lightUntil=now+LIGHT_TIME
        this.dirty=true
      }
    }
    if(type==='report') {
      const body=nearest(p,this.bodies.filter(b=>this.close(p,b,REPORT)),REPORT)
      if(body) this.meet(p,body,now)
    }
    if(type==='bell' && p.bell && now>=this.bellReady && this.close(p,this.map.center,REACH)) {
      p.bell--
      this.meet(p,null,now)
    }
  }
  botMeeting(p,now) {
    if(!p.alive||p.vote) return
    if(p.speakAt && now>=p.speakAt) {
      p.speakAt=0
      const seen=this.players.find(q=>q.id===p.suspect && active(q))
      if(seen) this.say(p,'Mình thấy '+seen.name+' ra tay!')
      else if(p.id===this.caller) this.say(p,'Mình tìm thấy dấu vết ở '+this.place+'. Có ai thấy gì không?')
      else if(randomInt(5)===0) this.say(p,'Lúc đó mình ở '+nearPlace(p,this.map)+'.')
    }
    if(now>=p.voteAt) {
      const targets=this.players.filter(q=>active(q)&&q!==p&&(!p.spy||!q.spy))
      const suspect=targets.find(q=>q.id===p.suspect)
      const accused=targets.find(q=>this.players.some(b=>b.bot&&active(b)&&b.suspect===q.id))
      const humanVotes=this.players.filter(q=>!q.bot&&active(q)&&targets.some(t=>t.id===q.vote))
      if(suspect) p.vote=suspect.id
      else if(p.spy) p.vote=pick(targets)?.id || 'skip'
      else if(accused && randomInt(4)) p.vote=accused.id
      else if(humanVotes.length && randomInt(3)) p.vote=pick(humanVotes).vote
      else if(randomInt(4)===0) p.vote=pick(targets)?.id || 'skip'
      else p.vote='skip'
      this.dirty=true
    }
  }
  botPlay(p,now,dt) {
    const {stations}=this.map
    if(p.spy&&!p.alive) return
    if(p.alive&&!p.spy) {
      const found=nearest(p,this.bodies.filter(b=>this.close(p,b,REPORT)),REPORT)
      if(found) {
        if(!p.reportAt) p.reportAt=now+randomInt(1200,3000)
        if(now>=p.reportAt) this.meet(p,found,now)
        return
      }
      p.reportAt=0
      // A nearby crewmate can help after giving human players a head start.
      if(this.fogEnd-now<7000&&this.fogEnd-now>LIGHT_TIME&&this.close(p,this.map.center,REACH)
        &&!this.players.some(q=>q.lightUntil)){
        this.action(p,{type:'light'},now)
        return
      }
    }
    if(p.spy&&now>p.ready+1800) {
      const targets=this.players.filter(q=>active(q)&&!q.spy)
      const victim=nearest(p,targets,SIGHT)
      if(victim) {
        const witnesses=targets.filter(q=>q!==victim&&dist(p,q)<=SIGHT&&dist(victim,q)<225)
        if(witnesses.length&&now>this.fogReady) this.action(p,{type:'fog'},now)
        if(this.close(p,victim,botKillRange)&&(!witnesses.length||now>p.ready+6200||this.fogEnd>now)) {
          this.attack(p,victim,now)
          p.wait=0
          p.goal=null
          p.think=now+500
          p.chase=null
        } else {
          if(p.chase!==victim.id||!p.botPath.length||now>=p.repath) {
            p.chase=victim.id
            p.botPath=route(p,victim,this.map)
            p.repath=now+350
          }
          advance(p,p.botPath,dt*SPEED*0.96)
        }
        return
      }
      // Once a target leaves sight, investigate its last visible position.
      if(p.chase) {
        p.goal=p.botPath.at(-1)||null
        p.chase=null
        p.wait=0
      }
    }
    if(now<p.think) return
    if(!p.goal) {
      const tasks=p.assigned.filter(i=>!p.done.includes(i))
      const i=!p.spy&&tasks.length?tasks[0]:randomInt(stations.length)
      const s=stations[i]
      p.goal={...snap({x:s.x+randomInt(-46,46),y:s.y+randomInt(-26,26)},this.map),i}
      p.botPath=route(p,p.goal,this.map)
    }
    const goal=p.goal
    if(dist(p,goal)>10) {
      advance(p,p.botPath,dt*SPEED*0.81)
    } else if(!p.wait) {
      p.wait=now+randomInt(4100,8400)
    } else if(now>=p.wait) {
      if(!p.spy && this.close(p,stations[goal.i],REACH) && p.assigned.includes(goal.i) && !p.done.includes(goal.i)) {
        p.done.push(goal.i)
        this.dirty=true
        this.checkWin(now)
      }
      p.wait=0
      p.goal=null
      p.think=now+randomInt(300,1300)
    }
  }
  tick(now,dt) {
    for(const p of this.players) {
      if(!p.online&&!p.left) {
        if(now-p.offlineSince>35000) this.remove(p,now)
        else if(p.id===this.host&&now-p.offlineSince>6000&&this.players.some(q=>q.online&&!q.bot)) {
          this.transferHost()
          this.dirty=true
        }
      }
    }
    if(this.phase==='meeting') {
      for(const p of this.players.filter(q=>q.bot)) this.botMeeting(p,now)
      if(now>=this.until || this.players.filter(active).every(p=>p.vote)) this.tally(now)
    } else if(['reveal','tally'].includes(this.phase)&&now>=this.until) {
      this.checkWin(now)
      if(this.phase!=='end') {
        this.spawn(now)
        this.phase='play'
        this.until=0
        this.dirty=true
      }
    } else if(this.phase==='play') {
      for(const p of this.players){
        if(!p.lightUntil)continue
        if(!active(p)||!p.online||p.puzzle||p.motion||!this.close(p,this.map.center,REACH)||now>=this.fogEnd){
          p.lightUntil=0
          this.dirty=true
        } else if(now>=p.lightUntil){
          this.fogEnd=0
          for(const q of this.players)q.lightUntil=0
          this.dirty=true
          break
        }
      }
      for(const p of this.players) {
        if (!p.online||p.lightUntil) continue
        if(p.bot) this.botPlay(p,now,dt)
        else this.moveUntil(p,now)
        if(this.phase!=='play') break
      }
    }
  }

  frame(viewer,now) {
    const visible=q=>this.inSight(viewer,q,now)
    return {
      type:'frame', now, seq:viewer.seq, moving:!!viewer.motion,
      inputAt:viewer.motion?.since,
      remaining:viewer.motion?.path?Math.round(remaining(viewer,viewer.motion.path)):undefined,
      positions:this.players.filter(q=>!q.left && (q.alive||!viewer.alive) && visible(q)).map(position),
      bodies:this.bodies.filter(visible).map(position)
    }
  }
  state(viewer,now) {
    const {phase,code,host,until,round}=this
    const state={type:'state',phase,code,host,now,until,round,mapId:this.mapId,randomMap:!!this.randomMap,killCooldown:this.killCooldown??defaultCooldown,taskCount:this.taskCount,me:viewer.id,players:this.players.map(roster)}
    const seen=this.strikes.filter(hit=>hit.witnesses.includes(viewer))
    if(seen.length) state.strikes=seen.map(hit=>({id:hit.id,mine:hit.attacker===viewer}))
    if(phase==='lobby'||phase==='meeting') state.messages=this.messages
    if(phase==='lobby') return state
    state.players.forEach((r,i)=>{
      const p=this.players[i]
      // Do not expose a death on the roster before somebody reports it.
      if(phase!=='play'||viewer===p||!viewer.alive||p.left||(viewer.spy&&p.spy)) r.alive=p.alive
      if(phase==='end'||viewer===p||(viewer.spy&&p.spy)||(phase==='tally'&&this.out===p.id)) r.spy=p.spy
      if(phase==='meeting') r.voted=!!p.vote
    })
    state.spyCount=this.spyCount
    state.progress=this.progress()
    if(phase==='play') {
      Object.assign(state,{frame:this.frame(viewer,now),boostReady:viewer.boostReady,boostEnd:viewer.boostEnd,fogEnd:this.fogEnd,bellReady:this.bellReady,bell:viewer.bell,passageReady:viewer.passageReady})
      if(viewer.spy) Object.assign(state,{ready:viewer.ready,fogReady:this.fogReady,cover:{assigned:viewer.assigned,variants:viewer.variants,done:viewer.done},puzzle:viewer.puzzle})
      else Object.assign(state,{assigned:viewer.assigned,variants:viewer.variants,done:viewer.done,puzzle:viewer.puzzle,lightUntil:viewer.lightUntil})
    }
    if(phase==='meeting') Object.assign(state,{caller:this.caller,reported:this.reported,place:this.place,vote:viewer.vote})
    if(phase==='tally') Object.assign(state,{out:this.out,counts:this.counts})
    if(phase==='end') Object.assign(state,{winner:this.winner,reason:this.reason})
    return state
  }
}
