import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { networkInterfaces } from 'node:os'
import { randomInt } from 'node:crypto'
import { WebSocketServer, WebSocket } from 'ws'
import { Room } from './engine.js'

const port = Number(process.env.PORT || 3000)
const ip = Object.entries(networkInterfaces()).sort(([a],[b])=>Number(b==='en0')-Number(a==='en0'))
  .flatMap(([,list])=>list).find(v=>!v.internal&&v.family==='IPv4'&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(v.address))?.address
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.wav':'audio/wav'}
const root=resolve(import.meta.dirname,'public')
const modules=resolve(import.meta.dirname,'node_modules')
const server=createServer(async(req,res)=>{
  try {
    let path=new URL(req.url,'http://localhost').pathname
    if(path==='/') path='/index.html'
    const ext=extname(path)
    if(!Object.hasOwn(types,ext)) throw Error()
    let file=resolve(root,'.'+path)
    if(!file.startsWith(root+'/')) throw Error()
    if(path==='/qr.mjs') file=modules+'/qrcode-generator/dist/qrcode.mjs'
    if(/^\/fonts\/(nunito|baloo-2)\/(index\.css|files\/[\w-]+\.woff2)$/.test(path)) file=modules+'/@fontsource-variable/'+path.slice(7)
    const content=await readFile(file)
    res.writeHead(200,{'Content-Type':types[ext],'Cache-Control':/png|woff2|wav/.test(ext)?'public, max-age=86400':'no-cache','X-Content-Type-Options':'nosniff'})
    res.end(content)
  } catch {
    res.writeHead(404)
    res.end('404')
  }
})
const wss=new WebSocketServer({server, path:'/play', maxPayload:4096, perMessageDeflate:false})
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
            send(old,{type:'exit',message:'Mèo này đã vào phòng ở thẻ khác.'})
            old.close()
          }
          player=p
          p.online=true
          p.motion=null
        } else player=room.join(m)
        rooms.set(code,room)
        sockets.set(player,ws)
        room.dirty=true
        const local=/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host)
        send(ws,{type:'session',code,token:player.token,lan:local&&ip?'http://'+ip+':'+port:null})
      } else if(sockets.get(player)===ws&&!player.left) {
        if(m.type==='leave') {
          room.remove(player,now)
          sockets.delete(player)
          player=null
          send(ws,{type:'exit'})
        } else {
          room.action(player,m,now)
        }
      }
    } catch(e) {
      send(ws,{type:'error',message:e.message,entry:!player})
    }
  })
  ws.on('close',()=>{
    if(player&&sockets.get(player)===ws) {
      sockets.delete(player)
      if(!player.left) room.disconnect(player,Date.now())
    }
  })
})
let prev=Date.now()
setInterval(()=>{
  const now=Date.now()
  const dt=Math.min(0.15,(now-prev)/1000)
  prev=now
  for(const [p,ws] of sockets) {
    if(p.left) {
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
      if(room.dirty) send(ws,room.state(p,now))
      else if(ws.bufferedAmount<16384) send(ws,room.frame(p,now))
    }
    room.dirty=false
  }
},50)
setInterval(()=>{
  for(const ws of wss.clients) {
    if(!ws.live) ws.terminate()
    else {ws.live=false; ws.ping()}
  }
},15000)
server.listen(port,process.env.HOST||'0.0.0.0',()=>{
  console.log('Mèo Nội Gián • http://localhost:'+port)
  if(ip) console.log('Cùng Wi-Fi • http://'+ip+':'+port)
})
