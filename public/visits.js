// A random browser ID is separate from room codes and resume credentials.
const makeId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
export function visits(send){
  const tab=makeId()
  let enabled=localStorage.statsChoice===undefined
    ? !navigator.globalPrivacyControl&&navigator.doNotTrack!=='1'
    : localStorage.statsChoice==='yes'
  let inRoom=false,visible=!document.hidden,lastHome=false,browserId
  function identity(){
    if(!enabled)return undefined
    browserId??=localStorage.meoVisitor||(localStorage.meoVisitor=makeId())
    return {id:browserId,visible}
  }
  function home(active){
    if(!enabled||(!active&&!lastHome))return
    lastHome=active
    fetch('/api/stats',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id:identity().id,tab,active}),keepalive:true}).catch(()=>{})
  }
  function display(on){
    if(visible===on)return
    visible=on
    if(!enabled)return
    if(inRoom)send({type:'visibility',visible})
    else home(visible)
  }
  document.addEventListener('visibilitychange',()=>display(!document.hidden))
  window.addEventListener('pagehide',()=>display(false))
  window.addEventListener('pageshow',()=>display(!document.hidden))
  setInterval(()=>{if(visible&&!inRoom)home(true)},20000)
  home(visible)
  function change(on){
    if(enabled===on)return
    if(!on){
      if(inRoom)send({type:'visibility',visible:false})
      else home(false)
    }
    enabled=on
    if(!on)browserId=undefined
    if(enabled&&!inRoom)home(visible)
  }
  window.addEventListener('storage',e=>{
    if(e.key!=='statsChoice')return
    change(e.newValue==='yes')
    const button=document.getElementById('stats-choice')
    if(button)button.textContent='Thống kê lượt chơi · '+(enabled?'Bật':'Tắt')
  })
  return {
    identity,
    get enabled(){return enabled},
    toggle(){
      change(!enabled)
      localStorage.statsChoice=enabled?'yes':'no'
      if(!enabled)localStorage.removeItem('meoVisitor')
    },
    room(on){
      if(on===inRoom)return
      inRoom=on
      home(visible&&!on)
    }
  }
}
