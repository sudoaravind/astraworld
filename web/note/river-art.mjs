import {curtain as leaves,shoot} from './creepers.mjs'
import { gold, ink, jade, light, mix, teak, workshop } from '../story/landmark-paint.mjs'
import { channel, surface } from './river-surface.mjs'
import { Group } from '../vendor/three.js'
import { buildInlet,throat,fitsArch } from './inlet.mjs'

export { channel }
const { abs, sin, cos, min, max, sqrt, PI }=Math
const { gate, stream }=channel
const sides=[-1,1], slate=0x344756, dark=0x152537, moss=0x30685a, copper=0xc17942
const high=(x,span)=>sqrt(max(0,1-(x/span)**2))

// A collapsed pier splits the flood. Both channels carry a boat. The
// missing central span is only high enough for a bird above the sill.
export const shoal={x:channel.x,z:channel.z+7}
export function riverHeight(x,z){
  const u=abs(x-shoal.x),v=abs(z-shoal.z)
  if(u<1.74&&v<1.073)return u<1.587&&v<.767?.746:.326
  return u>=6.2?.64:0
}

export function riverBlocked(x,y,z,r=.05){
  const u=abs(x-channel.x),v=z-channel.z
  if(u+r>7.795 || z<throat.z-.89+r)return true
  if(z<throat.z+1.94+r&&!fitsArch(x,y,throat,r))return true
  if(y+r>3.44+3.55*high(u+r,7.4))return true
  if(abs(v-7)<1.11+r){
    if(abs(v-7)<.64+r&&abs(u-1.196)<.362+r&&y<2.47+r)return true
    if(u<1.74+r&&y<.746+r)return true
  }
  const post=abs(v+5-8*Math.round((v+5)/8))
  if(post<.53+r && u+r>6.95 && y<3.78+r)return true
  if(post<.16+r && abs(u-6.64)<.16+r && y>1.8-r && y<3+r)return true
  if(v+r<gate-.63)return false
  const offset=abs(x)+r
  return offset>2.31 || y+r>2.02+2.09*high(offset,2.32)
}

function lamp({turned,rod},x,y,z){
  turned(x,y,z,[[-.24,.02,ink],[-.19,.122,copper],[-.16,.125,gold],[-.139,.109,0xff8b26],
    [.042,.124,0xfff8b5],[.126,.114,0xffcd54],[.148,.151,teak],[.19,.155,gold],[.245,.04,copper]],10)
  for(let i=0;i<4;i++){
    const a=i*PI/2
    rod([x+.124*cos(a),y-.176,z+.124*sin(a)],[x+.124*cos(a),y+.156,z+.124*sin(a)],.009,ink,4)
  }
}

function lotus({face,rand},x,z,size,y,flower){
  const phase=rand()*6
  for(let i=0;i<12;i++){
    const a=phase+i*PI/6
    const at=(k,h,d)=>[x+size*k*cos(a+d),y+h,z+size*k*sin(a+d)]
    const tint=i%2?0x65834d:0x527b54
    if(i)face([0x1b514d,tint,0x48836c],at(0,0,0),at(1,.014,0),at(.96,.021,PI/6))
    if(flower){
      const tip=i%2?.69:.48
      face([0xad3f57,0xf58392,0xffe7ce,0xff829d],at(.04,.04,0),at(.32,.09,-.44),
        at(tip,.129+.085*(i%2),0),at(.33,.086,.49))
    }
  }
}

// A ring of individually cut stones. Each course continues round the arch,
// so there's a carved inner surface even when flying just under the lip.
function arch({face},x,y,z,w,h,depth,thick,n,fill=false) {
  for(let i=0;i<n;i++){
    const at=(j,t,d)=>[x+cos(j*PI/n)*(w+t),y+sin(j*PI/n)*(h+t),z+d]
    const a=at(i,0,-depth),b=at(i+1,0,-depth),c=at(i+1,0,depth),d=at(i,0,depth)
    face([slate,dark,slate,0x426270],a,b,c,d)
    for(const k of [-depth,depth]){
      const p=at(i,thick,k),q=at(i+1,thick,k)
      const tint=i%2?0x69717a:0x5b616b
      face([tint,tint,slate,slate],at(i,0,k),at(i+1,0,k),q,p)
      face(i%3?copper:gold,at(i,.04,k*1.01),at(i+1,.04,k*1.01),at(i+1,.11,k*1.01),at(i,.11,k*1.01))
      if(fill)face([slate,slate,dark,dark],p,q,[q[0],8.24,q[2]],[p[0],8.24,p[2]])
    }
  }
}

function gallery(pen,end) {
  const {box,rod,face,turned,rand,finish}=pen
  const span=end+6, middle=span/2-6
  // Indigo vault with moonlight falling through the high slits.
  for(let i=0;i<30;i++){
    const at=(j,z)=>[7.89*cos(PI*j/30),3.46+3.96*sin(PI*j/30),z]
    face(i%2?0x183142:0x21394a,at(i,-6),at(i,end),at(i+1,end),at(i+1,-6))
  }
  for(const side of sides){
    box(side*8.15,middle,.6,span,-.42,7.8,slate,dark)
    box(side*7.09,middle,1.77,span,-.08,.57,moss,dark)
    for(let i=-6;i<end;i++){
      const color=mix(0x5d5964,0x808178,rand()*.6)
      box(side*7.08,i+.5,1.766,.991,.486,.64,color)
      if(i%2)box(side*6.23,i+.5,.107,.95,.27,.35,copper)
    }
    for(let z=3;z<end;z+=8){
      const x=side*7.42
      // The lamp brackets face inward over a tiled towpath.
      box(x,z,.76,.92,.62,3.77,0x9d7353,slate)
      for(const h of [.66,1.05,3.01,3.31]){
        box(x,z,.92,1.035,h,h+.156,teak)
        box(x,z,.951,1.074,h+.127,h+.182,copper)
      }
      rod([x,2.97,z],[side*6.64,2.97,z],.049,copper)
      rod([side*6.64,2.97,z],[side*6.64,2.204,z],.017,teak)
      lamp(pen,side*6.64,2.04,z)
      if(z+4<end){
        const a=side*7.795
        box(a,z+4,.063,2.38,1.67,4.91,0x70d8d3,0x357989)
        for(let i=-3;i<=3;i++){
          const col=a-side*.081
          turned(col,1.67,z+4+i*.358,[[0,.11,slate],[.32,.096,copper],
            [.49,.055,moss],[2.87,.079,jade],[3.21,.125,gold]],6)
        }
        box(a,z+4,.53,2.68,1.5,1.72,0x657480)
        for(let i=0;i<6;i++)leaves(pen,a-side*.24,4.82,z+3+rand()*2,1+1.58*rand())
      }
      // Refuge for lotus leaves outside the two fast streams.
      for(let i=0;i<43;i++){
        const u=side*(5.5+.67*rand()), v=z-3.6+7.2*rand()
        if(v<-5.97||v>end||v>gate)continue
        const y=.45+rand()*.8
        face([0x144b48,moss,0xaabd57,moss],[u,0,v],[u+.068,.34*y,v],
          [u+.47*rand()-.24,y,v+.31*rand()],[u-.042,.45*y,v-.06])
        if(i%3===0)lotus(pen,u-.47*side,v,.16+rand()*.27,.019+.028*rand(),i%2===0)
      }
    }
  }
  for(let z=3;z<end;z+=8){
    arch(pen,0,3.46,z,7.42,3.6,.47,.48,30)
    for(const side of sides){
      for(let i=0;i<4;i++){
        const x=side*(4.76+2.18*rand())
        leaves(pen,x,3.78+3.6*high(x,7.42),z-.49,.47+rand()*1.67)
      }
    }
    // The suspended ornament repeats the profile of a folded lotus.
    turned(0,6.53,z,[[0,.01,copper],[.12,.123,gold],[.34,.26,jade],[.43,.297,gold],[.69,.34,slate]],12)
  }
  box(0,-2.13,15.81,1.83,2.99,8.36,slate,dark)
  for(const side of sides){
    box(4.817*side,-2.13,5.79,1.83,-.28,3.53,slate,dark)
    box(side*2.04,-1.23,.42,.21,.024,2.96,copper,dark)
    for(let k=0;k<17;k++){
      const x=side*(2.31+5.37*rand())
      leaves(pen,x,2.67+rand()*2.21,-1.08,.72+rand()*1.59)
    }
  }
  finish('The palace cut · tiled towpaths, lotus beds and moon slits')
}

function pier(pen){
  const {box,rod,turned,face,rand,finish}=pen
  for(const s of sides){
    const x=s*1.196
    turned(x,.73,7,[[-.246,.454,ink],[.125,.432,slate],[.19,.464,copper],[.23,.403,slate],
      [1.419,.294,0x55625d],[1.477,.363,teak],[1.581,.299,gold]],9)
    for(let i=0;i<15;i++)leaves(pen,x+(rand()-.5)*.54,2.272,7+(rand()-.5)*.63,.23+rand()*.76)
    shoot(pen,x,2.274,7,.739)
    shoot(pen,x-.139,2.278,7.028,.618)
  }
  box(0,7,3.48,2.13,-.21,.326,0x414d48,dark)
  for(let i=-2;i<=2;i++){
    box(i*.646,7,.638,1.52,.189,.683,slate,dark)
    box(i*.646,7,.651,1.593,.642,.746,moss,slate)
  }
  // Fasten the trailing end of a frayed tow rope to the old stone ring.
  for(let i=0;i<38;i++){
    const a=i*PI/19,b=(i+1)*PI/19
    const at=t=>[.181*cos(t),.409+.181*sin(t),6.178]
    rod(at(a),at(b),.023,copper)
    const end=t=>[t*.781,.169-.24*t+.092*cos(6*t),6.182-.87*t]
    rod(end(i/38),end((i+1)/38),.02,0xc68c45)
    const x=1.66*(rand()*2-1)
    lotus(pen,x,5.54+rand()*.52,.1+rand()*.21,.02+rand()*.021,i%11===2)
  }
  finish('The broken pier · two open channels')
}

function entrance(pen) {
  const {box,rod,turned,rand,finish,face}=pen
  box(0,gate,1.89,1.22,0,8,slate,dark)
  box(stream,gate+.21,13.64,1.15,7.9,11.6,slate,dark)
  box(stream+7.88,gate+.09,7.32,1.25,-.16,8.21,slate,dark)
  for(const side of sides){
    const x=stream*side
    box(side*6.95,gate,2.15,1.22,0,8,slate,dark)
    for(const sign of sides){
      box(x+sign*2.61,gate,.53,1.23,0,2.1,0x837066,slate)
      for(const y of [.23,1.88])box(x+sign*2.61,gate,.62,1.31,y,y+.12,copper)
    }
    arch(pen,x,2.05,gate,2.36,2.14,.61,.44,24,true)
    if(side<0){
      for(let i=-7;i<=7;i++){
        const u=i*.31
        rod([x+u,0,gate],[x+u,2.12+2.14*high(u,2.36),gate],.066,0x733f32)
      }
      for(const y of [.43,1.98])box(x,gate,4.8,.19,y,y+.094,copper)
      lamp(pen,x,3.37,gate-.33)
      rod([x,3.49,gate-.33],[x,4.23,gate-.33],.022,ink)
    }else{
      for(let i=-13;i<=13;i++){
        const dx=i*.182
        const y=2.41+2.14*high(dx,2.5)
        // Keep an opening for the bow, the hanging lamp and Pip's flight.
        const length=y*(.45+.53*rand())
        const rise=max(0,abs(dx)-.578)
        leaves(pen,x+dx,y,gate-.71,Math.min(length,max(.252,y-4.071+1.231*rise*rise)),true)
      }
      for(let i=0;i<10;i++){
        const u=x+1.42*cos(i*PI/5),z=gate-1.12+rand()*.24
        lotus(pen,u,z,.27,.026,true)
      }
    }
  }
  // The split in the cut stones opens directly onto the keeper’s steps.
  for(const sign of sides){
    const x=stream+sign*2.49
    box(x,gate+1,.24,2.27,-.15,5.12,0x395961,dark)
    for(let i=1;i<3;i++){
      const z=gate+i
      turned(x,0,z,[[0,.147,jade],[.33,.117,0xc1f2e8],[.48,.093,jade],[3.98,.121,slate]],6)
    }
  }
  box(stream,gate+1,5.1,2.38,4.28,7.82,slate,dark)
  finish('The sluice · iron grate and curtain of roots')

  // Small rafts of jasmine separate at the pier and come back together
  // in the live channel. Individual blooms turn with the shear.
  const petals=[]
  for(const side of sides)for(let i=0;i<13;i++){
    for(let j=0;j<7;j++){
      const x=.71*(rand()-.5),z=rand()*1.07
      for(let k=0;k<5;k++){
        const phase=k*PI*.4+j, a=cos(phase),b=sin(phase)
        const at=(r,w)=>[x+r*a-w*b,.39*r,z+r*b+w*a]
        face([0xfdba55,0xfffaea,0xfffcf1,0xffe8d1],at(0,0),at(.034,.024),at(.062,0),at(.037,-.029))
      }
    }
    petals.push({side,i,m:finish('Jasmine in the current')})
  }
  return t=>{
    for(const {side,i,m} of petals){
      const z=-2.27+(i*2+1.67*t+(side<0?.44:0))%26
      const x=riverPath(z,side)+.267*sin(1.31*z+i*.44)+.26*cos(i)
      m.position.set(x,.034+.013*sin(i+t*2),z)
      m.rotation.y=.363*sin(t+i)+.51*cos(i*35)
    }
  }
}

// Station in metres measured from the first interior arch. Flatten the
// ending so a long turning boat clears both pillars of the final span.
export function riverPath(z,side){
  const wave=t=>{const x=min(1,max(0,t));return x*x*(3-2*x)}
  const split=side*3.42*wave((z+1.89)/8.39)
  return split+(stream-split)*wave((z-8.41)/11.72)
}

export function makeRiver(c){
  const root=new Group()
  root.position.set(channel.x,0,channel.z)
  c.root.add(root)
  buildInlet(c,true)
  const river=surface(c,root,68)
  const pen=workshop(root,river.paint,{x:0,z:0})
  gallery(pen,gate+1.12)
  pier(pen)
  const petals=entrance(pen)
  return (t,boat,rowing)=>{
    river.update(t,boat,rowing)
    petals(t)
  }
}
