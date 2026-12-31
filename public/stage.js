import * as T from '/three.module.min.js'
import {Kit,AnimalModel} from './models.js'
import {scenery} from './scenery.js'
import {cinema} from './cinema.js'
import {graphics,budget} from './graphics.js'

// Orthographic projection keeps the screen-to-floor inverse exact at every zoom.
export const depth=.735
// Warm key, cool skylight and a reflected edge from the surrounding sea.
const lightColors={
  harbor:[0xffe2af,0xfffbff,0xa198cf,0x7eeaff],
  deck:[0xffd399,0xffecdd,0x9583c7,0x8addff],
  glacier:[0xfff5dd,0xe1faff,0x999eea,0x9fffff],
  canal:[0xffdea4,0xc4fffa,0x787baf,0x66ffdf],
  orbit:[0xffe0ff,0xcbdeff,0x915dda,0x5bfaff],
  lotus:[0xffe7b4,0xffedfc,0x5abcaf,0xff90bd],
  caldera:[0xffb582,0xffded7,0xff5534,0xc495ff]
}
export function createStage(canvas,map,preview=false){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:preview})
  if(!gl)return null
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
  const adapt=budget()
  const scene=new T.Scene()
  const kit=new Kit()
  const camera=new T.OrthographicCamera(-1,1,1,-1,10,10000)
  const [key,sky,bounce,rim]=lightColors[map.theme]
  const sun=new T.DirectionalLight(key,2.38)
  const x=map.width/2,z=map.height/2
  sun.position.set(x-1350,1690,z+795)
  sun.target.position.set(x,0,z)
  scene.add(sun,sun.target,new T.HemisphereLight(sky,bounce,1.21))
  const edge=new T.DirectionalLight(rim,1.69)
  edge.position.set(.6,.33,-1)
  scene.add(edge)
  // Architectural shadows are baked by the GPU once. Character contact
  // shadows move with the paws, without a second scene render every frame.
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias=-.00023
  sun.shadow.normalBias=1.6
  Object.assign(sun.shadow.camera,{left:-1900,right:1900,top:1900,bottom:-1900,near:70,far:4800})
  sun.shadow.camera.updateProjectionMatrix()

  const world=scenery(scene,map,kit)
  let effects
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const models=new Map()
  function model(id,skin){
    if(!models.has(id)){
      const k=new AnimalModel(kit,skin)
      models.set(id,k)
      scene.add(k.group)
    }
    return models.get(id)
  }
  let lastWidth=0,lastHeight=0,lastZoom=0,lastLevel=-1,lastMode
  const d=preview?1:depth
  const rise=Math.sqrt(1-d*d)
  function draw(w,h,zoom,tx,ty,dt,time,actors,falls,covered=false){
    if(!w||!h)return
    const mode=preview?'low':graphics(),level=adapt(covered?0:dt,mode)
    if(w!==lastWidth||h!==lastHeight||zoom!==lastZoom||level!==lastLevel||mode!==lastMode) {
      const limit=mode==='high'?4400000:[1250000,2000000,2650000][level]
      const ratio=preview?1:Math.min(window.devicePixelRatio,[1,1.35,2][level],Math.sqrt(limit/(w*h)))
      renderer.setDrawingBufferSize(w,h,ratio)
      if(level<2&&effects){effects.dispose();effects=null}
      if(level>0)world.reflect(renderer)
      else world.clearReflection()
      lastMode=mode
      lastLevel=level
      lastWidth=w;lastHeight=h;lastZoom=zoom
      camera.right=w/(2*zoom);camera.left=-camera.right
      camera.top=h/(2*zoom);camera.bottom=-camera.top
      camera.updateProjectionMatrix()
    }
    const cx=(w*.5-tx)/zoom,cz=(h*.5-ty)/(zoom*d)
    camera.position.set(cx,3750*d,cz+3750*rise)
    camera.rotation.x=-Math.asin(d)
    const clock=reduced.matches?0:time
    world.update(clock,actors)
    for(const [id,k] of models) if(!actors.has(id)) k.group.visible=false
    for(const [id,a] of actors) model(id,a.skin).move(a,dt,clock,camera.rotation.x)
    if(falls) for(const [id,a] of falls) model(id,a.skin).fall(a)
    if(level===2){
      effects??=cinema(renderer,camera,world.atmosphere)
      effects.draw(scene,cx,cz,d)
    }else renderer.render(scene,camera)
  }
  function dispose(){
    effects?.dispose()
    world.clearReflection()
    const resources=new Set()
    scene.traverse(object=>{
      if(object.isInstancedMesh) object.dispose()
      if(object.geometry)resources.add(object.geometry)
      if(object.material){
        resources.add(object.material)
        if(object.material.map)resources.add(object.material.map)
        for(const uniform of Object.values(object.material.uniforms||{})){
          if(uniform.value?.isTexture)resources.add(uniform.value)
        }
      }
    })
    for(const r of resources)r.dispose()
    kit.dispose()
    sun.shadow.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return {draw,dispose,depth:d}
}


// Keep a single small portrait renderer while switching species.
export function previewAnimal(container){
  if(!container.isConnected)return
  const canvas=document.createElement('canvas')
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!gl)return
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  renderer.setSize(320,320,false)
  const kit=new Kit(),scene=new T.Scene()
  const camera=new T.OrthographicCamera(-57,57,57,-57,1,1000)
  camera.position.set(0,184,275)
  camera.lookAt(0,51,0)
  const key=new T.DirectionalLight(0xfff2d7,2.25)
  key.position.set(-1,2,1)
  const rim=new T.DirectionalLight(0x9aefff,1.35)
  rim.position.set(.8,1,-1)
  scene.add(key,rim,new T.HemisphereLight(0xfffbff,0xe6c0ee,1.85))
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const variants=new Map()
  let prev=-1,animal,last=0
  function frame(time){
    if(!container.isConnected||gl.isContextLost()){
      for(const model of variants.values()) model.group.traverse(m=>{
        m.geometry?.dispose()
        if(m.material&&m.material!==kit.material)m.material.dispose()
      })
      kit.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
      return
    }
    requestAnimationFrame(frame)
    const skin=Number(container.dataset.skin)
    if(skin===prev&&(reduced.matches||time-last<32))return
    if(prev!==skin){
      if(animal)scene.remove(animal.group)
      if(!variants.has(skin))variants.set(skin,new AnimalModel(kit,skin))
      animal=variants.get(skin)
      scene.add(animal.group)
      prev=skin
    }
    const dt=Math.min(.06,(time-last)/1000)
    last=time
    animal.move({x:0,y:0,ghost:false},dt)
    animal.shadow.visible=false
    animal.body.rotation.y=reduced.matches?0:Math.sin(time/1150)*.43
    renderer.render(scene,camera)
  }
  frame(performance.now())
  container.append(canvas)
}
