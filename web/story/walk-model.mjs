import * as T from '../vendor/three.js'

// The feet conform to the local gradient without tipping the shoulders.
const vertexShader = `
attribute vec4 paint;
uniform vec2 slope;
uniform mat4 walker, inverseWalker;
varying vec3 N, P, pigment;
varying vec2 thread;
varying float kind;
void main(){
  mat4 localPose=inverseWalker*modelMatrix;
  vec4 p=localPose*vec4(position,1.);
  p.y+=dot(slope,p.xz)*(1.-smoothstep(.04,.45,p.y));
  N=normalize(mat3(localPose)*normal);
  P=p.xyz;
  pigment=paint.rgb*paint.rgb;
  kind=paint.a;
  thread=uv;
  gl_Position=projectionMatrix*viewMatrix*walker*p;
}`

// As in the garden shaders, send display pigment into the shared gouache pass.
const fragmentShader = `
varying vec3 N, P, pigment;
varying vec2 thread;
varying float kind;
uniform vec3 eye;
void main(){
  vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
  vec3 v=normalize(eye-P);
  vec3 col=pigment;
  bool zari=kind>1.5 && kind<2.5;
  bool skin=kind>2.5 && kind<3.5;
  bool hair=kind>3.5 && kind<4.5;
  bool silk=kind>.5 && kind<1.5;
  if(silk){
    vec2 uv=thread;
    uv.x+=floor(uv.y)*.5;
    float d=dot(abs(fract(uv)-.5),vec2(1.27,1.));
    float width=clamp(fwidth(d),.01,.12);
    float motif=1.-smoothstep(.062-width*.5,.092+width*.5,d);
    col=mix(col,vec3(.54,.25,.05),motif*.71);
  }
  vec3 sun=normalize(vec3(-.43,.84,.63));
  vec3 bounce=normalize(vec3(.9,.28,.38));
  float facing=clamp(dot(n,v),0.,1.);
  float key=max(0.,(dot(n,sun)+.26)/1.26);
  float fill=max(0.,dot(n,bounce));
  float gloss=pow(max(0.,dot(n,normalize(sun+v))),zari?32.:hair?36.:22.);
  vec3 light=vec3(.49,.49,.57)+n.y*.115+vec3(1.26,1.13,.94)*key+vec3(.32,.26,.23)*fill;
  vec3 rgb=col*light;
  rgb+=vec3(1.,.88,.65)*gloss*(zari?.78:hair?.075:skin?.045:.027);
  float edge=pow(1.-facing,3.)*(.21+.79*max(n.y,0.));
  rgb+=vec3(.98,.75,.47)*edge*(hair?.12:.21);
  rgb*=mix(.72,1.,smoothstep(0.,.39,P.y));
  gl_FragColor=vec4(sRGBTransferOETF(vec4(rgb,1.)).rgb,1.);
}`

// Binary layout is written by assets/story/mullai-b/export_walk.py.
// Rigid pieces share a transform. Only skin and fabric need per-frame points.
export function unpackWalk(buffer) {
  const length = new DataView(buffer).getUint32(0,true)
  const clip = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,length)))
  if(clip.version!==1)throw new Error('Unsupported walk clip')
  const offset = 4 + length
  const floats = (at,n)=>new Float32Array(buffer,offset+at,n)
  const group = new T.Group()
  group.name='Mullai · Garden walk'
  const uniforms = {eye:{value:new T.Vector3()},slope:{value:new T.Vector2()}}
  const material = new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide})
  const joints = [], other = new T.Quaternion()
  let body
  for(const [name,p] of Object.entries(clip.parts)){
    const geometry = new T.BufferGeometry()
    const mesh = new T.Mesh(geometry,material)
    mesh.name=name
    mesh.frustumCulled=false
    mesh.scale.setScalar(.1)
    group.add(mesh)
    const joint=floats(p.joint,clip.frames*7)
    geometry.setIndex(new T.BufferAttribute(new Uint32Array(buffer,offset+p.index,p.elements),1))
    const colors = new Uint8Array(buffer,offset+p.paint,p.count*4)
    const paint = Float32Array.from(colors,(v,i)=>i%4===3?v:v/255)
    geometry.setAttribute('paint',new T.BufferAttribute(paint,4))
    if(p.uv!=null)geometry.setAttribute('uv',new T.BufferAttribute(floats(p.uv,p.count*2),2))
    let deform
    if(p.frames==null){
      geometry.setAttribute('position',new T.BufferAttribute(floats(p.xyz,p.count*3),3))
      geometry.setAttribute('normal',new T.BufferAttribute(new Int8Array(buffer,offset+p.normal,p.count*3),3,true))
    }else{
      const stride = p.controls*3
      const frames = new Int16Array(buffer,offset+p.frames,clip.frames*stride)
      for(let i=stride;i<frames.length;i++)frames[i]+=frames[i-stride]
      const source = new Uint32Array(buffer,offset+p.base,p.count)
      const pos = new T.BufferAttribute(new Float32Array(3*p.count),3)
      geometry.setAttribute('position',pos.setUsage(T.DynamicDrawUsage))
      geometry.setAttribute('normal',new T.BufferAttribute(new Float32Array(3*p.count),3).setUsage(T.DynamicDrawUsage))
      if(name.startsWith('Mullai'))body=mesh
      deform=(a,b,u)=>{
        const left=(1-u)/clip.scale, right=u/clip.scale
        const data=pos.array
        for(let i=0;i<p.count;i++){
          const start=source[i]*3, j=a*stride+start, k=b*stride+start
          data[i*3]=left*frames[j]+right*frames[k]
          data[i*3+1]=left*frames[j+1]+right*frames[k+1]
          data[i*3+2]=left*frames[j+2]+right*frames[k+2]
        }
        pos.needsUpdate=true
        geometry.computeVertexNormals()
      }
    }
    joints.push((a,b,u)=>{
      mesh.position.set(joint[7*a]*(1-u)+joint[7*b]*u,
        joint[7*a+1]*(1-u)+joint[7*b+1]*u,joint[7*a+2]*(1-u)+joint[7*b+2]*u)
      mesh.quaternion.fromArray(joint,7*a+3).slerp(other.fromArray(joint,7*b+3),u)
      if(deform)deform(a,b,u)
    })
  }

  // Positions, lighting and eye are in the walker's local frame. The vertex
  // shader adds the terrain slope at the feet before applying the root pose.
  uniforms.walker={value:group.matrixWorld}
  uniforms.inverseWalker={value:new T.Matrix4()}
  function pose(a,b,u){
    for(const update of joints)update(a,b,u)
    body.updateMatrix()
  }
  pose(0,0,0)
  return {group,body,pose,uniforms,clip}
}

export async function loadWalk() {
  const res=await fetch(new URL('../models/mullai-walk.bin.gz',import.meta.url))
  if(!res.ok)throw new Error('Could not load Mullai’s walk')
  const data=res.body.pipeThrough(new DecompressionStream('gzip'))
  return unpackWalk(await new Response(data).arrayBuffer())
}
