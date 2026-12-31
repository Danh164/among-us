import test from 'node:test'
import assert from 'node:assert/strict'
import {Room} from '../engine.js'
import {stations,center,MAX,dist,KILL,TASKS} from '../public/rules.js'

const start=100000
function play(n=5){
  const room=new Room('TEST1')
  const all=Array.from({length:n},(_,i)=>room.join({name:'Mèo '+i,skin:i}))
  room.action(all[0],{type:'start'},start)
  assert.equal(room.phase,'reveal')
  room.tick(room.until,0)
  assert.equal(room.phase,'play')
  return {room,all,spy:all.find(q=>q.spy),crew:all.filter(q=>!q.spy),time:start+22000}
}
test('Giới hạn phòng, tên trùng và quyền chủ phòng',()=>{
  const room=new Room('TEST1')
  const host=room.join({name:'  Mèo  ',skin:0})
  const friend=room.join({name:'mèo',skin:0})
  assert.equal(friend.name,'mèo 2')
  assert.notEqual(host.skin,friend.skin)
  room.action(friend,{type:'bot'},start)
  room.action(friend,{type:'kick',id:host.id},start)
  room.action(friend,{type:'start',fill:true},start)
  assert.equal(room.players.length,2)
  assert.equal(room.phase,'lobby')
  assert.throws(()=>room.start(start),/4 người/)
  for(let i=2;i<MAX;i++) room.addBot()
  assert.equal(new Set(room.players.map(p=>p.skin)).size,MAX)
  assert.throws(()=>room.join({name:'Khác'}),/10 người/)
  room.disconnect(host,start)
  room.tick(start+6500,0)
  assert.equal(room.host,friend.id)
  room.tick(start+36000,0)
  assert.equal(room.players.length,MAX-1)
})
test('Chia vai và không gửi bí mật của mèo khác',()=>{
  for(let size=4;size<=MAX;size++) {
    const {room,all,spy,crew,time}=play(size)
    assert.equal(all.filter(q=>q.spy).length,size<7?1:2)
    assert.throws(()=>room.join({name:'trễ'}),/khởi hành/)
    const view=room.state(crew[0],time)
    assert.equal(view.players.filter(q=>'spy' in q).length,1)
    assert.equal(view.players.filter(q=>q.token||q.assigned).length,0)
    assert.equal(view.players.find(q=>q.id===spy.id).spy,undefined)
    assert.equal(room.state(spy,time).players.filter(q=>q.spy).length,room.spyCount)
    assert.equal(room.state(spy,time).assigned,undefined)
    assert.equal(new Set(view.assigned).size,TASKS)
    assert.equal(view.progress.total,crew.length*TASKS)
  }
})
test('Tầm nhìn, sương mù, khoảng cách, hồi chiêu, dấu vết và hồn ma',()=>{
  const {room,spy,crew:[a,b,c],time}=play()
  Object.assign(spy,center)
  Object.assign(a,center)
  b.x=spy.x+230;b.y=spy.y
  c.x=spy.x+470
  const sees=(p,q)=>room.frame(p,time).positions.some(v=>v.id===q.id)
  assert.ok(sees(a,b))
  assert.ok(!sees(a,c))
  room.action(a,{type:'fog'},time)
  assert.equal(room.fogEnd,0)
  room.action(spy,{type:'fog'},time)
  assert.equal(sees(a,b),false)
  assert.equal(sees(spy,b),true)
  room.action(spy,{type:'kill',id:b.id},time)
  room.action(spy,{type:'kill',id:a.id},time-12000)
  room.action(a,{type:'kill',id:spy.id},time)
  assert.ok(b.alive && a.alive && spy.alive)
  assert.equal(room.state(spy,time).strikes,undefined)
  room.action(spy,{type:'kill',id:a.id},time)
  assert.ok(!a.alive && !sees(spy,a))
  assert.ok(sees(a,c))
  assert.equal(room.bodies.length,1)
  assert.deepEqual(room.state(spy,time).strikes,[{id:a.id,mine:true}])
  assert.deepEqual(room.state(a,time).strikes,[{id:a.id,mine:false}])
  assert.equal(room.state(b,time).strikes,undefined)
  assert.equal(room.state(c,time).strikes,undefined)
  assert.equal(room.state(c,time).players.find(q=>q.id===a.id).alive,undefined)
  room.action(c,{type:'report'},time)
  room.action(a,{type:'report'},time)
  assert.equal(room.phase,'play')
  Object.assign(b,center)
  assert.ok(dist(b,spy)<KILL)
  assert.equal(room.state(b,time+500).strikes,undefined)
  room.action(spy,{type:'kill',id:b.id},time+500)
  assert.ok(b.alive)
  room.action(b,{type:'report'},time+1000)
  assert.equal(room.phase,'meeting')
  room.action(a,{type:'chat',message:'Bí mật'},time+1000)
  room.action(a,{type:'vote',id:spy.id},time+1000)
  assert.equal(room.messages.length,0)
  assert.equal(a.vote,null)
  room.tick(room.until,0)
  assert.equal(room.phase,'tally')
  assert.equal(room.out,null)
  room.tick(room.until,0)
  assert.equal(room.phase,'play')
  assert.equal(room.bodies.length,0)
})
test('Bấm Q một lần khi vừa chạy vào tầm giữa hai khung hình, chưa có mục tiêu',()=>{
  const {room,spy,crew,time}=play()
  const [victim,...others]=crew
  for(const p of others) Object.assign(p,stations[0])
  Object.assign(spy,center)
  Object.assign(victim,{x:center.x+KILL+15,y:center.y})
  room.action(spy,{type:'move',x:1,y:0},time)
  room.action(victim,{type:'move',x:-1,y:0},time)
  room.action(spy,{type:'kill',requestId:1},time+40)
  assert.ok(dist(spy,victim)>110&&dist(spy,victim)<=KILL)
  assert.equal(victim.alive,false)
  assert.equal(room.bodies.length,1)
  assert.equal(victim.motion,null)
  assert.throws(()=>room.action(spy,{type:'kill',auto:true,requestId:2},time+50),/đang hồi/)
  assert.equal(room.bodies.length,1)
})
test('Q ưu tiên người đang được đánh dấu nếu vẫn ở trong tầm',()=>{
  const {room,spy,crew,time}=play()
  Object.assign(spy,center)
  for(const [i,p] of crew.entries()) Object.assign(p,{x:spy.x+i*30,y:spy.y})
  room.action(spy,{type:'kill',auto:true,id:crew[2].id},time)
  assert.deepEqual(room.bodies.map(b=>b.id),[crew[2].id])
})
test('Q tự chọn lại thủy thủ gần nhất, bỏ qua đồng đội, hồn ma và người đã rời phòng',()=>{
  const {room,spy,crew,all,time}=play(9)
  const [far,ghost,left,near,other]=crew
  for(const p of all) Object.assign(p,center)
  for(const p of crew) p.x+=KILL+1
  Object.assign(ghost,{alive:false,x:spy.x+1})
  Object.assign(left,{left:true,x:spy.x+2})
  near.x=spy.x+110
  other.x=spy.x+122
  for(const p of [near,ghost,left]) room.action(p,{type:'kill',auto:true},time)
  assert.equal(room.bodies.length,0)
  room.action(spy,{type:'kill',auto:true,id:far.id},time)
  assert.deepEqual(room.bodies.map(b=>b.id),[near.id])
})
test('Q không xuyên lan can và không mất hồi chiêu khi chưa có ai trong tầm',()=>{
  const {room,spy,crew,time}=play()
  for(const p of crew) Object.assign(p,stations[0])
  Object.assign(spy,{x:1448,y:1177})
  Object.assign(crew[0],{x:1490,y:1210})
  assert.ok(dist(spy,crew[0])<KILL)
  const ready=spy.ready
  const action={type:'kill',auto:true,id:crew[0].id,requestId:1}
  assert.throws(()=>room.action(spy,action,time),/thủy thủ/)
  assert.equal(spy.ready,ready)
  Object.assign(crew[1],{x:1448,y:1060})
  room.action(spy,action,time+10)
  assert.deepEqual(room.bodies.map(b=>b.id),[crew[1].id])
})
test('Bỏ phiếu một lần, hòa phiếu và giới hạn chuông',()=>{
  const {room,all,spy,crew:[a,b,c],time}=play(4)
  Object.assign(a,center)
  room.action(a,{type:'bell'},time)
  assert.equal(room.phase,'meeting')
  for(const p of all) room.action(p,{type:'vote',id:[a,b].includes(p)?spy.id:'skip'},time)
  room.action(c,{type:'vote',id:spy.id},time)
  assert.equal(c.vote,'skip')
  room.tick(time+2000,0)
  assert.equal(room.out,null)
  room.tick(room.until,0)
  Object.assign(a,center)
  room.action(a,{type:'bell'},time+20000)
  assert.equal(room.phase,'play')
  Object.assign(b,center)
  room.action(b,{type:'bell'},time+20000)
  for(const p of all) room.action(p,{type:'vote',id:spy.id},time+20100)
  room.tick(time+20500,0)
  assert.equal(room.out,spy.id)
  room.tick(room.until,0)
  assert.equal(room.phase,'end')
  assert.equal(room.winner,'crew')
  room.action(all[0],{type:'reset'},time+35000)
  assert.equal(room.phase,'lobby')
  room.start(time+40000)
  assert.equal(room.round,2)
  assert.ok(room.players.every(p=>p.alive&&p.bell===1))
})
test('Nội gián thắng khi số hai phe bằng nhau',()=>{
  const {room,spy,crew:[a,b],time}=play(4)
  Object.assign(a,center)
  Object.assign(b,center)
  Object.assign(spy,center)
  room.attack(spy,a,time)
  room.attack(spy,b,time+22000)
  assert.equal(room.phase,'end')
  assert.equal(room.winner,'spy')
  assert.deepEqual(room.state(b,time+22000).strikes.at(-1),{id:b.id,mine:false})
})
test('Nhân chứng thấy cú chém của bot nhưng không nhận danh tính kẻ ra tay',()=>{
  const {room,spy,crew:[victim,witness],time}=play()
  spy.bot=true
  for(const p of [spy,victim,witness]) Object.assign(p,center)
  room.attack(spy,victim,time)
  room.attack(spy,victim,time+1)
  const view=room.state(witness,time)
  assert.deepEqual(view.strikes,[{id:victim.id,mine:false}])
  assert.equal(view.players.find(p=>p.id===spy.id).spy,undefined)
  assert.equal(room.frame(witness,time).strikes,undefined)
})
test('Kiểm tra câu trả lời của cả 3 trò, hồn ma vẫn góp tiến độ',()=>{
  const {room,crew,spy,time}=play(4)
  Object.assign(crew[0],center)
  Object.assign(spy,center)
  room.attack(spy,crew[0],time)
  room.taskCount=3
  for(const p of crew) {
    p.assigned=[0,1,2]
    p.variants=[]
    p.x=1490
    room.action(p,{type:'task',i:0},time)
    assert.equal(p.puzzle,null)
    for(const i of p.assigned) {
      Object.assign(p,{x:stations[i].x,y:stations[i].y})
      room.action(p,{type:'task',i},time)
      const {tiles}=p.puzzle
      assert.throws(()=>room.action(p,{type:'solve',answer:[]},time+1000))
      const answer=i===1?tiles.map(t=>4-t):tiles.map((_,k)=>k).sort((a,b)=>tiles[a]-tiles[b])
      room.action(p,{type:'solve',answer},time+1000)
      assert.ok(!p.puzzle)
    }
  }
  assert.deepEqual(room.progress(),{done:9,total:9})
  assert.equal(room.winner,'crew')
})
test('Bot có thể tự di chuyển, bỏ phiếu và hoàn thành ván',()=>{
  const room=new Room('TEST1')
  for(let i=0;i<5;i++) room.addBot()
  room.start(start)
  for(let n=0;n<6000&&room.phase!=='end';n++) room.tick(start+n*100,0.1)
  assert.equal(room.phase,'end')
  assert.ok(['crew','spy'].includes(room.winner))
})

test('Nhiệm vụ ngụy trang chỉ hiện cho nội gián và không tăng tiến độ chung',()=>{
  const {room,spy,crew,time}=play()
  const before=room.progress()
  assert.equal(room.state(spy,time).cover.assigned.length,TASKS)
  assert.equal(room.state(crew[0],time).cover,undefined)
  spy.assigned=[0]
  spy.variants=[]
  spy.x=room.map.stations[0].x
  spy.y=room.map.stations[0].y
  room.action(spy,{type:'task',i:0},time)
  const {tiles}=room.state(spy,time).puzzle
  const answer=tiles.map((_,i)=>tiles.indexOf(i+1))
  room.action(spy,{type:'solve',answer},time+3000)
  assert.deepEqual(room.state(spy,time).cover.done,[0])
  assert.deepEqual(room.progress(),before)
  assert.equal(room.phase,'play')
})

test('Chơi thử chọn đúng vai với 4 bot và giữ số nội gián',()=>{
  for(const practiceRole of ['spy','crew','random']){
    const room=new Room('TRAIN')
    const host=room.join({type:'create',name:'Cam',practice:true,practiceRole})
    for(let i=0;i<12;i++){
      room.action(host,{type:'start',fill:true},start)
      assert.equal(room.players.filter(p=>p.bot).length,4)
      assert.equal(room.players.filter(p=>p.spy).length,1)
      if(practiceRole!=='random') assert.equal(host.spy,practiceRole==='spy')
      room.reset()
    }
  }
})

test('Phòng có bạn bè bỏ lựa chọn vai luyện tập',()=>{
  const room=new Room('ABCDE')
  room.join({type:'create',name:'Cam',practice:true,practiceRole:'spy'})
  room.join({type:'join',name:'Mực',practice:true,practiceRole:'crew'})
  assert.equal(room.practiceRole,null)
  const normal=new Room('ABCDE')
  normal.join({type:'create',name:'Cam',practiceRole:'spy'})
  assert.equal(normal.practiceRole,null)
})
