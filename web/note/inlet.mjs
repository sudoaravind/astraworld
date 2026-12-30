import * as T from '../vendor/three.js'
import {openRadius} from '../loop.mjs'
import {gold, ink, light, mix, paint, teak, workshop} from '../story/landmark-paint.mjs'

const {PI,sin,cos,sqrt,abs,max,min}=Math
const stone=0x5c625c, deep=0x182e37, ochre=0xcb7233, moss=0x49834e
const sides=[-1,1]

// The two co-ordinate systems meet in the throat of the arch. The far
// side shares all three dimensions, the water level and the flight axis.
export const inlet={x:-14.7,y:1.09,z:63.45}
export const throat={x:-3.4,y:1.09,z:-30}
export const passage={gate:22,stream:-throat.x,x:throat.x,z:throat.z+3}
export const boatHeight=.962
export const cutDelta=new T.Vector3().subVectors(inlet,throat)
export function clearance(x){
  return 1.19+1.69*sqrt(max(0,1-(x/1.93)**2))
}

// The outside piers, the carved inner lip and the crossbeam constrain
// one opening. Allow room for a full stroke on both sides, even when a
// tucked approach hands over to the indoor flight controls.
const jamb=1.78,beam=2.74
export function fitsArch(x,y,where,r=openRadius){
  // Compare in the outdoor frame on both sides. Subtracting two different
  // origins can round the same grazing pass to opposite sides of the stone.
  const across=where===throat?x+cutDelta.x:x
  const radius=max(openRadius,r)
  const side=abs(across-inlet.x)+radius
  return side<=jamb&&y+radius<=min(beam,clearance(side)-.075)
}
export function inMouth(p,where=inlet,reach=2.4){
  return abs(p.z-where.z)<reach&&p.y>=0&&fitsArch(p.x,p.y,where)
}
export function inletBlocked(x,y,z,r=.055){
  const u=abs(x-inlet.x),v=z-inlet.z
  if(u>3.18+r||v< -1.24-r||v>4.56+r||y>3.77+r)return false
  if(v<-.81-r || u>2.78+r)return u+max(openRadius,r)>jamb&&y<2.15+r
  if(y>3.49+r&&u>.77+r)return false
  if(y>=3.4+r-.18*max(0,v-.47))return u<.66+r&&y<3.75+r&&v<.21+r
  return v>1.53-r || !fitsArch(x,y,inlet,r)
}

function garland({face,rod,rand},start,extent,scale){
  const n=3+Math.floor(extent/.103)
  let [x,y,z]=start
  const a=rand()*6, dr=.23*(rand()-.5)
  for(let j=1;j<=n;j++){
    const u=j/n,theta=2.41*j+a
    const q=[start[0]+dr*u+.037*sin(8*u+a),start[1]-u*extent,start[2]+.047*cos(a+u*6)]
    rod([x,y,z],q,.005+.007*(1-u),0x534930,4)
    const side=cos(theta),d=scale*(.66+.67*rand())*(1.2-u*.56)
    const at=(v,w)=>[x+d*(v*side+w*sin(theta)),y+d*(.32*sin(v*4)-v*.56+w*.38),z+d*(v*sin(theta)-side*w)]
    face([0x214c40,moss,0xb0ba4a,0x83a23b],at(0,0),at(.38,-.29),at(1,0),at(.51,0))
    face([0x133c36,0x408358,0x88b044,0x255d43],at(0,0),at(.51,0),at(1,0),at(.38,.29))
    if(j%7===0){
      const [f,g,h]=at(.69,.12)
      for(let k=0;k<5;k++){
        const t=2*PI*k/5+theta
        const bloom=(d,w)=>[f+cos(t)*d+sin(t)*w,g+sin(t)*d-cos(t)*w,h-d*.64]
        face([gold,light,0xfffada,0xfffaf6],bloom(0,0),bloom(.017,-.012),bloom(.042,.006),bloom(.023,.013))
      }
    }
    ;[x,y,z]=q
  }
}

function lip(pen,inside){
  const {face,box,rod,turned,rand}=pen
  for(let j=0;j<27;j++){
    const ring=(k,r,z)=>[cos(k*PI/27)*(1.934+r),1.19+sin(k*PI/27)*(1.69+r),z]
    const high=mix(stone,0x988471,rand()*.7)
    for(const sign of sides){
      const z=sign*.793
      for(const [t,r,d,c] of [[0,.091,.074,ochre],[.092,.124,.101,light],[.126,.389,.044,high],[.39,.432,.057,teak]]){
        const h=z+d*sign
        face([mix(c,deep,.21),c,c,mix(c,deep,.05)],
          ring(j+.016,t,h),ring(j+.985,t,h),ring(j+.985,r,h),ring(j+.016,r,h))
        face(teak,ring(j,r,h),ring(j+1,r,h),ring(j+1,r,z),ring(j,r,z))
      }
      const a=ring(j,.38,z),b=ring(j+1,.38,z)
      face([deep,high,stone,deep],a,b,[b[0],3.31,z],[a[0],3.31,z])
    }
    const lo=inside?-1.12:-.878,hi=inside?2.74:2.31
    const a=ring(j,0,lo),b=ring(j+1,0,lo)
    face([0x74543c,0x4c3e39,deep,0x1d4146],a,b,ring(j+1,0,hi),ring(j,0,hi))
  }
  for(const s of sides){
    for(const [x,w,y,h,d,col] of [[2.31,.76,-.18,.33,2.39,deep],[2.31,.81,.32,.44,2.42,teak],
        [2.31,.79,.44,.49,2.41,ochre],[2.31,.75,.49,1.11,2.33,stone],[2.31,.93,1.08,1.19,2.51,ochre],
        [2.56,.49,1.18,3.34,2.29,stone],[2.58,.57,1.34,1.46,2.41,teak],[2.58,.57,2.88,3,2.41,teak]]){
      box(x*s,.08,w,d,y,h,col)
    }
    box(s*2.5,.53,1.14,3.92,-.22,1.19,stone,deep)
    turned(s*2.53,1.36,-1.11,[[0,.14,deep],[.19,.105,ochre],[1.27,.12,teak],[1.49,.143,gold]],8)
    for(let j=0;j<6;j++){
      const y=1.61+.217*j
      rod([s*2.531,y-.081,-1.221],[s*2.59,y,-1.248],.024,ochre,5)
      rod([s*2.59,y,-1.248],[s*2.531,y+.084,-1.221],.024,light,5)
    }
    for(let j=0;j<7;j++){
      const r=.072+j*.006
      const x=s*(1.69+.152*j)
      const top=2.08-.081*j
      box(x,-1.56,.173,1.05,-.265,.113,deep)
      if(j===5){
        turned(x,.094,-1.42,[[0,.128,deep],[.09,.13,ochre],[.14,.086,gold],[.34,.061,teak],
          [.37,.182,ochre],[.401,.192,light],[.413,.16,deep]])
        for(let i=-1;i<=1;i++)turned(x+.114*i,.508,-1.42,[[0,.028,gold],[.046,.032,0xffee95],[.13,.002,light]],5)
      }
      if(j<3)continue
      for(let k=0;k<14;k++){
        const z=-.99-rand(),h=top*(.19+.64*rand())
        const q=rand()*2.51
        const v=(u,w)=>[x+s*r+.5*sin(q)*u*u+w,u*h+.09,z+.45*cos(q)*u]
        face([deep,moss,0xbed75d,0x23634b],v(0,0),v(.41,.046),v(1,0),v(.44,-.061))
      }
    }
  }
}

// Small masonry outlet built into the existing grass at the river bend.
// Keep the skyline of the palace and both flights of ceremonial steps clear.
export function buildInlet(c,inside=false){
  const q=inside?throat:inlet
  const pen=workshop(c.root,paint(c.gardens),q)
  const {rand,rod,box,face,finish}=pen
  lip(pen,inside)
  if(!inside){
    for(const [w,z,d,y,h,col] of [[5.64,.98,3.56,3.255,3.34,teak],[5.84,.97,3.79,3.34,3.394,ochre],
      [5.92,.97,3.88,3.394,3.48,stone],[1.25,-.28,1.32,3.41,3.57,teak],[.92,-.33,1.32,3.57,3.66,stone]]){
      box(0,z,w,d,y,h,col)
    }
    for(let i=0;i<11;i++){
      const x=-2.53+.504*i
      const tone=i%2?0x755c49:0x936b4a
      box(x,-.886,.48,.144,3.204,3.357,tone)
      box(x,-.974,.29,.048,3.246,3.307,i%3?ochre:gold)
    }
    // The turf falls away to the old riverbank, with a fringe of
    // broad leaves shading the spillway from the west.
    for(let i=0;i<29;i++){
      const roof=(k,v)=>[(k-14.5)*(.202+.153*v),3.49-2.12*v*v+.082*sin(k*.84),-.72+6.78*v]
      for(let j=0;j<5;j++){
        const u=j/5,v=(j+1)/5
        face([moss,0x26594b,0x416a36,0x658844],roof(i,u),roof(i+1,u),roof(i+1,v),roof(i,v))
      }
      if(i===0||i===28){
        const k=i?i+1:i,s=i?1:-1
        for(let j=0;j<9;j++){
          const at=(t,w)=>{
            const [x,y,z]=roof(k,t)
            return [x+w*(.16+t*3.94)*s,(y+.04)*(1-w)-w*.25,z+w*.72]
          }
          const u=j/9,v=(j+1)/9
          face([moss,0x2f6345,deep,0x1a4939],at(u,0),at(v,0),at(v,1),at(u,1))
        }
      }
    }
    for(let i=0;i<64;i++){
      const x=(i%2?1:-1)*(.3+rand()*2.52)
      garland(pen,[x,3.49,-.99],.16+rand()*(.23+.281*x*x),.081+.104*rand())
      const z=-.78+rand()*3.24,y=3.4-.035*(z+.87)**2
      for(let j=0;j<7;j++){
        const size=.21+.68*rand(),a=j*2.42
        const v=(u,w)=>[x+size*sin(a)*u+w*cos(a),y+size*(.5*u+.43*sin(u*3.02))+w*.64,z+size*u*cos(a)-w*sin(a)]
        face([deep,0x468342,0x95bc3e,0x5d9431],v(0,0),v(.55,.152*size),v(1,0),v(.38,0))
        face([deep,moss,0x699c41,0x276651],v(0,0),v(.38,0),v(1,0),v(.54,-.131*size))
      }
    }
    // A red cloth on the mooring, visible from the cottage in a long lens.
    rod([2.79,.66,-1.16],[2.79,4.096,-1.16],.027,teak)
    rod([2.8,4.113,-1.16],[2.8,4.217,-1.16],.038,gold)
    for(let i=0;i<24;i++){
      const at=(k,v)=>[2.781+k*.046,4.018-.37*v-.076*sin(.19*k),-1.164+.129*sin(k*.34)+.03*v]
      const tint=i>20?0xed8339:0xc13421
      face([0xff7841,tint,0x801e27,tint],at(i,0),at(i+1,0),at(i+1,1),at(i,1))
    }
  }
  // The same trailing roots and cross-beam, visible from either bank.
  box(0,.042,4.2,.19,beam,2.99,teak)
  for(let i=-18;i<=18;i++){
    const x=.103*i
    garland(pen,[x,clearance(x)+.083,.073+.047*rand()],.097+rand()*(.28+.319*x*x),.123)
  }
  return finish(inside?'River steps · outer lintel':'King’s sluice · the red cloth')
}
