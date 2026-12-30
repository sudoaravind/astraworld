import {fitShot} from './direction.mjs'
import {aim} from '../story/flight.mjs'
import {flower} from './trumpet.mjs'
import {point as p,between,ease,frame,offset} from './river-camera.mjs'

const {PI,abs,sin,cos,atan2}=Math
const turn=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k
const stem=p(.0165,1.555,34.409)
const rim=p(.018,1.553,34.446)
const lip=offset(flower,.026,-.014,-.009)
const away=offset(flower,.813,.048,-.559)
const twig=p(0,1.55,33.99)
const end=p(.003,1.55,34.389)

export function withinReach(c,blocked){
  const {g}=c
  if(g.z>18.83||c.distance(lip)>2.26||abs(g.y-lip.y)>.98)return false
  // A short reach from either side of the open hatch, never through
  // the bars or the roof even when approaching from the causeway.
  for(let i=1;i<17;i++){
    const q=between(g,lip,i/17)
    if(blocked(c,q.x,q.y,q.z,.066))return false
  }
  return true
}

export function pluck(c){
  const {g,local:s}=c
  s.pick={from:p(g.x,g.y,g.z),heading:g.heading,at:c.t}
  c.lock=true
  s.signal=0
  c.marker=s.bearing=null
  c.perched=false
  c.prompt('')
  c.hint('')
}

export function carryFlower(c){
  c.grip={prop:c.local.art.bloom}
  c.silentCall=true
  c.local.carrying=true
}

export function pick(c){
  const {g,local:s}=c,{from,heading,at}=s.pick
  const time=c.t-at
  const reach=ease(time/.603),back=ease((time-.924)/.548)
  const here=between(between(from,lip,reach),away,back)
  const yaw=turn(turn(turn(heading,aim(from,lip),ease(time/.226)),1.263,reach),-1.313,ease((time-.721)/.737))
  here.y+=.086*sin(PI*back)
  here.z-=.116*sin(PI*back)
  Object.assign(g,here,{heading:yaw,chase:yaw,pitch:0,bank:0,speed:0,climb:0,yawSpeed:0})
  if(time>.463){
    const look=between(here,flower,.446*(1-back))
    const eye=offset(look,-.043-.213*back,.018+.105*back,-.21-.17*back)
    c.shot={...frame(eye,look,39+9*back),portrait:true}
  }
  if(time>.447&&!s.carrying){
    c.grip={point:flower,weight:ease((time-.447)/.181)}
    if(time>.667){
      c.sound('rustle',flower)
      c.flags.pickedFlower=true
      carryFlower(c)
    }
  }
  if(s.carrying){
    c.grip.point=flower
    c.grip.weight=1-back
    const u=ease((time-.728)/.642)
    s.art.bloom.rotation.set(.754-.63*u,turn(-1.377,-yaw,u),.56*(1-u),'YXZ')
  }
  if(back===1){
    c.shot=s.pick=null
    c.lock=false
  }
}

export function holdFlower(c){
  const {local:s,g}=c
  if(!s.carrying||s.pick)return
  const bend=.1+.16*g.pitch+.059*sin(7*c.time)
  const k=s.feeding?ease((s.quiet-.19)/.73):0
  c.grip.weight=ease((k-.638)/.362)
  c.grip.point=stem
  s.art.bloom.rotation.set(bend*(1-k)+.117*k,turn(-g.heading+.21,.039,k),.183*(1-k)+g.bank,'YXZ')
}

export function offerFlower(c){
  const {local:s,g}=c
  s.quiet=Math.min(4.47,s.quiet+c.dt)
  const t=s.quiet
  // Three little hops out. The player can break the approach on any
  // frame. Neither bird leaves its own side of the locked brass door.
  const out=ease((t-.089)/.814)
  const back=ease((t-3.152)/1.036)
  const w=out-back
  const q=between(twig,end,w)
  q.y+=.038*abs(sin(3*PI*w))
  Object.assign(g,q,{heading:-.498*w,chase:-.498*w})
  if(t>2.29&&!s.sip){
    c.sound('dew',rim)
    s.sip=true
  }
  if(t>3.043&&s.spent==null){
    c.flags.sharedNectar=true
    s.spent=c.t
    s.carrying=c.silentCall=false
    c.grip=null
  }
  if(t>4.24){
    s.feeding=false
    s.quiet=2.49
    s.phase='listen'
    c.sound('reply',end,'First bird')
  }
}

export function lowerFlower(c){
  const {local:s}=c
  if(s.spent==null)return
  const age=c.t-s.spent
  const blossom=s.art.bloom
  const k=ease(age/.384)
  blossom.position.copy(stem)
  blossom.position.y-=Math.min(.614,4.6*age*age)
  blossom.position.x+=.069*k
  blossom.rotation.set(1.38*k,.122+.493*k,k,'YXZ')
}

// A small opening between the first two bars. Only the tip of his bill,
// never his head, crosses the rim. Pip holds the cut stem the whole time.
export function sip(c,mark,yaw){
  const t=c.local.quiet
  const u=ease((t-1.843)/.324)-ease((t-2.942)/.343)
  const w=ease((t-2.181)/.208)-ease((t-2.713)/.185)
  mark.x+=.005*u
  mark.z-=.084*u
  mark.y+=.026*sin(u*PI)
  const point=offset(rim,0,-.0015*sin(32*t),-.003*sin(28*t))
  return {yaw:turn(yaw,2.742,u),grip:{weight:w,pointed:true,point}}
}

// Keep the last few centimetres of a straight landing. A different
// approach still gets the normal dissolve across the bars.
export function meetPerch(c){
  const {local:s,camera}=c
  s.landingLens=null
  const view=fitShot(offering(c),camera.aspect)
  const eye=camera.position.clone()
  // In portrait the chase arm is longer so Pip keeps the same
  // horizontal room. Let it wind in while the lens opens.
  const extra=Math.max(0,.84/camera.aspect-1)
  if(eye.distanceTo(view.eye)>.096+Math.min(.42,.4*extra)||abs(camera.fov-55)>4)return
  const target=camera.getWorldDirection(eye.clone()).multiplyScalar(eye.distanceTo(view.target)).add(eye)
  if(target.distanceTo(view.target)>.061+.021*extra)return
  s.landingLens={eye,target,fov:camera.fov,aspect:camera.aspect}
}

export const offering=c=>{
  const t=c.local.quiet
  const k=ease((t-.249)/1.882)-ease((t-2.879)/.984)
  const at=p(.01,1.553,34.185+.251*k)
  const eye=offset(at,.11-.005*k,.301-.258*k,-.391+.385*k)
  const settle=ease(t/.683)
  const view={...frame(between(p(0,1.659,33.618),eye,settle),
    between(p(0,1.578,34.07),at,settle),55-4*settle-3*k),portrait:true,span:1.326,clearance:.019}
  const last=c.local.landingLens
  if(!last||t>=.283||last.aspect!==c.camera.aspect)return view
  const v=fitShot(view,c.camera.aspect)
  const u=ease(t/.283)
  const mark=between(last.target,v.target,u),pos=between(last.eye,v.eye,u)
  const focus=3.7+(Math.hypot(mark.x-pos.x,mark.y-pos.y,mark.z-pos.z)-3.7)*u
  return {...frame(pos,mark,last.fov+(v.fov-last.fov)*u),fitted:true,portrait:true,focus}
}
