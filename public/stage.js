import * as T from '/three.module.min.js'
import {Kit,Kitten} from './models.js'
import {scenery} from './scenery.js'

// Orthographic projection keeps the screen-to-floor inverse exact at every zoom.
export const depth=.735
export function createStage(canvas,map,preview=false){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:preview})
  if(!gl)return null
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
  renderer.setPixelRatio(preview?1:Math.min(1.6,window.devicePixelRatio))
  const scene=new T.Scene()
  const kit=new Kit()
  const camera=new T.OrthographicCamera(-1,1,1,-1,10,10000)
  const sun=new T.DirectionalLight(0xfff1dd,2.05)
  const x=map.width/2,z=map.height/2
  sun.position.set(x-970,1950,z+590)
  sun.target.position.set(x,0,z)
  scene.add(sun,sun.target,new T.HemisphereLight(0xfffaff,0xc1b7f4,1.86))
  const edge=new T.DirectionalLight(0xb4dfff,.95)
  edge.position.set(1,.35,-1)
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

  const animate=scenery(scene,map,kit)
  const cats=new Map()
  let lastWidth=0,lastHeight=0,lastZoom=0
  const d=preview?1:depth
  const rise=Math.sqrt(1-d*d)
  function draw(w,h,zoom,tx,ty,dt,time,actors){
    if(!w||!h)return
    if(w!==lastWidth||h!==lastHeight||zoom!==lastZoom) {
      if(lastWidth!==w||lastHeight!==h)renderer.setSize(w,h,false)
      lastWidth=w;lastHeight=h;lastZoom=zoom
      camera.right=w/(2*zoom);camera.left=-camera.right
      camera.top=h/(2*zoom);camera.bottom=-camera.top
      camera.updateProjectionMatrix()
    }
    const cx=(w*.5-tx)/zoom,cz=(h*.5-ty)/(zoom*d)
    camera.position.set(cx,3750*d,cz+3750*rise)
    camera.rotation.x=-Math.asin(d)
    animate(time)
    for(const [id,k] of cats) if(!actors.has(id)) k.group.visible=false
    for(const [id,a] of actors){
      if(!cats.has(id)){
        const k=new Kitten(kit,a.skin)
        cats.set(id,k)
        scene.add(k.group)
      }
      cats.get(id).move(a,dt,time)
    }
    renderer.render(scene,camera)
  }
  function dispose(){
    const resources=new Set()
    scene.traverse(object=>{
      if(object.isInstancedMesh) object.dispose()
      if(object.geometry)resources.add(object.geometry)
      if(object.material){
        resources.add(object.material)
        if(object.material.map)resources.add(object.material.map)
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

