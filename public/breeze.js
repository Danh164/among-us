import * as T from '/three.module.min.js'

// A shared mesh for cut palm fronds and fabric. Weight zero pins vertices to
// the tree or the line, while tips follow gusts travelling across the harbor.
export function breeze(scene,clock){
  const positions=[],colors=[],flex=[],triangles=[]
  function point(x,y,z,c,weight){
    positions.push(x,y,z)
    colors.push(c.r,c.g,c.b)
    flex.push(weight)
    return flex.length-1
  }
  function palm(x,y,z){
    for(let i=0;i<12;i++){
      const a=i*2.39996+x*.02,dx=Math.cos(a),dz=Math.sin(a)
      const length=i<7?92+7*Math.cos(i*26):56
      const h=i<7?34:51
      const green=new T.Color(['#019964','#68b233','#2ca54a','#118553','#98c937'][i%5])
      const gold=new T.Color('#d1ef4b')
      const tip=new T.Color('#077c5e')
      for(const side of [-1,1]){
        function leaf(t,edge,cut){
          const width=side*(edge?Math.pow(Math.sin(Math.PI*t),.76)*(i<7?19:14)*cut:0)
          const u=t*length+Math.abs(width)*.62
          const v=y+4+11*i/12+t*(3.51*h-3.85*h*t)-Math.abs(width)*.5
          const col=green.clone().lerp(edge?tip:gold,edge?.22:.31).multiplyScalar((.75+.61*t)*(side===1?1:.8))
          return point(x+dx*u+dz*width,v,z+dz*u-dx*width,col,t*t*.84)
        }
        for(let j=0;j<10;j++){
          const s=j/10,t=(j+1)/10
          const l=leaf(s,false),r=leaf(t,false)
          const u=leaf(s,true,1),v=leaf(t,true,j%3?.86:.41)
          triangles.push(l,u,v,l,v,r)
        }
      }
    }
  }
  function pennant(x,y,z,tilt,color){
    const base=new T.Color(color)
    for(let i=0;i<=6;i++){
      const t=i/6,w=12*(1-t)
      const c=base.clone().lerp(new T.Color('#ffefd1'),i===0||i===5?.44:.015)
      for(const side of [-1,1]){
        const u=w*side
        const k=point(x+u+t*8,y-36*t+u*tilt,z+t*8,c,t)
        if(i&&side===1)triangles.push(k-3,k-2,k-1,k-1,k-2,k)
      }
    }
  }
  function build(){
    if(!flex.length)return
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.setAttribute('flex',new T.Float32BufferAttribute(flex,1))
    geometry.setIndex(triangles)
    geometry.computeVertexNormals()
    const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x172526,shininess:15})
    mat.onBeforeCompile=shader=>{
      shader.uniforms.elapsed=clock
      shader.vertexShader='attribute float flex; uniform float elapsed;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        float a=elapsed*2.4-position.x*.035+position.z*.016;
        float wave=sin(a)+.5*sin(1.7*a+position.y*.075);
        vec3 transformed=position+flex*vec3(6.*wave,3.2*cos(a),5.5*wave);
      `)
    }
    const mesh=new T.Mesh(geometry,mat)
    mesh.receiveShadow=mesh.castShadow=true
    scene.add(mesh)
  }
  return {palm,pennant,build}
}
