import { Group, Vector3 } from '../vendor/three.js'
import { gold, ink, jade, light, mix, teak, workshop } from '../story/landmark-paint.mjs'

const { sin, cos, PI }=Math
const smooth=u=>u*u*(3-2*u)
const origin={x:0,z:0}

export function skiff(c,paint) {
  const boat=new Group()
  boat.name='Mullai’s skiff'
  c.root.add(boat)
  const {rod,face,box,turned,finish}=workshop(boat,paint,origin)

  // Two bent teak strakes, a narrow blue rubbing strip and a turned-up
  // brass moulding. The gunwales close to a point at either end.
  const profile=[
    [0,-.09,ink],[.82,-.04,0x4b2c2d],[.92,.09,teak],[.965,.18,0xb36030],
    [.98,.21,gold],[1,.31,jade],[1,.34,0xffc473],[.89,.34,teak],
    [.85,.11,0x552a2b],[0,.11,0x9c5130]
  ]
  for(const side of [-1,1]){
    const at=(t,w,y)=>[side*.56*w*(1-t*t),y+.31*t**4+.09*t**7,t*1.8]
    for(let i=0;i<36;i++){
      const u=i/18-1, v=(i+1)/18-1
      for(let j=1;j<profile.length;j++){
        const [a,h,low]=profile[j-1], [b,k,high]=profile[j]
        const tint=side>0?ink:light
        face([low,low,mix(high,tint,.13),high],at(u,a,h),at(v,a,h),at(v,b,k),at(u,b,k))
      }
      const d=(u+v)*.5
      face(i%3?0xffd67b:0xe65d35,at(u,1,.251),at(d,1.02,.298),at(v,1,.251),at(d,1.01,.216))
    }
    for(const t of [-.63,-.4,.218,.68]){
      rod(at(t,0,.13),at(t,.85,.26),.028,teak)
    }
    box(0,side*1.12,.57,.215,.205,.255,0xb57440)
  }
  turned(0,.703,1.8,[[0,.045,teak],[.12,.042,teak],[.151,.065,gold],[.226,.049,light],[.25,.004,gold]])
  // The lid is gone. Looking down, the red cloth of the basket is visible.
  const strand=(i,j,r=0)=>{
    const a=i*PI/14, width=.154+.008*j+r
    return [width*cos(a),.116+j*.018,.66+width*.87*sin(a)]
  }
  for(let i=0;i<28;i++){
    for(let j=0;j<9;j++){
      face((i+j)%2?0xb2723d:0xe4a44e,strand(i,j),strand(i+1,j),strand(i+1,j+.95),strand(i,j+.95))
    }
    rod(strand(i,9),strand(i+1,9),.009,light,5)
  }
  turned(0,0,.66,[[.136,.129,ink],[.155,.156,0xab3130]],16)
  finish('Skiff · the open basket')

  // Carve the blade and both grips in one space. The hand targets are
  // transformed with that same oar, including the roll of the hull.
  const knob=[0,0,0], grace=[.219,-.339,0], end=[.705,-1.09,0]
  rod(knob,grace,.015,gold,9)
  rod(grace,end,.018,teak,9)
  rod([-.066,-.041,0],[.066,.041,0],.018,teak)
  for(const side of [-1,1]){
    rod([.06*side,.038*side,0],[.077*side,.048*side,0],.019,gold)
    const blade=(t,w)=>[end[0]+.31*t+w*.04,end[1]-.493*t+w*.026,w*.116]
    const at=(k,w)=>blade(k,w*side)
    for(let i=0;i<12;i++){
      const a=i/12,b=a+1/12
      const r=t=>sin(PI*t)**.57
      const color=i==2||i===9?light:teak
      face([color,0xb75d2e,gold,color],at(a,0),at(a,r(a)),at(b,r(b)),at(b,0))
    }
    face(jade,at(.271,0),at(.51,.74),at(.743,0))
  }
  const oar=finish('Paddle · teak and brass')
  const world=p=>oar.localToWorld(new Vector3(...p))
  let work=c.arrival?.rowingWork??0
  const start=c.arrival?.oarTime??0
  if(c.arrival?.strokeAfter)c.local.strokeAt=c.arrival.strokeAfter
  return (b=c.local.boat,rowing=c.local.rowing)=>{
    const t=start+c.time,axis=b.axis??0
    work+=(Number(!!rowing)-work)*(1-Math.exp(-c.dt*6))
    const phase=t*3.76,stroke=sin(phase),lift=.5-.5*cos(phase)
    b.y=.017*sin(2.06*t)
    boat.position.copy(b)
    boat.rotation.set(.006*sin(2.19*t),axis,.009*sin(1.9*t)+.014*stroke*work,'YXZ')
    oar.position.set(-.061-.056*work+.03*stroke,1.373+.106*work*lift,
      .207+.032*work-.121*stroke*work)
    oar.rotation.set(.17*stroke*work,-.142*stroke*work,.162*lift*work+.02,'YXZ')
    const rest=smooth(c.local.ashore??0)
    if(rest){
      oar.position.lerp(new Vector3(.389,.349,-1.248),rest)
      oar.rotation.x+=( -PI/2-oar.rotation.x)*rest
      oar.rotation.y+=(-.56-oar.rotation.y)*rest
      oar.rotation.z+=(-.207-oar.rotation.z)*rest
    }
    if(phase>0&&work>.28&&stroke<-.76&&c.time>=(c.local.strokeAt??0)){
      c.local.strokeAt=c.time+1.29
      c.sound('paddle',world(end))
    }
    return {
      bow:boat.localToWorld(new Vector3(0,.984,1.8)),
      feet:boat.localToWorld(new Vector3(0,.121,-.173)),
      hands:[
        {mark:world(knob),shaft:world([-.066,-.041,0]),weight:1,curl:.95},
        {mark:world(grace),shaft:world(knob),weight:1,curl:.968},
      ],
      lean:.092-.097*work*stroke,work,
    }
  }
}
