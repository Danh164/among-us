import * as T from '/three.module.min.js'
import {colors} from './art.js'

const PI=Math.PI
const ink='#231c38',gold='#ffbf31',ivory='#fff4d8'
const rot=new T.Euler(),quat=new T.Quaternion(),at=new T.Vector3(),scale=new T.Vector3()
export class Kit {
  constructor(){
    this.shapes={
      box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,16,12),
      stone:new T.DodecahedronGeometry(1,0),
      drum:new T.CylinderGeometry(1,1,1,20),cone:new T.ConeGeometry(1,1,10),
      bar:new T.CylinderGeometry(1,1,1,8),
      rim:new T.TorusGeometry(1,.085,6,32),tube:new T.TorusGeometry(1,.18,7,24),
      tri:new T.ConeGeometry(1,1,3)
    }
    this.material=new T.MeshPhongMaterial({vertexColors:true,specular:0x181423,shininess:23})
  }
  parts(){return new Parts(this)}
  dispose(){
    Object.values(this.shapes).forEach(g=>g.dispose())
    this.material.dispose()
  }
}

// Build rigid pieces in local coordinates. The scenery is instanced by shape,
// moving parts of the kittens use a single vertex-colored mesh per joint.
class Parts {
  constructor(kit){this.kit=kit;this.items=[]}
  add(kind,c,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0){
    const matrix=new T.Matrix4().compose(at.set(x,y,z),quat.setFromEuler(rot.set(rx,ry,rz)),scale.set(w,h,d))
    this.items.push({kind,color:new T.Color(c),matrix})
  }
  box(...p){this.add('box',...p)}
  ball(...p){this.add('ball',...p)}
  drum(c,x,y,z,r,h){this.add('drum',c,x,y,z,r,h,r)}
  ring(c,x,y,z,r,fat=false){this.add(fat?'tube':'rim',c,x,y,z,r,r,r,PI/2)}
  rod(c,a,b,r){
    const v=new T.Vector3(...a),w=new T.Vector3(...b)
    const len=w.distanceTo(v)
    if(len<.001)return
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),w.clone().sub(v).normalize())
    const matrix=new T.Matrix4().compose(v.lerp(w,.5),q,scale.set(r,len,r))
    this.items.push({kind:'bar',color:new T.Color(c),matrix})
  }
  batch(group,unlit=false){
    const mat=unlit?new T.MeshBasicMaterial():new T.MeshPhongMaterial({specular:0x161422,shininess:20})
    for(const kind of Object.keys(this.kit.shapes)){
      const items=this.items.filter(o=>o.kind===kind)
      if(!items.length)continue
      const mesh=new T.InstancedMesh(this.kit.shapes[kind],mat,items.length)
      items.forEach((o,i)=>{mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,o.color)})
      mesh.castShadow=mesh.receiveShadow=!unlit
      group.add(mesh)
    }
  }
  mesh(){
    const pos=[],norm=[],tint=[],idx=[],v=new T.Vector3(),m=new T.Matrix3()
    for(const {kind,color,matrix} of this.items){
      const g=this.kit.shapes[kind], base=pos.length/3
      m.getNormalMatrix(matrix)
      for(let i=0;i<g.attributes.position.count;i++){
        v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(matrix)
        pos.push(v.x,v.y,v.z)
        v.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(m)
        norm.push(v.x,v.y,v.z)
        tint.push(color.r,color.g,color.b)
      }
      for(let i=0;i<(g.index?.count??g.attributes.position.count);i++) idx.push(base+(g.index?g.index.getX(i):i))
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
    g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
    g.setIndex(idx)
    return new T.Mesh(g,this.kit.material)
  }
}
function kittenHead(kit,skin){
  const [fur,stripe,milk,scarf,dark]=colors[skin]
  const h=kit.parts()
  h.ball(fur,0,0,0,33,25,25)
  for(const sign of [-1,1]){
    const x=sign*24
    h.add('cone',fur,x,24,4,14,38,13,0,0,-sign*.26)
    h.add('cone','#ff9294',x+sign,25,9,9,23,7,0,0,-sign*.26)
    h.ball(stripe,sign*28,0,11,5,1.8,3,0,-sign*.4)
    h.ball(stripe,sign*27,-6,11,5,1.6,3,0,-sign*.4)
    h.ball(milk,sign*6,-9,20,11,8,5.4)
    h.ball(ink,sign*13,1,22,4.5,6.6,3.9)
    h.ball('#ffffff',sign*13-1.2,3.4,25.4,1.65)
    h.ball('#f97584',sign*20,-6,18,4.6,2.4,2.8)
    h.rod(ink,[0,-8,26],[sign*4,-11,26],.85)
    h.rod(ink,[sign*4,-11,26],[sign*7,-9,25],.85)
    for(const y of [-9,-5])h.rod(ink,[sign*24,y,17],[sign*37,y+(y===-9?-4:2),21],.78)
    h.ball(stripe,sign*7,12,20,1.9,4.1,2.3)
  }
  h.ball(stripe,0,12,20,2.1,5.4,3.4)
  h.ball('#c94350',0,-6.8,25.8,3.1,2,1.6)
  h.add('tube',gold,30,-10,5,4.8,5.6,4.8)
  const sailor=[1,4,8].includes(skin), captain=[5,6,9].includes(skin)
  if(sailor) {
    h.ball(ivory,0,23,-1,24,10,21)
    h.drum(scarf,0,19,0,23,6)
    h.ball(ivory,0,15,15,26,2,14)
    h.ball(gold,0,22,21,4)
  } else {
    const color=captain?'#292444':scarf
    h.ball(color,0,18,-1,30,10,23)
    h.ball(color,0,15,16,28,6.5,8)
    if(captain) {
      h.ball(color,0,25,7,21,13,16)
      for(const i of [-1,1]) {
        h.ball(color,22*i,22,10,17,9,12,0,0,.46*i)
        h.rod(gold,[i*12,20,22],[i*34,28,19],1.9)
      }
    } else {
      h.ball(dark,29,14,-3,6)
      h.ball(scarf,36,16,-6,10,4,4,0,0,.5)
      h.ball(scarf,35,10,-5,11,4,4,0,0,-.45)
    }
    const y=captain?23:16
    h.ball(ivory,0,y,24,6,5,1.8)
    h.box(ivory,0,y-4,24,6,5,2)
    for(const i of [-1,1]) h.ball(ink,i*2.4,y,25.6,1.36)
  }
  return h.mesh()
}

export class Kitten {
  constructor(kit,skin){
    const [fur,stripe,milk,scarf]=colors[skin]
    this.group=new T.Group()
    this.body=new T.Group()
    this.group.add(this.body)
    const core=kit.parts()
    core.ball(fur,0,25,0,19,21,16)
    core.ball(milk,0,22,10,13,14,8)
    core.ball(scarf,0,38,0,22,7,20)
    core.ball(gold,0,34,20,4)
    core.ball(scarf,-20,31,-10,12,4,5,0,.3,.66)
    this.body.add(core.mesh())
    this.head=kittenHead(kit,skin)
    this.head.position.set(0,60,0)
    this.body.add(this.head)
    this.halo=new T.Mesh(new T.TorusGeometry(21,2.1,6,32),new T.MeshBasicMaterial({color:0xffffac}))
    this.halo.rotation.x=PI/2
    this.halo.position.y=105
    this.body.add(this.halo)
    this.paws=[]
    for(const side of [-1,1]){
      const pair=kit.parts()
      pair.ball(milk,side*11,7,4,10,7.5,12)
      pair.ball(fur,side*19,25,6,7,10,7,0,0,side*.38)
      pair.ball(milk,side*21,19,8,6,5,6)
      const joint=pair.mesh()
      this.paws.push(joint)
      this.body.add(joint)
    }
    const tail=kit.parts()
    let last=[0,0,0]
    for(let i=1;i<=9;i++){
      const a=i*.29,p=[16*(1-Math.cos(a)),19*(1-Math.cos(a)) - 9*Math.sin(a),-i*2]
      const c=i>=8?milk:i%3===0?stripe:fur
      tail.rod(c,last,p,5.2);tail.ball(c,...p,5.3);last=p
    }
    this.tail=tail.mesh()
    this.tail.position.set(4,17,-9)
    this.body.add(this.tail)
    this.shadow=new T.Mesh(new T.CircleGeometry(36,32),new T.MeshBasicMaterial({color:0x141131,transparent:true,opacity:.34,depthWrite:false}))
    this.shadow.rotation.x=-PI/2
    this.shadow.position.set(4,.85,3)
    this.shadow.scale.y=.78
    this.ring=new T.Mesh(new T.RingGeometry(33,37,48),new T.MeshBasicMaterial())
    this.ring.rotation.x=-PI/2
    this.ring.position.y=1.7
    this.group.add(this.shadow,this.ring)
    this.phase=skin*1.47
    this.facing=0
  }
  fall({x,y,pose}) {
    const {fall,spin,lift}=pose
    this.group.visible=true
    this.group.position.set(x,0,y)
    this.ring.visible=this.halo.visible=false
    // Separate the head from the collapsing torso so it spins in world space.
    if(this.head.parent===this.body) this.group.add(this.head)
    this.body.rotation.set(0,0,fall*1.23)
    this.body.position.set(-10*fall,17*fall,0)
    this.head.position.set(pose.x*.56,60+lift,0)
    this.head.rotation.set(-.7,0,-spin*PI/180,'ZXY')
  }
  move(a,dt){
    if(this.head.parent!==this.body) {
      this.body.add(this.head)
      this.body.position.x=0
      this.head.position.set(0,60,0)
      this.head.rotation.set(0,0,0,'XYZ')
    }
    const {x,y,ghost,boosting,running,target,local}=a
    if(this.group.visible&&this.x!=null&&running){
      const dx=x-this.x,dz=y-this.y
      if(Math.hypot(dx,dz)>.4) this.facing=Math.atan2(dx,dz)
    } else this.facing=0
    this.x=x;this.y=y
    this.group.visible=true
    this.group.position.set(x,0,y)
    const e=this.facing-this.body.rotation.y
    this.body.rotation.y+=Math.atan2(Math.sin(e),Math.cos(e))*(1-Math.exp(-dt*14))
    this.phase+=dt*(running?(boosting?26:17):2.9)
    const s=Math.sin(this.phase)
    this.body.position.y=ghost?25+s*4:running?Math.abs(s)*4:s*1.2
    this.body.rotation.z=running?s*.053:0
    this.head.rotation.x=-.56+Math.cos(this.phase)*.024
    this.tail.rotation.y=-.35+.30*s
    this.paws.forEach((p,i)=>{
      const stride=running?(i?1:-1)*s:0
      p.position.z=stride*8
      p.position.y=Math.max(0,stride*6)
    })
    this.halo.visible=ghost
    this.shadow.material.opacity=ghost ? .12 : .32
    this.ring.visible=target||boosting||local||ghost
    this.ring.material.color.set(target?'#ff174a':ghost?'#d3c8ff':boosting?'#ffda33':'#17ffff')
  }
}
