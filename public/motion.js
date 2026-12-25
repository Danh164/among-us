import {clamp, dist, movement, remaining, step, travelDistance, walk} from './rules.js'

// Local input uses performance.now(). Server timestamps are only compared
// with one another so clock offset and the return trip don't change speed.
export class LocalMotion {
  inputs=[]
  constructor(map,frame,id) {
    this.map=map
    this.id=id
    this.seq=frame.seq
    this.pos={...frame.positions.find(p=>p.id===id)}
    this.halt()
  }
  halt() {
    this.inputs.length=0
    this.motion=null
    this.auto=false
    this.pathError=0
    this.error={x:0,y:0}
  }
  input(msg,at) {
    const cmd={...msg,seq:++this.seq,type:'move'}
    this.inputs.push({...cmd,at})
    if(this.inputs.length>64) this.inputs.shift()
    this.motion=movement(this.pos,msg,this.map,at)
    this.auto=!!this.motion?.path
    this.pathError=0
    if(this.auto||!this.motion) this.error={x:0,y:0}
    return cmd
  }
  correct(frame,player,at) {
    if(frame.now<=this.lastFrame) return
    this.lastFrame=frame.now
    const point=frame.positions.find(p=>p.id===this.id)
    if(!point) return
    const inputs=this.inputs
    while(inputs.length&&inputs[0].seq<frame.seq) inputs.shift()
    const ack=inputs[0]
    if(ack&&frame.seq!==ack.seq) return
    if(!frame.moving) {
      // A late stop must never cancel a more recent press or destination.
      if(inputs.length>1) return
      this.halt()
      this.error={x:point.x-this.pos.x,y:point.y-this.pos.y}
      return
    }
    if(!ack) return
    const age=frame.now-frame.inputAt
    const start=Number.isFinite(age)?Math.min(at,ack.at+age):at
    if(at-start>1200) return
    // Compare distances along a route so corrections cannot cut corners.
    if(this.auto) {
      if(ack.seq!==this.seq||frame.remaining==null||!this.motion) return
      const lead=travelDistance(player,frame.now,frame.now+at-start)
      this.pathError=remaining(this.pos,this.motion.path)-Math.max(0,frame.remaining-lead)
      return
    }
    if(!this.motion||inputs.some(m=>m.to)) return
    // Replay directions newer than this snapshot, including joystick turns
    // that are still in flight.
    const projected={...point}
    let cursor=start
    for(const [i,input] of inputs.entries()) {
      const end=clamp(inputs[i+1]?.at??at,cursor,at)
      const distance=travelDistance(player,frame.now+cursor-start,frame.now+end-start)
      step(projected,input,distance,this.map)
      cursor=end
    }
    this.error={x:projected.x-this.pos.x,y:projected.y-this.pos.y}
  }
  update(dt,player,now) {
    const amount=1-Math.exp(-dt*12)
    const distance=travelDistance(player,now-dt*1000,now)
    const correction=clamp(this.pathError*amount,-distance*.35,distance*.35)
    this.pathError-=correction
    this.motion=step(this.pos,this.motion,distance+correction,this.map)
    const error=Math.hypot(this.error.x,this.error.y)
    if(error>.5) {
      // Limit the correction vector, not each axis. Continuing to walk
      // must always move forward, even if the server was briefly stalled.
      const k=Math.min(amount,distance*(this.motion ? .35 : .65)/error)
      // Slide along bridge edges just like ordinary movement.
      walk(this.pos,this.error.x,this.error.y,error*k,this.map,false)
      this.error.x*=1-k
      this.error.y*=1-k
    }
    return this.pos
  }
}

// Buffer two server ticks for other players, using arrival jitter only
// to adjust the clock slowly instead of snapping on each packet.
export class RemoteMotion {
  history=[]
  push(frame,at) {
    if(frame.now<=this.history.at(-1)?.now) return
    const offset=at-frame.now
    if(this.offset==null||Math.abs(this.offset-offset)>300) this.offset=offset
    else this.offset+=clamp(offset-this.offset,-4,4)*0.2
    this.history.push(frame)
    if(this.history.length>12) this.history.shift()
  }
  sample(at) {
    const frames=this.history
    const t=clamp(at-this.offset-95,this.playhead??frames[0].now,frames.at(-1).now)
    this.playhead=t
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
