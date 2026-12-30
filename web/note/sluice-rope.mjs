import * as T from '../vendor/three.js'
import {paint,workshop,mix,gold,light,ink,teak} from '../story/landmark-paint.mjs'
import {track,point as p,clamp,ease} from './river-camera.mjs'

const {sin,cos,PI,max,min}=Math
const centre=p(-2.582,.417,6.933)
const brass=0xce7941
const hemp=0xa76431

// A worn stay, cleated above the flood line. The increasing current
// snatches at a torn palm frond wound through the lower end. Each broken
// ply pulls away separately. Both inserts use this same working joint.
export function strained(close=false){
  const at=(x,y,z)=>p(centre.x+x,centre.y+y,centre.z+z)
  return close?
    track(at(.316,.022,-.355),at(.411,.093,-.482),at(0,-.036,0),35,at(.013,.031,.004)):
    track(at(.653,.109,-.619),at(.461,.04,-.498),at(-.01,-.122,0),41,at(-.012,.019,.008))
}

export function retainingRope(c){
  const mat=paint(c.gardens)
  const pen=workshop(c.root,mat,centre)
  const {rod,box,turned,face,finish}=pen
  // Lower cleat and guide, with hammered caps at the end of each horn.
  box(-.234,.184,.236,.184,-.186,-.039,teak,ink)
  rod([-.227,-.089,.215],[-.056,-.255,.042],.044,brass,10)
  turned(-.06,-.256,.04,[[-.166,.024,gold],[-.114,.032,teak],
    [-.09,.021,brass],[.061,.037,gold],[.158,.026,brass],[.181,.046,light]],13,'x')
  for(let k=0;k<3;k++){
    for(let i=0;i<25;i++){
      const loop=i=>[-.046+.031*k+.003*i/25,-.256+.049*cos(2*PI*i/25),.034+.049*sin(2*PI*i/25)]
      rod(loop(i),loop(i+1),.017,i%6===4?light:hemp,6)
    }
  }
  for(let i=0;i<4;i++){
    const point=t=>[.011*cos(9.7*t+i*PI/2),.36+4.303*t,.011*sin(9.7*t+i*PI/2)+.168*t]
    for(let k=0;k<23;k++)rod(point(k/23),point((k+1)/23),.009,i%2?0xce904d:hemp,6)
  }
  // Short broken fibres where the twist is already showing white.
  for(let j=0;j<3;j++){
    const h=.136+.028*j
    rod([0,h,.001],[0,h+.013,.001],.027,j===1?0x922c21:hemp,13)
  }
  finish('Storm shutter · cleat and hemp stay',0,centre.y)

  const frond=(u,w=0)=>[.552*u,.038+.036*sin(u*6)+w*.016,.063*u-.208*u*u+w*.121]
  for(let i=0;i<26;i++){
    const u=i/26,v=(i+1)/26
    rod(frond(u),frond(v),.012-.008*u,0x938339,7)
    for(const d of [-1,1]){
      if(i%7===5&&d>0)continue
      const side=d*(.45+.68*sin(PI*u))
      const a=frond(u+.251,side),b=frond(v+.231,side*.84)
      a[1]-=.09*u
      b[1]-=.07*u
      face([0x425134,0xbf943e,i%4?0x64802f:0x886728,0x445024],frond(u),a,b,frond(v))
    }
  }
  const leaf=finish('Drift · torn palm')
  leaf.rotation.y=-.067
  const strands=18,steps=13
  const fibre=new T.BufferGeometry()
  const coords=new T.BufferAttribute(new Float32Array(2*strands*(steps+1)*2*3),3)
  const colours=new T.BufferAttribute(new Float32Array(coords.count*3),3)
  const indices=[]
  const seed=[]
  for(let j=0;j<strands;j++){
    const a=j*2.4
    const thin=j%3!==0
    const colour=mix(0xcd8043,0xffdfa2,.41+.357*sin(7.19*j))
    seed.push({a,r:thin?.011+.004*cos(a*4):.007,width:thin?.0029:.0063,
      breaks:[.31,.93,.53,.74,.16,1][j%6],size:.039+.083*(.5+.5*sin(3.17*a))})
    for(let s=0;s<2;s++)for(let k=0;k<=steps;k++){
      const n=(2*j+s)*(steps+1)*2+2*k
      const t=.627+.349*sin(.541*k+a)
      const pigment=mix(colour,k===steps?light:hemp,.41*t)
      for(let m=0;m<2;m++)colours.setXYZ(n+m,(pigment>>16&255)/255,(pigment>>8&255)/255,(pigment&255)/255)
      if(k<steps)indices.push(n,n+1,n+3,n,n+3,n+2)
    }
  }
  fibre.setAttribute('position',coords)
  fibre.setAttribute('color',colours)
  fibre.setIndex(indices)
  const loose=new T.Mesh(fibre,mat)
  loose.name='Storm shutter · parting strands'
  loose.position.copy(centre)
  loose.frustumCulled=false
  c.root.add(loose)
  function update(time,stress,level){
    const gave=ease((stress-1)/.28)
    const wet=clamp(level*3.36)
    const tug=.009+.012*wet+.009*sin(time*4.71)+.007*cos(9.44*time)
    leaf.position.set(centre.x-.026,level*.536+.022*sin(time*6.8),centre.z+.025)
    leaf.rotation.z=-.066+.029*sin(time*2.437)-tug
    leaf.rotation.y=.067+.148*sin(3.27*time)+.061*sin(8.26*time)
    for(let j=0;j<strands;j++){
      const {r,width,breaks,size,a}=seed[j]
      const part=ease((stress-breaks)/(breaks===1?.16:.061))
      for(let s=0;s<2;s++)for(let k=0;k<=steps;k++){
        const u=k/steps,dir=s?1:-1
        const y=(1-u)*(s?.379:-.242)
        const theta=a+41*y+u*tug*7.3
        const fray=u**3*size*part
        const body=(y+.238)/.617
        const split=s?.33:.201
        const px=r*sin(theta)+tug*sin(PI*body)+fray*cos(a)-.006*u
        const py=y+dir*(fray*.48+u*u*gave*split)
        const pz=r*cos(theta)+(1-body)*.025+fray*sin(a)+gave*u*(s?.021:.079)
        const n=(2*j+s)*(steps+1)*2+2*k
        coords.setXYZ(n,px-width,py,pz-width*.47)
        coords.setXYZ(n+1,px+width,py,pz+width*.47)
      }
    }
    coords.needsUpdate=true
  }
  return update
}
