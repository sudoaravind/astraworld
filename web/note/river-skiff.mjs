import { Group } from '../vendor/three.js'
import { gold, ink, jade, light, mix, teak, workshop } from '../story/landmark-paint.mjs'

const { sin, cos, PI }=Math
const origin={x:0,z:0}

export function skiff(c,paint) {
  const boat=new Group()
  boat.name='The Gardener’s skiff'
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

  const grip=[-.194,.33,-.05], hand=[.045,-.02,0], shoulder=[.775,-.7,.12]
  rod(grip,hand,.021,light)
  rod(hand,shoulder,.023,teak)
  rod([-.238,.314,-.05],[-.15,.369,-.05],.026,gold)
  const blade=(t,w)=>[.775+.36*t+w*.061,-.7-.725*t+w*.031,.12+w*.113]
  for(const w of [-1,1]){
    face([teak,gold,0xd08648,teak],shoulder,blade(.25,w),blade(.93,w),blade(1,0))
    face(jade,blade(.4,0),blade(.5,w*.75),blade(.9,0))
  }
  const oar=finish('Paddle · the flash of a wet blade')
  return ()=>{
    const {time:t,local:s}=c, b=s.boat
    b.y=.017*sin(2.06*t)
    boat.position.copy(b)
    boat.rotation.z=.016*sin(1.9*t)
    if(s.rowing){
      const beat=sin(t*3.1)
      oar.position.set(-.16+.027*beat,1.1-.04*beat,.14+.151*beat)
      oar.rotation.set(-.11*beat,-.27*beat,.096+.16*cos(t*3.1),'YXZ')
    }else{
      oar.position.set(.41,.388,-1.28)
      oar.rotation.set(-PI/2,-PI/4,0,'YXZ')
    }
  }
}
