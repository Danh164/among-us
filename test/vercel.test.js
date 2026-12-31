import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import WebSocket from 'ws'
import server from '../api/play.js'

test('WebSocket /api/play tạo phòng và đồng bộ hai người chơi', {timeout: 7500}, async t => {
  const clients=[]
  t.after(async()=>{
    for(const ws of clients) ws.terminate()
    await new Promise(resolve=>server.close(resolve))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const host='127.0.0.1:'+server.address().port
  function nextState(ws,accept=()=>true) {
    return new Promise(resolve => {
      const onMessage = data => {
        const msg = JSON.parse(data)
        if (msg.type !== 'state'||!accept(msg)) return
        ws.off('message', onMessage)
        resolve(msg)
      }
      ws.on('message', onMessage)
    })
  }
  async function connect(message) {
    const ws=new WebSocket('ws://'+host+'/api/play',{origin:'http://'+host})
    clients.push(ws)
    await once(ws,'open')
    // The welcome packet and first snapshot can share a TCP read.
    const firstState=nextState(ws)
    const welcome=once(ws,'message')
    ws.send(JSON.stringify(message))
    const [data]=await welcome
    const session=JSON.parse(data)
    assert.equal(session.type,'session')
    assert.equal(session.lan,null)
    return {...session,firstState,ws}
  }
  const room=await connect({type:'create',name:'Cam'})
  const joined=await connect({type:'join',code:room.code,name:'Mực'})
  assert.equal(joined.code,room.code)
  assert.notEqual(joined.token,room.token)
  const lobby=await joined.firstState
  assert.equal(lobby.phase,'lobby')
  assert.deepEqual(lobby.players.map(p=>p.name),['Cam','Mực'])

  await t.test('Chỉ người gửi nhận xác nhận cùng trạng thái mới',async()=>{
    const hostUpdate=nextState(room.ws,s=>s.players.length===3)
    const guestUpdate=nextState(joined.ws)
    room.ws.send(JSON.stringify({type:'bot',requestId:1}))
    const [own,other]=await Promise.all([hostUpdate,guestUpdate])
    assert.deepEqual(own.acks,[1])
    assert.equal(own.players.length,3)
    assert.deepEqual(own.players,other.players)
    assert.equal(other.acks,undefined)
  })

  await t.test('Thao tác bị bỏ qua vẫn kết thúc trạng thái chờ',async()=>{
    const reply=once(joined.ws,'message')
    joined.ws.send(JSON.stringify({type:'bot',requestId:2}))
    assert.deepEqual(JSON.parse((await reply)[0]),{type:'ack',acks:[2]})
  })

  await t.test('Lỗi trả về đúng mã yêu cầu',async()=>{
    const reply=once(room.ws,'message')
    room.ws.send(JSON.stringify({type:'start',requestId:3}))
    const error=JSON.parse((await reply)[0])
    assert.equal(error.type,'error')
    assert.equal(error.requestId,3)
  })

  await t.test('Kiểm tra kết nối và vào lại đúng ghế sau khi đổi mạng',async()=>{
    const reply=once(joined.ws,'message')
    joined.ws.send(JSON.stringify({type:'ping'}))
    assert.equal(JSON.parse((await reply)[0]).type,'pong')
    const offline=nextState(room.ws,s=>s.players.some(p=>p.id===lobby.me&&!p.online))
    joined.ws.terminate()
    await offline
    const resumed=await connect({type:'resume',code:room.code,token:joined.token})
    const snapshot=await resumed.firstState
    assert.equal(snapshot.me,lobby.me)
    assert.equal(snapshot.players.length,3)
    assert.ok(snapshot.players.find(p=>p.id===lobby.me).online)
  })
})
