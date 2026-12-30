import {workshop,paint,gold,ink,light} from '../story/landmark-paint.mjs'
import {point as p} from './river-camera.mjs'
const {sin,cos}=Math
export const dish=p(.649,1.502,34.701)

// A brass cup clips over the lower crosspiece, with the fruit cut small
// enough to slip between the bars. Leave it behind when the bird flies.
export function feed(c){
  const {rod,turned,face,finish}=workshop(c.root,paint(c.gardens),dish)
  const copper=0x975130
  turned(0,0,0,[[-.082,.032,ink],[-.067,.056,gold],[-.058,.056,copper],
    [-.043,.084,0xc47d3d],[.014,.113,gold],[.027,.127,light],[.031,.116,0xbc7835],[.008,.1,copper],[-.014,.004,ink]],24)
  for(const s of [-1,1]){
    rod([-.083,-.215,.016+s*.021],[-.014,-.066,s*.034],.007,copper)
    rod([-.081,-.215,.017+s*.021],[-.072,.028,.07+s*.031],.006,gold)
    rod([-.079,.046,.054+s*.03],[-.098,-.082,.058+s*.022],.006,copper)
  }
  for(let j=0;j<8;j++){
    const a=2.4*j,x=.065*cos(a),z=.066*sin(a)
    const q=(u,v,w)=>[x+.027*(u*cos(a)-w*sin(a)),v*.027+.022+.017*sin(1.5*j),z+.026*(u*sin(a)+w*cos(a))]
    const lo=q(-1,-1,-1),hi=q(1,-1,-1),k=q(1,1,-1),l=q(-1,.87,-1)
    const m=q(1,1,1),n=q(-1,.89,.84)
    face([0x768328,0xbdbd4a,0xffd588,0xe5c769],lo,hi,k,l)
    face([0xa29c3a,0x76a62e,0x6f932f,0xf7e474],hi,q(1,-1,1),m,k)
    face([0xffb26b,0xe85d4d,0xff9677,0xffdea3],l,k,m,n)
    face([0x68742c,0x7b932f,0xf2b961,0xe06147],q(-1,-1,.91),q(1,-1,1),m,n)
  }
  finish('The keeper’s dish · sliced guava',0,dish.y)
}
