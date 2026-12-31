import {randomUUID,randomInt} from 'node:crypto'
import {serialize,deserialize} from 'node:v8'
import {WebSocketServer} from 'ws'
import {Room} from './engine.js'

const lifetime=60000
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const makeCode=()=>Array.from({length:5},()=>alphabet[randomInt(alphabet.length)]).join('')
const send=(ws,data)=>{if(ws.readyState===1) ws.send(JSON.stringify(data))}
function unpack(data){
  const room=deserialize(Buffer.from(data))
  return Object.setPrototypeOf(room,Room.prototype)
}

// Commit game events before broadcasting them. A single process can stream
// movement between checkpoints while it has all the active connections.
export function attachCloud(server,db){
  const groups=new Map()
  const wss=new WebSocketServer({server,maxPayload:4096,perMessageDeflate:false})
  let ready,cleanup=0
  const sql=(sql,...args)=>db.execute({sql,args})
  async function init(){
    ready??=sql('CREATE TABLE IF NOT EXISTS game_rooms_v1(code TEXT PRIMARY KEY,rev TEXT,updated INTEGER,data BLOB)').catch(e=>{ready=null;throw e})
    await ready
    if(Date.now()>cleanup){
      cleanup=Date.now()+60000
      await sql('DELETE FROM game_rooms_v1 WHERE updated < ?',Date.now()-lifetime)
    }
  }
  function deliver(group,room){
    for(const ws of group.clients){
      if(ws.readyState!==1) continue
      const p=room.players.find(p=>p.connection===ws.id&&!p.left)
      if(!p){
        if(ws.entered){send(ws,{type:'exit',message:'Bạn đã rời phòng hoặc kết nối ở thẻ khác.'});ws.close()}
        continue
      }
      if(!ws.entered){
        send(ws,{type:'session',code:room.code,token:p.token,lan:null})
        ws.entered=true
      }
      if(ws.bufferedAmount>32768) continue
      if(ws.version!==room.version){
        ws.version=room.version
        send(ws,room.state(p,room.at))
      }else if(room.phase==='play'&&ws.frame!==room.at) send(ws,room.frame(p,room.at))
      ws.frame=room.at
    }
  }
  function apply(room,ws,m,now){
    let p=room.players.find(p=>p.connection===ws.id&&!p.left)
    if(m.type==='disconnect'){
      if(p&&p.online) room.disconnect(p,now)
      return
    }
    if(!p){
      if(ws.entered) return
      if(m.type==='resume'){
        p=room.players.find(q=>!q.bot&&!q.left&&q.token===m.token)
        if(!p) throw Error('Phiên chơi đã hết hạn.')
        p.online=true
        p.motion=null
        room.dirty=true
      }else if(m.type==='join'||m.type==='create') p=room.join(m)
      else return
      p.connection=ws.id
    }else if(m.type==='leave') room.remove(p,now)
    else room.action(p,m,now)
    p.seen=now
  }
  async function sync(g){
    await init()
    let now=Date.now()
    if(!g.row&&!g.create){
      g.row=(await sql('SELECT * FROM game_rooms_v1 WHERE code=? AND updated>?',g.code,now-lifetime)).rows[0]
      g.read=now=Date.now()
      if(!g.row){
        for(const ws of g.clients){
          send(ws,{type:'error',entry:true,message:'Không tìm thấy phòng. Kiểm tra lại mã nhé!'})
          ws.close()
        }
        groups.delete(g.code)
        return
      }
    }
    const room=g.row?unpack(g.row.data):new Room(g.code)
    const elapsed=Math.max(0,now-(room.at||now))
    // A player connected to a different instance must also refresh presence.
    const local=new Set([...g.clients].filter(ws=>ws.readyState===1).map(ws=>ws.id))
    const alone=room.players.every(p=>p.bot||!p.online||local.has(p.connection))
    const refresh=room.players.some(p=>p.online&&now-p.seen>5000&&local.has(p.connection))
    const batch=g.queue.slice()
    const replies=[]
    const owner=room.players.find(p=>p.online&&!p.bot)
    const follower=owner&&!local.has(owner.connection)
    const step=room.phase==='lobby'?3000:follower?1000:room.phase==='play'?50:200
    if(!batch.length&&!refresh&&elapsed<step){
      deliver(g,room)
      if(!g.saving&&now-g.read>=(room.phase==='play'?(alone?800:48):300)) g.row=null
      return
    }
    room.strikes=[]
    for(const p of room.players){
      if(p.bot||!p.online) continue
      if(local.has(p.connection)) p.seen=now
      else if(now-p.seen>14000) room.disconnect(p,now)
    }
    for(const {ws,m} of batch){
      const requestId=Number.isSafeInteger(m.requestId)?m.requestId:undefined
      try{
        apply(room,ws,m,now)
        if(requestId!==undefined) replies.push([ws,{type:'ack',acks:[requestId]}])
        if(m.type==='leave') replies.push([ws,{type:'exit'}])
      }catch(e){
        replies.push([ws,{type:'error',message:e.message,entry:!ws.entered,requestId}])
      }
    }
    room.tick(now,Math.min(.15,elapsed/1000))
    room.at=now
    if(alone&&room.phase==='play'&&!room.dirty&&batch.every(({m})=>m.type==='move')){
      const data=serialize(room)
      g.row.data=data
      g.queue.splice(0,batch.length)
      deliver(g,room)
      // Persist motion in the background. A resume on another instance
      // changes the revision, invalidating our local copy on the next save.
      if(!g.saving&&now-g.read>=500){
        const rev=randomUUID()
        g.saving=sql('UPDATE game_rooms_v1 SET rev=?,updated=?,data=? WHERE code=? AND rev=?',
          rev,now,data,g.code,g.row.rev).then(result=>{
          if(result.rowsAffected){g.row.rev=rev;g.read=now}
          else g.row=null
        }).catch(()=>{g.row=null}).finally(()=>{g.saving=null})
      }
      return
    }
    if(g.saving) return
    if(room.dirty){
      room.version=(room.version||0)+1
      room.dirty=false
    }
    const rev=randomUUID(),data=serialize(room)
    const result=g.create
      ?await sql('INSERT OR IGNORE INTO game_rooms_v1 VALUES (?,?,?,?)',g.code,rev,now,data)
      :await sql('UPDATE game_rooms_v1 SET rev=?,updated=?,data=? WHERE code=? AND rev=?',rev,now,data,g.code,g.row.rev)
    if(!result.rowsAffected){
      g.row=null
      if(g.create) throw Error('code collision')
      return
    }
    g.create=false
    g.row={rev,data}
    g.read=now
    // Give other writers time to read the new revision and commit inputs.
    if(!alone&&room.phase==='play') g.retryAt=Date.now()+Math.min(300,Math.max(50,Date.now()-now))
    g.queue.splice(0,batch.length)
    for(const [ws,msg] of replies) send(ws,msg)
    deliver(g,room)
  }
  function run(g){
    if(g.busy||Date.now()<g.retryAt) return
    if(!g.clients.size&&!g.queue.length){groups.delete(g.code);return}
    g.busy=true
    sync(g).then(()=>{g.errors=0}).catch(e=>{
      console.warn('Room storage unavailable',e.code||e.name)
      g.row=null
      g.retryAt=Date.now()+500
      if(++g.errors>=3){
        for(const ws of g.clients) ws.close(1011)
        groups.delete(g.code)
      }
    }).finally(()=>{g.busy=false})
  }
  wss.on('connection',(ws,req)=>{
    if(req.headers.origin&&!['https://'+req.headers.host,'http://'+req.headers.host].includes(req.headers.origin)) return ws.close(1008)
    ws.id=randomUUID()
    ws.live=true
    ws.on('pong',()=>{ws.live=true})
    ws.on('error',()=>ws.terminate())
    let g,credits=80,last=Date.now()
    ws.on('message',raw=>{
      const now=Date.now()
      credits=Math.min(80,credits+(now-last)*.04)-1
      last=now
      if(credits<0) return
      let m
      try{m=JSON.parse(raw)}catch{return}
      if(typeof m?.type!=='string'||m.type==='disconnect') return
      if(!g){
        if(!['create','join','resume'].includes(m.type)) return
        const create=m.type==='create'
        let code=String(m.code||'').trim().toUpperCase()
        if(create) do{code=makeCode()}while(groups.has(code))
        if(!/^[A-Z2-9]{5}$/.test(code)) return send(ws,{type:'error',entry:true,message:'Mã phòng không hợp lệ.'})
        g=groups.get(code)||{code,create,clients:new Set(),queue:[],read:0,errors:0}
        groups.set(code,g)
        g.clients.add(ws)
      }else if(!ws.entered||['create','join','resume'].includes(m.type)) return
      if(m.type==='ping') return send(ws,{type:'pong'})
      if(g.queue.length>256) return ws.close(1013)
      g.queue.push({ws,m})
      run(g)
    })
    ws.on('close',()=>{
      if(!g||groups.get(g.code)!==g) return
      g.clients.delete(ws)
      g.queue.push({ws,m:{type:'disconnect'}})
      run(g)
    })
  })
  const timer=setInterval(()=>{for(const g of groups.values())run(g)},25)
  const ping=setInterval(()=>{
    for(const ws of wss.clients){
      if(!ws.live) ws.terminate()
      else {ws.live=false;ws.ping()}
    }
  },10000)
  server.once('close',()=>{clearInterval(timer);clearInterval(ping)})
}
