import {beat,between,close,ease,frame,offset,point as p,track} from './river-camera.mjs'
import {channel} from './river-surface.mjs'

const {PI,sin}=Math
const {gate,stream}=channel
const stern=p(1,2.04,-2.6)
const basket=p(0,.23,.66)

export function castOff(c){
  c.local.briefing=false
  c.spawn(stern,p(1,2,6))
}

// On "between my feet" the camera goes down into the skiff, then finds
// the man again above the empty wicker. Pip may keep her distance.
function wicker(c){
  const k=ease((c.elapsed-.87)/2.87)
  return frame(p(.28+.46*k,.87+.44*k,.96+.52*k),between(basket,p(0,1.12,.06),k),38)
}
export const lesson=[
  track(p(-3.87,3.71,-4.72),p(-1.62,.69,-1.51),p(0,.91,2.7),48,p(.19,.86,.2)),
  close(stern,p(.25,.076,.29),p(.143,.03,.16),36),
  wicker,
  c=>frame(offset(c.g,-.31+.124*beat(c),.112,.094),c.g,38),
  track(p(1.61,.65,1.24),p(1.03,1.13,.61),p(.11,.96,.13),38,p(.03,1.11,0)),
  c=>{
    const k=beat(c)
    return frame(offset(c.g,.24-.59*k,.078+.18*k,-.076-.74*k),offset(c.g,-.043,0,.042),44)
  },
]

export function inspectBasket(c){
  const i=c.line.index, keep=c.flags.riverReunion==='branch'
  const t=beat(c)
  const k=i===2?t:i===3||i===4?1:i===5?1-t:0
  const pos=between(stern,keep?p(1.31,1.31,1.58):p(.19,.46,.78),k)
  pos.x+=sin(PI*k)*.71
  pos.y+=.23*sin(PI*k)
  Object.assign(c.g,pos)
  c.g.heading=k*(i===5?3.18:1.36+.72*k)
  c.g.bank=(i===5?-.54:.42)*sin(PI*k)
  c.g.pitch=(i===5?.26:-.33)*sin(PI*k)
  return k*.68
}

export function sparrow(i,t){
  const side=i%2?1:-1, tier=i%3
  return p(side*(5.55-.28*tier-1.58*t),.2+.18*tier+t*(1.14+.23*tier),4.6+i*.38+t*2.38)
}

export function commotion(side){
  return c=>{
    const i=side>0?1:0, t=Math.max(0,c.time-c.local.scatter-i*.062)
    if(t<2.55){
      const mark=sparrow(i,t)
      return frame(offset(mark,-side*(.39+.12*t),.11-.12*t,.33+.22*t),mark,38)
    }
    const b=c.local.boat
    return frame(offset(b,side*(.91-.36*ease((t-2.55)/1.24)),.74,1.13),offset(b,0,1.19,0),39)
  }
}

export const watch=[
  track(p(-2.76,4.91,4.8),p(1.48,.88,8.52),p(.42,.62,14.8),53,p(5.19,1.14,12)),
  c=>{
    const {x,z}=c.local.patrols[0],k=beat(c)
    return frame(p(4.53+.59*k,.97+.5*k,z-1.51+.64*k),p(x,1.68+.16*k,z),42)
  },
  track(p(-1.55,.34,1.71),p(-.94,1.38,.83),p(.27,.81,.36),43,p(0,1.14,.08)),
  close(stern,p(.29,.08,.16),p(.072,.032,.22),35),
  track(p(.24,2.87,40.82),p(stream-.73,.24,45.54),p(1.93,1.53,gate),51,p(stream,.23,gate)),
]

export const land=[
  c=>frame(offset(c.g,.28-.14*beat(c),.051,.135),c.g,32),
  c=>{
    const b=c.local.boat
    return frame(offset(b,1.31-.7*beat(c),1.16,1.42),offset(b,0,1.09,0),37)
  },
  c=>{
    const k=c.line?beat(c):1
    return frame(offset(c.g,-.8+.44*k,.35-.22*k,-1.24+.61*k),offset(c.g,0,.03,.18),45)
  },
]

export function landing(c){
  const {boat:b,mooring}=c.local
  const i=c.line?.index,k=c.line?beat(c):1
  const drift=i===0?0:i===1?.29*k:.29+.71*k
  b.z=mooring+3.62*drift
  b.x=stream+.43*drift
  const fly=i===0||i===1?0:k
  c.perched=fly<.07
  c.g.heading=i===0?-1.97*k:i===1?-1.97:-1.97*(1-ease(k/.43))
  c.g.bank=.46*sin(PI*fly)
  Object.assign(c.g,offset(b,-.7*fly,.986+1.04*fly,1.8+2.22*fly))
}
