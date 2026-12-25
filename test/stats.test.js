import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createClient} from '@libsql/client'
import {createStats,observePlayer,visitGap,expiry} from '../stats.js'
import {statsHandler} from '../stats-http.js'

const id='a'.repeat(32),tab='b'.repeat(32)
function open(t){
  const db=createClient({url:':memory:'})
  t.after(()=>db.close())
  return createStats(db)
}

test('Không cộng hai lần thời gian khi mở nhiều thẻ, bỏ qua khoảng ẩn thẻ',async t=>{
  const stats=open(t)
  const record=(now,stream,active,playing=false)=>stats.record({id,stream,active,playing},now)
  await record(0,'home',true)
  await record(1000,'room',true,true)
  await record(5000,'home',true)
  await record(6000,'room',false)
  await record(8000,'home',false)
  await record(20000,'room',true,true)
  await record(24000,'room',false)
  await record(24000,'room',false)
  const {totals,players:[p]}=await stats.report({},25000)
  assert.equal(p.activeMs,12000)
  assert.equal(p.playMs,9000)
  assert.equal(p.visits,1)
  assert.equal(p.playing,null)
  assert.equal(totals.online,0)
  assert.equal(totals.playMs,9000)
})

test('Mất kết nối không tính giờ treo, quay lại sau 30 phút tạo lượt mới',async t=>{
  const stats=open(t)
  const event={id,stream:tab,active:true}
  await stats.record(event,0)
  assert.equal((await stats.report({},expiry+1)).totals.online,0)
  await stats.record(event,expiry+1)
  await stats.record(event,expiry+2001)
  await stats.record(event,expiry+2001+visitGap)
  const {players:[p]}=await stats.report()
  assert.equal(p.activeMs,2000)
  assert.equal(p.visits,2)
  assert.deepEqual((await stats.report({visitor:p.visitor})).visits.map(v=>v.activeMs),[0,2000])
})

test('Thống kê phòng, ván, tên mèo, bản đồ và nối lại phiên từ máy chủ',async t=>{
  const stats=open(t)
  const player={name:'Cam',online:true},room={phase:'lobby',round:0,mapId:'harbor'}
  let now=0
  const clock={record:event=>stats.record(event,now+=1000)}
  assert.equal(observePlayer(clock,{id},{...player,bot:true},room),undefined)
  assert.equal(observePlayer(clock,undefined,player,room),undefined)
  const first=observePlayer(clock,{id},player,room)
  room.round++
  for(const phase of ['reveal','play','meeting','tally','play']){
    room.phase=phase
    first.refresh()
  }
  first.visibility(false)
  first.refresh(true)
  await first.close()
  const second=observePlayer(clock,{id},player,room)
  room.phase='end'
  second.refresh()
  room.phase='play'
  room.round++
  room.mapId='deck'
  second.refresh()
  await second.close()
  const {players:[p]}=await stats.report({search:'cam'})
  assert.equal(p.rooms,1)
  assert.equal(p.games,2)
  assert.equal(p.playMs,7000)
  assert.equal(p.activeMs,10000)
  assert.equal(p.name,player.name)
  const {visits:[entry]}=await stats.report({visitor:p.visitor})
  assert.deepEqual(entry.maps.split(',').sort(),['deck','harbor'])
  assert.equal(entry.rooms,1)
  assert.equal(entry.games,2)
  await observePlayer(clock,{id:tab},{name:'Cam',online:true},room).close()
  assert.equal((await stats.report({search:'Cam'})).players.length,2)
  assert.equal((await stats.report({search:p.visitor.toUpperCase()})).players.length,1)
})

test('Dữ liệu trong SQLite vẫn đọc được sau khi mở lại',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'meo-test-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const url='file:'+join(dir,'stats.db')
  const first=createClient({url})
  try{await createStats(first).record({id,stream:tab,active:true},150)}
  finally{first.close()}
  const second=createClient({url})
  try{
    const {players:[p]}=await createStats(second).report()
    assert.equal(p.firstSeen,150)
    assert.equal(p.visits,1)
    assert.notEqual(p.visitor,id)
  }finally{second.close()}
})

test('API yêu cầu khóa đọc, hạn chế ghi từ trang chủ và giữ kín mã trình duyệt',async t=>{
  const server=createServer(statsHandler(open(t),'test-only'))
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>new Promise(resolve=>server.close(resolve)))
  const url='http://127.0.0.1:'+server.address().port+'/api/stats'
  const post=data=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  const auth={headers:{Authorization:'Bearer test-only'}}
  assert.equal((await fetch(url)).status,401)
  assert.equal((await fetch(url,{headers:{Authorization:'Bearer wrong-key'}})).status,401)
  assert.equal((await fetch(url+'?offset=-1',auth)).status,400)
  assert.equal((await fetch(url+'?visitor=no',auth)).status,400)
  assert.equal((await post({id,tab:'unknown',active:true})).status,400)
  assert.equal((await post({id,tab,active:1})).status,400)
  assert.equal((await post({id,tab,active:true,name:'Giả',member:'abc',round:2,playing:true,playMs:123})).status,204)
  const response=await fetch(url,auth)
  assert.match(response.headers.get('cache-control'),/no-store/)
  const data=await response.json()
  assert.equal(data.totals.players,1)
  assert.equal(data.totals.games,0)
  assert.equal(data.players[0].name,null)
  assert.equal(data.players[0].playing,0)
  assert.equal(data.players[0].playMs,0)
  assert.ok(!JSON.stringify(data).includes(id))
})
