import * as T from '../vendor/three.js'
import {workshop} from '../story/landmark-paint.mjs'
import {deck,loft,pathX,snareZ,traps} from './cave-art.mjs'
import {beat,between,blend,clamp,ease,frame,offset,point as p,track} from './river-camera.mjs'

const {PI,sin,cos}=Math
export const ring=p(pathX,deck+1.93,snareZ)
export const latch=p(loft.x+.53,1.55,loft.z-.88)

export const parrots={eye:p(-2.62,1.63,19.06),target:p(-2.78,1.56,19.5),fov:32}
export const prisoner=track(p(.13,1.14,12.09),p(1.48,1.61,12.92),
  p(pathX,1.64,snareZ),41,p(pathX,1.45,snareZ))

function skim(c){
  const u=beat(c)
  // He tries the river, then climbs back to the place Pip is waiting.
  return 16*u*u*(1-u)*(1-u)
}
export function riverLevel(c){
  const k=skim(c)
  const pos=offset(c.local.friend,-.25*k,-1.72*k,-1.87*k)
  return frame(offset(pos,.39-.17*k,.072-.046*k,-.29+.18*k),offset(pos,0,0,-.024),34)
}

export function ropes(c){
  if(c.elapsed<1.4){
    const k=ease(c.elapsed/1.4)
    return frame(p(-1.85+1.55*k,4.66,24.86),p(.37,5.42,24),39)
  }
  const k=ease((c.elapsed-1.4)/2.35)
  return frame(p(.55+.82*k,1.26+.38*k,31.43+.62*k),p(2,1.86,33),41)
}

export const followPip=track(p(-.24,1.91,33.15),p(.21,1.78,32.85),
  p(-.18,1.73,32.65),39,p(0,1.72,32.58))

// A broken garland on the weights, then a whole one outlined against
// daylight. Use the same openings to draw and judge the racing line.
const low={x:-1.26,y:.095,z:traps[0],r:.93}
const high={x:1.26,y:3.53,z:traps[1],r:1.09}
export function throughFlowers(from,to,i){
  const {x,y,z,r}=i?high:low
  if(from.z<=z||to.z>z)return false
  const u=(from.z-z)/(from.z-to.z)
  return Math.hypot(blend(from.x,to.x,u)-x,blend(from.y,to.y,u)-y)<=r
}

export function flowers(c){
  const shape=new T.SphereGeometry(1,6,4), petal=new T.Object3D()
  const garlands=[low,high].map((gate,i)=>{
    const n=i?88:43
    const hoop=new T.InstancedMesh(shape,new T.MeshBasicMaterial({toneMapped:false}),n*2)
    hoop.position.copy(gate)
    hoop.name=i?'Garland above the flags':'Garland beneath the bells'
    for(let j=0;j<n*2;j++){
      const a=PI*(i?2:1)*j/(n*2)
      const r=gate.r+.018*sin(3*j)
      petal.position.set(r*cos(a),r*sin(a),.032*cos(j))
      petal.rotation.set(sin(j),.57*cos(j*4),a+.6*sin(j*3))
      petal.scale.set(.047,.068,.04)
      petal.updateMatrix()
      hoop.setMatrixAt(j,petal.matrix)
      hoop.setColorAt(j,new T.Color(j%17<4?0x0fbcab:j%7<4?0xffb31f:0xfff8cc))
    }
    c.root.add(hoop)
    return hoop
  })
  const start=p(0,1.3,31.6)
  const petals=new T.InstancedMesh(shape,new T.MeshBasicMaterial({color:0xffdf81,toneMapped:false}),38)
  petals.frustumCulled=false
  petals.name='Petals on the updraft'
  c.root.add(petals)
  return ()=>{
    const s=c.local
    for(const [i,hoop] of garlands.entries()){
      const burst=s.passed[i]==null?0:ease((c.t-s.passed[i])/.38)
      hoop.visible=!c.line&&!s.lead&&c.g.z>traps[i]-1.4&&burst<1
      hoop.scale.setScalar(1+.56*burst)
      hoop.material.color.setScalar(1+.15*sin(c.time*5)+burst)
    }
    petals.visible=!c.line&&!s.lead&&c.g.z>high.z
    if(!petals.visible)return
    for(let j=0;j<petals.count;j++){
      const before=j<12
      const u=before?((j+c.t*4)%12)/12:((j+c.t*6)%26)/26
      const a=j*3+c.t*4
      const at=before?between(start,low,u):between(low,high,u)
      const h=before?.075:.22
      petal.position.set(at.x+.12*cos(a),at.y+h+.078*sin(a),at.z)
      petal.rotation.set(a,.83*sin(a),j+c.t*4)
      const clear=ease((c.g.z-at.z+.36)/1.39)
      petal.scale.set(.035,.068,.021).multiplyScalar(sin(PI*u)**.38*clear)
      petal.updateMatrix()
      petals.setMatrixAt(j,petal.matrix)
    }
    petals.instanceMatrix.needsUpdate=true
  }
}

// The flight clock is held for the player's call. Keep the captive in
// motion, rising to meet the cords, recoiling, then diving for the gap.
export function cords(c){
  const mark=c.local.atNet
  const u=beat(c)
  return frame(offset(mark,-.42+.23*u,.12-.076*u,.26-.31*u),mark,36)
}

export function separated(c){
  // Get down to the water on the other side and come round to her
  // profile as she calls him under the weights.
  const {g}=c, u=beat(c)
  return frame(offset(g,-.066-.157*u,.044,-.39+.241*u),offset(g,-.02,.057-.043*u,0),38)
}

// The same overhead pin holds the basket during the chase and kicks
// back out of the ring in the insert. The red tassel is on the basket.
const rim=.836, edge=rim*cos(PI/12)
const suspended=p(1.057-edge,1.68-.092+1.9,snareZ)
const releaseAt=.91
export function releasePin(c){
  const metal=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  const {rod,finish}=workshop(c.root,metal,p(0,0,0))
  const brass=0xe58325,cord=0x401605,red=0xc70904
  rod([0,0,0],[0,2.8,0],.053,cord,12)
  rod([0,-.07,0],[0,.07,0],.098,brass,12)
  const hanger=finish('Drop net · pivot')
  rod([0,0,0],[0,-.654,0],.035,cord,12)
  rod([0,-.654,-.064],[0,-.654,.446],.048,red,12)
  for(const z of [-.046,.049,.41])rod([0,-.654,z-.015],[0,-.654,z+.015],.057,brass,12)
  for(const y of [-.574,-.541,-.146,-.113])rod([0,y,0],[0,y+.024,0],.047,brass,12)
  const catchArm=finish('Drop net · release pin')
  hanger.add(catchArm)
  return t=>{
    const {net}=c.local.art
    const lift=1.812*ease((c.g.z-8.6)/4.1)
    hanger.position.set(suspended.x,suspended.y+lift+2.617,snareZ-.28)
    catchArm.rotation.x=1.26*ease((t+.23)/.35)+.087*sin(16*t)*ease((t-.11)/.19)
    if(t<=0)net.position.set(suspended.x,suspended.y+lift,snareZ)
    if(t>0&&!c.local.released){
      c.local.released=true
      c.sound('rustle',hanger.position)
    }
  }
}

// Cut on the downward motion to a long lens over the short curtain.
export const impactSeconds=releaseAt+3.68
export function impact(c){
  const t=c.elapsed-releaseAt
  if(t<.33){
    const k=ease(c.elapsed/1.24)
    return frame(offset(suspended,-.48-.92*k,2.11-.52*k,-.51-.46*k),
      offset(suspended,0,2.06-.28*k,-.11),36+9*k)
  }
  const k=ease((t-.72)/2.65)
  return frame(p(.18,6.36,-1.15),p(1.07+.54*k,1.96-.31*k,snareZ),14.2-1.85*k)
}

export const cost=track(p(1.43,1.69,12.99),p(-1.38,3.36,10.51),
  p(pathX,1.51,snareZ),45,p(.12,1.88,15.5))
export const goBack=c=>{
  const t=c.line?beat(c):1
  const r=.73*Math.max(1,.85/(c.camera?.aspect||1))
  return frame(offset(c.g,-.48*(1-t),.089+.061*t,r*(.68+.32*t)),offset(c.g,-.125,.04,0),46)
}

// The near foot takes the first step. Each foot stays planted while the
// other swings past, and the body moves over the gap between them.
function divert(c,t){
  const {net}=c.local.art
  const step=ease(t/.45), lunge=ease((t-.28)/.55)
  const brace=ease((t-1.51)/.32), heaveStep=ease((t-1.83)/.38)
  const stumble=ease((t-2.21)/.34), recover=ease((t-2.54)/.28)
  const near=2.21-.46*step+.14*brace+.44*stumble
  const far=2.36-.94*lunge+.43*heaveStep+.12*recover
  const heel=(a,b,d)=>1.52*sin(PI*a)+.8*sin(PI*b)+1.53*sin(PI*d)
  const bend=ease((t-.78)/.43)
  const heave=clamp((t-1.4)/.78), drive=heave*heave
  const drop=ease((t-2.32)/.58), kneel=ease((t-2.39)/.46)
  const angle=-PI/2*(1+drop)
  const feet=p((near+far)/2,deck,snareZ)
  // The hoop meets his palms, sinks under its weight, then stops. As
  // he pushes up and back, these same marks drive the hoop and the IK.
  const catchAt=clamp(t/.91)
  const held=ease((t-.42)/.49)*(1-ease((t-2.18)/.32))
  const grip=p(1.057-.026*bend+.70*drive,1.68-.37*bend+.84*drive,snareZ)
  const tilt=.12*bend-.227*drive
  const flight=clamp((t-2.18)/.72)
  const bounce=sin(PI*ease((t-2.9)/.29))
  // Free flight begins only after both hands open. The trailing edge
  // just clears his hat as he loses his footing.
  net.rotation.z=tilt*(1-flight)-.063*bounce
  net.position.x=blend(grip.x-edge*cos(tilt)+.092*sin(tilt),pathX,flight*(2-flight))
  net.position.y=grip.y-edge*sin(tilt)-.092*cos(tilt)+1.9*(1-catchAt*catchAt)
  net.position.y=blend(net.position.y,deck,flight*flight)+.11*sin(PI*flight)+.115*bounce
  const hands=[-1,1].map(side=>({
    mark:offset(grip,0,0,side*rim*sin(PI/12)),
    weight:held,curl:ease((t-.88)/.11)*(1-ease((t-2.11)/.096)),tilt:.11+.81*drive,
  }))
  const lean=.31*lunge+.146*bend-.4*ease(heave)-.52*ease((t-2.18)/.21)
  const gaze=between(offset(grip,0,1.41*(1-catchAt),0),c.g,ease((t-2.47)/.71))
  c.actor('Gardener',feet,angle,kneel?'kneel':'walk',kneel||.58,{
    hands,steps:[heel(step,brace,stumble),heel(lunge,recover,heaveStep)],
    stance:(near-far)*(1-drop),sink:.084*bend*(1-ease(heave)),
    lean:lean*(1-drop),roll:.19*sin(PI*drop),nod:.33*kneel-.24*bend*(1-drop),
    look:gaze,blink:sin(PI*ease((t-2.7)/.29)),
  })
}

function escapePair(c,t){
  const {lead,tail}=c.local
  const up=ease(t/.81), trail=ease((t-.11)/.93), turn=ease((t-1.17)/1.51)
  const pip=between(lead,p(.049+.056*turn,5.68+.045*sin(5*t),.82),up)
  const friend=between(tail,p(.026+.05*turn,5.816+.044*cos(4*t),1.12),trail)
  Object.assign(c.g,pip)
  c.g.heading=PI-.52*sin(PI*up)+1.86*turn
  c.g.bank=-.49*sin(PI*up)+.35*sin(PI*turn)
  c.g.pitch=.44*sin(PI*up)
  return friend
}

export function escapeCast(c){
  const s=c.local, cut=c.line?.shot
  const glance=sin(PI*s.glide)
  let pos=s.friend,yaw=s.yaw-.86*glance,bank=s.bank+.49*glance
  if(cut===riverLevel){
    const k=skim(c)
    pos=offset(s.friend,-.25*k,-1.72*k,-1.87*k)
    bank=-.37*sin(2*PI*beat(c))
    yaw=PI+.34*sin(2*PI*beat(c))
  }
  if(cut===ropes)s.art.nets[0].position.y=5.42-.21*sin(PI*ease(c.elapsed/1.4))**2
  const caught=!!s.lead
  const releaseTime=caught?(cut===impact?Math.min(c.elapsed,impactSeconds):impactSeconds)-releaseAt:-1
  s.pin(releaseTime)
  if(caught){
    const t=Math.max(0,releaseTime)
    pos=escapePair(c,t)
    // While we look back at him they settle out of the climb, ready
    // to turn together at the opening.
    const settle=cut===impact?0:cut===cost?beat(c):1
    c.g.y=blend(c.g.y,3.15,settle)
    pos.y=blend(pos.y,3.24,settle)
    divert(c,t)
    yaw=PI-1.67*ease((t-1.08)/1.32)
    bank=.57*sin(PI*ease((t-.16)/.93))
  }else{
    const pose=cut===ropes?'point':c.line?'idle':s.manZ>snareZ?'walk':'reach'
    c.actor('Gardener',p(pathX,deck,s.manZ),PI+.32,pose)
  }
  if(cut===cords||cut===separated){
    const u=beat(c)
    const jump=cut===cords?ease(u/.79):1-ease(u/.67)
    const recoil=sin(PI*(cut===cords?u:1-u))
    pos=s.atNet=offset(s.friend,-.22*recoil,1.32*jump,-.97*jump)
    yaw=PI+.45*recoil
    bank=-.44*sin(2*PI*u)
  }
  if(cut===goBack||caught&&!c.line){
    // Royal checks over his shoulder. Pip still faces daylight when the
    // controls come back at the mouth of the cave.
    const turn=c.line?ease((c.elapsed-.14)/1.69):1
    const lean=sin(PI*turn)
    Object.assign(c.g,p(0,3.16+.04*lean,0),{heading:PI,chase:PI,bank:0,pitch:0})
    pos=p(-.34-.089*lean,3.23+.109*lean,-.24+.31*(1-turn))
    yaw=2.79-1.83*turn
    bank=-.42*lean
  }
  const royal=c.bird('Royal',pos,yaw,false,1.08)
  if(royal.rotation)royal.rotation.z=bank
}

// A wave of birds pours out, crosses the river and closes around the ring.
// Keep the parakeet in front and the centre clear for Pip and her companion.
export function flockPosition(c,i){
  const s=c.local,a=i*2.4
  const start=p(loft.x+(i%6-2.5)*.235,i<6?1.55:1.3,loft.z+(i<6?0:.42))
  if(s.rallied===undefined)return {at:start,yaw:PI,rest:true}
  const order=(i+9)%12
  const t=c.time-s.rallied-order*.085
  const rise=ease(t/.49), cross=ease((t-.49)/2.28)
  const u=s.free===undefined?0:Math.max(0,c.t-s.free)
  const overNet=ease(u/.86), out=Math.max(0,u-2.1)
  const rail=Math.min(5.35,s.art.nets[1].position.y+2.24)
  const edge=offset(ring,.36*sin(a),s.lift+.033+.13*cos(a),.32*cos(a))
  const exit=p(sin(a)*2.78,rail+(3.25-rail)*ease((u-1.43)/.7),8+cos(a)*.25-out*(3.4+i*.19))
  const gap=p(loft.x+.28*sin(a),1.52+.19*cos(a),latch.z-.27)
  const at=between(between(start,gap,rise),between(edge,exit,overNet),cross)
  at.y+=(.61+i*.077)*sin(PI*cross)+.038*sin(7*t)*rise
  const yaw=PI-.78*sin(PI*cross)+(1-overNet)*cross*Math.atan2(sin(a),cos(a))
  return {at,yaw,rest:t<=0}
}

export function rally(c){
  const {at}=flockPosition(c,3)
  const t=ease(c.elapsed/3.38)
  // Rise with the first parakeet, then show the open door and the ring
  // in one view before cutting in to Royal at the far end of the flight.
  const wide=ease((c.elapsed-1.3)/2.09)
  return frame(between(offset(at,-.61-1.3*t,.21+.55*t,-.71-1.61*t),p(-3.18,4.35,13.69),wide),
    between(offset(at,.05+.12*t,.06-.52*t,-.09),p(-.11,1.85,16.27),wide),41+32*wide)
}
export const liftTogether=track(p(1.59,2.67,13.17),p(1.44,2.52,13.6),offset(ring,-.15,.04,-.11),38,offset(ring,-.27,.07,-.19))

const pip=p(1.59,1.83,-.83)
export const daylight=[
  track(p(.61,1.41,-2.06),p(1.32,1.85,-1.29),p(2.04,1.73,-.2),43,p(2.06,1.85,-.2)),
  c=>frame(offset(c.g,-.24+.09*beat(c),.05,.19-.07*beat(c)),c.g,35),
  c=>frame(offset(c.local.friend,.243-.096*beat(c),.036,-.1),c.local.friend,33),
  c=>{
    const u=c.line?ease((c.elapsed-.61)/3.02):1
    const eyes=p(.4+.13*u,1.69+.58*u,1.32-5.17*u)
    const mark=p(1.71-1.1*u,1.77+.64*u+.29*sin(PI*u),-.85-3.85*u)
    return frame(eyes,mark,47)
  },
]

export function depart(c){
  const i=c.line?.index??3
  const k=i===3?(c.line?ease((c.elapsed-.61)/3.02):1):0
  const t=c.time
  const man=p(pathX,deck,-.18-2.57*k)
  c.actor('Gardener',man,PI+.66*(1-k),k?'walk':'idle')
  const bend=sin(PI*k)
  const lead=offset(pip,-.68*k,.43*k+.064*sin(t*2.64)+.34*bend,-3.93*k)
  const friend=offset(pip,-.32-1.03*k,.062+.61*k+.064*cos(3*t)+.42*bend,.08-4.01*k)
  Object.assign(c.g,lead)
  c.g.heading=-.76+3.74*k
  c.g.bank=-.38*bend

  c.local.friend=friend
  const bird=c.bird('Royal',friend,1.12+2.32*k,false,1.08)
  if(bird.rotation)bird.rotation.z=.41*bend
}
