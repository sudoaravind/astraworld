import { T, joint, sin, cos, tau, sides, surface, bake, oval, ramp, abs } from './paint.mjs'
import { livingPaint } from './wash.mjs'
import { archive } from './archive.mjs'
import { socket, yaw, pitch, hip, knee, heel, shoulder, elbow } from './frog-binds.mjs'

let skin, ready, cornea
export function loadFrog(){
  return ready??=archive(new URL('../models/tree-frog.bin.gz',import.meta.url)).then(unpackFrog)
}

export function unpackFrog(buffer){
  const [n,count]=new Uint32Array(buffer,0,2)
  if(8+n*13+count*2!==buffer.byteLength)throw Error('Invalid frog skin')
  const g=new T.BufferGeometry()
  const xyz=Float32Array.from(new Int16Array(buffer,8,n*3),x=>x/128)
  const uv=new Float32Array(2*n)
  for(let i=0;i<n;i++){
    uv[i*2]=xyz[i*3]*.015+xyz[i*3+2]*.008
    uv[i*2+1]=xyz[i*3+1]*.029+xyz[i*3+2]*.019
  }
  const dye=new Uint8Array(buffer,8+n*6,n*3)
  const table=Array.from({length:256},(_,i)=>new T.Color(i/255,0,0).convertSRGBToLinear().r)
  const linear=Float32Array.from(dye,x=>table[x])
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setAttribute('color',new T.BufferAttribute(linear,3))
  g.setAttribute('fold',new T.BufferAttribute(new Uint8Array(buffer,8+n*9,n*4),4,true))
  g.setIndex(new T.BufferAttribute(new Uint16Array(buffer,8+n*13,count),1))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  g.boundingSphere.radius+=94
  skin=g
  return g
}

// Upper lid, bronzed iris and horizontal pupil share a curved surface.
// The entire dome recedes inside the sculpted rim when the frog blinks.
function amber(){
  const eye=joint()
  surface(eye,29,88,(u,w,i,j)=>{
    const a=w*tau,r=u*6.94,x=cos(a)*r,y=sin(a)*r*.897
    const z=4.96-6.4*u*u
    const slit=(x/5.18)**2+(y/2.84)**2
    const ray=sin(39*a+1.84*u)+.6*cos(21*a-2.8*u)
    const light=.73+.129*ray-.22*sin(a)+.053*cos(j*23+i*3)
    const tint=u>.927?0x211a1d:slit<1?0x080f19:slit<1.26?0x603720:
      i===24?0xe8c679:ray>.2?0xf5b64a:0xb9813e
    return [x,y,z,tint,slit<1?.61:light]
  })
  oval(eye,0xfff5cc,-1.79,1.6,4.16,.998,.92,.39,8)
  oval(eye,0xb2ebed,2.39,-.96,4.05,.41,.33,.23,6)
  bake(eye)
  return eye.children[0]
}

const declarations=`
  attribute vec4 fold;
  uniform mat4 head, upper, shin, ankle, reach, wrist;
  uniform vec3 voice, shade;
`
const pose=`
  // The left and right limbs use mirrored copies of the same transforms.
  vec4 side=vec4(sign(p.x),1.,1.,1.);
  vec4 q=p*side;
  vec3 dir=normal*side.xyz;
  float torso=max(0.,1.-dot(fold,vec4(1.)));
  float arm=smoothstep(10.,22.,p.z)*(1.-smoothstep(-17.,-5.,p.y));
  mat4 kick=upper*fold.x+shin*fold.y+ankle*fold.z+fold.w*(reach*(1.-arm)+wrist*arm);
  float skull=smoothstep(-6.,24.,p.z+.4*(p.y-2.));
  float lower=1.-smoothstep(-9.,2.8,p.y-.037*p.z);
  vec2 gular=vec2(q.x*.0315,(p.z-27.)*.036);
  float throat=lower*pow(max(0.,1.-dot(gular,gular)),1.23);
  vec3 abdomen=vec3(p.x*.058,.96,.38)*voice.y*(1.-skull)*smoothstep(-23.,-5.,p.y);
  vec3 sac=voice.x*throat*vec3(.313*p.x,-16.35,13.8+.32*(p.z-32.));
  vec4 rest=vec4(p.xyz+abdomen+sac,1.);
  vec3 ns=normalize(n+voice.x*throat*vec3(p.x*.064,-.051,(p.z-22.)*.077));
  p=torso*mix(rest,head*rest,skull)+(kick*q)*side;
  p.w=1.;
  n=torso*mix(ns,mat3(head)*ns,skull)+(mat3(kick)*dir)*side.xyz;
`
const glaze=`
  float sheen=pow(max(0.,dot(n,normalize(vec3(.38,.61,.78)))),22.);
  dye+=vec3(.11,.135,.114)*sheen*clamp(1.+dry,0.,1.24);
`

function hinge(pivot){
  const out=new T.Matrix4(), turn=new T.Matrix4()
  const origin=new T.Matrix4().makeTranslation(...pivot)
  const back=origin.clone().invert()
  return {uniform:{value:out},bend(angle,spin,parent){
    out.copy(origin).multiply(turn.makeRotationY(spin)).multiply(turn.makeRotationX(angle)).multiply(back)
    if(parent)out.premultiply(parent.uniform.value)
  }}
}

export function treeFrog(root,i){
  const body=joint(root),frame=joint(body)
  frame.scale.setScalar(.001)
  const skull=joint(frame,0,3,9)
  const upper=hinge(hip),shin=hinge(knee),ankle=hinge(heel)
  const reach=hinge(shoulder),wrist=hinge(elbow)
  const head=new T.Matrix4(),offset=new T.Matrix4().makeTranslation(0,-3,-9)
  const breath=new T.Vector3()
  const shade=new T.Vector3(...[[.78,.89,1.05],[1.28,.96,.72],[.88,1.065,1.16]][i])
  const material=livingPaint({
    head:{value:head},voice:{value:breath},shade:{value:shade},
    upper:upper.uniform,shin:shin.uniform,ankle:ankle.uniform,reach:reach.uniform,wrist:wrist.uniform,
  },declarations,pose,glaze)
  material.vertexShader=material.vertexShader.replace('C=color;', 'C=color*mix(vec3(1.),shade,smoothstep(-.04,.09,color.g-color.r));')
  material.fragmentShader=material.fragmentShader.replace('float k=dot','dry*=.56; float k=dot')
  const animal=new T.Mesh(skin,material)
  animal.name='Lake · tree frog'
  frame.add(animal)
  const eyes=sides.map(s=>{
    const eye=(cornea??=amber()).clone()
    skull.add(eye)
    eye.position.set(s*socket[0],socket[1]-3,socket[2]-9)
    eye.rotation.set(pitch,yaw*s,0,'YXZ')
    return eye
  })
  let last
  function perform(time,sing,interest,extension=0){
    if(last!==extension){
      const k=last=extension
      upper.bend(.9*k,.24*k)
      shin.bend(-.707*k,-.15*k,upper)
      ankle.bend(2.71*k,-.038*k,shin)
      reach.bend(-.36*k,0)
      wrist.bend(-.181*k,-.1*k,reach)
    }
    const inhale=sin(4.39*time+i)
    breath.set(sing+.029*inhale,inhale*.52+sing*1.41,0)
    skull.position.y=3+2.94*sing+.5*inhale
    skull.rotation.x=-.127*sing-.092*interest+.016*sin(2.35*time+i)
    skull.rotation.y=.083*sin(.979*time+i)+interest*.36
    skull.updateMatrix()
    head.multiplyMatrices(skull.matrix,offset)
    const open=ramp(abs(((time+.416+i*1.9)%(3.16+.43*i))-.372),.009,.093)
    for(const eye of eyes){
      eye.scale.set(1,.069+.931*open,.069+.931*open)
    }
  }
  perform(0,0,0)
  return {body,perform}
}
