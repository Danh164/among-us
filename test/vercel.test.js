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
  async function connect(message) {
    const ws=new WebSocket('ws://'+host+'/api/play',{origin:'http://'+host})
    clients.push(ws)
    await once(ws,'open')
    ws.send(JSON.stringify(message))
    const [data]=await once(ws,'message')
    const session=JSON.parse(data)
    assert.equal(session.type,'session')
    assert.equal(session.lan,null)
    return session
  }
  const room=await connect({type:'create',name:'Cam'})
  const joined=await connect({type:'join',code:room.code,name:'Mực'})
  assert.equal(joined.code,room.code)
  assert.notEqual(joined.token,room.token)
  const [snapshot]=await once(clients[1],'message')
  const lobby=JSON.parse(snapshot)
  assert.equal(lobby.phase,'lobby')
  assert.deepEqual(lobby.players.map(p=>p.name),['Cam','Mực'])
})
