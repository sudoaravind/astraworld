import {Group} from '../vendor/three.js'
import {workshop,gold,teak,light} from '../story/landmark-paint.mjs'
import {handbell} from './market-goods.mjs'
import {p} from './palace-shots.mjs'

const {sin,cos,PI,exp,min,max,hypot}=Math
// Reach them in either direction along the front of the blue awning.
// The silk is long enough to fly a straight line under all three mouths.
const samples=[
  [17.23,3.237,.956,'small'],
  [16.19,3.174,1.179,'large'],
  [14.83,3.289,1.062,'middle'],
]
export const tassels=samples.map(([x,y])=>p(x,y-.42,63.549))

export function hangBells(c,mat){
  const bells=samples.map(([x,y,r],i)=>{
    const swivel=new Group()
    c.root.add(swivel)
    const z=tassels[i].z
    const height=3.808+.07*(x-16)**2+.078*cos(16*(x-16))
    swivel.position.set(x,height,z)
    const pen=workshop(swivel,mat,p(0,0,0))
    const {rod,turned,face}=pen
    const high=y-height
    rod([0,.058,-.054],[0,high+.18*r,0],.0086,teak)
    for(let j=0;j<5;j++){
      const h=high+.201*r+j*.042
      turned(0,h,0,[[0,.012,gold],[.011,.019,light],[.024,.013,gold]],8)
    }
    handbell(pen,0,high,0,r)
    const knot=high-.296
    rod([0,high,0],[0,knot,0],.0078,0xffb74c)
    turned(0,knot,0,[[-.083,.026,0xd72b26],[-.07,.036,0xff6831],[-.058,.019,0x992533],
      [-.046,.028,gold],[-.028,.027,light],[-.026,.018,gold],[-.01,.041,0xff6336],
      [.012,.04,0xdf2921],[.023,.013,0xffb438]],12)
    for(let j=0;j<21;j++){
      const a=2*PI*j/21
      const at=(u,s)=>{const d=.012+.019*cos(PI*u)+.069*u*u+.008*sin(7*a)
        const b=a+.21*s+.54*u
        return [d*cos(b)+.029*u*u,knot-.078-u*(.354+.057*sin(9*a)),d*sin(b)]}
      for(let k=0;k<5;k++){
        const u=k/5
        const paint=j%4?0xea2934:0xff922f
        face([paint,0xff5332,paint,0xc7212c],at(u,-1),at(u,1),at(u+.2,1),at(u+.2,-1))
      }
    }
    pen.finish('Silk clapper · '+samples[i][3]+' bell')
    return swivel
  })
  return (t,marks)=>{
    for(const [i,bell] of bells.entries()){
      const hit=marks?.[i]
      const age=hit?t-hit.time:10
      const arc=age<5?.58*sin(age*6.1)*exp(-1.24*age):0
      bell.rotation.set(.017*cos(t*1.72+i)+(arc?arc*hit.dz:0),0,
        .021*sin(1.52*t+i)-(arc?arc*hit.dx:0))
    }
  }
}

// Test the swept wingtips, including a dive across the silk between
// two frames. A clapper that is already swinging can only sound again
// after Pip has cleared it.
export function chime(c,gate){
  const {g,local:s,t}=c
  const prior=s.prevBell??=p(g.x,g.y,g.z)
  const dx=g.x-prior.x,dz=g.z-prior.z
  const speed=hypot(dx,dz)
  const strikes=s.strikes??=[]
  const strikesToCopy=s.strikesToCopy??=[]
  for(const [i,v] of tassels.entries()){
    const u=speed?min(1,max(0,((v.x-prior.x)*dx+(v.z-prior.z)*dz)/(speed*speed))):0
    const y=prior.y+(g.y-prior.y)*u-v.y
    const d=hypot(prior.x+dx*u-v.x,prior.z+dz*u-v.z)
    const old=strikes[i]
    if(d>.258||y<-.435||y>.491){
      if(old)old.clear=true
      continue
    }
    if(y<-.322||y>.322||d>.167||speed<.003||speed>2.59||c.perched)continue
    if(old&&(!old.clear||t-old.time<.379))continue
    const voice=samples[i][3]
    strikes[i]={time:t,dx:dx/speed,dz:dz/speed}
    c.sound('bronze',v,voice)
    strikesToCopy.push({voice,at:t+.843})
    c.flags.quayChimes=(c.flags.quayChimes??0)+1
  }
  Object.assign(prior,p(g.x,g.y,g.z))
  // The parakeet catches each sound, including the gaps between strikes.
  while(strikesToCopy.length&&strikesToCopy[0].at<=t){
    const {voice}=strikesToCopy.shift()
    c.sound('mimic',gate,voice)
    s.heard=true
    if(!c.flags.bellEcho)c.toast('A bird copies the bell from inside the river gate.')
    c.flags.bellEcho=voice
    s.answer=t
    c.save()
  }
}
