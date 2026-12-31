import * as T from '/three.module.min.js'
import {breeze} from './breeze.js'
import {tide} from './tide.js'
import {inside} from './rules.js'
import {weatherField,finishes} from './materials.js'

const pi=Math.PI,tau=2*pi
// Top, shadow, edge, line, water, light, trim.
const palettes={
  harbor:['#e6a664','#623829','#a54e22','#99512e','#027ea7','#34e4df','#ffce5c'],
  deck:['#ce8750','#49304a','#5a4565','#824029','#075880','#38cede','#ffd477'],
  orbit:['#8b9abe','#25254a','#4d5489','#4f5e8b','#06092c','#492578','#58faff'],
  canal:['#78aba0','#282d44','#206362','#446763','#032634','#1c9083','#ffb852'],
  glacier:['#9ed4ed','#316798','#348fca','#7aa9dd','#135eac','#4ddae0','#c0faff'],
  lotus:['#f1c89a','#155058','#389a78','#733e52','#066d72','#61dac1','#ffe278'],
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
function deckInlays(c,map){
  const {x:cx,y:cz}=map.center
  const red='#a72b39',teal='#127b83',navy='#184572'
  // A brass guide on the main promenade leads to the bell from either end.
  c.save()
  c.translate(cx,cz)
  for(const side of [-1,1]){
    for(const d of [-1,1]){
      const x=side===1?90:-970
      c.fillStyle='#884a2b';c.fillRect(x,d*112-5,880,10)
      c.fillStyle='#f8c66d';c.fillRect(x,d*112-3,880,5)
    }
    for(let i=0;i<4;i++){
      c.save()
      c.translate((260+214*i)*side,0)
      c.rotate(pi/4)
      c.fillStyle='#74372760';c.fillRect(-16,-16,32,32)
      c.fillStyle='#ffe49b98';c.fillRect(-11,-11,22,22)
      c.restore()
    }
  }
  c.restore()
  for(const {x,y,puzzle} of map.stations){
    const color=({route:red,heat:red,pairs:teal,rope:teal,signal:red,sum:'#863962'})[puzzle]||navy
    c.save()
    c.translate(x,y-9)
    c.fillStyle='#572b2c73';c.fillRect(-115,-78,236,173)
    c.fillStyle=color;c.fillRect(-118,-85,236,170)
    c.strokeStyle='#ffcf76'
    for(const k of [6,13]){
      c.lineWidth=k===6?4:2
      c.strokeRect(-118+k,-85+k,236-2*k,170-2*k)
    }
    c.fillStyle='#ffd67c'
    for(const side of [-1,1]){
      for(let j=-75;j<=75;j+=10)c.fillRect(side*121-4,j,8,4)
      for(const end of [-1,1]){
        c.save();c.translate(side*100,end*67);c.rotate(pi/4)
        c.fillRect(-9,-9,18,18);c.restore()
      }
    }
    c.restore()
  }
}
// Paint the planks, inlays, and soft shadows once in floor coordinates.
function surface(wood,p,rand,map,edges,lamps){
  const canvas=document.createElement('canvas')
  canvas.width=map.width;canvas.height=map.height
  const c=canvas.getContext('2d'),w=map.width,h=map.height
  c.scale(canvas.width/w,canvas.height/h)
  c.fillStyle=p[3];c.fillRect(0,0,w,h)
  const dx=wood?240:126,dy=wood?39:126
  for(let y=0;y<h;y+=dy) for(let x=wood?-(y/dy%3)*dx/3:0;x<w;x+=dx){
    c.save();c.translate(x,y)
    c.fillStyle=p[0];c.fillRect(1,1,dx-2,dy-2)
    const grain=c.createLinearGradient(0,0,0,dy)
    grain.addColorStop(0,'#fff6bc66');grain.addColorStop(.23,'#ffe6b018')
    grain.addColorStop(.92,'#4e193119');grain.addColorStop(1,'#30112466')
    c.fillStyle=grain;c.fillRect(1,1,dx-2,dy-2)
    c.fillStyle=rand()<.5?'#35103919':'#fff4be18'
    c.fillRect(1,1,dx-2,dy-2)
    c.fillStyle='#fff5c677';c.fillRect(3,1,dx-6,1.8)
    for(const i of [8,dx-8])for(const j of [8,dy-8]){
      c.fillStyle='#fff8cc88';c.beginPath();c.arc(i,j+1,1.9,0,tau);c.fill()
      c.fillStyle='#3020399c';c.beginPath();c.arc(i,j,1.9,0,tau);c.fill()
    }
    if(wood){
      const a=27+rand()*(dx-54),b=10+rand()*18
      for(let j=0;j<9;j++){
        const x=rand()*(dx-105),z=4+rand()*(dy-8)
        c.fillStyle=j%3?'#7d321925':'#ffe8af5c'
        c.beginPath();c.moveTo(x,z)
        c.quadraticCurveTo(x+32,z-1.7,x+69+rand()*30,z+rand()*2)
        c.quadraticCurveTo(x+39,z+1.7,x,z);c.fill()
      }
      if(rand()<.55)for(let j=1;j<4;j++){
        c.strokeStyle=j===2?'#ffeba03d':'#81362138'
        c.beginPath();c.ellipse(a,b,5*j,1.45*j,-.07,0,tau);c.stroke()
      }
      c.fillStyle='#6e342238'
      c.beginPath();c.moveTo(0,23);c.lineTo(34*rand()+15,18);c.lineTo(0,20);c.fill()
    }else{
      c.strokeStyle='#11234644';c.lineWidth=1.8
      c.beginPath();c.roundRect(13,13,dx-26,dy-26,10);c.stroke()
      c.fillStyle='#13233d55'
      for(let j=0;j<6;j++)c.fillRect(24+j*6,18,3,9)
      c.fillStyle=p[6]+'95';c.fillRect(dx-39,dy-20,17,3)
      c.fillStyle='#ffffff13'
      c.beginPath();c.moveTo(0,0);c.lineTo(dx*.8,0);c.lineTo(0,dy);c.fill()
    }
    c.restore()
  }
  if(map.theme==='deck')deckInlays(c,map)
  // Keep the light and trim inside exposed edges. Internal seams stay clear.
  for(const [key,row] of edges) for(const [from,to] of row){
    const side=key[0],v=Number(key.slice(1)),length=to-from
    c.save()
    if('EW'.includes(side)){c.translate(v,from);c.transform(0,1,side==='E'?-1:1,0,0,0)}
    else{c.translate(from,v);if(side==='S')c.scale(1,-1)}
    const g=c.createLinearGradient(0,0,0,84)
    g.addColorStop(0,'#231336b8');g.addColorStop(.42,'#31183f35');g.addColorStop(1,'#39193100')
    c.fillStyle=g;c.fillRect(0,0,length,84)
    c.fillStyle=p[6]+'99';c.fillRect(6,21,length-12,2)
    if(length>90){
      c.fillStyle=wood?'#67341772':'#23355588';c.fillRect(8,24,length-16,3)
      for(let j=30;j<length-12;j+=42){
        c.fillStyle=p[6];c.fillRect(j,24,wood?4:15,3)
      }
    }
    c.restore()
  }
  function spot(x,z,rx,ry,tint){
    c.save();c.translate(x,z);c.scale(rx,ry)
    const g=c.createRadialGradient(0,0,.18,0,0,1)
    g.addColorStop(0,tint);g.addColorStop(1,tint.slice(0,7)+'00')
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  for(const {x,z} of lamps){
    spot(x,z,149,139,(wood?'#ff9934':p[6])+'49')
    spot(x,z,74,76,(wood?'#ffe467':p[6])+'af')
  }
  for(const {x,y} of map.stations) spot(x+8,y-12,103,88,'#2c102d9f')
  for(const {x,y} of map.passages) spot(x,y,67,65,'#1a103ed1')
  const radius=153
  spot(map.center.x,map.center.y+4,radius*1.17,radius*1.17,'#2f133cd6')
  for(let i=0;i<55;i++)spot(rand()*w,rand()*h,272,169,i%3?'#32204b12':'#fff4bc29')
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return t
}
// Partition the union of floors into non-overlapping cells. Only exposed
// edges get a railing, so the bridge openings match the navigation graph.
function platform(scene,map,p,wood,rand,b,glow,lamps,material){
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
      verts.push(x,0,z);uv.push(x/map.width,1-z/map.height)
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
      side(p[1],-18,6,27)
      side(p[2],-69,15,21)
      if(horizontal&&key[0]==='S'&&len>138){
        const count=Math.max(1,Math.floor(len/113))
        for(let j=0;j<count;j++){
          const x=a+len*(j+.5)/count
          b.add('tube',p[6],x,-48,v+12,12)
          b.rod('#12223e',[x,-48,v+11],[x,-48,v+13],10)
          glow.rod(wood?'#ffb03d':p[6],[x,-48,v+13],[x,-48,v+14],7.2)
          b.box(p[1],x,-48,v+15,1.8,14,1)
        }
      }
      if(len<56)continue
      const n=Math.ceil(len/152)
      for(let i=0;i<=n;i++){
        const u=a+len*i/n
        const id=pt(u,0).join(',')
        if(!posts.has(id)){
          posts.add(id)
          b.drum(p[1],...pt(u,-23),13,108)
          b.drum(p[6],...pt(u,30),14,5)
          b.add('stud',p[2],...pt(u,34),11,6,11)
          b.drum(p[6],...pt(u,37),4,1.3)
          b.drum(p[6],...pt(u,11),13.5,3)
        }
        if(len>145&&(i===0||map.theme==='deck'&&i%3===0&&i<n)){
          b.drum(p[1],...pt(u,52),7,36)
          const [x,,z]=pt(u,73)
          lamps.push({x,z})
          b.drum('#152240',x,58,z,16,7)
          b.drum(p[6],x,62,z,16.5,3)
          for(const j of [-1,1])b.drum('#19233b',x+11*j,75,z+8,1.65,26)
          glow.drum(wood?'#ffefa1':p[6],...pt(u,75),13,24)
          glow.drum('#fffcda',x,75,z,13.3,12)
          b.drum(p[6],x,87,z,18.6,4)
          b.add('eaves','#1e3453',...pt(u,89),19,15,19)
          b.add('stud',p[6],...pt(u,105),6,5,6)
          b.ball(p[6],...pt(u,110),3.4)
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
  const top=new T.Mesh(g,material('flooring',surface(wood,p,rand,map,edges,lamps)))
  top.receiveShadow=true
  scene.add(top)
}
function compass(scene,map,p,wood,material){
  const tex=texture(768,(c,n)=>{
    c.translate(n/2,n/2)
    const disk=(r,color)=>{c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,tau);c.fill()}
    const metal=c.createLinearGradient(-270,-270,270,270)
    for(const [t,color] of [[0,'#fffbd6'],[.19,p[6]],[.47,'#fff3ad'],[.65,p[6]],[1,wood?'#cc6628':p[2]]])metal.addColorStop(t,color)
    disk(382,p[1]);disk(376,metal);disk(362,'#312840');disk(355,'#10243d');disk(304,metal);disk(296,'#1b223c')
    const enamel=c.createRadialGradient(0,0,18,0,0,290)
    enamel.addColorStop(0,wood?'#24304d':p[1])
    enamel.addColorStop(.73,wood?'#0e6974':p[2])
    enamel.addColorStop(1,'#0a223f')
    disk(289,enamel)
    for(let i=0;i<32;i++){
      c.fillStyle=i%2?'#ffe09928':'#15082d14'
      c.beginPath();c.moveTo(0,0);c.arc(0,0,302,0,pi/16);c.fill()
      c.rotate(pi/16)
    }
    for(const r of [175,231,264,273]){
      c.strokeStyle='#fff2b994';c.lineWidth=3
      c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
    }
    for(let i=0;i<120;i++){
      if(i%30>2&&i%30<28){
        c.fillStyle=i%5?'#f9ddaa':'#ffffff'
        c.fillRect(i%5?-1.4:-3,-348,i%5?2.8:6,i%5?11:29)
      }
      c.rotate(tau/120)
    }
    c.textAlign='center';c.textBaseline='middle';c.font='bold 42px Georgia,serif'
    for(const label of 'NESW'){
      c.save()
      c.translate(0,-329)
      c.rotate(-'NESW'.indexOf(label)*pi/2)
      c.fillStyle=label==='N'?'#ff745a':'#ffecbc'
      c.fillText(label,0,1)
      c.restore();c.rotate(pi/2)
    }
    for(let i=0;i<16;i++){
      c.save();c.rotate(pi/16)
      c.strokeStyle='#ffdf817d'
      c.lineWidth=2
      c.beginPath();c.moveTo(0,-271);c.lineTo(24,-188);c.lineTo(0,-101);c.lineTo(-24,-188);c.closePath();c.stroke()
      c.fillStyle='#ffdf81';c.beginPath();c.arc(0,-212,3.4,0,tau);c.fill()
      c.restore();c.rotate(pi/8)
    }
    for(let i=0;i<8;i++){
      const tip=i%2?198:294
      for(const dir of [-1,1]){
        c.fillStyle=dir===1?(wood?(i?'#dc6b24':'#ef3c33'):p[6]):metal;c.strokeStyle='#101b32';c.lineWidth=5
        c.beginPath();c.moveTo(0,-tip);c.lineTo(dir*67,-45);c.lineTo(0,0);c.closePath();c.fill();c.stroke()
        c.strokeStyle='#fff2a8';c.lineWidth=1.8
        c.beginPath();c.moveTo(0,-tip+27);c.lineTo(dir*52,-63);c.stroke()
      }
      diskAt(-248)
      c.rotate(pi/4)
    }
    function diskAt(y){
      for(const [r,color] of [[13,'#45243a'],[9,metal],[4,'#fffedb']]){
        c.fillStyle=color;c.beginPath();c.arc(0,y,r,0,tau);c.fill()
      }
    }
    disk(105,p[1]);disk(92,p[6]);disk(74,'#293654')
  })
  const r=153
  const medallion=new T.Mesh(new T.CircleGeometry(r,96),material('inlay',tex))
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
function planets(scene,b){
  const sphere=new T.SphereGeometry(99,40,28)
  const bands=texture(256,(c,n)=>{
    c.fillStyle='#fff';c.fillRect(0,0,n,n)
    for(let i=0;i<26;i++){
      c.fillStyle=i%3?'#722d7d49':'#ffb54d7c'
      const y=i*10+3*Math.sin(i),thickness=3+2*Math.cos(7*i)
      for(let x=0;x<n;x++){
        const angle=x*tau/n
        c.fillRect(x,y+3*Math.sin(angle*3+i*.2)+2*Math.cos(angle*5),1,thickness)
      }
    }
  })
  for(const [x,z,c] of [[1020,675,'#905add'],[1990,1330,'#ffad64'],[450,-40,'#42c9ff']]){
    const planet=new T.Mesh(sphere,new T.MeshPhongMaterial({color:c,map:bands,emissive:c,emissiveIntensity:.12}))
    planet.rotation.set(-.31,0,.39)
    planet.position.set(x,16,z)
    scene.add(planet)
    b.add('rim','#ffcb83',x,16,z,147,147,60,1.26,.15,.42)
    b.add('rim','#fff3b2',x,16,z,177,177,30,1.26,.15,.42)
  }
}

function crystals(b,glow,lights,theme,x,y,z,size){
  const fire=theme==='caldera'
  const bright=fire?'#ffed83':'#98feff',base=fire?'#f54b17':'#9857ff'
  for(let k=-1;k<=1;k++){
    const h=(k===0?113:65+8*k)*size,angle=k*.37,r=22*size
    const cx=x+k*32*size,cy=y+h*.5,dx=.5*h*Math.sin(angle),dy=.5*h*Math.cos(angle)
    b.add('cone',k?base:fire?'#ffaf19':'#44e6ff',cx,cy,z,r,h,r,0,0,-angle)
    glow.rod(bright,[cx-dx,cy-dy,z+r],[cx+dx,cy+dy,z],1.8*size)
    b.add('stone',fire?'#632c40':'#462972',cx-dx+9,y+2,z+21,16,15,14)
    glow.add('stone',k?base:bright,cx-dx-6,y+1,z+22,6,9,5)
  }
  lights.push({x,y:y+41*size,z,tint:fire?'#ff680c':'#863aff',size:174*size})
}

function islands(map,b,g,p,rand,reefs,lights,wind){
  const {theme,width,height}=map
  const wood=theme==='harbor'||theme==='deck'
  function outcrop(x,z,r){
    reefs.push({x,z,r})
    const y=-44
    b.add('stone',wood?'#eeba65':p[1],x,y,z,r,64,r*.86,0,x)
    b.add('stone',wood?'#6dbe61':p[2],x,y+23,z,r*.92,51,r*.78,0,x)
    if(wood){
      const lean=Math.sin(x)*28,top=45+r*.66
      for(let j=0;j<8;j++){
        const k=j/8,u=x+lean*k*k,v=z-15*k
        b.rod(j%2?'#ac5a27':'#d48537',[u,top*k,v],[x+lean*(k+.125)**2,top*(k+.125)+2,v-2],14-4*k)
      }
      wind.palm(x+lean,top,z-15)
      for(let k=-1;k<=1;k++)b.ball('#915325',x+lean+11*k,top-6,z+1,10)
      for(let k=0;k<8;k++){
        const a=k*2.4,u=x+r*.72*Math.sin(a),v=z+r*.55*Math.cos(a)
        b.add('stone',k%3?'#ffdfa2':'#9fb5a7',u,-14,v,17,22,18)
        if(k%2===0){
          b.add('stone','#199b66',u,17,v,19,22,16)
          for(let j=0;j<4;j++)b.ball(k%4?'#ff576a':'#ffe344',u+Math.sin(j*pi/2)*6,37,v+Math.cos(j*pi/2)*6,5)
        }
      }
    }else if(theme==='lotus'){
      b.ball('#4eb688',x,11,z,r*.87,9,r*.74)
      for(let i=0;i<12;i++){
        const a=i*pi/6,d=r*(i%2?.23:.43)
        b.add('stone',i%2?'#ffb1d7':'#ec568e',x+d*Math.sin(a),i%2?44:30,z+d*Math.cos(a),r*.19,i%2?32:18,r*.32,0,a)
      }
      b.ball('#ffda69',x,57,z,17,15,17)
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
      crystals(b,g,lights,theme,x,18,z,r/105)
    }
  }
  if(theme!=='deck')for(let x=60;x<width;x+=224) for(let z=60;z<height;z+=222){
    if(rand()<.42)continue
    const a=x+rand()*75,d=z+rand()*75
    if(map.floors.some(([l,t,r,b])=>a>l-137&&a<r+137&&d>t-140&&d<b+188))continue
    outcrop(a,d,65+rand()*45)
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
function shipFittings(map,b,glow){
  const oak='#98522b',dark='#492737',ink='#1a2644',gold='#ffb837',ivory='#fff0ce',red='#e53d42'
  const {y:mid}=map.center
  for(const [left,top,right,bottom] of map.hatches){
    const x=(left+right)/2,z=(top+bottom)/2,w=right-left-60,d=bottom-top-60
    // Low grates fill the gaps below the rails. They stay outside the walkable floor.
    b.box('#201935',x,-21,z,w,28,d)
    for(let v=-w/2+12;v<w/2;v+=19)b.box(oak,x+v,-5,z,8,7,d)
    for(let v=-d/2+10;v<d/2;v+=19)b.box(dark,x,-2,z+v,w,7,8)
    for(const side of [-1,1]){
      b.box(ink,x+side*(w/2-14),1,z,14,10,d)
      b.box(ink,x,1,z+side*(d/2-14),w,10,14)
      for(const j of [-1,1])b.drum(gold,x+side*(w/2-14),8,z+j*(d/2-14),5,5)
    }
    if(Math.abs(x-map.center.x)<500)continue
    // Keep the tall fittings towards the near edge so they don't hide the lane behind.
    const v=z+29
    if(z<mid){
      b.drum(dark,x,18,v,35,38)
      b.drum(oak,x,72,v,14,142)
      for(const h of [24,36,80,134])b.drum(gold,x,h,v,18,7)
      b.ball(gold,x,149,v,11)
      for(const side of [-1,1]){
        b.rod('#ffe4a1',[x,80,v],[x+side*84,10,z+42],3)
        b.rod('#ffe4a1',[x,80,v],[x+side*84,10,z-42],3)
      }
      b.box(red,x+58,107,v,90,58,6)
      b.box(gold,x+58,81,v,90,5,7)
      b.ball(ivory,x+56,109,v+4,18,14,3)
      b.box(ivory,x+56,98,v+5,19,12,3)
      for(const side of [-1,1]){
        b.ball(ink,x+56+side*7,108,v+8,4)
        b.add('cone',ivory,x+56+side*13,121,v+4,6,14,3,0,0,-side*.48)
      }
    }else{
      for(const [i,j] of [[-1,0],[1,0],[0,1]]){
        const a=x+i*34,h=32+j*61
        b.box(oak,a,h,v,60,60,60)
        for(const side of [-1,1]){
          b.box(gold,a+side*24,h,v,6,62,62)
          b.box('#e2a25b',a,h,v+31,64,7,4,0,0,side*.75)
          b.box('#e2a25b',a,h+31,v,64,4,7,0,side*.75)
        }
      }
    }
  }
  // Steering wheel at the stern, a brass-capped bowsprit at the opposite end.
  b.box(dark,153,43,mid,25,90,28)
  b.add('tube',oak,153,111,mid,56,56,56,-.6)
  b.add('rim',gold,153,111,mid+8,56,56,56,-.6)
  for(let i=0;i<8;i++){
    const a=i*pi/4,tip=[153+79*Math.cos(a),111+65*Math.sin(a),mid-45*Math.sin(a)]
    b.rod(oak,[153,111,mid],tip,6)
    b.ball(gold,...tip,8)
  }
  b.ball(gold,153,111,mid+8,17)
  b.rod(oak,[3050,13,mid],[3170,80,mid],16)
  b.ball(gold,3170,80,mid,18)
  for(const side of [-1,1]){
    b.rod('#ffe4a1',[3170,80,mid],[2990,30,mid+side*210],3)
    // Emergency boats slung alongside the outer rails leave both lanes clear.
    for(const x of [820,2325]){
      const z=mid+side*754
      b.ball(ink,x,-32,z,163,37,63)
      b.ball(gold,x,-18,z,160,32,61)
      b.ball(oak,x,-13,z,150,31,52)
      for(const j of [-1,0,1])b.box('#ffcc7e',x+66*j,21,z,20,10,88)
      for(const j of [-1,1]){
        b.rod(dark,[x+j*100,7,z],[x+j*100,52,mid+side*660],5)
        b.rod(ivory,[x+j*74,31,z-26],[x+j*118,34,z-8],4)
        b.ball(red,x+j*118,34,z-8,21,4,8,0,-j*.38)
      }
      b.ring(red,x,34,z,27,true)
      for(let i=0;i<4;i++)glow.box(ivory,x+27*Math.sin(i*pi/2),36,z+27*Math.cos(i*pi/2),11,8,12)
    }
  }
}

// Distinct skyline at the central junction of each map.
function hub(map,p,b,glow,lamps,wind){
  const {x,y:z}=map.center,ink='#202942',brass='#ffb82b'
  b.drum(ink,x,4,z,31,7)
  b.drum('#9a502b',x,10,z,27,7)
  b.drum(ink,x,14,z,27,3)
  b.add('bell',brass,x,16,z,25,34,25)
  b.ring('#ffdf63',x,19,z,24)
  b.ring('#b2581d',x,25,z,19)
  b.ring('#ffe278',x,28,z,18)
  b.drum('#9c4528',x,50,z,7,4)
  b.add('tube',brass,x,57,z,7)
  b.ball('#19d6dd',x,35,z+16,4.7,5,2.4)
  b.add('tube',brass,x,35,z+17,5.3)
  for(let i=0;i<8;i++){
    const a=i*pi/4
    b.add('stud',p[6],x+148*Math.sin(a),1,z+148*Math.cos(a),5.8,4,5.8)
  }
  for(const side of [-1,1]) {
    // The north bridge in the canal is centered between Nhà van and Tháp canh.
    const a=map.theme==='canal'?(x+map.stations[1].x)/2+side*310:x+side*210
    if(map.theme==='harbor'||map.theme==='deck'){
      const y=map.theme==='harbor'?z-217:z-202
      const u=x+side*(map.theme==='harbor'?241:350)
      for(const i of [-1,1]) {
        b.drum('#6f3525',u+100*i,36,y,8,169)
        b.ball(brass,u+100*i,123,y,11)
        for(const h of [8,107,113])b.drum('#ffd072',u+100*i,h,y,9,3)
      }
      const sag=i=>84+2*i*i
      for(let i=-4;i<4;i++){
        b.rod('#ffe6a3',[u+25*i,sag(i),y],[u+25*(i+1),sag(i+1),y],2)
        if(i===-4)continue
        wind.pennant(u+25*i,sag(i),y,4*i/25,['#ff3a42','#ffb21c','#18c393','#2854cc'][(i+3)%4])
      }
      if(map.theme==='deck'){
        const v=z+258
        b.rod('#573125',[u,0,v],[u,85,v],8)
        b.rod(ink,[u,61,v+2],[u+side*58,112,v-7],24)
        b.rod(brass,[u+side*54,109,v-7],[u+side*68,122,v-9],27)
        b.rod(ink,[u+side*68,122,v-9],[u+side*70,124,v-9],18)
        for(const k of [-1,1])b.ball('#232338',u+27*k,23,v-7,19)
      }
    }
    if(map.theme==='orbit'){
      for(const f of [-1,1]){
        const y=z+f*212
        b.box(ink,a,4,y,98,12,59)
        for(let j=-1;j<=1;j++){
          const xx=a+27*j
          b.drum(p[2],xx,35,y,13,60)
          glow.drum('#4cfaff',xx,45,y,12,57)
          b.drum(ink,xx,79,y,14,13)
          glow.drum('#80fffc',xx,86,y,8,2)
        }
        for(let j=0;j<3;j++)for(const k of [-1,1]){
          glow.rod('#6ff9ff',[a+side*(85+23*j),1.3,z+f*25],[a+side*(65+23*j),1.3,z+f*25+11*k],2.5)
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
        if(!snow){
          crystals(b,glow,lamps,map.theme,a,40,y,1.1)
          continue
        }
        for(const k of [-1,0,1]){
          const h=140-k*k*47
          b.add('cone',k?'#6dc9fe':'#77faff',a+k*39,h*.48,y,25,h,27,0,0,-k*.32)
          b.add('cone','#fafbff',a+k*39+4*k,h*.78,y,11,h*.44,11,0,0,-k*.32)
        }
      }
    }
  }
}
// One additive draw for lamps, beacons, and the light spilling from gates.
function halos(scene,lamps,map,p,wood){
  const xyz=[],colors=[],sizes=[]
  function light(x,y,z,tint,size){
    xyz.push(x,y,z);colors.push(...new T.Color(tint).toArray());sizes.push(size)
  }
  for(const {x,y=73,z,tint=wood?'#ffc041':p[6],size=124} of lamps)light(x,y,z,tint,size)
  for(const {x,y,kind} of map.passages) light(x,kind==='portal'?54:13,y,kind==='portal'?'#33faff':'#bf43ff',170)
  for(const {x,y,puzzle} of map.stations){
    if(puzzle==='signal')light(x,155,y-20,'#ffca44',245)
    if(puzzle==='heat')light(x,82,y-28,'#ff6623',127)
    if(puzzle==='sum')light(x,87,y-17,'#ffdf53',97)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('lightColor',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('size',new T.Float32BufferAttribute(sizes,1))
  const uniforms={clock:{value:0},pixels:{value:1}}
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,uniforms,
    vertexShader:`
      uniform float clock,pixels;
      attribute float size;
      attribute vec3 lightColor;
      varying vec3 tint;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=size*pixels;
        tint=lightColor*(.82+.12*sin(clock*3.+position.x));
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        float v=max(0.,1.-2.*length(gl_PointCoord-.5));
        gl_FragColor=vec4(tint,v*v*v*.83);
      }`
  })
  const points=new T.Points(g,material)
  points.renderOrder=2
  points.onBeforeRender=(renderer,scene,camera)=>{
    uniforms.pixels.value=renderer.domElement.width/(camera.right-camera.left)
  }
  scene.add(points)
  return t=>{uniforms.clock.value=t}
}

// Drift each fleck independently in one draw, anchored to the world as the camera pans.
function particles(scene,map,rand){
  const xyz=[],snow=map.theme==='glacier'
  for(let i=0;i<map.width*map.height/8800;i++){
    const x=rand()*map.width,z=rand()*map.height
    if(snow||!inside({x,y:z},map))xyz.push(x,rand()*120-64,z)
  }
  const stars=new T.BufferGeometry()
  stars.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  const uniforms={clock:{value:0},pixels:{value:1}}
  const material=new T.ShaderMaterial({
    uniforms,defines:{[map.theme.toUpperCase()]:1},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform float clock,pixels;
      varying float intensity;
      void main(){
        vec3 pos=position;
        float seed=(pos.y+64.)/120.;
        float t=clock*(.67+.5*seed)+pos.x;
        float size=4.+5.*seed;
        #if defined(GLACIER) || defined(CALDERA)
          float phase=fract(seed+clock*(.12+.09*seed));
          intensity=sin(phase*3.14159);
          pos.x+=22.*sin(t);
          #ifdef GLACIER
            pos.y=300.-phase*340.;
          #else
            pos.y=-90.+phase*270.;
          #endif
        #else
          intensity=pow(.5+.5*sin(t*2.1),3.);
          size*=.7+intensity;
          #ifndef ORBIT
            pos.y=-83.;
            pos.x+=10.*sin(t);
          #endif
        #endif
        gl_PointSize=pixels*size;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`
      varying float intensity;
      void main(){
        vec2 uv=abs(gl_PointCoord*2.-1.);
        vec3 tint=vec3(.8,1.,1.);
        #if defined(GLACIER) || defined(CALDERA)
          #ifdef CALDERA
            tint=vec3(1.,.67,.19);
            uv.x*=1.8;
          #endif
          float glow=1.-smoothstep(.12,1.,length(uv));
        #else
          float glow=max(0.,1.-length(uv)-uv.x*uv.y*8.);
        #endif
        gl_FragColor=vec4(tint,intensity*glow);
      }`
  })
  const points=new T.Points(stars,material)
  points.onBeforeRender=renderer=>{uniforms.pixels.value=renderer.getPixelRatio()}
  scene.add(points)
  return t=>{uniforms.clock.value=t}
}

export function scenery(scene,map,kit){
  const b=kit.parts(),g=kit.parts(),rand=randomSource(),p=palettes[map.theme]
  const wood=map.theme==='harbor'||map.theme==='deck'
  const animated=[],reefs=[],lamps=[]
  const people={feet:{value:new Float32Array(20)},count:{value:0}}
  const weather=weatherField(),clock={value:0},material=finishes(map,weather,clock,people)
  platform(scene,map,p,wood,rand,b,g,lamps,material)
  compass(scene,map,p,wood,material)
  const wind=breeze(scene,clock)
  hub(map,p,b,g,lamps,wind)
  if(map.theme==='deck')shipFittings(map,b,g)
  islands(map,b,g,p,rand,reefs,lamps,wind)
  wind.build()
  if(map.theme==='orbit')planets(scene,b)
  const ocean=tide(scene,map,p,reefs,rand,weather)
  animated.push(ocean.update)
  for(const item of map.stations)station(b,g,item,p,!wood)
  for(const point of map.passages)gateModel(b,g,point,scene,animated)
  animated.push(halos(scene,lamps,map,p,wood),particles(scene,map,rand))
  b.batch(scene,material('fittings'));g.batch(scene,new T.MeshBasicMaterial(),true)
  const tint={harbor:0xffefbd,deck:0xffca79,orbit:0x8a9aff,canal:0x5fffd7,glacier:0xcaf5ff,lotus:0xffb3ca,caldera:0xff7a43}
  return {
    atmosphere:{weather:{value:weather},elapsed:clock,skyLight:{value:new T.Color(tint[map.theme])}},
    update(t,actors){
      let i=0
      for(const actor of actors.values())if(!actor.ghost&&i<20){
        people.feet.value[i++]=actor.x
        people.feet.value[i++]=actor.y
      }
      people.count.value=i/2
      clock.value=t
      for(const animate of animated)animate(t)
    },
    reflect:ocean.reflect,clearReflection:ocean.dispose
  }
}
