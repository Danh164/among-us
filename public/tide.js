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

// All cameras have the same pitch. One view from below the water plane
// gives the reflection for every camera position. Only static scenery is
// captured, so a reflection can never reveal another player.
function capture(renderer,scene,area){
  const w=area.x,h=area.y,d=.735,rise=Math.sqrt(1-d*d)
  const camera=new T.OrthographicCamera(-w/2,w/2,h*d/2,-h*d/2,1,8000)
  camera.position.set(w/2-300,-96-3800*d,h/2-300+3800*rise)
  camera.rotation.x=Math.asin(d)
  const mirror=new T.WebGLRenderTarget(Math.ceil(w*.42),Math.ceil(h*.42))
  const simple=new T.MeshBasicMaterial({side:T.DoubleSide})
  const hidden=scene.children.filter(o=>o.visible&&!o.isInstancedMesh)
  const shadows=renderer.shadowMap.enabled
  const saved=renderer.getRenderTarget()
  const alpha=renderer.getClearAlpha()
  try{
    hidden.forEach(o=>o.visible=false)
    scene.overrideMaterial=simple
    renderer.shadowMap.enabled=false
    renderer.setRenderTarget(mirror)
    renderer.setClearAlpha(0)
    renderer.render(scene,camera)
  }finally{
    renderer.setClearAlpha(alpha)
    renderer.setRenderTarget(saved)
    renderer.shadowMap.enabled=shadows
    scene.overrideMaterial=null
    hidden.forEach(o=>o.visible=true)
    simple.dispose()
  }
  return mirror
}

export function tide(scene,map,p,reefs,rand,weather){
  const uniforms={
    weather:{value:weather},mirror:{value:null},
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
      uniform sampler2D field,shore,weather,mirror;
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
        vec2 swell=texture2D(weather,uv*vec2(.61,.94)+vec2(.016,-.022)*t).ba-.5;
        vec4 chop=texture2D(weather,p*vec2(1.2,2.7)+vec2(-.073,.084)*t+swell*.04);
        float billow=texture2D(weather,uv*.39+swell*.023).r;
        #ifdef ORBIT
          vec2 neb=uv*vec2(.14,.24)+.023*flow+.02*swell;
          float cloud=texture2D(weather,neb+.002*t).r;
          float dust=texture2D(weather,neb*2.+.1*cloud).r;
          float nebula=smoothstep(.26,.85,.76*cloud+.33*dust+.13*a.g);
          color=mix(deep,shallow,nebula*.98);
          color+=vec3(.06,.43,.71)*pow(1.-cloud,2.)*smoothstep(.25,.78,billow);
          color+=vec3(.38,.115,.41)*pow(nebula,4.)*dust;
          float star=texture2D(field,uv*.65+t*.0006).b;
          color+=smoothstep(.88,.996,star)*(.65+.3*sin(t*3.+uv.x*53.));
          color+=smoothstep(.857,1.,chop.g)*.43;
        #elif defined(CALDERA)
          float rim=min(a.r,b.r*.94)+.095*chop.r+.04*swell.x;
          float crust=smoothstep(.08,.49,rim+flow.x*.043);
          color=mix(vec3(1.,.99,.63),vec3(1.,.39,.012),smoothstep(.05,.17,rim));
          color=mix(color,vec3(.39,.023,.09),crust);
          color=mix(color,vec3(.12,.034,.106),smoothstep(.24,.65,rim+chop.r*.16));
          color+=vec3(.78,.095,.0)*pow(1.-billow,3.)+.057*chop.g;
          color+=shelf*vec3(.44,.117,.02);
        #else
          vec2 slope=.63*swell+.32*(chop.ba-.5)+.047*flow;
          float depth=clamp(.48*shelf+.69*billow+.18*(b.g-a.g)+.12*flow.y-.09,0.,1.);
          color=mix(deep*vec3(.38,.57,.83),shallow,depth);
          color+=vec3(.014,.083,.107)*slope.y;
          // Refraction through two wave scales projects moving caustics.
          vec2 bed=uv*vec2(.84,1.06)+flow*.019+slope*.049;
          float band=texture2D(field,bed+vec2(.014,-.011)*t).r;
          float caustic=(1.-smoothstep(.005,.12,band))*(.17+.64*b.g)*(.2+.96*depth);
          color+=vec3(.13,.39,.29)*caustic;
          vec2 wave=vec2(16.,29.)*slope+vec2(1.7,4.)*flow;
          vec4 reflected=texture2D(mirror,(point+300.+wave)/area);
          vec3 sky=sRGBTransferOETF(reflected).rgb*vec3(.74,.86,.95);
          color=mix(color,sky,.56*reflected.a);
          vec3 n=normalize(vec3(slope.x,1.,slope.y));
          float spec=max(dot(n,normalize(vec3(-.14,1.,.35))),0.);
          float sun=pow(spec,92.)*.26+pow(spec,660.)*.86;
          float flash=sun*smoothstep(.32,.8,billow+.14*flow.y);
          color+=vec3(1.,.94,.74)*flash+vec3(.03,.17,.21)*max(.0,-slope.y);
          float coast=texture2D(shore,(point+300.+slope*21.)/area).a;
          float surge=coast+.058*sin(t*1.27+uv.y*17.+chop.r*5.)+.066*flow.x;
          float foam=smoothstep(.53,.92,surge+.23*(chop.r-.5));
          float lace=(1.-smoothstep(.004,.049,abs(surge-.44)))*smoothstep(.11,.68,chop.r);
          float crest=smoothstep(.24,.71,slope.y)*smoothstep(.36,.73,depth+chop.r*.22);
          color=mix(color,vec3(.83,1.,1.),clamp((.3+.55*chop.r+.15*a.b)*foam+lace*.88+crest*.54,0.,1.));
        #endif
        gl_FragColor=sRGBTransferEOTF(vec4(clamp(color,0.,1.),1.));
        #include <colorspace_fragment>
      }`
  })
  const sea=new T.Mesh(new T.PlaneGeometry(9000,9000),material)
  sea.rotation.x=-Math.PI/2;sea.position.set(map.width/2,-96,map.height/2)
  scene.add(sea)
  if(map.theme==='harbor'||map.theme==='deck'||map.theme==='canal')shoals(scene,map,rand,uniforms.clock)
  let reflection
  return {
    update(t){uniforms.clock.value=t},
    reflect(renderer){
      if(reflection||['orbit','caldera'].includes(map.theme))return
      reflection=capture(renderer,scene,uniforms.area.value)
      uniforms.mirror.value=reflection.texture
    },
    dispose(){
      reflection?.dispose()
      reflection=null
      uniforms.mirror.value=null
    }
  }
}
