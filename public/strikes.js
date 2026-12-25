import {animal,ghostAnimal} from './art.js'
import {clamp} from './rules.js'

const unit=t=>clamp(t,0,1)
const arc=t=>4*t*(1-t)
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches

// The first 120 ms are the blade's approach. The head then follows a
// ballistic arc and a smaller bounce. SVG and WebGL share the same pose.
export function strikePose(seconds) {
  const t=seconds-.12,flight=unit(t/.62),bounce=unit((t-.62)/.24)
  return {
    cut:t>=0,fall:unit(t/.43)**2,
    x:66*flight+24*bounce,
    lift:96*arc(flight)-25*flight+14*arc(bounce),
    spin:422*flight+28*bounce
  }
}

const pool='<g class="pool" fill="#aa0828" stroke="#560728" stroke-width="3"><path d="M-89-3Q-71-25-32-18Q-7-29 24-11Q68-20 84-3Q116 13 69 13Q38 31 2 15Q-41 26-48 13Q-106 13-89-3Z"/><ellipse cx="-100" cy="13" rx="9" ry="4"/><ellipse cx="94" cy="18" rx="12" ry="4"/><path fill="#f33739" stroke="none" d="M-66 4Q-37 9-31 1Q-33 12-66 4M30 13Q60 12 68 3Q65 16 30 13"/></g>'
const blade=`<g class="blade" transform="translate(0 -45) rotate(-13)">
  <path fill="#a00023" d="M-295-32Q-92 27 279-42L131-4 212-14Q-35 56-295-32"/>
  <path fill="#ff3441" d="M-270-27Q-50 24 274-43Q-16 51-270-27"/>
  <path fill="#fffbea" d="M-309-31Q-22 20 276-43Q-38 40-309-31M-114-20Q103-9 230-49Q81-5-114-20"/>
  <path fill="#fff" d="M-53-26L-8-5 3-61 8-10 65-26 24-2 70 13 12 8 6 50-6 8-62 29-25 4Z"/>
</g>`

function illustration(skin,animated,soul=false) {
  return `<svg class="impact" viewBox="-210 -250 420 320" aria-hidden="true">
    ${pool}
    <g transform="translate(-71 -142)">${animal(skin,true)}</g>
    ${soul?`<g class="soul" opacity="0">${ghostAnimal(skin)}</g>`:''}
    ${animated?`<g class="spray">${Array.from({length:30},(_,i)=>
      `<path fill="${i%7===0?'#ffdf75':i%3?'#e30831':'#880926'}" d="M-16 0Q6 -6 6 0T-16 0"/>`).join('')}</g>${blade}`:''}
  </svg>`
}

function rig(el) {
  return {
    el,head:el.querySelector('.animal-head'),body:el.querySelector('.animal-body'),
    pool:el.querySelector('.pool'),blade:el.querySelector('.blade'),
    spray:el.querySelector('.spray'),soul:el.querySelector('.soul'),
    drops:[...el.querySelectorAll('.spray path')].map((drop,i)=>({
      drop,dx:Math.cos(i*2.4)*(110+i*6),dy:-55-(i*137%340),size:.45+i%5*.17
    }))
  }
}
function draw(r,t) {
  const pose=strikePose(t)
  const {cut,x,lift,spin,fall}=pose
  r.el.classList.toggle('severed',cut)
  r.head.setAttribute('transform',`translate(${x} ${-lift}) rotate(${spin} 71 58)`)
  r.body.setAttribute('transform',`translate(${-23*fall} ${-19*fall}) rotate(${-71*fall} 70 137)`)
  const spread=unit((t-.12)/.52)
  r.pool.setAttribute('transform',`scale(${spread} ${spread})`)
  if(r.soul){
    const rise=unit((t-.54)/.86)
    const k=.25+.46*rise
    r.soul.setAttribute('opacity',unit(rise*4))
    r.soul.setAttribute('transform',`translate(${-52+12*Math.sin(rise*5)} ${-32-138*rise}) scale(${k}) translate(-88 -101)`)
  }
  if(!r.blade) return pose
  const sweep=unit(t/.14),fade=unit((.42-t)/.24)
  r.blade.setAttribute('transform',`translate(${(sweep-1)*420} -45) rotate(-13) scale(${.45+.55*sweep} ${fade})`)
  r.blade.style.opacity=fade*sweep
  const spray=unit((t-.12)/.67)
  r.spray.style.display=spray>0&&spray<1?'':'none'
  if(spray>0&&spray<1) r.drops.forEach(({drop,dx,dy,size})=>{
    const px=dx*spray,py=-43+dy*spray+300*spray**2
    const scale=py>5?0:size*unit((1-spray)*2)
    drop.setAttribute('transform',`translate(${px} ${py}) rotate(${Math.atan2(dy+600*spray,dx)*180/Math.PI}) scale(${scale})`)
  })
  return pose
}

export function remains(skin) {
  const el=document.createElement('div')
  el.className='remains'
  el.innerHTML=illustration(skin,false)
  draw(rig(el),1)
  return el
}

export function startFall(world,b,skin) {
  if(reduced()||document.hidden) return
  const el=document.createElement('div')
  el.className='falling'
  el.style.cssText=`left:${b.x}px;top:${b.y}px`
  el.innerHTML=illustration(skin,true)
  const r=rig(el)
  draw(r,0)
  world.append(el)
  const start=performance.now()
  return {...b,skin,el,update(at){
    const t=(at-start)/1000
    if(t>=1) return false
    this.pose=draw(r,t)
    return true
  }}
}

export function closeStrike() {
  document.getElementById('strike-scene')?.remove()
}

// A short portrait cut-in is independent of the deck, so even the final
// victim sees the hit when the server goes straight to the results.
export function showStrike(skin,mine) {
  closeStrike()
  const el=document.createElement('div')
  el.id='strike-scene'
  el.innerHTML=`<div class="burst"></div>${illustration(skin,true,!mine)}
    <strong>${mine?'Hạ gục!':'Bạn đã bị hạ!'}</strong>`
  document.body.append(el)
  const r=rig(el),start=performance.now(),still=reduced()
  function step(at) {
    if(!el.isConnected) return
    const t=(at-start)/1000
    if(t>=1.45) return el.remove()
    draw(r,still?1:t)
    el.style.opacity=unit((1.45-t)/.25)
    if(still) setTimeout(()=>el.remove(),1050)
    else requestAnimationFrame(step)
  }
  step(start)
}
