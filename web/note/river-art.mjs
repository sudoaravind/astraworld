import { gold, ink, jade, light, mix, teak, workshop } from '../story/landmark-paint.mjs'
import { channel, surface } from './river-surface.mjs'
import { skiff } from './river-skiff.mjs'

export { channel }
const { abs, sin, cos, max, sqrt, PI }=Math
const { gate, stream }=channel
const sides=[-1,1], slate=0x344756, dark=0x152537, moss=0x30685a, copper=0xc17942
const high=(x,span)=>sqrt(max(0,1-(x/span)**2))

export function height(c,x,z){
  if(c.id===16 && z>52 && x>stream+1.2)return .15*Math.min(5,1+Math.floor((x-stream-1.2)/.24))
  return abs(x)>=6.2?.64:0
}

export function blocked(c,x,y,z,r=0){
  const practice=c.id===15
  if(abs(x)+r>7.8 || z<r-5.85 || z+r>(practice?15.85:55.85))return true
  if(y+r>3.44+3.55*high(abs(x)+r,7.4))return true
  const post=abs(z+5-8*Math.round((z+5)/8))
  if(post<.53+r && abs(x)+r>6.95 && y<3.78+r)return true
  if(post<.16+r && abs(abs(x)-6.64)<.16+r && y>1.8-r && y<3+r)return true
  if(practice || z+r<gate-.63)return false
  const offset=abs(x-stream)+r
  return offset>2.32 || y+r>2.02+2.09*high(offset,2.32)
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

function leaves({face,rod,rand},x,y,z,length){
  let p=[x,y,z]
  const n=Math.ceil(length/.24)
  for(let i=1;i<=n;i++){
    const q=[p[0]+.124*(rand()-.5),y-i*length/n,p[2]+.13*(rand()-.5)]
    rod(p,q,.017*(1-i/(n+1))+.006,0x594430,4)
    for(const a of sides){
      const dx=rand()*.22*a
      face([0x3a7d5b,0x80a853,0x91b15f,0x35674a],p,[q[0]+dx*.45,q[1]+.05,q[2]-.07],
        [q[0]+dx,q[1]-.13,q[2]-.09],[q[0]+dx*1.29,q[1]+.076,q[2]+.07])
    }
    p=q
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
    for(let z=-5;z<end;z+=8){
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
      // Reed beds lie below the guards' feet and mark a good place to call.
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
  for(let z=-5;z<end;z+=8){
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
  box(0,-6,16,.23,-.36,8,slate,dark)
  box(0,-5.88,5.2,.14,0,4.16,0x387887,dark)
  for(let i=-6;i<=6;i++)rod([i*.405,0,-5.775],[i*.405,4.22,-5.775],.072,ink)
  finish('The palace cut · tiled towpaths, lotus beds and moon slits')
}

// Beyond the masonry the river has worn its own high, uneven throat.
// Light catches one edge of each lip and dies away around the bend.
function cavern(pen){
  const {box,face,rand,finish}=pen
  for(let j=0;j<5;j++){
    box(stream+1.32+j*.24,54.3,.247,4.6,0,.15*(j+1),0x747665,slate)
  }
  box(stream+1.93,54.83,.57,.62,.53,1.34,teak,slate)
  lamp(pen,stream+1.93,1.56,54.83)
  let last
  const rim=i=>{
    const a=PI*i/20,r=1/max(abs(cos(a)),sin(a))
    return [stream+2.51*r*cos(a),4.33*r*sin(a),55.94]
  }
  for(let j=0;j<=11;j++){
    const ring=[]
    for(let i=0;i<=20;i++){
      const a=PI*i/20,r=1-.022*j-.093*rand()
      const x=stream-.017*j*j+2.72*r*cos(a)
      const y=5.22*r*sin(a)-.15
      const z=55.99+j+rand()*.62
      ring.push([x,y,z])
      if(j&&i){
        const tint=i<6 && j<4?0xa56939:0x305863
        const c=mix(tint,0x071522,Math.min(.96,.086*j+.33*rand()))
        face([c,dark,c,slate],last[i-1],ring[i-1],ring[i],last[i])
      }else if(i)face([slate,slate,dark,dark],rim(i-1),rim(i),ring[i],ring[i-1])
    }
    last=ring
  }
  box(stream-2.3,67.5,7,.12,-.16,6,dark,ink)
  finish('The landing · hand-cut steps and water-worn stone')
}

function entrance(pen) {
  const {box,rod,turned,rand,finish,face}=pen
  box(0,gate,1.89,1.22,0,8,slate,dark)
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
        leaves(pen,x+dx,y,gate-.71,Math.min(length,y-3.25+1.86*dx*dx))
      }
      for(let i=0;i<10;i++){
        const u=x+1.42*cos(i*PI/5),z=gate-1.12+rand()*.24
        lotus(pen,u,z,.27,.026,true)
      }
    }
  }
  // A white inlay extends into the submerged passage on the far side.
  for(const sign of sides){
    const x=stream+sign*2.49
    box(x,gate+4,.24,8,-.15,5.12,0x395961,dark)
    for(let i=1;i<8;i++){
      const z=gate+i
      turned(x,0,z,[[0,.147,jade],[.33,.117,0xc1f2e8],[.48,.093,jade],[3.98,.121,slate]],6)
    }
  }
  box(stream,gate+4,5.1,8,4.28,4.88,slate,dark)
  finish('The sluice · iron grate and curtain of roots')

  // Petals here drift upstream. They disappear into the dark passage
  // instead of accumulating at the iron bars in the neighbouring arch.
  const petals=[]
  for(let i=0;i<4;i++){
    for(let j=0;j<13;j++){
      const x=rand()-.5,z=rand()*4
      face([0xffbe9a,0xfffaea,0xfffce0,0xffe6ce],[x,0,z],[x-.041,.024,z+.076],
        [x,.019,z+.127],[x+.045,.013,z+.083])
    }
    petals.push(finish('Jasmine in the current'))
  }
  return t=>{
    for(const [i,m] of petals.entries()){
      const z=gate-11+(i*4+t*1.05)%16
      m.position.set(stream-.39+.57*sin(z*1.54)+.47*cos(i),.032+.009*sin(i+t*2),z)
    }
  }
}

export function makeRiver(c){
  const {patrols}=c.local, end=patrols.length?56:40
  const river=surface(c,patrols.length?68:end)
  const pen=workshop(c.root,river.paint,{x:0,z:0})
  gallery(pen,end)
  if(patrols.length)cavern(pen)
  const move=skiff(c,river.paint)
  const petals=patrols.length?entrance(pen):null
  const lamps=patrols.map(()=>{
    lamp(pen,0,0,0)
    pen.rod([0,.16,0],[0,.38,0],.014,ink)
    return pen.finish('Watch lantern')
  })
  if(!patrols.length){
    for(let i=0;i<6;i++){
      const x=(i%2?1:-1)*(5.55-.28*(i%3)), z=4.6+i*.38, y=.168+.18*(i%3)
      pen.rod([x,0,z],[x,y,z],.044,teak)
      pen.rod([x-.13,y,z],[x+.13,y,z],.017,copper)
    }
    pen.finish('Old stakes among the lilies')
  }
  return ()=>{
    move()
    river.update()
    petals?.(c.time)
    for(const [i,p] of patrols.entries()){
      const hook=lamps[i].position
      if(p.hand){
        p.hand.getWorldPosition(hook)
        hook.y-=.35
      }else hook.set(p.x+.35*p.dx,1.37+.063*sin(c.time*4),p.z+.35*p.dz)
    }
  }
}
