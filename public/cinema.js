import * as T from '/three.module.min.js'

// Depth is linear through the orthographic lens. Opposite samples cancel the
// slope of the deck so that only nearby raised details cast contact shadows.
const composite=`
  varying vec2 uv0;
  uniform sampler2D beauty,depthMap,glow;
  uniform vec2 pixel;
  uniform sampler2D weather;
  uniform vec2 origin;
  uniform vec3 skyLight;
  uniform float elapsed;
  uniform float scale,range;
  float occlude(float d){
    return smoothstep(.9,5.,d)*(1.-smoothstep(11.,39.,d));
  }
  float pairAt(vec2 offset,float z){
    float a=(z-texture2D(depthMap,uv0+offset).x)*range;
    float b=(z-texture2D(depthMap,uv0-offset).x)*range;
    return (occlude(a)+occlude(b))*smoothstep(.5,4.,abs(a+b));
  }
  void main(){
    vec3 col=texture2D(beauty,uv0).rgb;
    float z=texture2D(depthMap,uv0).x;
    vec2 delta=scale*pixel;
    float ao=pairAt(delta*vec2(2.,.6),z)+pairAt(delta*vec2(-.9,2.4),z)
            +pairAt(delta*vec2(4.1,4.6),z)+pairAt(delta*vec2(-5.8,3.1),z)
            +pairAt(delta*vec2(11.,-1.3),z)+pairAt(delta*vec2(2.8,10.2),z);
    col*=1.-min(.54,ao*.084)*vec3(.99,.92,.8);
    vec2 r=pixel*6.;
    vec3 air=texture2D(glow,uv0).rgb*2.;
    air+=texture2D(glow,uv0+r).rgb+texture2D(glow,uv0-r).rgb;
    air+=texture2D(glow,uv0+vec2(r.x,-r.y)).rgb+texture2D(glow,uv0+vec2(-r.x,r.y)).rgb;
    col+=air*.055;
    // Bright gaps in drifting clouds. Project into map space so the shafts
    // stay above the scenery while the camera follows the animal.
    vec2 world=origin+(uv0-.5)/(scale*pixel);
    float u=dot(world,vec2(.00081,.00054))-.008*elapsed;
    float sky=texture2D(weather,vec2(u,.14)).r;
    float streak=texture2D(weather,vec2(2.4*u,.27+.005*elapsed)).r;
    float mist=texture2D(weather,world/1150.+vec2(-.011,.007)*elapsed).r;
    float shaft=smoothstep(.47,.79,.71*sky+.36*streak);
    float height=smoothstep(.06,.98,uv0.y-.14*uv0.x);
    col+=skyLight*height*shaft*(.033+.107*mist)*(1.-.41*col);
    // Cool shadows, warm highlights, a gentle shoulder on emissive surfaces.
    col=col*(1.07-.12*col)+vec3(.002,.004,.012)*max(0.,1.-col.g*3.);
    vec2 lens=uv0-.5;
    col*=1.-.40*dot(lens,lens);
    gl_FragColor=vec4(max(col,vec3(0.)),1.);
    #include <colorspace_fragment>
  }`

// A broad highlight filter runs at one sixteenth the number of screen pixels.
const highlights=`
  varying vec2 uv0;
  uniform sampler2D beauty;
  uniform vec2 pixel;
  vec3 tap(vec2 offset){
    vec3 c=texture2D(beauty,uv0+offset*pixel).rgb;
    return c*smoothstep(.65,1.,dot(c,vec3(.28,.53,.19)));
  }
  void main(){
    vec3 c=tap(vec2(0.))*4.;
    for(int i=0;i<4;i++){
      vec2 s=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);
      c+=tap(s*2.7)*2.+tap(s*vec2(9.,5.))+tap(s*vec2(4.,11.));
    }
    gl_FragColor=vec4(c*.05,1.);
  }`

export function cinema(renderer,camera,atmosphere){
  const scene=new T.Scene()
  const panel=new T.PlaneGeometry(2,2)
  const depthMap=new T.DepthTexture(1,1,T.UnsignedIntType)
  const color=new T.WebGLRenderTarget(1,1,{
    samples:Math.min(4,renderer.capabilities.maxSamples),
    colorSpace:T.SRGBColorSpace,depthTexture:depthMap
  })
  const glow=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const uniforms={
    ...atmosphere,origin:{value:new T.Vector2()},
    pixel:{value:new T.Vector2()},scale:{value:1},range:{value:camera.far-camera.near},
    beauty:{value:color.texture},depthMap:{value:depthMap},glow:{value:glow.texture}
  }
  const pass=fragmentShader=>new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,fragmentShader,
    vertexShader:`varying vec2 uv0;
      void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`
  })
  const light=pass(highlights),grade=pass(composite)
  const quad=new T.Mesh(panel,light)
  quad.frustumCulled=false
  scene.add(quad)
  return {
    draw(world,x,z,depth){
      const {width:w,height:h}=renderer.domElement
      color.setSize(w,h)
      glow.setSize(Math.max(1,w>>2),Math.max(1,h>>2))
      uniforms.scale.value=w/(camera.right-camera.left)
      uniforms.origin.value.set(x,-z*depth)
      uniforms.pixel.value.set(1/w,1/h)
      renderer.setRenderTarget(color)
      renderer.render(world,camera)
      quad.material=light
      renderer.setRenderTarget(glow)
      renderer.render(scene,camera)
      quad.material=grade
      renderer.setRenderTarget(null)
      renderer.render(scene,camera)
    },
    dispose(){
      color.dispose();glow.dispose();panel.dispose();light.dispose();grade.dispose()
    }
  }
}
