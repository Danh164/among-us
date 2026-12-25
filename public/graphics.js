// Render scale and post effects never change the CSS-pixel camera or input.
export const modes={auto:'Tự động',high:'Cao',low:'Mượt'}
let quality
export function graphics(){
  if(!quality)quality=Object.hasOwn(modes,localStorage.graphics)?localStorage.graphics:'auto'
  return quality
}
export function setGraphics(value){
  if(!Object.hasOwn(modes,value))return
  localStorage.graphics=quality=value
}

export function budget(){
  let level=2,previous,seconds=0,frames=0,slow=0,fast=0
  return (dt,mode)=>{
    if(mode!==previous){
      previous=mode
      level=mode==='low'?0:2
      frames=seconds=slow=fast=0
    }
    // Ignore startup, background tabs and the intentionally throttled menus.
    if(mode!=='auto'||!(dt>0&&dt<=.12))return level
    seconds+=dt
    frames++
    if(seconds<1.25)return level
    const fps=frames/seconds
    slow=fps<43?slow+1:0
    fast=fps>56?fast+1:0
    if(slow>=2&&level>0){level--;slow=fast=0}
    else if(fast>=10&&level<2){level++;fast=slow=0}
    frames=seconds=0
    return level
  }
}
