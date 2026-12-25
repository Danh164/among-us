import * as T from '/three.module.min.js'

// Periodic noise in R, fine scratches in G, the slope of the height field
// in BA. All scenery in a stage shares this texture, including the waves.
export function weatherField(){
  const n=256,texels=new Uint8Array(n*n*4),height=new Float32Array(n*n)
  let seed=745
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const ease=x=>x*x*(3-2*x)
  for(let cells=4,amp=.53;cells<=128;cells*=2,amp*=.52){
    const grid=Float32Array.from({length:cells*cells},random)
    for(let y=0,i=0;y<n;y++){
      const v=y*cells/n,k=Math.floor(v),row=k*cells,next=((k+1)%cells)*cells
      const t=ease(v-k)
      for(let x=0;x<n;x++,i++){
        const u=x*cells/n,left=Math.floor(u),right=(left+1)%cells,s=ease(u-left)
        height[i]+=amp*((1-t)*((1-s)*grid[row+left]+s*grid[row+right])+t*((1-s)*grid[next+left]+s*grid[next+right]))
      }
    }
  }
  const slope=x=>Math.max(0,Math.min(255,128+x*1850))
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
    texels[i*4]=Math.min(255,height[i]*255)
    texels[i*4+1]=random()*255
    texels[i*4+2]=slope(height[y*n+(x+1)%n]-height[y*n+(x+n-1)%n])
    texels[i*4+3]=slope(height[(i+n)%height.length]-height[(i+height.length-n)%height.length])
  }
  const texture=new T.DataTexture(texels,n,n)
  texture.minFilter=T.LinearMipMapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.needsUpdate=true
  return texture
}

const light=`
  vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);
  vec2 deck=wp.xz;
  float shade=texture2D(weather,deck/1680.+vec2(-.009,.002)*windTime).r;
  float sunlight=smoothstep(.32,.67,shade);
  float beam=dot(deck,vec2(.0022,-.0012))+windTime*.011+shade*.16;
  float rays=smoothstep(.53,.79,texture2D(weather,vec2(beam*.37,.2)).r);
  vec3 direct=reflectedLight.directDiffuse+reflectedLight.directSpecular;
  vec3 ambient=outgoingLight-direct;
  #if defined(GLACIER)
    direct*=vec3(.65,.76,.82);
    ambient*=vec3(.7,.82,1.);
  #elif defined(ORBIT) || defined(CANAL)
    direct*=vec3(.46,.55,.78);
    ambient*=vec3(.56,.70,.96);
  #elif defined(CALDERA)
    direct*=vec3(.80,.52,.61);
    ambient*=vec3(.80,.58,.89);
  #endif
  outgoingLight=ambient+direct*(.47+.65*sunlight+.21*rays);
  outgoingLight+=vec3(.044,.031,.016)*rays*sunlight;
`
const floorFinish=`
  #ifdef TIMBER
    float swirl=texture2D(weather,deck/vec2(320.,132.)).r;
    vec2 grainUV=vec2(deck.x,deck.y+7.*swirl+1.5*sin(deck.x*.028+swirl*5.));
    vec4 fibers=texture2D(weather,grainUV/vec2(2600.,180.));
    float ring=sin(122.*fibers.r+swirl*11.);
    float heart=texture2D(weather,grainUV/vec2(1140.,69.)).r;
    float hair=texture2D(weather,grainUV/vec2(3700.,244.)).g;
    float wood=.82+.36*(heart-.45)+.19*(hair-.5)+ring*.047;
    outgoingLight*=wood*vec3(1.,.955,.88);
    outgoingLight+=vec3(.125,.077,.047)*sunlight*max(0.,fibers.a-.49)*(.66+.7*swirl);
  #else
    vec4 scuff=texture2D(weather,deck/vec2(1150.,234.));
    vec2 tile=mod(deck,126.);
    float edge=min(min(tile.x,tile.y),min(126.-tile.x,126.-tile.y));
    float gloss=smoothstep(.37,.73,texture2D(weather,deck/475.).r);
    float polish=texture2D(weather,deck/vec2(520.,328.)).g;
    outgoingLight*=.84+.105*(scuff.g+polish)+.12*(scuff.r-.5);
    outgoingLight+=vec3(.17,.24,.35)*gloss*(.1+.44*scuff.r+.9*max(scuff.a-.55,0.));
    outgoingLight+=vec3(.095,.14,.17)*(1.-smoothstep(.0,2.2,abs(edge-2.8)));
    #ifdef GLACIER
      outgoingLight+=vec3(.13,.19,.21)*smoothstep(.32,.83,scuff.r);
    #endif
  #endif
`
const decoration=`
  vec2 uv=deck+vec2(wp.y*.34,-wp.y);
  vec4 grain=texture2D(weather,uv/267.);
  vec3 eye=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
  vec3 ray=reflect(-eye,wn);
  float face=clamp(dot(eye,wn),0.,1.);
  float gold=smoothstep(.43,.72,diffuseColor.r)*smoothstep(.12,.39,diffuseColor.g)*(1.-smoothstep(.23,.6,diffuseColor.b));
  float steel=(1.-smoothstep(.06,.17,diffuseColor.r))*smoothstep(.018,.08,diffuseColor.b);
  float alloy=max(gold,.48*steel);
  float edge=pow(1.-face,2.);
  float sky=ray.y+.03*grain.b;
  float glint=exp(-15.*abs(ray.x+.52*ray.z+.25))+.73*exp(-29.*abs(ray.x+.52*ray.z-.46));
  float horizon=exp(-18.*abs(sky-.14));
  vec3 skyColor=mix(vec3(.065,.035,.065),vec3(.17,.38,.52),smoothstep(-.17,.51,sky));
  vec3 reflection=skyColor+vec3(1.,.89,.65)*(.44*horizon+.91*glint);
  vec3 metal=mix(reflection,reflection*vec3(1.6,.88,.33),gold);
  outgoingLight*=1.+.14*(grain.r-.5)+.09*(grain.g-.5)-alloy*.24;
  outgoingLight+=metal*alloy*(.43+.5*edge)+edge*vec3(.038,.073,.112);
  // Blue bounce from the water line, fading underneath the pier.
  float tide=1.-smoothstep(-95.,-12.,wp.y);
  vec2 t=vec2(windTime,-windTime);
  float ripple=texture2D(weather,uv/vec2(510.,210.)+.023*t).r;
  outgoingLight*=1.-.57*tide;
  outgoingLight+=bounceTint*tide*(.026+.10*smoothstep(.52,.77,ripple));
`
const enamel=`
  vec2 offset=(vMapUv-.5)*2.;
  float angle=atan(offset.y,offset.x);
  float radius=length(offset);
  float mark=texture2D(weather,deck/235.).g;
  float shine=pow(abs(cos(angle-.59+.09*sin(windTime*.45))),26.);
  float bright=pow(abs(cos(angle+1.17)),54.);
  float gilt=smoothstep(.47,.83,diffuseColor.r);
  outgoingLight=outgoingLight*(.76+.38*shine+.07*mark);
  outgoingLight+=gilt*vec3(.9,.61,.25)*(.09+.47*shine+.43*bright);
  outgoingLight+=smoothstep(.64,.95,radius)*vec3(.12,.25,.38)*bright;
`

// Project silhouettes into the actual floor geometry. They stop at the edge
// of the pier and only use the actors the server sent to this viewer.
const actorLight=`
  float cover=0.;
  for(int i=0;i<10;i++){
    if(i>=actorCount)break;
    vec2 delta=deck-feet[i];
    vec2 q=vec2(dot(delta,vec2(.862,-.507)),dot(delta,vec2(.507,.862)));
    vec2 head=(q-vec2(49.,0.))/vec2(28.,31.);
    vec2 body=(q-vec2(22.,0.))/vec2(26.,19.);
    float dist=min(dot(head,head),dot(body,body));
    cover=max(cover,1.-smoothstep(.4,1.47,dist));
  }
  outgoingLight*=1.-cover*vec3(.42,.405,.31);
`

export function finishes(map,weather,clock,people){
  const wood=['deck','harbor'].includes(map.theme)
  return function material(kind,texture){
    const mat=new T.MeshPhongMaterial({map:texture||null,shininess:34,specular:0x302630})
    mat.defines={[map.theme.toUpperCase()]:1,[kind.toUpperCase()]:1}
    if(wood)mat.defines.TIMBER=1
    mat.onBeforeCompile=shader=>{
      shader.uniforms.weather={value:weather}
      shader.uniforms.windTime=clock
      shader.uniforms.feet=people.feet
      shader.uniforms.actorCount=people.count
      shader.uniforms.bounceTint={value:new T.Color(({caldera:0xff6522,orbit:0x9c73ff,canal:0x13a895})[map.theme]||0x36e6fa)}
      shader.fragmentShader=`
        uniform sampler2D weather;
        uniform float windTime;
        uniform vec3 bounceTint;
        uniform int actorCount;
        uniform vec2 feet[10];
      `+shader.fragmentShader.replace('#include <opaque_fragment>',light+
        ({inlay:enamel+actorLight,flooring:floorFinish+actorLight,fittings:decoration})[kind]+'\n#include <opaque_fragment>')
    }
    return mat
  }
}
