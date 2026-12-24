import {clamp, dist, inside, movement, step, speedOf} from './rules.js'

// Draw our own input immediately. When a server frame acknowledges it,
// project the frame by the measured round trip and ease out any error.
export class LocalMotion {
  constructor(map,frame,id) {
    this.map=map
    this.id=id
    this.seq=frame.seq
    this.pos={...frame.positions.find(p=>p.id===id)}
    this.lead=40
    this.motion=null
    this.error={x:0,y:0}
  }
  input(msg,at) {
    this.seq++
    this.sent=at
    this.motion=movement(this.pos,msg,this.map,at)
    this.error={x:0,y:0}
    return {...msg,seq:this.seq,type:'move'}
  }
  correct(frame,player,at,now) {
    const point=frame.positions.find(p=>p.id===this.id)
    if(!point) return
    if(dist(point,this.pos)>250) {
      this.pos={...point}
      this.motion=null
      this.error={x:0,y:0}
      return
    }
    if(frame.seq!==this.seq&&at-this.sent<600) return
    if(frame.seq===this.seq&&this.sent!=null&&this.ack!==frame.seq) {
      const sample=clamp(at-this.sent-24,0,260)
      this.lead=this.ack==null?sample:0.75*this.lead+0.25*sample
      this.ack=frame.seq
    }
    const projected={...point}
    if(!frame.moving) this.motion=null
    if(this.motion) {
      const m=this.motion.path?{path:this.motion.path.slice()}:this.motion
      step(projected,m,this.lead*speedOf(player,now)/1000,this.map)
    }
    this.error={x:projected.x-this.pos.x,y:projected.y-this.pos.y}
  }
  update(dt,player,now) {
    this.motion=step(this.pos,this.motion,dt*speedOf(player,now),this.map)
    const amount=1-Math.exp(-dt*12)
    const x=this.pos.x+this.error.x*amount,y=this.pos.y+this.error.y*amount
    if(inside({x,y},this.map)) {
      this.pos.x=x;this.pos.y=y
    }
    this.error.x*=1-amount
    this.error.y*=1-amount
    return this.pos
  }
}

// Buffer two server ticks for other players, using arrival jitter only
// to adjust the clock slowly instead of snapping on each packet.
export class RemoteMotion {
  history=[]
  push(frame,at) {
    const offset=at-frame.now
    if(this.offset==null||Math.abs(this.offset-offset)>300) this.offset=offset
    else this.offset+=clamp(offset-this.offset,-4,4)*0.2
    this.history.push(frame)
    if(this.history.length>12) this.history.shift()
  }
  sample(at) {
    const t=at-this.offset-95
    const frames=this.history
    while(frames.length>2&&frames[1].now<=t) frames.shift()
    const [a,b]=frames
    if(!b||b.now<=a.now||t>=b.now) return (b||a).positions
    const blend=clamp((t-a.now)/(b.now-a.now),0,1)
    return b.positions.map(p=>{
      const prev=a.positions.find(q=>q.id===p.id)
      if(!prev||dist(prev,p)>160) return p
      return {id:p.id,x:prev.x+(p.x-prev.x)*blend,y:prev.y+(p.y-prev.y)*blend}
    })
  }
}
