import * as T from '../vendor/three.js'

// One impression per open flower, turned around its stalk. The two sides
// of each loose petal pick up different amounts of the flower's pigment.
export function lotusRipples(crowns,{seconds}) {
  const pos=[],paint=[],index=[]
  function mark(x,y,z,rose,shine,opacity) {
    pos.push(x,y,z)
    paint.push(rose,shine,opacity)
  }
  for(const [radius,start,sweep,width] of [
    [.91,1.1,1.75,.042],[1.08,1.32,.87,.019],[1.19,3.46,1.8,.048],
    [1.82,4.7,.93,.029],[2.18,-.47,1.02,.038],
  ]){
    for(let i=0;i<=14;i++){
      const t=i/14, a=start+sweep*t
      const k=pos.length/3
      const bristle=Math.sin(Math.PI*t)*(.8+.2*Math.sin(17*t))
      for(const side of [-1,1]){
        const r=radius+side*width*bristle+.017*Math.sin(8*a)
        mark(r*Math.cos(a),.006,r*Math.sin(a),0,side>0?.94:.08,.6*bristle)
      }
      if(i)index.push(k-2,k-1,k,k,k-1,k+1)
    }
  }
  for(let i=0;i<11;i++){
    const a=2.4*i, r=1.85+1.38*Math.cos(i*7.4), k=pos.length/3
    const u=.104+.043*Math.cos(i*3.5), dx=u*Math.cos(5*a), dz=u*Math.sin(5*a)
    function fold(t,s,h,light){
      mark(r*Math.cos(a)+t*dx-s*dz,.012+h,r*Math.sin(a)+t*dz+s*dx,1,light,.95)
    }
    fold(-1,0,0,.1)
    fold(.14,-.41,.013,.18)
    fold(.16,0,.004,.54)
    fold(.16,.47,.021,.71)
    fold(1,0,.009,.98)
    index.push(k,k+1,k+2, k,k+2,k+3, k+1,k+4,k+2, k+2,k+4,k+3)
  }
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('paint',new T.Float32BufferAttribute(paint,3))
  geometry.setIndex(index)
  const origins=[],inks=[]
  for(const [x,z,c] of crowns){
    origins.push(x,z)
    inks.push(c>>16,c>>8&255,c&255)
  }
  geometry.instanceCount=crowns.length
  geometry.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(origins),2))
  geometry.setAttribute('pigment',new T.InstancedBufferAttribute(new Uint8Array(inks),3,true))
  const material=new T.ShaderMaterial({
    uniforms:{seconds},side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec2 origin;
      attribute vec3 paint,pigment;
      uniform float seconds;
      varying vec4 wash;
      void main(){
        float phase=dot(origin,vec2(.69,1.82));
        float wave=seconds*1.34+phase-length(position.xz)*3.6;
        float angle=phase+.078*sin(.53*seconds+phase);
        mat2 turn=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        vec2 p=turn*position.xz;
        float strength=paint.z;
        vec3 color;
        if(paint.x>0.){
          p+=vec2(.13*sin(angle+seconds*.46),.09*cos(angle+seconds*.58));
          color=mix(pigment,vec3(1.,.95,.76),paint.y);
        }else{
          p*=1.+.061*sin(wave);
          strength*=.66+.33*cos(wave);
          color=mix(vec3(.23,.76,.76),vec3(1.,1.,.83),paint.y);
        }
        vec3 point=vec3(origin.x+p.x,position.y,origin.y+p.y);
        wash=vec4(color,strength*(1.-smoothstep(16.,46.,distance(cameraPosition,point))));
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      varying vec4 wash;
      void main(){gl_FragColor=wash;}`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Fallen lotus petals and ripples'
  mesh.frustumCulled=false
  mesh.renderOrder=390
  return mesh
}
