import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {createClient} from '@libsql/client'
import WebSocket from 'ws'
import {attachCloud} from '../cloud-game.js'

test('Hai máy chủ Vercel chia sẻ phòng, tiếp tục sau khi đổi máy chủ',{timeout:12000},async t=>{
  const db=createClient({url:'file::memory:'})
  const sockets=[],servers=[]
  t.after(async()=>{
    for(const ws of sockets) ws.terminate()
    await Promise.all(servers.map(s=>new Promise(done=>s.close(done))))
    db.close()
  })
  for(let i=0;i<2;i++){
    const server=createServer()
    servers.push(server)
    attachCloud(server,db)
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
  }
  function next(ws,accept){
    return new Promise(resolve=>{
      function read(raw){
        const m=JSON.parse(raw)
        if(accept(m)){ws.off('message',read);resolve(m)}
      }
      ws.on('message',read)
    })
  }
  async function enter(i,msg){
    const ws=new WebSocket('ws://127.0.0.1:'+servers[i].address().port+'/api/play')
    sockets.push(ws)
    await once(ws,'open')
    const session=next(ws,m=>m.type==='session')
    const state=next(ws,m=>m.type==='state')
    ws.send(JSON.stringify(msg))
    return {ws,...await session,state:await state}
  }
  const a=await enter(0,{type:'create',name:'Cam'})
  const both=next(a.ws,m=>m.players?.length===2)
  const b=await enter(1,{type:'join',name:'Mực',code:a.code})
  assert.deepEqual((await both).players,b.state.players)
  const started=next(b.ws,m=>m.phase==='reveal')
  a.ws.send(JSON.stringify({type:'start',fill:true}))
  await started
  a.ws.terminate()
  await new Promise(done=>servers[0].close(done))
  const c=await enter(1,{type:'resume',code:a.code,token:a.token})
  assert.equal(c.state.me,a.state.me)
  assert.equal(c.state.phase,'reveal')
  assert.equal(c.state.players.length,5)
  await next(b.ws,m=>m.type==='frame')
})
