import * as T from '/three.module.min.js'
import {animals} from './animals.js'

const PI=Math.PI
const ink='#231c38',gold='#ffbf31',ivory='#fff4d8'
const rot=new T.Euler(),quat=new T.Quaternion(),at=new T.Vector3(),scale=new T.Vector3()
const turned=(points,n=20)=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),n)
export class Kit {
  constructor(){
    this.shapes={
      box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,24,16),
      bead:new T.SphereGeometry(1,10,7),
      stone:new T.DodecahedronGeometry(1,0),
      drum:new T.CylinderGeometry(1,1,1,20),cone:new T.ConeGeometry(1,1,10),
      bar:new T.CylinderGeometry(1,1,1,8),
      rim:new T.TorusGeometry(1,.085,6,32),tube:new T.TorusGeometry(1,.18,7,24),
      bell:turned([[0,0],[1,0],[1,.075],[.94,.13],[.91,.155],[.93,.2],[.8,.26],[.7,.45],
        [.65,.68],[.59,.81],[.44,.92],[.27,.96],[.26,1],[0,1]],40),
      eaves:turned([[0,0],[1,0],[1,.12],[.9,.16],[.52,.39],[.34,.73],[.21,1],[0,1]],12),
      stud:turned([[.98,-.5],[1,-.32],[1,.19],[.85,.45],[.63,.5],[0,.5]],12),
      tri:new T.ConeGeometry(1,1,3)
    }
    this.material=new T.MeshPhongMaterial({vertexColors:true,specular:0x241a24,shininess:27})
    // A soft rim keeps the fur readable against the dark metal floors.
    this.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float edge=1.-clamp(normal.z,0.,1.);
        float rim=edge*edge*smoothstep(-.55,.68,normal.y+.47*normal.x);
        vec3 warmth=vec3(1.,.62,.26)*max(0.,normal.y-normal.x);
        outgoingLight+=rim*(vec3(.26,.65,.94)+.75*warmth);
        outgoingLight+=.058*warmth*diffuseColor.rgb;
        outgoingLight+=vec3(.023,.04,.065)*max(0.,-normal.y);
        #include <opaque_fragment>
      `)
    }
    const c=document.createElement('canvas')
    c.width=c.height=96
    const ctx=c.getContext('2d'),shade=ctx.createRadialGradient(48,48,1,48,48,48)
    shade.addColorStop(0,'#fff');shade.addColorStop(.42,'#ffffffbc')
    shade.addColorStop(.78,'#ffffff48');shade.addColorStop(1,'#ffffff00')
    ctx.fillStyle=shade;ctx.fillRect(0,0,96,96)
    this.shadow=new T.CanvasTexture(c)
  }
  parts(){return new Parts(this)}
  dispose(){
    Object.values(this.shapes).forEach(g=>g.dispose())
    this.material.dispose()
    this.shadow.dispose()
  }
}

// Build rigid pieces in local coordinates. The scenery is instanced by shape,
// moving parts of the animals use a single vertex-colored mesh per joint.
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
  batch(group,mat,unlit=false){
    for(const kind of Object.keys(this.kit.shapes)){
      const items=this.items.filter(o=>o.kind===kind)
      if(!items.length)continue
      // Most scenery spheres are petals, lamps and small details.
      const geometry=this.kit.shapes[kind==='ball'?'bead':kind]
      // Spatial batches let the camera skip distant rails and islands.
      // Keep cheap shapes together to avoid unnecessary draw calls.
      const split=(geometry.index?.count??geometry.attributes.position.count)*items.length>36000
      const regions=new Map()
      for(const o of items){
        const m=o.matrix.elements
        const cell=split?Math.floor(m[12]/720)+','+Math.floor(m[14]/720):'all'
        if(!regions.has(cell))regions.set(cell,[])
        regions.get(cell).push(o)
      }
      for(const region of regions.values()){
        const mesh=new T.InstancedMesh(geometry,mat,region.length)
        region.forEach((o,i)=>{mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,o.color)})
        mesh.castShadow=mesh.receiveShadow=!unlit
        group.add(mesh)
      }
    }
  }
  mesh(){
    const pos=[],norm=[],tint=[],idx=[],v=new T.Vector3(),m=new T.Matrix3()
    for(const {kind,color,matrix} of this.items){
      const detail=kind==='ball'&&matrix.getMaxScaleOnAxis()<=6
      const g=this.kit.shapes[detail?'bead':kind], base=pos.length/3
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
// Ears and markings share the same head coordinates on the living and
// floating models. Preserve the silhouette even after the coat turns blue.
function features(h,skin,ghost=false){
  const {kind,colors:[coat,stripe,milk]}=animals[skin]
  const fur=ghost?'#b2eeff':coat
  const pink=ghost?'#a5a7ff':'#ff96aa'
  for(const s of [-1,1]){
    switch(kind){
      case 'rabbit':
        h.ball(fur,s*26,25,0,8,23,7,0,0,-s*.36)
        h.ball(pink,s*27,27,5,4.8,16,2.8,0,0,-s*.36)
        break
      case 'panda':case 'bear':
        h.ball(kind==='panda'?stripe:fur,s*25,19,-2,12,12,9)
        h.ball(stripe,s*26,19,5,7,7,3)
        if(kind==='panda')h.ball(stripe,s*14,0,19.9,10.8,12,3.8,0,s*.41,s*.48)
        break
      case 'dog':
        h.ball(stripe,s*32,1,0,9.5,20,11,0,0,s*.24)
        if(s===-1)h.ball(stripe,-14,2,19,12,14,5,0,-.4,-.4)
        break
      case 'fox':
        h.add('cone',stripe,s*27,23,0,15,40,14,0,0,-s*.37)
        h.add('cone',milk,s*27,21,6,10,26,10,0,0,-s*.37)
        h.ball(milk,s*18,-10,14,16,6,7,0,s*.57,s*.28)
        break
      case 'pig':
        h.add('cone',fur,s*28,18,-1,13,30,11,0,0,-s*.55)
        h.ball(pink,s*30,20,5,7,10,4,0,0,-s*.57)
        break
      case 'monkey':
        h.ball(fur,s*32,0,1,11,12,8)
        h.ball(milk,s*34,0,7,7.5,8,3)
        break
      case 'koala':
        h.ball(fur,s*31,12,-4,15,16,10)
        h.ball(milk,s*32,12,3,10,11,5)
        for(const j of [-1,0,1])h.ball(fur,s*(43-Math.abs(j)*2),13+7*j,-2,5)
        break
      case 'elephant':
        h.ball(fur,s*32,1,-5,16,23,10,0,0,-s*.14)
        h.ball(pink,s*33,1,2,11,17,5)
        h.add('cone',ivory,s*11,-14,23,3,13,3,PI*.81,0,s*.4)
        break
    }
    if(kind==='penguin'||kind==='monkey')h.ball(milk,s*11,-3,17.6,14,16,7,0,s*.4)
    if(!ghost){
      h.ball('#ff8895',s*21,-7,18,4.7,2.4,2.5)
      h.ball('#ffc4bd',s*21-1,-6.5,20.6,1,.55,.5)
    }
  }
  switch(kind){
    case 'pig':
      h.ball('#ff76a5',0,-8,25,10,7,4)
      for(const s of [-1,1])h.ball('#962e59',s*4,-8,28.8,1.4,2.8,1)
      return
    case 'duck':case 'penguin':{
      const width=kind==='duck'?13:8
      h.ball('#e35a1d',0,-11,25,width-1,3.3,7)
      h.ball('#ffab13',0,-7.5,26,width,3.6,8.5)
      return
    }
    case 'elephant':{
      let prev=[0,-4,22]
      for(let i=0;i<=8;i++){
        const p=[i*.14*i,-5-2.2*i,24+.22*i*i], r=6-i*.26
        h.rod(fur,prev,p,r)
        h.ball(fur,...p,r)
        prev=p
      }
      h.ball(stripe,9,-22,41,2.5,2,1)
      return
    }
    case 'koala':
      h.ball(stripe,0,-5,24,6,9,4.5)
      h.ball('#847e93',-1.5,-2,28,1.7,2,.6)
      return
  }
  if(ghost)return
  h.ball(milk,0,-10,21,13,8,6)
  if(kind==='monkey'){
    for(const s of [-1,1])h.ball(ink,s*2,-6,26.6,.75,1,.65)
  }else{
    h.ball(kind==='rabbit'?'#f45c80':ink,0,-6.5,26.6,4.4,3,2.4)
    h.ball('#ffbfac',-1.3,-5.6,28.8,1,.6,.5)
  }
  for(const s of [-1,1])h.rod(ink,[0,-13,26.9],[s*5,-11,26.4],.78)
}
function animalHead(kit,skin){
  const {kind,colors:[fur,stripe,milk]}=animals[skin]
  const h=kit.parts()
  h.ball(fur,0,0,0,33,25,25)
  if(kind!=='cat'){
    features(h,skin)
    hat(h,skin)
    return h.mesh()
  }
  for(const sign of [-1,1]){
    const x=sign*24
    h.add('cone',fur,x,24,4,14,38,13,0,0,-sign*.26)
    h.add('cone','#ff9294',x+sign,25,9,9,23,7,0,0,-sign*.26)
    h.ball(stripe,sign*28,0,11,5,1.8,3,0,-sign*.4)
    h.ball(stripe,sign*27,-6,11,5,1.6,3,0,-sign*.4)
    h.ball(milk,sign*6,-9,20,11,8,5.4)
    h.ball('#ff7481',sign*20,-6,18,5.1,2.85,3.1)
    h.ball('#ffbabb',sign*20-1,-5.6,21,1.2,.65,.5)
    for(const [u,y] of [[9,-7],[12,-9],[8,-10]])h.ball('#915745',sign*u,y,25,.52)
    h.rod(stripe,[sign*16,9,20.4],[sign*11,10,22.3],1.15)
    h.rod(ink,[0,-8,26],[sign*4,-11,26],.85)
    h.rod(ink,[sign*4,-11,26],[sign*7,-9,25],.85)
    for(const y of [-9,-5])h.rod(ink,[sign*24,y,17],[sign*37,y+(y===-9?-4:2),21],.78)
    h.ball(stripe,sign*7,12,20,1.9,4.1,2.3)
  }
  h.ball(stripe,0,12,20,2.1,5.4,3.4)
  h.ball('#a13245',0,-6.8,25.8,3.1,2,1.6)
  h.ball('#ffb09e',-.6,-6.1,27.2,.9,.52,.4)
  h.ball('#872d41',0,-11.2,24.3,3.2,2.5,1.7)
  h.add('tube',gold,30,-10,8,4.8,5.6,4.8)
  h.add('stone','#2fffe9',30,-16,8,2.8,4.2,2.8)
  hat(h,skin)
  return h.mesh()
}
function hat(h,skin){
  const {hat:style,colors:[,,,scarf,dark]}=animals[skin]
  const sailor=style==='sailor', captain=style==='captain'
  if(sailor) {
    h.ball(ivory,0,23,-1,24,10,21)
    h.drum(scarf,0,19,0,23,6)
    h.drum(gold,0,22,0,23.3,1.5)
    h.ball(ivory,0,15,15,26,2,14)
    h.ball('#1c4267',0,22,21,5.8,5.8,1.5)
    h.rod(gold,[0,26,23],[0,18,23],.86)
    h.rod(gold,[-2.7,23,23],[2.7,23,23],.7)
    for(const i of [-1,1])h.rod(gold,[0,18,23],[i*3.2,20,23],.92)
  } else {
    const color=captain?'#292444':scarf
    h.ball(color,0,18,-1,30,10,23)
    h.ball(color,0,15,16,28,6.5,8)
    if(captain) {
      h.ball(color,0,25,7,21,13,16)
      for(const i of [-1,1])h.rod(gold,[0,36,15],[i*13,29,19],1.7)
      for(const i of [-1,1]) {
        h.ball(color,22*i,22,10,17,9,12,0,0,.46*i)
        h.rod(gold,[i*12,20,22],[i*34,28,19],1.9)
      }
    } else {
      for(const i of [-1,1]){
        for(let j=0;j<4;j++){
          const a=j*.21+.41
          h.ball('#ffde8d',i*27*Math.sin(a),17.5,16+7.7*Math.cos(a),1.9,.56,.57,0,i*a*.5)
        }
      }
      h.ball(dark,29,14,-3,6)
      h.ball(scarf,36,16,-6,10,4,4,0,0,.5)
      h.ball(scarf,35,10,-5,11,4,4,0,0,-.45)
    }
    const y=captain?23:16
    h.ball(ivory,0,y,24,6.7,5.3,1.8)
    h.box(ivory,0,y-4,24,6,5,2)
    for(const i of [-1,1]){
      h.ball(ink,i*2.5,y,25.6,1.55)
      h.rod(ivory,[i*6,y-5,23.5],[i*10,y+2,23.5],.98)
      h.rod(ivory,[i*6,y+1,23.5],[i*10,y-5,23.5],.98)
    }
  }
}

// A single translucent shell keeps the face clear, with a tapered lower
// half that can drift behind the animal independently of its heading.
function spirit(kit,skin){
  const group=new T.Group()
  const profile=[[0,-54],[4,-53],[8,-51],[11,-48],[14,-44],[16,-38],[18,-31],
    [19,-24],[22,-18],[28,-12],[31,-6],[32,0],[31,8],[27,15],[20,20],[12,23],[0,25]]
  const uniforms={clock:{value:0},drift:{value:0}}
  const shell=new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),36),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`
      uniform float clock,drift;
      varying vec3 n;
      varying float tail;
      void main(){
        vec3 p=position;
        tail=clamp((-p.y-12.)/42.,0.,1.);
        float curl=tail*tail;
        p.x+=curl*(32.+drift)+tail*7.*sin(2.5*clock-5.*tail)-5.*sin(tail*3.14);
        p.y+=10.*curl*curl;
        p.z*=.73;
        n=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 n;
      varying float tail;
      void main(){
        float edge=pow(1.-clamp(normalize(n).z,0.,1.),1.35);
        vec3 color=mix(vec3(.8,1.,1.),vec3(.22,.83,1.),smoothstep(.0,.45,tail));
        color=mix(color,vec3(.55,.38,1.),smoothstep(.32,.98,tail));
        color=mix(color,vec3(.96,1.,1.),smoothstep(.16,.63,edge));
        gl_FragColor=sRGBTransferEOTF(vec4(color,mix(.84-.42*tail,1.,edge)));
        #include <colorspace_fragment>
      }`
  }))
  const details=kit.parts()
  const {kind,colors}=animals[skin]
  if(kind!=='cat')features(details,skin,true)
  for(const sign of [-1,1]){
    if(kind==='cat'){
      details.add('cone','#bbffff',sign*23,20,0,12,32,11,0,0,-sign*.32)
      details.add('cone','#8998ff',sign*24,21,5,8,19,7,0,0,-sign*.32)
      for(const y of [-8,-4])details.rod('#eeffff',[sign*25,y,16],[sign*37,y+(y===-8?-4:3),18],.95)
    }
    details.ball('#211c54',sign*13,-2,24,5.9,7.9,2.8)
    details.ball('#75ffff',sign*13-1.25,.1,26.6,2)
    details.ball(colors[0],sign*21,-8,17,4.1,1.9,1.2)
    details.ball('#ceffff',sign*22,-22,12,5.9,9,6,0,0,sign*.6)
  }
  if(!['pig','duck','penguin','elephant','koala'].includes(kind))details.ball('#28215d',0,-11,23,3.3,4.2,2)
  hat(details,skin)
  const face=details.mesh()
  face.material=new T.MeshPhongMaterial({vertexColors:true,emissive:0x111436,transparent:true,opacity:.93})
  const glow=new T.Sprite(new T.SpriteMaterial({map:kit.shadow,color:0x318aff,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  glow.scale.set(128,149,1)
  glow.position.set(0,-4,-18)
  glow.renderOrder=-1
  group.add(glow,face,shell)
  const flecks=kit.parts()
  flecks.add('rim','#fff4a0',0,kind==='rabbit'?48:41,0,18,18,21,1.34)
  for(const [x,y] of [[-36,21],[34,-19],[-23,-41],[24,32]]){
    flecks.ball('#ffffff',x,y,5,1.2,5.4,1)
    flecks.ball('#afffff',x,y,5,4.1,1.1,1)
  }
  const stars=flecks.mesh()
  stars.material=new T.MeshBasicMaterial({vertexColors:true,transparent:true})
  group.add(stars)
  return {group,update(t,dx,dt){
    const wave=Math.sin(t*2.3)
    uniforms.clock.value=t
    const drag=T.MathUtils.clamp(-dx/Math.max(.001,dt)*.28,-68,14)
    uniforms.drift.value+=(drag-uniforms.drift.value)*(1-Math.exp(-dt*9))
    // Moving along the orthographic view axis clears tall props without
    // shifting the spirit away from the player's map position.
    group.position.set(0,87+wave*6,0)
    group.translateZ(240)
    group.rotation.z=.045*Math.sin(t*1.7)
    glow.material.opacity=.7+wave*.15
    stars.position.y=wave*2
    stars.material.opacity=.88+.12*Math.sin(t*3)
  }}
}

function footRing(){
  const uniforms={tint:{value:new T.Color()},clock:{value:0}}
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 local;
      void main(){
        local=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 local;
      uniform vec3 tint;
      uniform float clock;
      void main(){
        float r=length(local);
        float line=abs(r-35.);
        float aa=max(.55,fwidth(r));
        float rim=1.-smoothstep(.92,1.1+aa,line);
        float spin=atan(local.y,local.x)+clock*.83;
        float dash=smoothstep(.48,.62,cos(4.*spin));
        float arc=dash*(1.-smoothstep(.25,.52+aa,abs(r-39.)));
        float glow=.49*exp(-.19*line);
        vec3 color=tint+.58*pow(max(0.,cos(spin*2.)),12.)*rim;
        gl_FragColor=vec4(color,min(1.,rim+arc+glow));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(new T.RingGeometry(20,49,64),material)
  mesh.renderOrder=1
  mesh.rotation.x=-PI/2
  mesh.position.y=1.7
  return mesh
}

function makeTail(kit,{kind,colors:[fur,stripe,milk]}){
  const tail=kit.parts()
  if(kind==='cat'||kind==='monkey'||kind==='pig'){
    let last=[0,0,0]
    const count=kind==='cat'?9:15
    const radius=kind==='cat'?5.2:kind==='monkey'?3.3:1.9
    for(let i=1;i<=count;i++){
      const a=i*(kind==='cat'?.29:.37)
      const p=kind==='cat'?[16*(1-Math.cos(a)),19*(1-Math.cos(a))-9*Math.sin(a),-i*2]:
        [i*1.2+11*(1-Math.cos(a)),12*(1-Math.cos(a))-8*Math.sin(a),-10-i*.7]
      const c=kind==='cat'?(i>=8?milk:i%3===0?stripe:fur):stripe
      tail.rod(c,last,p,radius)
      tail.ball(c,...p,radius+.1)
      last=p
    }
  }else if(kind==='fox'||kind==='dog'){
    const size=kind==='fox'?11:6
    tail.ball(fur,14,7,-12,23,size,size,0,.57,.49)
    tail.ball(milk,29,17,-22,10,size*.73,size*.73,0,.58,.65)
  }else if(kind==='elephant'){
    tail.rod(fur,[0,3,-5],[9,-6,-17],1.5)
    tail.ball(stripe,10,-7,-18,3,4,3)
  }else{
    tail.ball(kind==='rabbit'?milk:fur,-4,0,-9,7,7,8)
  }
  return tail.mesh()
}
export class AnimalModel {
  constructor(kit,skin){
    const {kind,colors:[fur,stripe,milk,scarf]}=animals[skin]
    this.bird=kind==='duck'||kind==='penguin'
    this.hops=kind==='rabbit'
    this.kit=kit
    this.skin=skin
    this.group=new T.Group()
    this.body=new T.Group()
    this.group.add(this.body)
    const core=kit.parts()
    core.ball(fur,0,25,0,19,21,16)
    core.ball(milk,0,22,10,13,14,8)
    core.ball(scarf,0,38,0,22,7,20)
    core.ball('#7a3e27',0,32,20,5.8,5.8,2)
    core.ball(gold,0,32,21,5,5,2)
    core.ball('#fff1a7',-1,34,22.6,1.5,1.1,.6)
    core.drum('#5e3241',0,17,0,18.7,5)
    core.box(gold,0,17,18.8,9,6,2)
    core.box('#65333e',0,17,20,5,2.9,1)
    core.ball(scarf,-14,36,-12,8,6,6)
    core.add('tube',gold,0,32,21,5.6,5.6,3.5)
    core.ball('#10a8b1',0,31,23,2.2,2.6,1.2)
    this.body.add(core.mesh())
    const ribbon=kit.parts()
    ribbon.ball(scarf,-12,-2,-4,16,4,6,0,-.32,.16)
    ribbon.ball(scarf,-10,-6,-8,13,3,5,0,-.6,.45)
    ribbon.rod('#ffda66',[-18,-6,-7],[-19,0,-5],.87)
    this.ribbon=ribbon.mesh()
    this.ribbon.position.set(-14,36,-11)
    this.body.add(this.ribbon)
    this.head=animalHead(kit,skin)
    const eyes=kit.parts()
    for(const side of [-1,1]){
      const x=side*13
      eyes.ball(ink,x,0,22,5.9,7.6,4.2)
      eyes.ball(skin===2?'#ffcc35':'#bd6135',x,-1.45,24,4.85,5.5,2.25)
      eyes.ball('#1e1429',x,.6,24.5,4.35,5.4,2.4)
      eyes.ball('#fff',x-1.65,2.7,26.9,2.15)
      eyes.ball('#fff4cb',x+1.8,-2.3,26.65,1.02)
      eyes.ball('#ffbd58',x,-5.3,25.5,1.85,.57,.5)
    }
    this.eyes=eyes.mesh()
    this.eyes.position.y=1
    this.head.add(this.eyes)
    this.head.position.set(0,60,0)
    this.body.add(this.head)
    this.paws=[]
    for(const side of [-1,1]){
      const pair=kit.parts()
      const paw=kind==='panda'?stripe:milk
      pair.ball(this.bird?'#ff9420':paw,side*11,7,4,10,this.bird?5:7.5,this.bird?15:12)
      if(this.bird)pair.ball(fur,side*19,24,3,6,14,8,0,0,side*.42)
      else {
        pair.ball(kind==='panda'?stripe:fur,side*19,25,6,7,10,7,0,0,side*.38)
        pair.ball(paw,side*21,19,8,6,5,6)
      }
      const joint=pair.mesh()
      this.paws.push(joint)
      this.body.add(joint)
    }
    this.tail=makeTail(kit,animals[skin])
    this.tail.position.set(4,17,-9)
    this.body.add(this.tail)
    this.shadow=new T.Mesh(new T.PlaneGeometry(99,99),new T.MeshBasicMaterial({color:0x160d2e,map:kit.shadow,transparent:true,opacity:.54,depthWrite:false}))
    this.shadow.rotation.x=-PI/2
    this.shadow.position.set(4,.85,3)
    this.shadow.scale.y=.78
    this.ring=footRing()
    this.group.add(this.shadow,this.ring)
    this.phase=skin*1.47
    this.facing=0
  }
  fall({x,y,pose}) {
    const {fall,spin,lift}=pose
    this.group.visible=true
    this.group.position.set(x,0,y)
    this.ring.visible=false
    this.eyes.scale.y=pose.cut ? .14 : 1
    // Separate the head from the collapsing torso so it spins in world space.
    if(this.head.parent===this.body) this.group.add(this.head)
    this.body.rotation.set(0,0,fall*1.23)
    this.body.position.set(-10*fall,17*fall,0)
    this.head.position.set(pose.x*.56,60+lift,0)
    this.head.rotation.set(-.7,0,-spin*PI/180,'ZXY')
  }
  move(a,dt,time=0,pitch=0){
    if(this.head.parent!==this.body) {
      this.body.add(this.head)
      this.body.position.x=0
      this.head.position.set(0,60,0)
      this.head.rotation.set(0,0,0,'XYZ')
    }
    const {x,y,ghost,boosting,running,target,local}=a
    const dx=this.x==null?0:x-this.x
    if(this.group.visible&&this.x!=null&&running){
      const dz=y-this.y
      if(Math.hypot(dx,dz)>.4) this.facing=Math.atan2(dx,dz)
    } else this.facing=0
    this.x=x;this.y=y
    this.group.visible=true
    this.group.position.set(x,0,y)
    this.body.visible=this.shadow.visible=!ghost
    if(ghost&&!this.spirit){
      this.spirit=spirit(this.kit,this.skin)
      this.group.add(this.spirit.group)
    }
    if(this.spirit)this.spirit.group.visible=ghost
    this.ring.visible=!!(target||boosting||local)
    const highlight=this.ring.material.uniforms
    highlight.clock.value=time
    highlight.tint.value.set(ghost?'#93fcff':target?'#ff174a':boosting?'#ffda33':'#17ffff')
    if(ghost){
      this.spirit.group.rotation.x=pitch
      this.spirit.update(time+this.skin*1.47,time?dx:0,dt)
      this.ring.scale.setScalar(.81)
      return
    }
    const e=this.facing-this.body.rotation.y
    this.body.rotation.y+=Math.atan2(Math.sin(e),Math.cos(e))*(1-Math.exp(-dt*14))
    this.phase+=dt*(running?(boosting?26:17):2.9)
    const blink=this.phase%(PI*4)
    this.eyes.scale.y=running?1:Math.min(1,.1+Math.abs(blink-6)*5.6)
    const s=Math.sin(this.phase)
    const lift=running?Math.abs(s):0
    const run=running?1:0
    this.body.rotation.x+=(.115*run-this.body.rotation.x)*(1-Math.exp(-dt*12))
    this.body.scale.y=1+run*(lift-.5)*.038
    this.body.position.y=running?lift*(this.hops?8:4):s*1.2
    this.body.rotation.z=running?s*(this.bird?.11:.053):0
    this.head.rotation.x=-.56+Math.cos(this.phase)*.024
    this.head.rotation.z=running?-.04*s:.03*Math.sin(this.phase*.52)
    this.ribbon.rotation.z=.23-run*.37+Math.sin(this.phase-.6)*.17
    this.ribbon.rotation.y=-.1-run*.8+.1*s
    this.shadow.material.opacity=.61-lift*.12
    this.tail.rotation.y=-.35+.30*s
    this.paws.forEach((p,i)=>{
      const stride=running?(i||this.hops?1:-1)*s:0
      p.position.z=stride*8
      p.position.y=Math.max(0,stride*6)
    })
    this.ring.scale.setScalar(1+.028*s)
  }
}
