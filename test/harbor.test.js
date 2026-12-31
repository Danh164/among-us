import test from 'node:test'
import assert from 'node:assert/strict'
import {Room} from '../engine.js'
import {maps,step,movement,inside,dist,route,clearLine,walk,SPEED,advance,center} from '../public/rules.js'
import {LocalMotion,RemoteMotion} from '../public/motion.js'
import {validSolution,heatPeriod} from '../public/tasks.js'

const t=100000
function party(){
  const room=new Room('ABCDE')
  const all=Array.from({length:5},(_,i)=>room.join({name:'Mèo '+i,skin:i}))
  return {room,all}
}
test('Chỉ chủ phòng chọn bản đồ và số nhiệm vụ, áp dụng trước ván',()=>{
  for(const mapId of Object.keys(maps)) for(const taskCount of [3,4,5]) {
    const {room,all}=party()
    room.action(all[1],{type:'settings',mapId:'deck',taskCount:5},t)
    room.action(all[0],{type:'settings',mapId:'bad',taskCount:-1},t)
    assert.equal(room.mapId,'harbor')
    assert.equal(room.taskCount,4)
    room.action(all[0],{type:'settings',mapId,taskCount},t)
    assert.equal(room.state(all[1],t).mapId,mapId)
    room.start(t)
    room.tick(room.until,0)
    room.action(all[0],{type:'settings',taskCount:3,mapId:'deck'},t+6000)
    assert.equal(room.progress().total,4*taskCount)
    assert.equal(room.mapId,mapId)
    for(const p of all) {
      assert.ok(inside(p,room.map))
      assert.equal(new Set(p.assigned).size,taskCount)
      assert.ok(p.assigned.every(i=>room.map.stations[i]))
    }
  }
})
test('Đi được giữa mọi trạm và cửa hầm, không cắt qua nước',()=>{
  for(const map of Object.values(maps)) {
    const points=[map.center,...map.stations,...map.passages,
      ...map.floors.map(([l,t,r,b])=>({x:(l+r)/2,y:(t+b)/2}))]
    for(const from of points) for(const to of points){
      const p={...from}
      const path=route(from,to,map)
      assert.ok(path.length)
      for(const q of path) {
        assert.ok(clearLine(p,q,map))
        Object.assign(p,q)
      }
      assert.equal(dist(p,to),0)
      Object.assign(p,from)
      advance(p,path,10000)
      assert.equal(dist(p,to),0)
    }
  }
  const p={x:1450,y:1100}
  walk(p,0,1,2000,maps.harbor)
  assert.ok(inside(p,maps.harbor))
  assert.ok(p.y<1220)
  assert.ok(!clearLine({x:700,y:440},{x:1350,y:470},maps.harbor))
})
test('Giữ một hướng qua các cầu nối và đi xuyên hàng, cột từ cả hai phía',()=>{
  // Number rooms row by row. Missing bridges must still force a detour.
  const missing={lotus:['03','58'],canal:['45'],glacier:['01','47'],caldera:['34','45']}
  for(const map of Object.values(maps)) {
    const layout=map===maps.deck?[0,1,2,6,null,7,3,4,5]:[0,1,3,2,null,4,5,6,7]
    const rooms=layout.map(i=>i===null?map.center:map.stations[i])
    for(const line of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8]]) {
      const axis=line[1]-line[0]===1?'x':'y'
      for(const [i,j] of [[0,1],[1,2],[0,2]]) {
        const a=rooms[line[i]], b=rooms[line[j]]
        const name=map.name+' · '+a.place+' → '+b.place
        const blocked=missing[map.theme]?.some(gap=>line.slice(i,j+1).join('').includes(gap))
        assert.equal(clearLine(a,b,map),!blocked,name)
        if(blocked) continue
        for(const [from,to] of [[a,b],[b,a]]) {
          const p={x:from.x,y:from.y}, goal={...p,[axis]:to[axis]}
          assert.deepEqual(route(p,goal,map),[goal],name)
          walk(p,goal.x-p.x,goal.y-p.y,dist(p,goal),map)
          assert.ok(dist(p,goal)<1e-6,name+' kẹt tại '+p.x+', '+p.y)
        }
      }
    }
  }
})
test('Sượt mép cửa thì trượt vào cầu, không tăng tốc hay xuyên lan can',()=>{
  // One bridge per map, in both directions. Start just outside its left/top edge.
  for(const [map,axis,edge,start,end] of [
    [maps.harbor,'x',958,860,1136],[maps.deck,'y',950,540,744],
    [maps.orbit,'y',1443,453,750],[maps.canal,'y',1363,1199,1452],
    [maps.glacier,'y',339,518,812],[maps.caldera,'y',1415,613,818]
  ]) {
    const side=axis==='x'?'y':'x'
    for(const [from,to] of [[start,end],[end,start]]) for(const offset of [18,40]) {
      const sign=Math.sign(to-from)
      const p={[axis]:from-12*sign,[side]:edge-offset}
      assert.ok(inside(p,map),map.name)
      for(let i=0;i<20;i++) {
        const before={...p}
        walk(p,axis==='x'?sign:0,axis==='y'?sign:0,5,map)
        assert.ok(inside(p,map)&&dist(before,p)<=5.001,map.name)
      }
      if(offset===18) assert.ok((p[axis]-from)*sign>60&&p[side]===edge,map.name)
      else assert.ok((p[axis]-from)*sign<=0&&p[side]===edge-offset,map.name)
    }
  }
})
test('Kênh Ngầm đi thẳng qua cả hai cửa Nhà van theo hai chiều',()=>{
  const map=maps.canal
  const tower=map.stations.find(s=>s.place==='Tháp canh')
  const store=map.stations.find(s=>s.place==='Kho đồng')
  for(const [station,lanes] of [[store,[map.center.x,1570,store.x]],[tower,[map.center.x,tower.x]]]){
    for(const x of lanes) for(const [from,to] of [[map.center,station],[station,map.center]]){
      const p={x,y:from.y}, goal={x,y:to.y}
      walk(p,0,to.y-from.y,Math.abs(to.y-from.y),map)
      assert.ok(dist(p,goal)<1e-6,`${from.place} → ${to.place} kẹt ở (${p.x}, ${p.y})`)
      assert.deepEqual(route({x,y:from.y},goal,map),[goal])
    }
  }
  // The water outside both sides of the lower bridge remains off limits.
  const y=(store.y+map.center.y)/2
  assert.ok(!inside({x:map.center.x-100,y},map))
  assert.ok(!inside({x:store.x+100,y},map))
})

test('Boong tàu có lối đi suốt từ đuôi đến mũi và phải vòng qua từng hầm hàng',()=>{
  const map=maps.deck
  const {x,y}=map.center
  const stern=map.stations.find(s=>s.puzzle==='pairs')
  const bow=map.stations.find(s=>s.puzzle==='signal')
  assert.equal(new Set(map.stations.map(s=>s.puzzle)).size,8)
  assert.ok(stern.x<x&&bow.x>x&&clearLine(stern,bow,map))
  assert.equal(map.hatches.length,8)
  for(const [left,top,right,bottom] of map.hatches){
    const a={x:(left+right)/2,y}, b={x:a.x,y:bottom<y?top-60:bottom+60}
    assert.ok(!inside({x:a.x,y:(top+bottom)/2},map))
    assert.ok(!clearLine(a,b,map))
    const path=route(a,b,map)
    assert.ok(path.length>1)
    advance(a,path,10000)
    assert.equal(dist(a,b),0)
  }
})

test('Mèo máy đi được tới Kho cá và Mũi tàu để hoàn thành cả hai nhiệm vụ',()=>{
  const {room,all}=party()
  room.action(all[0],{type:'settings',mapId:'deck'},t)
  room.start(t)
  const start=room.until
  room.tick(start,0)
  const bot=all.find(p=>!p.spy)
  bot.bot=true
  bot.assigned=['pairs','signal'].map(kind=>room.map.stations.findIndex(s=>s.puzzle===kind))
  for(let i=1;i<=600&&bot.done.length<2;i++){
    room.tick(start+100*i,.1)
    assert.ok(inside(bot,room.map))
  }
  assert.deepEqual(bot.done,bot.assigned)
})

test('Tăng tốc, hết thời gian, hồi chiêu và quyền qua hầm',()=>{
  const {room,all}=party()
  room.start(t)
  room.tick(room.until,0)
  const spy=all.find(q=>q.spy), crew=all.find(q=>!q.spy)
  const [entry,,,exit]=room.map.passages
  const now=t+15000
  Object.assign(crew,center)
  room.action(crew,{type:'boost'},now)
  const until=crew.boostEnd
  room.action(crew,{type:'boost'},now+2000)
  assert.equal(crew.boostEnd,until)
  room.action(crew,{type:'move',x:1,y:0,seq:2},now)
  room.tick(now+100,.1)
  assert.ok(dist(crew,center)>SPEED*.1)
  assert.equal(room.frame(crew,now+100).seq,2)
  room.tick(now+2800,.05)
  assert.equal(crew.motion,null)
  for(const p of [spy,crew]) {
    Object.assign(p,{x:entry.x,y:entry.y})
    room.action(p,{type:'passage'},now+4000)
  }
  assert.equal(dist(crew,entry),0)
  assert.equal(dist(spy,exit),0)
  room.action(spy,{type:'passage'},now+4050)
  assert.equal(dist(spy,exit),0)
  room.action(spy,{type:'passage'},now+30000)
  assert.equal(dist(spy,entry),0)
})
function solution(kind,tiles) {
  const byValue=tiles.map((_,i)=>i).sort((a,b)=>tiles[a]-tiles[b])
  if(kind==='signal'||kind==='pump')return [...tiles]
  if(kind==='dial')return tiles.map(n=>4-n)
  if(kind==='heat')return tiles.map((n,i)=>Math.round(i*heatPeriod+n*heatPeriod/200))
  if(kind==='sum') {
    for(let a=0;a<4;a++)for(let b=a+1;b<5;b++)for(let c=b+1;c<6;c++)
      if(tiles[a]+tiles[b]+tiles[c]===tiles[6])return [a,b,c]
  }
  return byValue
}
test('Cả tám nhiệm vụ có lời giải, từ chối điểm giả và nộp hai lần',()=>{
  for(const [i,station] of maps.harbor.stations.entries()) {
    const {room,all}=party()
    room.start(t)
    room.tick(room.until,0)
    const p=all.find(q=>!q.spy)
    p.assigned=[i]
    p.variants=[]
    room.action(p,{type:'task',i},t+10000)
    assert.equal(p.puzzle,null)
    p.x=station.x;p.y=station.y
    room.action(p,{type:'task',i},t+20000)
    assert.ok(p.puzzle)
    const {tiles}=p.puzzle
    const answer=solution(station.puzzle,tiles)
    assert.ok(!validSolution(station.puzzle,tiles,answer,100))
    // 99 ms can be a valid first heat stop. Use a time beyond the submission.
    assert.ok(!validSolution(station.puzzle,tiles,[9999,...answer.slice(1)],6000))
    assert.throws(()=>room.action(p,{type:'solve',answer:[]},t+24500))
    assert.equal(p.done.length,0)
    room.action(p,{type:'solve',answer},t+25000)
    room.action(p,{type:'solve',answer},t+26000)
    assert.deepEqual(p.done,[i])
  }
})
test('Dự đoán phản hồi trước máy chủ, nội suy đều và tách rời lần dịch chuyển tức thời',()=>{
  const frame=(x,now=0,seq=0,moving=false)=>({seq,now,moving,positions:[{x,y:center.y,id:'a'}]})
  const first=frame(center.x)
  const local=new LocalMotion(maps.harbor,first,'a')
  const player={alive:true}
  local.input({x:1,y:0},5)
  local.correct(first,player,50,50)
  assert.ok(local.update(.016,player,50).x>center.x+3)
  local.correct(frame(center.x+10,50,1,true),player,95,95)
  const x=local.pos.x
  local.update(.016,player,110)
  assert.ok(local.pos.x>x&&local.pos.x<x+10)
  const remote=new RemoteMotion()
  remote.push(frame(100,0),50)
  remote.push(frame(110,50),100)
  remote.push(frame(120,100),150)
  assert.equal(remote.sample(170)[0].x,105)
  assert.equal(remote.sample(220)[0].x,115)
  remote.push(frame(950,150),200)
  assert.equal(remote.sample(270)[0].x,950)
})
test('Đích xa hơn 3000px và điều khiển chéo có tốc độ hợp lệ',()=>{
  const map=maps.harbor
  const p={...center}
  const motion=movement(p,{x:1,y:1},map,t)
  step(p,motion,20,map)
  assert.ok(Math.abs(dist(p,center)-20)<.001)
  const dest={x:3060,y:2015,to:true}
  const cmd=movement(p,dest,map,t)
  for(let i=0;i<700&&cmd.path.length;i++) {
    step(p,cmd,SPEED*.05,map)
    assert.ok(inside(p,map))
  }
  assert.ok(p.x>2550&&p.y>1700)
  assert.ok(!cmd.path.length)
})

test('Bot nội gián chỉ đuổi trong tầm nhìn và dừng ở vị trí cuối cùng đã thấy',()=>{
  const {room,all}=party()
  room.start(t)
  room.tick(room.until,0)
  const spy=all.find(p=>p.spy)
  const crew=all.filter(p=>!p.spy)
  spy.bot=true
  Object.assign(spy,center)
  for(const p of crew) Object.assign(p,room.map.stations[0])
  const now=t+25000
  room.botPlay(spy,now,.05)
  assert.equal(spy.chase,null)
  const seen={x:spy.x+150,y:spy.y}
  Object.assign(crew[0],seen)
  room.botPlay(spy,now+50,.05)
  assert.equal(spy.chase,crew[0].id)
  Object.assign(crew[0],room.map.stations[3])
  room.botPlay(spy,now+450,.05)
  assert.equal(spy.chase,null)
  assert.deepEqual(spy.goal,seen)
  for(let i=1;i<=22;i++) room.botPlay(spy,now+450+i*50,.05)
  assert.ok(dist(spy,seen)<=10)
  assert.ok(crew.every(p=>p.alive))
})

test('Dự đoán ở khúc cua vẫn bám cầu khi lệnh di chuyển trễ 300 ms',()=>{
  const {room,all}=party()
  room.start(t)
  room.tick(room.until,0)
  const p=all[0], now=t+10000
  const from=room.map.stations[2],to=room.map.stations[6]
  p.x=from.x
  p.y=from.y
  const local=new LocalMotion(room.map,room.frame(p,now),p.id)
  const command=local.input({to:true,x:to.x,y:to.y},0)
  for(let f=1;f<=900;f++){
    const elapsed=f*1000/60
    if(f===18) room.action(p,command,now+elapsed)
    if(f%3===0) {
      room.tick(now+elapsed,.05)
      local.correct(room.frame(p,now+elapsed),p,elapsed,now+elapsed)
    }
    const before={...local.pos}
    local.update(1/60,p,now+elapsed)
    assert.ok(inside(local.pos,room.map))
    assert.ok(dist(before,local.pos)<5)
  }
  assert.equal(dist(p,to),0)
  assert.ok(dist(local.pos,to)<1)
})

test('Các cửa nối đúng hai chiều, phân quyền theo vai và có thời gian hồi',()=>{
  for(const mapId of Object.keys(maps)){
    const {room,all}=party()
    room.action(all[0],{type:'settings',mapId},t)
    room.start(t)
    room.tick(room.until,0)
    const spy=all.find(p=>p.spy), crew=all.find(p=>!p.spy)
    for(const [i,gate] of room.map.passages.entries()){
      const other=room.map.passages[gate.to]
      assert.equal(other.to,i)
      assert.equal(other.kind,gate.kind)
      assert.ok(inside(gate,room.map)&&dist(gate,other)>250)
      const now=t+30000+i*60000
      for(const p of [spy,crew]){
        Object.assign(p,{x:gate.x,y:gate.y})
        room.action(p,{type:'move',x:1,y:0},now)
        room.action(p,{type:'passage'},now)
        if(!p.spy&&gate.kind!=='portal'){
          assert.equal(dist(p,gate),0)
          continue
        }
        const delay={portal:16000,drain:20000,tunnel:24000}[gate.kind]
        assert.equal(dist(p,other),0)
        assert.equal(p.motion,null)
        assert.equal(room.state(p,now).passageReady,now+delay)
        room.action(p,{type:'passage'},now+delay-1)
        assert.equal(dist(p,other),0)
        room.action(p,{type:'passage'},now+delay)
        assert.equal(dist(p,gate),0)
      }
    }
  }
})

test('Không thể dịch chuyển từ xa, khi đã thành ma hoặc đang làm nhiệm vụ',()=>{
  const {room,all}=party()
  room.mapId='orbit'
  room.start(t)
  room.tick(room.until,0)
  const p=all.find(q=>!q.spy)
  const start={x:p.x,y:p.y}
  room.action(p,{type:'passage'},t+30000)
  assert.equal(dist(p,start),0)
  const portal=room.map.passages[0]
  Object.assign(p,{x:portal.x,y:portal.y,puzzle:{i:0}})
  room.action(p,{type:'passage'},t+31000)
  assert.equal(dist(p,portal),0)
  p.puzzle=null
  p.alive=false
  room.action(p,{type:'passage'},t+32000)
  assert.equal(dist(p,portal),0)
})

test('Ngẫu nhiên chọn một bản đồ chung mỗi ván và tránh lặp',()=>{
  const {room,all}=party()
  room.action(all[1],{type:'settings',mapId:'random'},t)
  assert.equal(room.randomMap,false)
  room.action(all[0],{type:'settings',mapId:'random'},t)
  let last
  for(let i=0;i<12;i++){
    assert.equal(room.state(all[1],t).randomMap,true)
    room.start(t)
    assert.ok(Object.hasOwn(maps,room.mapId))
    assert.notEqual(room.mapId,last)
    for(const p of all) assert.equal(room.state(p,t).mapId,room.mapId)
    last=room.mapId
    room.reset()
  }
  room.action(all[0],{type:'settings',mapId:'lotus'},t)
  room.start(t)
  assert.equal(room.map,maps.lotus)
  assert.equal(room.randomMap,false)
})

test('Chủ phòng chỉnh hồi chiêu Ra tay trước ván, máy chủ áp dụng cho nội gián',()=>{
  for(const seconds of [5,21,37,60]){
    const {room,all}=party()
    const set=(p,killCooldown)=>room.action(p,{type:'settings',killCooldown},t)
    set(all[1],12)
    for(const n of [4,61,7.5,'30']) set(all[0],n)
    assert.equal(room.killCooldown,21)
    set(all[0],seconds)
    assert.equal(room.state(all[1],t).killCooldown,seconds)
    room.start(t)
    room.tick(room.until,0)
    set(all[0],11)
    const spy=all.find(p=>p.spy),crew=all.filter(p=>!p.spy)
    for(const q of crew) Object.assign(q,{x:spy.x,y:spy.y})
    const start=spy.ready
    room.attack(spy,crew[0],start)
    assert.equal(crew[0].alive,false)
    assert.equal(spy.ready,start+seconds*1000)
    room.attack(spy,crew[1],spy.ready-1)
    assert.equal(crew[1].alive,true)
    room.attack(spy,crew[1],spy.ready)
    assert.equal(crew[1].alive,false)
  }
})
