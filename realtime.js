import { randomInt } from 'node:crypto'
import { WebSocketServer, WebSocket } from 'ws'
import { Room } from './engine.js'
import { observePlayer } from './stats.js'

export function attachGame(server,{lanUrl=null, local=false,stats=null}={}) {
  const wss=new WebSocketServer({server, maxPayload:4096, perMessageDeflate:false})
  // Accept the original LAN endpoint as well as the Vercel Function path.
  if(local) wss.shouldHandle=req=>['/play','/api/play'].includes(req.url.split('?')[0])
  const rooms=new Map()
  const sockets=new Map()
  function roomCode(){
    const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    let code
    do {code=Array.from({length:5},()=>alphabet[randomInt(alphabet.length)]).join('')} while(rooms.has(code))
    return code
  }
  function send(ws,msg) {
    if(ws.readyState===WebSocket.OPEN) ws.send(JSON.stringify(msg))
  }
  wss.on('connection',(ws,req)=>{
    if(req.headers.origin && !['http://'+req.headers.host,'https://'+req.headers.host].includes(req.headers.origin)) return ws.close(1008)
    let room, player, last=Date.now(), credits=80
    ws.live=true
    ws.on('pong',()=>{ws.live=true})
    ws.on('error',()=>ws.terminate())
    ws.on('message',buf=>{
      const now=Date.now()
      credits=Math.min(80,credits+(now-last)*0.04)-1
      last=now
      if(credits<0) return
      let m
      try { m=JSON.parse(buf.toString()) } catch { return }
      if(!m||typeof m.type!=='string') return
      const requestId=Number.isSafeInteger(m.requestId)?m.requestId:undefined
      try {
        if(!player) {
          if(!['create','join','resume'].includes(m.type)) return
          let code=String(m.code||'').trim().toUpperCase()
          if(m.type==='create') code=roomCode()
          room=m.type==='create'?new Room(code):rooms.get(code)
          if(!room) throw Error('Không tìm thấy phòng. Kiểm tra lại mã nhé!')
          if(m.type==='resume') {
            const p=room.players.find(q=>q.token===m.token&&!q.bot&&!q.left)
            if(!p) throw Error('Phiên chơi đã hết hạn.')
            const old=sockets.get(p)
            if(old) {
              old.observer?.close()
              send(old,{type:'exit',message:'Mèo này đã vào phòng ở thẻ khác.'})
              old.close()
            }
            player=p
            p.online=true
            p.motion=null
          } else player=room.join(m)
          rooms.set(code,room)
          sockets.set(player,ws)
          ws.observer=observePlayer(stats,m.visitor,player,room)
          room.dirty=true
          const localHost=/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host)
          send(ws,{type:'session',code,token:player.token,lan:localHost?lanUrl:null})
        } else if(sockets.get(player)===ws&&!player.left) {
          if(m.type==='visibility'){
            if(typeof m.visible==='boolean')ws.observer?.visibility(m.visible)
          } else if(m.type==='leave') {
            ws.observer?.close()
            room.remove(player,now)
            sockets.delete(player)
            player=null
            send(ws,{type:'exit'})
          } else {
            room.action(player,m,now)
            // Acknowledge only to the sender, alongside the resulting snapshot.
            // An ignored action (e.g. out of range) may produce no snapshot.
            if(requestId!==undefined) {
              if(room.dirty) (ws.acks??=[]).push(requestId)
              else send(ws,{type:'ack',acks:[requestId]})
            }
          }
        }
      } catch(e) {
        send(ws,{type:'error',message:e.message,entry:!player,requestId})
      }
    })
    ws.on('close',()=>{
      ws.observer?.close()
      if(player&&sockets.get(player)===ws) {
        sockets.delete(player)
        if(!player.left) room.disconnect(player,Date.now())
      }
    })
  })
  let prev=Date.now()
  const frames=setInterval(()=>{
    const now=Date.now()
    const dt=Math.min(0.15,(now-prev)/1000)
    prev=now
    for(const [p,ws] of sockets) {
      if(p.left) {
        ws.observer?.close()
        sockets.delete(p)
        send(ws,{type:'exit',message:'Bạn đã rời phòng.'})
        ws.close()
      }
    }
    for(const room of rooms.values()) {
      room.tick(now,dt)
      if(!room.players.some(q=>!q.bot&&!q.left)) {
        rooms.delete(room.code)
        continue
      }
      if(!room.dirty&&room.phase!=='play') continue
      for(const p of room.players) {
        const ws=sockets.get(p)
        if(!ws) continue
        if(room.dirty) {
          ws.observer?.refresh()
          const state=room.state(p,now)
          state.acks=ws.acks
          ws.acks=undefined
          send(ws,state)
        }
        else if(ws.bufferedAmount<16384) send(ws,room.frame(p,now))
      }
      room.strikes.length=0
      room.dirty=false
    }
  },50)
  const ping=setInterval(()=>{
    for(const ws of wss.clients) {
      if(!ws.live) ws.terminate()
      else {ws.observer?.refresh(true);ws.live=false; ws.ping()}
    }
  },15000)

  server.once('close',()=>{
    clearInterval(frames)
    clearInterval(ping)
  })
}
