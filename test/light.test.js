import test from 'node:test'
import assert from 'node:assert/strict'
import {Room} from '../engine.js'
import {LIGHT_TIME,REACH,maps} from '../public/rules.js'

const now=60000
function fog(mapId='deck'){
  const room=new Room('LIGHT')
  for(let i=0;i<6;i++)room.join({name:'Mèo '+i})
  room.mapId=mapId
  room.start(0)
  room.tick(room.until,0)
  const spy=room.players.find(p=>p.spy)
  const crew=room.players.filter(p=>!p.spy)
  for(const p of room.players) Object.assign(p,room.map.center)
  room.action(spy,{type:'fog'},now)
  return {room,spy,crew}
}
const light={type:'light'}

test('Đèn ở chuông khôi phục tầm nhìn cả đội, không tốn lượt gọi họp hay thay đổi hồi chiêu',()=>{
  for(const mapId of Object.keys(maps)){
    const {room,spy,crew:[a,b,c]}=fog(mapId)
    const before=room.fogReady
    c.x+=235
    const visible=()=>room.frame(b,now+LIGHT_TIME).positions.some(p=>p.id===c.id)
    assert.ok(!visible())
    room.action(a,light,now)
    room.action(a,light,now+200)
    room.action(b,light,now+300)
    assert.equal(room.state(a,now+400).lightUntil,now+LIGHT_TIME)
    assert.equal(room.state(spy,now+400).lightUntil,undefined)
    room.tick(now+LIGHT_TIME-1,.05)
    assert.ok(!visible())
    room.tick(now+LIGHT_TIME,.05)
    assert.ok(visible())
    assert.equal(room.fogEnd,0)
    assert.equal(room.fogReady,before)
    assert.equal(a.bell,1)
    assert.equal(b.lightUntil,0)
    room.action(spy,{type:'fog'},now+LIGHT_TIME+1)
    assert.equal(room.fogEnd,0)
    room.action(a,light,now+LIGHT_TIME+2)
    assert.equal(a.lightUntil,0)
  }
})
test('Chặn thắp đèn từ xa, khi sắp hết sương, đang làm nhiệm vụ, đã chết hoặc là nội gián',()=>{
  const {room,spy,crew:[far,ghost,busy,late]}=fog()
  far.x+=REACH+1
  ghost.alive=false
  busy.puzzle={i:0}
  for(const p of [spy,far,ghost,busy,late]){
    room.action(p,light,p===late?room.fogEnd-LIGHT_TIME:now)
    assert.equal(p.lightUntil,0)
  }
})
test('Di chuyển, mất kết nối, bị hạ và họp đều ngắt thắp đèn',()=>{
  const {room,spy,crew:[a,b,c,d]}=fog()
  for(const p of [a,b,c])room.action(p,light,now)
  room.action(a,{type:'move',seq:1,x:1,y:0},now+40)
  room.disconnect(b,now+80)
  room.attack(spy,c,now+200)
  room.tick(now+LIGHT_TIME,.05)
  assert.equal(room.fogEnd,now+10000)
  for(const p of [a,b,c])assert.equal(p.lightUntil,0)
  room.action(d,light,now+LIGHT_TIME)
  room.meet(d,null,now+LIGHT_TIME+200)
  assert.equal(d.lightUntil,0)
})
test('Chỉ một mèo máy ở gần đèn chủ động giúp đội khi sương kéo dài',()=>{
  const {room,crew:[a,b]}=fog()
  a.bot=b.bot=true
  room.tick(now+3100,.05)
  assert.ok(a.lightUntil)
  assert.equal(b.lightUntil,0)
  room.tick(now+3100+LIGHT_TIME,.05)
  assert.equal(room.fogEnd,0)
})
