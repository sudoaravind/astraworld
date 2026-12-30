import * as T from '../vendor/three.js'
import {paint} from '../wildlife/wash.mjs'
import {remiges,wings} from '../wildlife/remiges.mjs'
import {ramp,random} from '../wildlife/paint.mjs'
import {down,mantle,section} from '../wildlife/down.mjs'
import {plumage} from './plumage.mjs'

const {sin,cos,PI,abs,min,max}=Math
const {smoothstep,smootherstep}=T.MathUtils
const tau=2*PI

// The breast tapers into the nape behind the ear. The black cheek line
// follows the jaw into a bib, then meets the thin rose band at the nape.
function parakeetDown(){
  return down({
    rows:[
      [-24,-43,-24,-43,0],[-35,-41,-3,-41,12.7],[-41,-34,13,-34,20.3],
      [-43,-22,24,-23,25.87],[-39,-8,32,-9,28.33],[-32,6,36,6,29.7],
      [-23,18,37,18,27.85],[-15,26,37,25,24.69],[-11,33,40,32,24.09],
      [-10,41,44.71,40,25.18],[-9,49,45.85,49,25.01],[-6,57,42,57,22.36],
      [1,64,36,64,16.81],[9,68,28,68,9.43],[18,69.23,18,69.23,0],
    ],
    tufts:11200,length:5.19,width:.99,lift:.128,steps:7,sides:88,
    weight:(_,y,z)=>ramp(y+.258*z,4,41),
    flow:(p,n)=>{
      const cap=ramp(p.y,23,44),d=Math.hypot(p.y-48.1,p.z-30.46)
      if(d<5.48&&abs(p.x)>11)return null
      return [.18*n.x,-1+.78*cap,-.41-.62*cap,(.41+.59*ramp(d,6,18))*(1-.23*cap)]
    },
    dye(x,y,z,t,b){
      const s=abs(x)
      const weave=.62*sin(1.48*x+.82*z)+.48*cos(1.31*y+.65*x)+.29*sin(z*1.3)
      const sheen=.982+.072*weave+.079*sin(y*.287+z*.194)
      const face=z>15, cheek=y+.17*(z-28)+weave*.51
      if(y>29&&face&&z>40-.45*s&&cheek<36.74+.018*(z-32)**2)
        return [0x152339,sheen]
      if(z>31.11&&y>41.51+.26*(z-30)&&y<49.11+.086*(z-30)+weave)
        return [0x193530,sheen]
      const band=y-.151*(z-17)-.0024*(z-17)**2+.43*weave
      if(band>21.57&&band<28.64){
        if(z>14.75+.57*weave&&band>23.81)return [0x172436,sheen]
        if(z<26.32&&band<27.06)return [band<23.3?0xb73247:0xff766c,sheen]
      }
      if(y>24.3){
        if(z<4+.18*(56-y)+weave)return [y<37?0x41a587:0x61b869,sheen]
        if(z<12+weave)return [0x6fc34f,sheen]
        if(y>52-.048*s)return [z>27?0xa6d946:0x8aca46,sheen]
        return [z>21?0x96ce4a:0x7ec04b,sheen]
      }
      if(b>.32)return [y<-20?0x1d8c72:0x3d9c49,sheen]
      return [z>15?0xaacb4b:z>0?0x89bb3c:0x65a942,sheen*(.78+.21*ramp(y,-39,-5))]
    },
  })
}

function flightFeathers(){
  const {feather,panel,finish}=remiges(),rng=random(94)
  const pine=0x174f47,blue=0x146088,fern=0x257d49,grass=0x6aaa2e
  // The wrist forms the bend in the leading edge. A broad shoulder
  // becomes a narrow, tapered point against the rump when closed.
  panel((u,w)=>{
    const a=w*tau,k=.5-.5*cos(a),bend=sin(PI*u)
    return [20+9.71*bend+6.71*sin(a)*(1-u)-6.7*u**3,
      24-36*k*(1-u)-46*u,12-88*u-21*k*(1-u),k>.54?pine:fern,.84+.17*sin(a)]
  },(u,w)=>{
    const a=w*tau,k=.5-.5*cos(a)
    const x=13+163*u,z=19+10*sin(u*2.8)-53*u**4.6
    const back=-46-9*sin(4*u)+14*u**4
    return [x,16+9*sin(PI*u)-14*u**3+5*sin(a)*(1-u)-5*k,z+(back-z)*k,
      k>.61?pine:k>.4?fern:grass,.78+.18*sin(a)]
  })
  for(let i=0;i<10;i++){
    const f=i/9
    feather([24,13-15*f,1-9*f,12+12*f,-25-8*f,-112+40*f],
      [94-28*f,18,17-21*f,180-63*f**1.61+3.5*sin(f*PI),1.8+6*f,-29-46*f**.62],
      8.87,(u,h)=>u>.89?0x1c4549:h>.57?0x28585d:i%3===1?blue:0x166272,true)
  }
  for(let i=0;i<13;i++){
    const f=i/12
    feather([24,16-19*f,3,22+6*f,-26-6*f,-84+39*f],
      [78-65*f,18,8,114-103*f,6+3*f,-75+21*f-6.9*sin(PI*f)],
      8,(u,h)=>u>.91?0x299073:h>.41?0x206f59:i%2?pine:0x195c4a,true)
  }
  for(let j=0;j<5;j++){
    const count=14+j
    for(let i=0;i<count;i++){
      const f=(i+.32*rng())/count,s=sin(f*PI),w=rng()
      const spread=10+98*f+2*j
      const x=23.5+6.23*s+.92*j,y=-8+22*f+2.67*j,z=1+2*j-9*(1-f)
      const back=53-8*j+10*f+6*w
      const edge=33+6*s-10*f
      feather([x-2,y,z,21+9*s+.74*j,y-back*.655-4+w*4,z-back],
        [spread,18+5*s+j,14+8*s,spread+11+9*f+4*w,12.6+8.63*s+2.68*j+w*3,edge-91+13*j],
        6.04-.34*j,(u,h)=>u>.9?(j===0?0x259271:j===1?0x6bb041:0x91c344):
          j===0?h>.4?0x226132:fern:j===1?w>.5?0x368138:0x479632:
            j===2?w>.58?0x508c22:0x639b2a:w>.601?0x76b436:grass)
    }
  }
  return finish()
}

// Adult rose-ringed parakeet. The long, graduated tail and two backward
// toes read even when the bird is half hidden behind a brass rib.
function paintBird(){
  const root=new T.Group(),body=new T.Group(),head=new T.Group()
  root.name='Parakeet · rose collar'
  root.scale.setScalar(1/2.242)
  root.add(body)
  body.add(head)
  head.name='Head'
  head.position.set(0,.043,.018)
  const {patch,spot,finish,feather}=plumage(paint)
  const grass=0x75af39, jade=0x20785c
  const blue=0x165b7b,honey=0xffbc49,pearl=0xffefbe,dark=0x171729
  const sides=[-1,1]
  function twig(a,b,r,tip,color){
    const dir=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).normalize()
    const base=new T.Vector3(abs(dir.x)<.91?1:0,abs(dir.x)<.91?0:1,0)
    const side=base.cross(dir).normalize(), up=dir.clone().cross(side)
    patch(9,1,(u,t)=>{
      const w=r+(tip-r)*t
      const v=new T.Vector3(...a).lerp(new T.Vector3(...b),t)
        .addScaledVector(side,cos(tau*u)*w).addScaledVector(up,sin(tau*u)*w)
      return [v.x,v.y,v.z,color,.91+.2*sin(tau*u)]
    })
  }
  for(const side of sides){
    const heel=[side*13,-42,-5],toe=[side*14,-62,2]
    twig([side*12,-27,-4],heel,5.7,3.69,0x737251)
    twig(heel,toe,3.49,2.63,0x936b53)
    for(const sign of sides)for(const back of sides){
      const end=[side*14+sign*5.8,-65,back*13]
      const bend=[side*14+sign*5,-61,back*7.8]
      twig(toe,bend,1.92,1.51,0xa27857)
      twig(bend,end,1.62,1.23,0xb38e63)
      twig(end,[end[0]+sign,-69,back*14],1.3,.87,dark)
      twig([end[0]+sign,-69,back*14],[end[0]+sign,-74,back*10],1,.06,dark)
    }
  }
  const feet=finish(root,'Claws · two forward, two back')
  const plumageSkin=parakeetDown()
  for(let i=-5;i<=5;i++){
    const length=168-16*abs(i)
    feather((t,w,h)=>[i*(2.9+.62*t)+w,1.8*h+4*sin(PI*t)-.6*abs(i)-.121*t*length,-t*length],
      5.01,abs(i)<2?blue:jade,.87,abs(i)<2?0x5aa9bc:grass)
  }
  const tail=finish(body,'Tail · blue streamers')
  tail.position.set(0,-.023,-.02)
  // Sweep each section around the hook, closing the dark cutting edge
  // under the tip. The short lower mandible seats behind that edge.
  function hook(rows,upper){
    patch(46,44,(u,t)=>{
      const [front,y,inside,floor,r]=section(rows,t*(rows.length-1))
      const a=u*tau,k=.5-.5*cos(a)
      const tint=upper?
        t>.82?0x74202a:k>.62?0x861b23:t<.28?0xf68a3d:t>.53?0xc61519:0xf33915:
        k>.71?0x40202b:0x991a22
      return [sin(a)*r,y+(floor-y)*k,front+(inside-front)*k,tint,
        .87+.26*cos(a)+.052*sin(a*17+t*24)]
    })
  }
  hook([[19,4,19,4,0],[24,10,17,-3,9],[29,10.89,21,-3.26,11.58],
    [35,9.34,26,-2.81,10.67],[40,5.81,31,-2,9.33],[42.28,.37,34,-3.09,7.45],
    [42.7,-5.31,37.38,-5.33,5.47],[41,-10.52,37.4,-9.7,3.31],
    [36.13,-15.14,36.13,-15.14,0]],true)
  for(const s of sides){
    spot(s*7.82,8.21,26.76,2.13,1.78,2.36,0xd77036)
    spot(s*8.56,8.64,27.93,1.13,1.27,1.09,0x59302c)
  }
  // The corners of the gape stay joined when he echoes a phrase.
  for(const s of sides)patch(13,7,(u,t)=>[s*(9.41-2.13*u)*(1-.07*t),
    2-10.35*t,19+12.43*u-3.16*t,0x6c1520,.8+.11*cos(t*PI)])
  finish(head,'Hooked upper bill')
  hook([[14,-6,14,-6,0],[17,-1.9,18,-11.51,9],[24,-1.67,23,-12.49,10.69],
    [31,-2.13,29,-11.44,8.93],[36,-2.68,34,-8.61,5.84],[38,-5,38,-5,0]],false)
  const bill=finish(head,'Lower bill')
  bill.geometry.translate(0,.005,-.019)
  bill.position.set(0,-.005,.019)
  const eyes=sides.map(s=>{
    spot(0,0,0,5.98,5.99,1.31,0x566137)
    spot(0,0,.82,5.42,5.4,1.24,0xffdf92)
    spot(0,0,1.32,4.42,4.37,1.33,0x45271a)
    spot(0,0,1.76,3.91,3.86,1.23,honey)
    spot(-s*.26,.14,2.18,3.13,3.22,1.17,0x0a1421)
    spot(-s*1.38,1.54,3.06,.82,.86,.46,pearl)
    spot(s*.99,-1.51,2.99,.471,.414,.206,0xc3e5e6)
    const eye=finish(head,'Eye')
    eye.position.set(s*.02221,.0051,.01246)
    eye.rotation.set(-.039,s*1.119,0,'YXZ')
    return eye
  })
  return {root,body,head,feet,tail,bill,eyes,wing:flightFeathers(),plumageSkin}
}

// Keep one folded study offstage. Repainting every feather at the cut
// from the swing to the shutter stalls the camera. Each performance
// still gets its own wing and neck transforms, eyelids and speech clock.
let study
export function ringneck(){
  const source=study??=paintBird()
  const parts=new Map()
  function copy(original){
    const node=original.clone(false)
    parts.set(original,node)
    for(const child of original.children)node.add(copy(child))
    return node
  }
  const root=copy(source.root)
  const body=parts.get(source.body), head=parts.get(source.head)
  const feet=parts.get(source.feet), tail=parts.get(source.tail), bill=parts.get(source.bill)
  const skin=mantle(body,head,source.plumageSkin,'Parakeet · rose collar and down')
  const eyes=source.eyes.map(eye=>parts.get(eye))
  const beat=wings(body,source.wing,{shoulder:17,wrist:88,height:17,socket:11,
    names:['Primaries · right','Primaries · left']})
  let yaw=0,extension
  function pose({dt,time:t,speech,dialogue,elapsed,perched}){
    const listen=dialogue?smoothstep(elapsed,.038,.19)*(1-smoothstep(elapsed,dialogue.seconds-.42,dialogue.seconds)):0
    const quick=smoothstep(sin(t*2.03),.81,.95)-smoothstep(cos(t*3.09),.91,.98)
    const flick=smootherstep(sin(2.38*t),.922,1)
    const breath=sin(t*4.43)
    const target=.24*quick*(1-.92*listen)+.11*listen
    yaw+=(target-yaw)*(1-Math.exp(-dt*19))
    extension??=perched?0:1
    extension=min(1,max(0,extension+(perched?-4.14:6.43)*dt))
    const flying=smoothstep(extension,0,1)
    const phase=t*31.52
    beat[0]=flying
    beat[1]=.079+.832*sin(phase)
    beat[2]=.48*sin(phase-1.19)-.116
    beat[3]=.097*(1-cos(phase))
    feet.position.set(0,.022*flying,.012*flying)
    feet.rotation.x=1.21*flying
    body.rotation.x=-.29-.044*breath-.022*listen+flying*(.54+.047*cos(phase))
    body.position.y=.0016*breath-.004*flying*cos(phase)
    tail.rotation.x=.172*flick+.08*sin(t*.723)-.19*flying
    head.position.set(0,.043+speech*.0032-.008*flying,.018+.013*flying)
    head.rotation.set(-body.rotation.x-.017+.067*breath-.076*speech,yaw,.19*quick+.067*listen,'YXZ')
    const blink=max(0,1-abs(t%3.16-1.11)/.092)
    for(const eye of eyes)eye.scale.y=1-.934*blink
    bill.rotation.x=.185*speech
  }
  function dispose(){
    skin.material.dispose()
    body.getObjectByName('Primaries · right').material.dispose()
  }
  return {root,pose,dispose}
}
