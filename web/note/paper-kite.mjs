import * as T from '../vendor/three.js'
import {paint,workshop,mix} from '../story/landmark-paint.mjs'
import {ease,offset} from './river-camera.mjs'

const {PI,sin,cos,sqrt}=Math
const ink=0x1c3452,indigo=0x214e65,red=0xc73325,gold=0xffbb35,straw=0xffe399
const zero={x:0,z:0}
const bow=x=>.083*x*x
const paper=(x,y,d=0)=>[x,y,bow(x)+d]
const radial=(a,r,d)=>paper(sin(a)*r,cos(a)*r,d)

function sail(pen){
  const {face,rod,finish}=pen
  const wing=.689,top=.615,foot=-.892
  // A folded sheet with pieces of darker tissue pasted over it. The two
  // faces share the same bow and the sun lights through the cut paper.
  for(const s of [-1,1]){
    for(const h of [top,foot]){
      const tips=[0,.036,.042,.061,.07,.148,.158,.42,.58,.833,.947,1]
      for(let i=1;i<tips.length;i++){
        const a=tips[i-1],b=tips[i]
        const color=i===1?ink:i<5?i%2===0?straw:indigo:i===5?red:i===6?straw:h>0?gold:0xf0892c
        for(let j=0;j<14;j++){
          const at=(r,k)=>paper(s*wing*(1-r)*k,h*(1-r)*(1-k))
          const k=j/14,l=(j+1)/14
          const c=mix(color,j%2?0xffe884:0xd84318,.09+.051*cos(9*k))
          face([c,c,mix(color,straw,.057),color],at(a,k),at(a,l),at(b,l),at(b,k))
        }
      }
    }
  }
  for(const side of [-1,1]){
    const dot=(a,r,d=.002)=>radial(a,r,d*side)
    for(let j=0;j<64;j++){
      const a=j*PI/32,b=(j+1)*PI/32
      face([0xffeea5,0xffd154,0xffe580],dot(0,0),dot(a,.196),dot(b,.196))
      face(red,dot(a,.191),dot(a,.208),dot(b,.208),dot(b,.191))
      const r=j%4===0?.274:j%2===0?.249:.227
      face(j%4===0?indigo:red,dot(a,.216),dot((a+b)/2,r),dot(b,.216))
    }
    // A little fork-tail in silhouette. Its wings pick up the indigo rim.
    const at=(x,y)=>paper(x,y,.005*side)
    for(const s of [-1,1]){
      const a=(x,y)=>at(s*x,y)
      face([0x142b48,ink,indigo,ink],a(0,.061),a(.124,.096),a(.162,.093),a(.014,-.036))
      face(ink,a(.012,-.021),a(.073,-.156),a(0,-.092),a(0,.123))
      face(indigo,a(.069,.082),a(.171,.071),a(.023,-.034))
      face(ink,a(.018,.077),a(.0,.148),a(0,.038))
    }
  }
  for(let j=-9;j<9;j++){
    const rib=i=>paper(i*.077,0,-.004)
    rod(rib(j),rib(j+1),.0056,0x985625)
  }
  rod([0,foot-.017,-.012],[0,top+.016,-.012],.0077,0xbb7630)
  const bridle=[0,.023,-.431]
  for(const y of [-.34,.33]){
    rod([0,y,-.019],bridle,.0023,straw)
    rod([0,y-.019,-.012],[0,y+.019,-.012],.0096,red)
  }
  // A short cross-piece keeps the top corner from tearing in a gust.
  rod([-.093,.628,-.012],[.093,.628,-.012],.0058,0xb87339,9)
  for(const u of [-.083,-.007,.007,.083])rod([u-.006,.628,-.012],[u+.006,.628,-.012],.0069,red)
  return finish('Sun and swallow · tissue, cotton and cane')
}

function spool(pen){
  const {turned,finish}=pen
  turned(0,0,0,[[-.13,.011,ink],[-.121,.015,red],[-.112,.012,straw],
    [-.062,.011,0x954b27],[-.059,.05,red],[-.056,.059,0xd27231],[-.052,.06,gold],
    [-.047,.058,red],[-.046,.037,0xbb924c],[.046,.038,0xffeebe],[.046,.056,ink],
    [.051,.06,red],[.053,.061,gold],[.058,.059,red],[.062,.02,0x743822],
    [.113,.012,0xb86834],[.118,.017,gold],[.128,.014,red],[.13,.007,red]],24,'x')
  for(let i=-9;i<=9;i++)turned(0,0,0,[[i*.0045,.0377,0xdeb275],
    [i*.0045+.002,.0387,0xffefb6],[i*.0045+.0044,.0377,straw]],18,'x')
  return finish('A winding of cotton')
}

// Two colour strips share one draw. Their width rolls with the breeze as a
// disturbance travels gradually from the knot to the frayed ends.
function streamers(parent,material){
  const pos=[],tint=[],tri=[]
  const n=81
  for(let j=0;j<3;j++){
    for(let i=0;i<=n;i++){
      const a=pos.length/3
      const color=i<3||i>n-5&&i<n-2?straw:j===1?0xe64124:j===0?0xf59b27:0xb52139
      for(const k of [0,1]){
        const c=k?mix(color,ink,.303):color
        pos.push(0,0,0)
        tint.push(c>>16&255,c>>8&255,c&255)
      }
      if(i)tri.push(a-2,a-1,a,a-1,a+1,a)
    }
  }
  const shape=new T.BufferGeometry()
  const xyz=new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage)
  shape.setAttribute('position',xyz)
  shape.setAttribute('color',new T.BufferAttribute(new Uint8Array(tint),3,true))
  shape.setIndex(tri)
  const ribbons=new T.Mesh(shape,material)
  ribbons.name='Three scraps of silk'
  ribbons.frustumCulled=false
  parent.add(ribbons)
  return t=>{
    for(let j=0;j<3;j++)for(let i=0;i<=n;i++){
      const u=i/n,d=j-1
      const length=u*[1.93,3.748,2.71][j],phase=3.79*length-6.08*t+.817*j
      const a=.734*sin(phase)+sin(phase*.522+t+j)
      const w=(j===1?.049:.029)*(1-.36*u)
      const x=.232*length*sin(t*2.1-u*3.7)+(.134*d+.055*sin(phase))*length
      const y=-.891+length*(-.853+.193*u+.059*sin(phase))
      const z=length*(.51+.229*ease(u)+.044*sin(t*2.41+u*5))
      const k=2*(j*(n+1)+i)
      xyz.setXYZ(k,x-w*cos(a),y-w*sin(a),z)
      xyz.setXYZ(k+1,x+w*cos(a),y+w*sin(a),z)
    }
    xyz.needsUpdate=true
  }
}

export function kitePlayer(c,foot){
  const ink=paint(c.gardens)
  const pen=workshop(c.root,ink,zero)
  const kite=sail(pen),reel=spool(pen)
  const tails=streamers(kite,ink)
  const knot=new T.Vector3(),top=new T.Vector3(),pull=new T.Vector3()
  const from=new T.Vector3(),mid=new T.Vector3()
  const twine=[]
  for(let i=0;i<2;i++){
    pen.rod([0,0,0],[0,0,1],.00139,0xecca86,5)
    twine.push(pen.finish('Kite line'))
  }
  function string(m,a,b){
    m.position.copy(a)
    m.lookAt(b.x,b.y,b.z)
    m.scale.z=from.copy(a).distanceTo(b)
  }
  function pose(t,weight){
    const swing=-.534+.083*sin(.764*t)+.039*sin(t*1.926)
    const y=17.17+1.21*sin(t*.683)+.46*cos(t*1.723)-.687*weight
    const radius=sqrt(28.72**2-y*y)
    kite.position.set(foot.x+sin(swing)*radius,foot.y+y+.89,foot.z+cos(swing)*radius)
    kite.rotation.set(-.57+.131*sin(t*2.623),swing+.071*sin(t*3),.24*sin(2.318*t)+.092*sin(4*t)-.139*weight,'YXZ')
    top.set(0,.662,-.012).applyQuaternion(kite.quaternion).add(kite.position)
    knot.set(0,.023,-.431).applyQuaternion(kite.quaternion).add(kite.position)
  }
  function draw(t,weight,watch,sing){
    pose(t,weight)
    tails(t)
    const yaw=-.298
    const a=sin(yaw),b=cos(yaw)
    const hand=(x,y,z)=>offset(foot,b*x+a*z,y,b*z-a*x)
    const give=.046*sin(1.79*t)+.022*sin(3.1*t)+.053*weight
    const right=hand(-.147,.902+give,.208+.26*give)
    const centre=hand(.094,.681+.139*give,.174)
    const left=hand(.18,.681+.139*give,.174)
    const actor=c.actor('Child',foot,yaw,'idle',1,{look:watch??kite.position,lean:-.041+give*.38,
      whistle:sing,smile:watch?.84:.52,hands:[
        {mark:right,weight:1,shaft:centre,curl:1},
        {mark:left,weight:1,shaft:centre,curl:1},
      ]})
    const contact=actor?.getObjectByName('Right grip')
    if(contact)contact.getWorldPosition(pull)
    else pull.copy(right)
    reel.position.copy(centre)
    reel.rotation.set(.846*sin(t*1.67),yaw,0,'YXZ')
    mid.set(-.026,.038,0).applyQuaternion(reel.quaternion).add(reel.position)
    string(twine[0],mid,pull)
    string(twine[1],pull,knot)
  }
  pose(0,0)
  const local=new T.Vector3(),inverse=new T.Quaternion()
  function blocked(x,y,z,r=.068){
    const q=kite.position
    if(Math.abs(x-q.x)>1+r||Math.abs(z-q.z)>1+r||Math.abs(y-q.y)>1+r)return false
    local.set(x,y,z).sub(q).applyQuaternion(inverse.copy(kite.quaternion).invert())
    return Math.abs(local.z-bow(local.x))<r+.006&&
      Math.abs(local.x)/.689+Math.abs(local.y)/(local.y>0?.615:.892)<1+r
  }
  return {top,draw,blocked,kite}
}
