import * as T from '../vendor/three.js'

const {sin,cos,PI,abs}=Math,tau=2*PI
const vertexShader=`
  attribute vec3 tint;
  varying vec3 C,N,V,P;
  void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    C=tint; P=position;
    V=cameraPosition-world.xyz;
    N=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*world;
  }`
const fragmentShader=`
  varying vec3 C,N,V,P;
  void main(){
    vec3 n=normalize(N),v=normalize(V);
    if(dot(n,v)<0.)n=-n;
    vec3 key=normalize(vec3(-.51,.84,.38));
    float dotV=clamp(dot(n,v),0.,1.);
    float dry=.05*sin(dot(P,vec3(1281.,4601.,1364.))+sin(P.z*2603.));
    float light=smoothstep(-.63,.91,dot(key,n)+dry);
    vec3 wash=mix(vec3(.35,.41,.59),vec3(1.43,1.31,1.14),light);
    vec3 edge=vec3(.11,.147,.16)*smoothstep(-.38,.81,n.y)*pow(1.-dotV,3.);
    gl_FragColor=sRGBTransferOETF(vec4(C*wash+edge,1.));
  }`

export function plumage(wash){
  const material=wash??new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide})
  const xyz=[],rgb=[],idx=[],uv=[]
  const color=new T.Color()
  let seed=402
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function patch(n,m,fn){
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const [x,y,z,tint,t=1]=fn(i/n,j/m,i,j)
      if(wash)uv.push(i/n,j/m)
      const a=xyz.length/3
      xyz.push(x*.001,y*.001,z*.001)
      color.setHex(tint).multiplyScalar(t).toArray(rgb,rgb.length)
      if(i&&j)idx.push(a-n-2,a-n-1,a,a-n-2,a,a-1)
    }
  }
  function finish(parent,name){
    const geom=new T.BufferGeometry()
    geom.setIndex(idx.slice())
    geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geom.setAttribute(wash?'color':'tint',new T.Float32BufferAttribute(rgb,3))
    if(wash)geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geom.computeVertexNormals()
    xyz.length=rgb.length=idx.length=uv.length=0
    const mesh=new T.Mesh(geom,material)
    mesh.name=name
    parent.add(mesh)
    return mesh
  }
  function spot(x,y,z,w,h,d,tint){
    patch(24,14,(u,v)=>{
      const a=tau*u,b=(v-.5)*PI
      return [x+w*sin(a)*cos(b),y+h*sin(b),z+d*cos(a)*cos(b),tint,.85+.25*sin(b)]
    })
  }
  function feather(path,width,tint,light=1,tip=tint){
    const side=rand()>.5?1:-1
    const sweep=.21*(rand()-.5)
    patch(6,11,(u,t,i,j)=>{
      const k=2*u-1, r=sin(PI*t)**.61
      const s=(k+sweep*t)*width*r
      const h=(1-abs(k))*width*.23*r
      const point=path(t,s,h)
      const q=side*k>0?.83:1.12
      return [...point,j>9?tip:tint,light*(i===3?1.28:q)*(.73+.43*t)*(.86+.23*rand())]
    })
  }
  function plumes(surface,dy,rows,cols,half,tone){
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=tau*(i+(j%2)*.5+.4*rand())/cols
      const v=(j+.36*rand())/rows
      const [dye,edge]=tone(a,v)
      const width=half*(.71+.4*rand())
      const length=dy*(.89+.3*rand())
      const lift=.32+.39*rand()
      feather((t,s,h)=>surface(a+s/18,v+t*length,h+t*lift),width,dye,.66+.49*rand(),edge)
    }
  }
  return {patch,spot,finish,feather,plumes,rand,material}
}
