import {dish} from './cage-cup.mjs'
import {point as p,offset,between,track,ease} from './river-camera.mjs'
import {cageZ,deck} from './cave-art.mjs'

const {sin,cos,atan2,PI,max}=Math
const near=p(1.16,deck+.016,34.891)
const back=p(1.971,deck+.016,35.731)
const atDoor=p(2.537,deck+.017,8.285)
const branch=p(0,1.55,35)
export const refuge=offset(branch,-.412,0,0)
const turn=(a,b,u)=>a+atan2(sin(b-a),cos(b-a))*u

export const offer=track(p(.254,1.62,33.583),p(.416,1.796,33.979),
  p(.927,1.823,34.822),40,p(.774,1.592,34.685))
export function recoil(c){
  const k=ease((c.elapsed-.201)/.413)
  const pos=between(branch,refuge,k)
  return {eye:offset(pos,.176-.029*k,.028+.07*k,-.17),target:offset(pos,0,.01+.097*sin(PI*k),0),fov:35,directed:true}
}
export const warning=track(p(.882,1.702,34.218),p(1.151,1.803,34.517),
  p(1.62,1.913,35.225),38,p(1.584,1.922,35.219))
// He used to catch the bird with that hand. Let it come into the
// same shot as the two birds, then open and withdraw from the pin.
export function decision(c){
  const t=c.elapsed
  if(t<.917){
    const k=ease(t/1.139)
    return {eye:p(-.729+.107*k,1.675,33.799+.066*k),target:p(.166,1.704,34.304),fov:38,directed:true}
  }
  if(t<1.948){
    const k=ease((t-.917)/1.031)
    return {eye:p(-.246+.05*k,1.599-.026*k,34.249+.051*k),target:p(0,1.562,34.428),fov:34-2*k,directed:true}
  }
  const k=ease((t-1.948)/1.179)
  return {eye:p(.138+.212*k,1.629+.053*k,33.426+.171*k),
    target:p(.661+.492*k,1.73+.139*k,34.489+.34*k),fov:39-4*k,directed:true}
}
export const consent=track(p(.747,1.729,34.681),p(.883,1.883,34.829),
  p(1.385,1.898,35.186),41,p(1.367,1.968,35.142))

// Tap the rim twice, then reach no closer. The familiar noise used to
// bring the bird over. Now he springs sideways along the cross-perch.
export function breakfast(c){
  const s=c.local,i=c.line?.index,t=c.elapsed
  const offer=i===2?ease((t-.24)/.88):i===3?1-ease((t-.28)/.81):0
  const rap=i===2?Math.sin(PI*ease((t-1.33)/.32))+Math.sin(PI*ease((t-1.76)/.32)):0
  const flee=i===3?ease((t-.177)/.367):0
  const withdraw=i===3?ease((t-.582)/1.063):0
  const q=between(near,back,.414*withdraw)
  const hand={mark:offset(dish,.057,.067+.052*(1-rap),-.085),weight:offer,tip:true,tilt:-.346,twist:-.84}
  c.actor('Keeper',q,turn(-1.284,-1.913,withdraw),withdraw>0&&withdraw<1?'walk':'idle',1,
    {look:between(dish,refuge,flee),lean:.133+.076*offer,smile:.156-.413*flee,hands:[hand],sad:flee>.33})
  const node=between(branch,refuge,flee)
  node.y+=.156*sin(PI*flee)
  const bird=c.bird('Royal',node,turn(1.619,2.225,flee),flee===0||flee===1,1.08)
  bird.rotation.z=.351*sin(PI*flee)
  if(i===2&&t>1.476&&!s.rap){c.sound('tap',dish);s.rap=true}
  if(i===2&&t>1.906&&!s.tapped){c.sound('tap',dish);s.tapped=true}
  if(flee>.09&&!s.flutter){c.sound('wing',branch);c.sound('rustle',branch);s.flutter=true}
}

export function waitByCage(c){
  const s=c.local
  const i=c.line?.index
  const talking=s.phase==='talk',t=c.elapsed
  const hearing=talking&&i===4
  const waiting=talking&&i===3
  const turnAway=hearing?ease((t-.354)/1.37):0
  const step=talking&&i===2?ease((t-.261)/1.64):waiting?1-ease((t-2.127)/1):0
  const reach=waiting?ease(t/.72)*(1-ease((t-1.995)/.788)):0
  const release=waiting?ease((t-1.837)/.73):0
  if(waiting){
    if(!s.trill&&t>.562){s.trill=true;c.sound('pair',c.g,'Pip');c.callAge=0}
    if(!s.agreed&&t>1.257){s.agreed=true;c.sound('last',branch,'First bird')}
  }
  // The keeper yields the latch, then takes the path to the shutter.
  const yieldDoor=talking&&i>=5||s.phase==='space'||s.phase==='open'
  if(yieldDoor)s.releasedAt??=c.time
  const gone=yieldDoor?max(0,c.time-s.releasedAt):0
  const leave=ease(gone/1.41)
  const k=ease((gone-.462)/.74)
  const start=between(between(near,back,.414),p(1.068,deck+.016,34.647),step)
  const z=max(atDoor.z,start.z-2.241*gone*k)
  const q=p(start.x+(atDoor.x-start.x)*leave,start.y,z)
  const az=turn(-1.913-.081*step,-PI-.046,leave)
  const mark=p(.471+.194*release,1.592+.063*release,34.271-.039*release)
  const hand={mark,weight:reach,tip:true,tilt:.068,twist:.804+.49*release,curl:.29*(1-release)}
  const mullai=p(1.913,1.91,s.mullai)
  const eyes=waiting?between(mark,c.g,ease((t-.326)/.641)):hearing?between(c.g,mullai,turnAway):
    s.phase==='approach'&&c.line?.speaker==='Keeper'?mullai:talking?c.g:branch
  const walk=leave>0&&z>atDoor.z||step>0&&step<1&&reach<.31
  c.actor('Keeper',q,az,walk?'walk':'idle',1,{
    look:between(eyes,offset(atDoor,0,1.227,-1),leave),lean:.073*(1-leave)+.143*reach,
    hands:[hand],smile:-.252+.193*turnAway,nod:.138*sin(PI*turnAway),sad:true,
    blink:hearing?sin(PI*ease((t-.392)/.217)):undefined,
  })
  s.keeperZ=z
}
