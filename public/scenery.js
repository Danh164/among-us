import * as T from '/three.module.min.js'
import {inside} from './rules.js'

const pi=Math.PI,tau=2*pi
// Top, shadow, edge, line, water, light, trim.
const palettes={
  harbor:['#e6a664','#623829','#a54e22','#99512e','#027ea7','#34e4df','#ffce5c'],
  deck:['#ce8750','#49304a','#5a4565','#824029','#075880','#38cede','#ffd477'],
  orbit:['#8b9abe','#25254a','#4d5489','#4f5e8b','#06092c','#492578','#58faff'],
  canal:['#78aba0','#282d44','#206362','#446763','#032634','#1c9083','#ffb852'],
  glacier:['#cdeefb','#316798','#348fca','#92c5e1','#135eac','#4ddae0','#fffdee'],
  caldera:['#766285','#362538','#6b3141','#50384f','#bd1e10','#ffac25','#ffa222']
}
function randomSource(){
  let seed=5132
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
function texture(size,draw){
  const c=document.createElement('canvas')
  c.width=c.height=size
  draw(c.getContext('2d'),size)
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  return t
}
function surface(wood,p,rand){
  return texture(1024,(c,n)=>{
    const h=wood?64:256,w=wood?512:256
    c.fillStyle=p[3];c.fillRect(0,0,n,n)
    for(let y=0;y<n;y+=h)for(let x=(y/h)%2?-w/2:0;x<n;x+=w){
      c.fillStyle=p[0];c.fillRect(x+2,y+2,w-4,h-4)
      c.fillStyle=rand()>.5?'#ffffff12':'#381d4612'
      c.fillRect(x+2,y+2,w-4,h-4)
      c.fillStyle='#fff9d345';c.fillRect(x+4,y+2,w-8,4)
      c.fillStyle='#180b332b';c.fillRect(x+3,y+h-6,w-6,4)
      for(const dx of [14,w-14])for(const dy of [14,h-14]){
        c.fillStyle='#26123465';c.beginPath();c.arc(x+dx,y+dy,3.5,0,tau);c.fill()
      }
      if(wood){
        for(let j=0;j<11;j++){
          const a=x+rand()*(w-170),b=y+7+rand()*(h-14)
          c.strokeStyle=j%3?'#903d151f':'#ffe9b044';c.lineWidth=1+rand()*2.8
          c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(a+51,b+rand()*9-4,a+rand()*156,b-1);c.stroke()
        }
      } else {
        c.strokeStyle='#13214330';c.lineWidth=3
        c.beginPath();c.roundRect(x+26,y+25,w-52,h-50,20);c.stroke()
        c.fillStyle='#22275049'
        for(let j=0;j<5;j++)c.fillRect(x+47+j*12,y+38,6,14)
      }
    }
  })
}
function water(scene,theme,p,rand){
  const stars=theme==='orbit',lava=theme==='caldera'
  const t=texture(1024,(c,n)=>{
    const grad=c.createRadialGradient(512,512,60,512,512,512)
    grad.addColorStop(0,p[5]);grad.addColorStop(1,p[4])
    c.fillStyle=p[4];c.fillRect(0,0,n,n)
    c.fillStyle=grad;c.fillRect(0,0,n,n)
    for(let i=0;i<(stars?2400:1550);i++){
      const x=rand()*n,y=rand()*n,k=rand()
      c.globalAlpha=Math.min(1,x/65,y/65,(n-x)/65,(n-y)/65)
      if(stars){
        c.fillStyle=i%7?'#e1f5ffbb':'#ffaaf8a6'
        c.beginPath();c.arc(x,y,.5+1.75*k**8,0,tau);c.fill()
        if(i%95===0){c.fillRect(x-6,y-.6,12,1.2);c.fillRect(x-.6,y-6,1.2,12)}
      }else{
        c.fillStyle=lava?(i%4?'#81142638':'#ffea602a'):(i%3?'#063b7412':'#fffede1d')
        c.beginPath();c.ellipse(x,y,10+k*52,3+k*14,rand()*.45-.24,0,tau);c.fill()
        if(i%6===0){
          c.strokeStyle=lava?'#fff14c91':'#bdffff70';c.lineWidth=2+rand()*2
          c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+15,y+8,x+30,y);c.stroke()
        }
      }
    }
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(9000,9000),new T.MeshBasicMaterial({map:t}))
  t.repeat.set(stars?4:7,stars?4:7)
  mesh.rotation.x=-pi/2;mesh.position.set(1500,-96,1000);scene.add(mesh)
  return time=>{t.offset.x=time*(stars ? .001 : .009);t.offset.y=time*.003}
}
// Partition the union of floors into non-overlapping cells. Only exposed
// edges get a railing, so the bridge openings match the navigation graph.
function platform(scene,map,p,wood,rand,b,glow){
  const tiles=map.floors.map(([l,t,r,d])=>[l-30,t-30,r+30,d+30])
  const axis=k=>[...new Set(tiles.flatMap(r=>[r[k],r[k+2]]))].sort((a,b)=>a-b)
  const xs=axis(0),zs=axis(1),edges=new Map(),verts=[],uv=[]
  const grid=xs.map(x=>zs.map(z=>tiles.some(([l,t,r,d])=>x>=l&&x<r&&z>=t&&z<d)))
  function edge(key,from,to){
    if(!edges.has(key)) edges.set(key,[])
    const row=edges.get(key)
    if(row.at(-1)?.[1]===from) row.at(-1)[1]=to
    else row.push([from,to])
  }
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
    if(!grid[i][j])continue
    const l=xs[i],r=xs[i+1],t=zs[j],d=zs[j+1]
    for(const [x,z] of [[l,t],[l,d],[r,d],[l,t],[r,d],[r,t]]) {
      verts.push(x,0,z);uv.push(x/520,z/520)
    }
    if(!grid[i-1]?.[j])edge('W'+l,t,d)
    if(!grid[i+1]?.[j])edge('E'+r,t,d)
    if(!grid[i][j-1])edge('N'+t,l,r)
    if(!grid[i][j+1])edge('S'+d,l,r)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  const top=new T.Mesh(g,new T.MeshLambertMaterial({map:surface(wood,p,rand)}))
  top.receiveShadow=true
  scene.add(top)
  const posts=new Set()
  for(const [key,row] of edges){
    const horizontal='NS'.includes(key[0]),v=Number(key.slice(1))
    const pt=(u,h)=>horizontal?[u,h,v]:[v,h,u]
    for(const [a,d] of row){
      const len=d-a,mid=(a+d)/2
      const side=(c,h,height,thick)=>b.box(c,...pt(mid,h),horizontal?len+2:thick,height,horizontal?thick:len+2)
      side(p[1],-52,102,20)
      side(p[2],-24,30,24)
      side(p[6],-34,5,26)
      side(wood?'#a85b2f':p[2],2,11,28)
      side(p[6],8,3,13)
      if(len<56)continue
      const n=Math.ceil(len/152)
      for(let i=0;i<=n;i++){
        const u=a+len*i/n
        const id=pt(u,0).join(',')
        if(!posts.has(id)){
          posts.add(id)
          b.drum(p[1],...pt(u,-23),13,108)
          b.drum(p[6],...pt(u,30),14,5)
          b.drum(p[2],...pt(u,34),11,4)
        }
        if(i===0&&len>145){
          b.drum(p[1],...pt(u,52),7,36)
          glow.drum(wood?'#fff9ae':p[6],...pt(u,73),12,22)
          b.add('cone',p[2],...pt(u,91),18,17,18)
          b.ball(p[6],...pt(u,101),3.5)
        }
        if(!i)continue
        const prev=u-len/n
        if(wood){
          b.rod('#f2c580',pt(prev,24),pt((prev+u)/2,12),3)
          b.rod('#f2c580',pt((prev+u)/2,12),pt(u,24),3)
        }else {
          b.rod(p[1],pt(prev,22),pt(u,22),4.8)
          glow.rod(p[6],pt(prev,26),pt(u,26),2.8)
        }
      }
    }
  }
}
function compass(scene,map,p,wood){
  const tex=texture(768,(c,n)=>{
    c.translate(n/2,n/2)
    const disk=(r,color)=>{c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,tau);c.fill()}
    disk(382,p[1]);disk(372,p[6]);disk(360,'#243551');disk(315,p[6]);disk(308,wood?'#f3bb64':p[2])
    for(let i=0;i<64;i++){
      c.fillStyle=i%4?'#f9ddaa':'#ffffff';c.fillRect(-3,-350,6,i%4?14:24)
      c.rotate(tau/64)
    }
    for(let i=0;i<8;i++){
      const tip=i%2?218:306
      for(const dir of [-1,1]){
        c.fillStyle=dir===1?(wood?'#de4b35':p[6]):'#fff3bf';c.strokeStyle='#1d2c4a';c.lineWidth=5
        c.beginPath();c.moveTo(0,-tip);c.lineTo(dir*67,-45);c.lineTo(0,0);c.closePath();c.fill();c.stroke()
      }
      c.rotate(pi/4)
    }
    disk(105,p[1]);disk(92,p[6]);disk(74,'#293654')
  })
  const r=map.theme==='deck'?112:153
  const medallion=new T.Mesh(new T.CircleGeometry(r,80),new T.MeshLambertMaterial({map:tex}))
  medallion.rotation.x=-pi/2
  medallion.position.set(map.center.x,.42,map.center.y)
  medallion.receiveShadow=true
  scene.add(medallion)
}
function station(b,light,item,p,tech){
  const {x,y:z,puzzle}=item
  const trim=p[6],oak=tech?p[2]:'#974928',iron='#26354f',brass='#ffc552',cream='#fff6d8'
  // Low bases mark the interaction points. Equipment sits behind the operator.
  b.drum(iron,x,1,z,51,2)
  b.drum(oak,x,3,z,46,3)
  light.ring(trim,x,5,z,43)
  const y=z-34
  b.box(iron,x,13,y,94,20,50)
  b.box(trim,x,25,y,98,5,53)
  b.box(oak,x,31,y,92,8,51)
  switch(puzzle){
    case 'route':
      b.box(cream,x,37,y,76,4,40)
      for(const i of [-1,1])b.rod('#da9844',[x+34*i,40,y-26],[x+34*i,40,y+25],6)
      b.rod(iron,[x-20,45,y],[x+22,77,y],10)
      b.rod(brass,[x+19,75,y],[x+32,85,y],15)
      b.rod('#1575b9',[x+32,85,y],[x+34,87,y],12)
      break
    case 'dial':
      for(const i of [-1,1]){
        b.rod(oak,[x+21*i,51,y],[x+36*i,51,y],22)
        b.rod(brass,[x+36*i,51,y],[x+39*i,51,y],12)
      }
      b.rod(iron,[x,49,y-28],[x,80,y+32],21)
      b.rod(brass,[x,76,y+25],[x,82,y+36],24)
      b.rod('#0c1121',[x,82,y+36],[x,83,y+38],16)
      break
    case 'signal':
      for(let i=0;i<4;i++) b.drum(i%2?'#e43839':cream,x,48+24*i,y,35-i*3,24)
      b.drum(iron,x,135,y,37,9)
      light.drum('#fff682',x,156,y,24,36)
      for(const i of [-1,1])for(const j of [-1,1])b.drum(iron,x+i*19,156,y+j*18,3,36)
      b.add('cone','#e43033',x,188,y,38,36,38)
      b.ball(brass,x,206,y,6)
      break
    case 'pairs':
      for(const i of [-1,1]) b.drum(oak,x+39*i,71,y-13,4,74)
      for(let i=-2;i<=2;i++){
        const c=i%2?cream:'#288cda'
        b.box(c,x+i*20,106,y,20,7,62,.19)
        b.ball(c,x+i*20,98,y+31,10,9,7)
      }
      for(let i=-1;i<=1;i++){
        b.ball(['#3bbfee','#f66746','#6ee9c8'][i+1],x+25*i,43,y,10,9,18)
        b.ball(iron,x+25*i,50,y+7,2.7)
        b.add('cone',cream,x+25*i,42,y-18,10,15,8,pi/2)
      }
      break
    case 'rope':
      for(const i of [-1,1]){
        b.drum(iron,x+22*i,62,y,8,56)
        for(let j=0;j<6;j++)b.ring(i>0?'#f47743':'#55cbd1',x+22*i,42+7*j,y,17,true)
        b.drum(brass,x+22*i,87,y,22,6)
      }
      break
    case 'pump':
      b.add('tube',brass,x,103,y,16)
      b.rod(iron,[x,35,y],[x,90,y],7)
      b.box(iron,x,78,y,55,9,9)
      for(const i of [-1,1]){
        b.rod(iron,[x,39,y],[x+34*i,51,y],6)
        b.add('cone',iron,x+34*i,58,y,12,22,12)
      }
      break
    case 'sum':
      b.box('#712f20',x,54,y,86,39,46)
      b.box(oak,x,78,y-22,86,44,11,-.32)
      for(const i of [-1,1])b.box(brass,x+i*28,54,y,8,42,49)
      for(let i=0;i<15;i++) b.ball(i%5?'#ffc334':'#ffea56',x+i%5*14-28,75+Math.sin(i)*4,y+Math.floor(i/5)*12-11,10,7,10)
      b.box(brass,x,62,y+23,19,18,6)
      break
    case 'heat':
      light.drum('#ff7d12',x,41,y,29,12)
      b.ball(iron,x,63,y,34,27,34)
      b.ring('#667893',x,75,y,32)
      b.drum('#ff9b29',x,75,y,29,3)
      for(const i of [-1,1]) b.add('tube',iron,x+34*i,68,y,9)
      b.rod(oak,[x-8,77,y],[x-32,111,y-12],4)
      for(let i=0;i<3;i++)b.ball(cream,x+i*10,89+i*13,y,5-i)
  }
}
function gateModel(b,g,point,scene,animated){
  const {x,y:z,kind}=point
  const rim=kind==='portal'?'#2afcff':'#cd7aff'
  b.drum('#101b36',x,2,z,47,3)
  b.ring('#647493',x,5,z,43)
  if(kind==='portal'){
    for(const i of [-1,1]){
      b.box('#293451',x+i*41,14,z,20,29,39)
      g.box(rim,x+i*41,22,z,21,4,40)
    }
    b.add('tube','#303963',x,50,z-5,50,51,45)
    g.add('rim',rim,x,50,z+2,47)
    g.ring('#23eaf6',x,5,z,36)
    const vortex=new T.Mesh(new T.CircleGeometry(43,48),new T.MeshBasicMaterial({map:texture(256,(c,n)=>{
      const gradient=c.createRadialGradient(128,128,2,128,128,124)
      gradient.addColorStop(0,'#04062b');gradient.addColorStop(.48,'#5428cf');gradient.addColorStop(1,'#27eefa')
      c.fillStyle=gradient;c.fillRect(0,0,n,n);c.translate(128,128)
      for(let i=0;i<15;i++){
        c.rotate(tau/15);c.strokeStyle=i%2?'#ffffffa6':'#5756ff';c.lineWidth=3+i%3
        c.beginPath();c.moveTo(20,0);c.quadraticCurveTo(89,10,28,118);c.stroke()
      }
    }),side:T.DoubleSide}))
    vortex.position.set(x,50,z+1);scene.add(vortex)
    animated.push(t=>vortex.rotation.z=-t*1.8)
  }else {
    b.drum('#151026',x,5,z,36,5)
    for(let i=-3;i<=3;i++){
      const k=Math.sqrt(36**2-(i*10)**2)
      b.box('#555573',x+10*i,10,z,5,5,2*k)
    }
    g.ring(rim,x,8,z,39)
    for(let i=0;i<8;i++)b.drum('#eca84f',x+43*Math.sin(i*pi/4),10,z+43*Math.cos(i*pi/4),3,4)
  }
}
function islands(map,b,g,p,rand){
  const {theme,width,height}=map
  const wood=theme==='harbor'||theme==='deck'
  function outcrop(x,z,r){
    const y=-44
    b.add('stone',wood?'#eeba65':p[1],x,y,z,r,64,r*.86)
    b.add('stone',wood?'#6dbe61':p[2],x,y+23,z,r*.92,51,r*.78)
    if(wood){
      b.rod('#8b502a',[x,6,z],[x+19,113,z-15],11)
      for(let j=0;j<9;j++){
        const a=j*tau/9
        b.ball(j%2?'#13a573':'#61cb46',x+18+35*Math.sin(a),118,z-15+35*Math.cos(a),16,8,51,.26,a)
      }
      for(let k=0;k<3;k++)b.ball('#915325',x+10*k,106,z+8,10)
    }else if(theme==='glacier'){
      b.drum('#804739',x,37,z,10,60)
      for(let j=0;j<3;j++){
        b.add('cone','#22869b',x,65+j*39,z,66-j*12,90,66-j*12)
        b.add('cone','#efffff',x,79+j*39,z,58-j*12,81,58-j*12)
      }
    }else if(theme==='canal'){
      for(const i of [-1,1]){
        b.drum(p[1],x+25*i,47,z,22,111+i*34)
        b.drum('#c47b39',x+25*i,100+i*17,z,26,14)
        b.drum('#10263e',x+25*i,108+i*17,z,19,4)
      }
      b.add('rim','#f14534',x,60,z+39,31)
      for(let i=0;i<3;i++)b.box('#ee4532',x,60,z+39,60,5,5,0,0,i*pi/3)
    }else{
      for(let j=-1;j<=1;j++){
        const c=theme==='caldera'?(j?'#fa4218':'#ffb51e'):(j?'#955aff':'#61ecff')
        g.add('cone',c,x+j*27,54,z,22,110-j*j*39,22,0,0,-j*.38)
      }
    }
  }
  for(let x=60;x<width;x+=224) for(let z=60;z<height;z+=222){
    if(rand()<.42)continue
    const a=x+rand()*75,d=z+rand()*75
    if(map.floors.some(([l,t,r,b])=>a>l-137&&a<r+137&&d>t-140&&d<b+188))continue
    outcrop(a,d,65+rand()*45)
  }
  if(theme==='orbit'){
    for(const [x,z,c] of [[1020,675,'#905add'],[1990,1330,'#ff9f57'],[450,-40,'#42c9ff']]){
      b.ball(c,x,16,z,99)
      b.add('rim','#ffd787',x,16,z,152,152,95,1.26,.15,.42)
    }
  }
  if(wood){
    for(const [i,pt] of map.stations.entries()){
      const dir=i%2?1:-1
      for(let j=0;j<2;j++){
        const x=pt.x+dir*(112+j*49),z=pt.y-58+17*j
        if(!inside({x,y:z},map))continue
        b.drum('#ab5227',x,25,z,23,50)
        for(const h of [8,42]) b.drum('#373348',x,h,z,24,6)
        b.drum('#e69b4e',x,51,z,21,4)
        b.ring('#673529',x,53,z,20)
      }
    }
  }
}
// Distinct skyline at the central junction of each map.
function hub(map,p,b,light){
  const {x,y:z}=map.center,ink='#202942',brass='#ffb82b'
  b.drum(ink,x,4,z,31,7)
  b.drum('#9a502b',x,10,z,27,7)
  b.ball(brass,x,29,z,19,21,19)
  b.drum(brass,x,21,z,20,11)
  b.ring('#ffdb51',x,16,z,21,true)
  b.ball('#fff0a2',x-9,37,z+12,4)
  b.add('tube',brass,x,52,z,6)
  for(const side of [-1,1]) {
    const a=x+side*210
    if(map.theme==='harbor'||map.theme==='deck'){
      const y=map.theme==='harbor'?z-217:z-155
      const u=x+side*(map.theme==='harbor'?241:295)
      for(const i of [-1,1]) {
        b.drum('#6f3525',u+100*i,36,y,8,169)
        b.ball(brass,u+100*i,123,y,11)
        b.rod('#ffe6a3',[u,85,y],[u+100*i,116,y],2)
      }
      for(let i=-3;i<=3;i++){
        b.add('tri',['#ff5352','#ffc533','#31d7bf','#416dde'][(i+3)%4],u+27*i,71+8*Math.abs(i),y,16,31,5,0,0,pi)
      }
      if(map.theme==='deck'){
        b.rod('#573125',[u,0,z+192],[u,85,z+192],8)
        b.rod(ink,[u,61,z+194],[u+side*58,112,z+185],24)
        b.rod(brass,[u+side*54,109,z+185],[u+side*68,122,z+183],27)
        b.rod(ink,[u+side*68,122,z+183],[u+side*70,124,z+183],18)
        for(const k of [-1,1])b.ball('#232338',u+27*k,23,z+185,19)
      }
    }
    if(map.theme==='orbit'){
      for(const f of [-1,1]){
        const y=z+f*212
        b.box(ink,a,4,y,98,12,59)
        for(let j=-1;j<=1;j++){
          const xx=a+27*j
          b.drum(p[2],xx,35,y,13,60)
          light.drum('#4cfaff',xx,45,y,12,57)
          b.drum(ink,xx,79,y,14,13)
          light.drum('#80fffc',xx,86,y,8,2)
        }
        for(let j=0;j<3;j++)for(const k of [-1,1]){
          light.rod('#6ff9ff',[a+side*(85+23*j),1.3,z+f*25],[a+side*(65+23*j),1.3,z+f*25+11*k],2.5)
        }
      }
    }
    if(map.theme==='canal'){
      for(let i=0;i<2;i++){
        const y=z-265-i*51
        b.rod('#b56a38',[a-103,2,y],[a+103,2,y],23)
        for(const j of [-1,0,1])b.rod(ink,[a+j*83,2,y],[a+j*83+12,2,y],28)
        b.drum('#c17a4d',a,33,y,16,38)
        b.ring('#fe4d39',a,65,y,31)
        for(let k=0;k<3;k++) b.box('#fd5944',a,65,y,62,5,6,0,k*pi/3)
      }
    }
    if(map.theme==='glacier'||map.theme==='caldera'){
      const snow=map.theme==='glacier'
      for(const j of [-1,1]){
        const y=z+j*(snow?283:229)
        b.add('stone',p[1],a,-25,y,114,59,84)
        b.add('stone',snow?'#f4ffff':'#4d3144',a,3,y,107,47,77)
        for(const k of [-1,0,1]){
          const h=140-k*k*47
          const geom=snow?b:light
          geom.add('cone',snow?(k?'#6dc9fe':'#77faff'):(k?'#ff6e14':'#ffc626'),a+k*39,h*.48,y,25,h,27,0,0,-k*.32)
          if(snow)b.add('cone','#fafbff',a+k*39-4*k,h*.78,y,11,h*.44,11,0,0,-k*.32)
        }
      }
    }
  }
}
export function scenery(scene,map,kit){
  const b=kit.parts(),g=kit.parts(),rand=randomSource(),p=palettes[map.theme]
  const wood=map.theme==='harbor'||map.theme==='deck'
  const animated=[water(scene,map.theme,p,rand)]
  platform(scene,map,p,wood,rand,b,g)
  compass(scene,map,p,wood)
  hub(map,p,b,g)
  islands(map,b,g,p,rand)
  for(const item of map.stations)station(b,g,item,p,!wood)
  for(const point of map.passages)gateModel(b,g,point,scene,animated)
  b.batch(scene);g.batch(scene,true)
  const sparks=[]
  for(let i=0;i<660;i++) {
    const x=rand()*map.width,z=rand()*map.height
    if(!inside({x,y:z},map))sparks.push(x,rand()*110-60,z)
  }
  const stars=new T.BufferGeometry()
  stars.setAttribute('position',new T.Float32BufferAttribute(sparks,3))
  const particles=new T.Points(stars,new T.PointsMaterial({color:map.theme==='caldera'?'#ffe75b':'#ffffff',size:2.7,sizeAttenuation:false,transparent:true,opacity:.7,depthWrite:false}))
  scene.add(particles)
  return t=>{
    for(const animate of animated)animate(t)
    particles.position.y=Math.cos(t*.8)*19
    particles.position.x=Math.sin(t*.43)*30
    particles.material.opacity=.61+Math.sin(t*2)*.24
  }
}
