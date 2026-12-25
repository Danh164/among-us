import * as T from '/three.module.min.js'

// Bake the distances between adjacent wave cells into a tile. The shader
// only has to distort and sample it, including on mobile GPUs.
function ripples(rand){
  const n=256,cells=8
  const points=Array.from({length:cells*cells},()=>[rand(),rand()])
  const data=new Uint8Array(n*n*4)
  for(let z=0,i=0;z<n;z++) for(let x=0;x<n;x++,i+=4){
    const u=x*cells/n,v=z*cells/n,a=Math.floor(u),b=Math.floor(v)
    let first=10,second=10
    for(let y=b-1;y<=b+1;y++) for(let j=a-1;j<=a+1;j++){
      const p=points[(y+cells)%cells*cells+(j+cells)%cells]
      const d=(j+p[0]-u)**2+(y+p[1]-v)**2
      if(d<first){second=first;first=d}
      else if(d<second) second=d
    }
    data[i]=Math.min(255,(Math.sqrt(second)-Math.sqrt(first))*320)
    data[i+1]=Math.min(255,Math.sqrt(first)*230)
    data[i+2]=rand()*255
    data[i+3]=255
  }
  const t=new T.DataTexture(data,n,n)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.minFilter=t.magFilter=T.LinearFilter
  t.needsUpdate=true
  return t
}

function coast(map,reefs){
  const w=map.width+600,h=map.height+600
  const layer=document.createElement('canvas')
  layer.width=Math.ceil(w/4);layer.height=Math.ceil(h/4)
  const c=layer.getContext('2d')
  c.scale(.25,.25);c.translate(300,300)
  c.fillStyle='#fff'
  for(const [l,t,r,b] of map.floors)c.fillRect(l-38,t-38,r-l+76,b-t+76)
  for(const {x,z,r} of reefs){
    c.beginPath();c.ellipse(x,z,r*.85,r*.72,0,0,Math.PI*2);c.fill()
  }
  const mask=document.createElement('canvas')
  mask.width=layer.width;mask.height=layer.height
  const g=mask.getContext('2d')
  // Alpha is the depth profile from open water to the shoreline.
  for(const blur of [26,8,2]){
    g.filter='blur('+blur+'px)'
    g.drawImage(layer,0,0)
  }
  const t=new T.CanvasTexture(mask)
  t.flipY=false
  return t
}

// The fish share a single mesh just above the sea plane. Depth testing
// hides them under docks and rocks as each school crosses the map.
function shoals(scene,map,rand,clock){
  const xyz=[],schools=[],indices=[]
  const profile=[[-22,9],[-17,0],[-22,-9],[-10,0],[-2,-6],[5,-7],[14,-4],[19,0],[14,4],[5,7],[-2,6],
    [4,-11],[4,11]]
  const triangles=[0,1,3,1,2,3,3,4,10,4,5,9,4,9,10,5,6,8,5,8,9,6,7,8,4,11,5,10,9,12]
  for(let j=0;j<map.height/200;j++){
    const x=rand()*(map.width+1600),z=j*200+rand()*120
    const speed=(j%2?1:-1)*(28+rand()*21)
    for(let i=0;i<4;i++){
      const start=xyz.length/3,scale=.6+rand()*.57
      const u=x+i*42,v=z+(i%2?1:-1)*rand()*62
      for(const [a,b] of profile){
        xyz.push(a*scale,0,b*scale)
        schools.push(u,v,speed,i)
      }
      for(const n of triangles)indices.push(start+n)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('school',new T.Float32BufferAttribute(schools,4))
  geometry.setIndex(indices)
  const material=new T.ShaderMaterial({
    uniforms:{clock,span:{value:map.width+1600}},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      uniform float clock,span;
      attribute vec4 school;
      varying float shade;
      void main(){
        float v=school.z;
        float cycle=clock*.42+v;
        float x=mod(school.x+v*clock,span)-800.;
        float z=school.y+65.*sin(cycle)+11.*sin(2.*cycle+school.w);
        vec2 heading=normalize(vec2(v,27.3*cos(cycle)+9.24*cos(2.*cycle+school.w)));
        float swing=sin(clock*5.2+position.x*.12+school.w);
        float tail=position.z+swing*5.*smoothstep(0.,23.,-position.x);
        vec2 p=vec2(x,z)+position.x*heading+tail*vec2(-heading.y,heading.x);
        shade=.37+.12*sin(cycle*1.6+school.w);
        gl_Position=projectionMatrix*viewMatrix*vec4(p.x,-92.,p.y,1.);
      }`,
    fragmentShader:`
      varying float shade;
      void main(){gl_FragColor=vec4(.012,.11,.22,shade);}`
  })
  material.forceSinglePass=true
  const fish=new T.Mesh(geometry,material)
  fish.frustumCulled=false
  scene.add(fish)
}

export function tide(scene,map,p,reefs,rand){
  const uniforms={
    field:{value:ripples(rand)},shore:{value:coast(map,reefs)},
    area:{value:new T.Vector2(map.width+600,map.height+600)},
    deep:{value:new T.Color(p[4]).convertLinearToSRGB()},
    shallow:{value:new T.Color(p[5]).convertLinearToSRGB()},
    clock:{value:0}
  }
  const material=new T.ShaderMaterial({
    uniforms,defines:{[map.theme.toUpperCase()]:1},
    vertexShader:`
      varying vec2 point;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        point=world.xz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec2 point;
      uniform sampler2D field,shore;
      uniform vec2 area;
      uniform vec3 deep,shallow;
      uniform float clock;
      void main(){
        float t=clock;
        vec2 uv=point/vec2(530.,318.);
        vec2 flow=vec2(sin(uv.y*13.+t)+sin(dot(uv,vec2(8.,5.))-t*.75),
                       sin(uv.x*12.+t*.78)+cos(uv.y*14.+uv.x*6.+t));
        vec2 p=uv+.013*flow;
        vec3 a=texture2D(field,p+vec2(.016,-.006)*t).rgb;
        vec3 b=texture2D(field,p.yx*.58+vec2(-.009,.012)*t).rgb;
        float shelf=texture2D(shore,(point+300.+flow*3.)/area).a;
        vec3 color;
        #ifdef ORBIT
          float nebula=texture2D(field,uv*.22+flow*.005).g;
          color=mix(deep,shallow,smoothstep(.12,.95,nebula)*(.48+b.g*.5));
          color+=vec3(.07,.18,.33)*pow(b.g,2.)+vec3(.24,.035,.25)*smoothstep(.3,.9,nebula+a.g*.3);
          float star=texture2D(field,uv*.65+t*.0006).b;
          color+=smoothstep(.91,1.,star)*(.75+.25*sin(t*3.+uv.x*53.));
        #elif defined(CALDERA)
          float crust=smoothstep(.02,.44,min(a.r,b.r*.95)+flow.x*.04);
          color=mix(vec3(1.,.92,.36),shallow,smoothstep(.0,.09,min(a.r,b.r)));
          color=mix(color,deep,crust);
          color=mix(color,vec3(.28,.056,.12),smoothstep(.38,.9,a.g*.6+b.r*.7));
          color+=shelf*vec3(.34,.1,.02);
        #else
          float clearWater=.26+shelf*.7+.2*b.g-.17*a.g+.085*flow.y;
          color=mix(deep,shallow,clamp(clearWater,0.,1.));
          float caustic=(1.-smoothstep(.0,.088,a.r))*(.25+.75*b.g);
          color+=vec3(.12,.31,.23)*caustic;
          float crest=texture2D(field,vec2(p.x*1.35,p.y*4.2)+vec2(.03*t,.14*t)).r;
          float glitter=smoothstep(.57,.89,crest)*smoothstep(.3,.85,b.g+.35*flow.y);
          float breakers=smoothstep(.51,.81,shelf+(a.g-.5)*.34);
          float foam=breakers*(.4+.6*a.b)+(1.-smoothstep(.01,.052,abs(shelf-.44-.085*flow.x)))*.62;
          color=mix(color,vec3(.83,1.,1.),clamp(foam+glitter,0.,1.));
        #endif
        gl_FragColor=vec4(color,1.);
      }`
  })
  const sea=new T.Mesh(new T.PlaneGeometry(9000,9000),material)
  sea.rotation.x=-Math.PI/2;sea.position.set(map.width/2,-96,map.height/2)
  scene.add(sea)
  if(map.theme==='harbor'||map.theme==='deck'||map.theme==='canal')shoals(scene,map,rand,uniforms.clock)
  return t=>{uniforms.clock.value=t}
}
