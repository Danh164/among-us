import test from 'node:test'
import assert from 'node:assert/strict'
import {Room} from '../engine.js'
import {LocalMotion,RemoteMotion} from '../public/motion.js'
import {SPEED,BOOST,dist,maps,center,inside} from '../public/rules.js'

const start=100000
function game(){
  const room=new Room('RUN01')
  const [p]=Array.from({length:4},(_,i)=>room.join({name:'Mèo '+i,skin:i}))
  room.start(start-6000)
  room.tick(start,0)
  Object.assign(p,center)
  return {room,p}
}

test('Máy chủ tính cả lần nhấn, đổi hướng và nhả phím giữa hai khung hình',()=>{
  const {room,p}=game()
  const move=(seq,x,y,ms)=>room.action(p,{type:'move',seq,x,y},start+ms)
  move(1,1,0,5)
  move(2,0,-1,20)
  move(3,0,0,45)
  move(1,-1,0,48)
  room.tick(start+50,.05)
  assert.equal(p.seq,3)
  assert.equal(p.motion,null)
  assert.ok(Math.abs(p.x-center.x-SPEED*.015)<.001)
  assert.ok(Math.abs(p.y-center.y+SPEED*.025)<.001)
  move(4,1,0,60)
  room.tick(start+100,.05)
  assert.ok(Math.abs(p.x-center.x-SPEED*.055)<.001)
})

test('Giữ phím khi tăng tốc, gói tin trễ 820 ms không kéo mèo lùi',()=>{
  const {room,p}=game()
  p.x=680
  room.action(p,{type:'boost'},start)
  const local=new LocalMotion(room.map,room.frame(p,start),p.id)
  const incoming=[],outgoing=[]
  for(let ms=0;ms<=5500;ms+=10){
    const now=start+ms
    if(ms<=4000&&ms%200===0){
      outgoing.push({time:ms+160,cmd:local.input({x:ms===4000?0:1,y:0},ms)})
    }
    if(outgoing[0]?.time===ms) room.action(p,outgoing.shift().cmd,now)
    if(ms%50===0){
      room.tick(now,.05)
      incoming.push({time:ms+660,frame:room.frame(p,now)})
    }
    const x=local.pos.x
    local.update(ms ? .01 : 0,p,now)
    if(incoming[0]?.time===ms) local.correct(incoming.shift().frame,p,ms)
    const delta=local.pos.x-x
    if(ms<4000&&ms>0) assert.ok(delta>0,`Lùi hoặc đứng yên ở ${ms} ms`)
    assert.ok(Math.abs(delta)<=SPEED*BOOST*.01*1.36)
  }
  assert.ok(dist(local.pos,p)<1)
  assert.equal(local.motion,null)
})

test('Cần điều khiển đổi hướng liên tục trong khi chờ máy chủ xác nhận',()=>{
  const {room,p}=game()
  const local=new LocalMotion(room.map,room.frame(p,start),p.id)
  const queue=[]
  const expected={...center}
  // Turn every 50 ms. Four commands are still in flight per snapshot.
  for(let i=0;i<200;i++){
    // A missed draw should be corrected while the stick is still moving.
    if(i===45) local.pos.x+=30
    const x=Math.cos(i*.14),y=Math.sin(i*.14)
    const cmd=local.input({x,y},i*50)
    room.action(p,cmd,start+i*50)
    room.tick(start+(i+1)*50,.05)
    queue.push(room.frame(p,start+(i+1)*50))
    local.update(.05,p,start+(i+1)*50)
    if(queue.length>4) local.correct(queue.shift(),p,(i+1)*50)
    expected.x+=x*SPEED*.05
    expected.y+=y*SPEED*.05
    if(i<45||i>55) assert.ok(dist(local.pos,expected)<1)
  }
  assert.ok(dist(local.pos,p)<1)
})

test('Bù sai lệch ở góc cầu mà không bị kẹt hoặc đi ra nước',()=>{
  const p={alive:true}
  const point={id:'a',x:1120,y:962}
  const local=new LocalMotion(maps.harbor,{seq:1,positions:[{id:'a',x:1170,y:920}]},'a')
  for(let ms=0;ms<=1500;ms+=10){
    if(ms%50===0) local.correct({now:ms,seq:1,moving:false,positions:[point]},p,ms)
    const before={...local.pos}
    local.update(.01,p,ms)
    assert.ok(dist(before,local.pos)<=SPEED*.01)
    assert.ok(inside(local.pos,maps.harbor))
  }
  assert.ok(dist(local.pos,point)<1)
})

test('Gói cũ không ngắt tự chạy hoặc tua lại vị trí người khác',()=>{
  const frame=(now,x)=>({now,seq:0,moving:false,positions:[{id:'a',x,y:center.y}]})
  const local=new LocalMotion(maps.harbor,frame(0,center.x),'a')
  local.input({to:true,x:2500,y:center.y},0)
  const player={alive:true}
  for(let i=1;i<=30;i++) local.update(.05,player,i*50)
  const before={...local.pos}
  local.correct(frame(50,center.x),player,1500)
  local.update(.016,player,1516)
  assert.ok(local.pos.x>before.x)
  assert.ok(local.motion.path.length)
  const remote=new RemoteMotion()
  remote.push(frame(100,300),125)
  remote.push(frame(150,310),175)
  remote.push(frame(50,290),180)
  assert.equal(remote.sample(300)[0].x,310)
  remote.push(frame(200,320),650)
  assert.ok(remote.sample(650)[0].x>=310)
})
