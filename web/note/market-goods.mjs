import * as T from '../vendor/three.js'
import {gold,light,ink,teak,mix} from '../story/landmark-paint.mjs'
import {petal} from './flower-ring.mjs'
import {plumage} from './plumage.mjs'

const {PI,sin,cos,abs,sqrt}=Math,tau=PI*2
const cream=0xffefba
const brass=0xc5782d

// The flared mouth, dark inside, clapper and two bands of chased work
// need to read even when the player sweeps level with the stall.
export function handbell(pen,x,y,z,r){
  const rings=[[-.034,.06,ink],[.04,.071,brass],[.081,.022,ink],
    [0,.118,teak],[-.004,.131,gold],[0,.143,light],[.014,.143,brass],
    [.019,.141,gold],[.023,.132,brass],[.032,.13,light],[.046,.11,gold],
    [.095,.084,brass],[.123,.079,0xf1b03f],[.134,.081,light],
    [.139,.082,brass],[.145,.078,gold],[.164,.069,brass],
    [.177,.043,gold],[.182,.016,brass],[.21,.014,gold],[.219,.002,light]]
  pen.turned(x,y,z,rings.map(([h,d,c])=>[h*r,d*r,c]),24)
  for(let i=0;i<16;i++){
    const at=(a,h,d)=>[x+d*r*cos(a),y+h*r,z+d*r*sin(a)]
    const a=tau*i/16
    pen.face([brass,gold,light,brass],at(a-.126,.066,.105),at(a,.049,.111),
      at(a+.126,.066,.105),at(a,.098,.088))
  }
}

// Three pins, tied exactly as they will be in the gallery. Red silk
// hangs clear of the board so the smith can sort them by feel.
export function order(pen,x,y,z){
  pen.box(x,z,.63,.406,y-.061,y,0x612936)
  pen.box(x,z,.612,.392,y,y+.009,0x9e4134)
  for(const s of [-1,1]){
    pen.box(x+s*.26,z,.022,.391,y+.009,y+.024,gold)
    pen.box(x,z+s*.17,.61,.012,y+.009,y+.015,brass)
  }
  for(let j=0;j<3;j++){
    const u=x+(j-1)*.144,h=y+.05
    pen.turned(u,h,z,[[-.154,.008,teak],[-.149,.024,gold],[-.131,.024,light],[-.127,.026,brass],
      [.081,.026,gold],[.09,.036,light],[.12,.042,brass],[.127,.04,gold],[.13,.022,light]],16,'z')
    const w=z+.16
    pen.rod([u,h,z+.13],[u,h,w],.008,gold)
    let prior=[u,h,w]
    for(let i=1;i<=22;i++){
      const a=tau*i/22,down=sin(a*.5)**2
      const next=[u+.036*sin(a),h-.012*down-.142*down*down,w+.126*down]
      pen.rod(prior,next,.0061,i%2===0?0xd22a33:0xf15739,6,false)
      prior=next
    }
  }
}

function mango(pen,x,y,z,w,h,d,tint){
  const yaw=pen.rand()*tau,tilt=(pen.rand()-.5)*1.69
  const turn=(u,v,f)=>{
    const p=u*cos(tilt)-v*sin(tilt),q=u*sin(tilt)+v*cos(tilt)
    return [x+p*cos(yaw)+f*sin(yaw),y+q,z-p*sin(yaw)+f*cos(yaw)]
  }
  const blush=pen.rand()*.66
  const pt=(a,t)=>{
    const r=sin(PI*t)**.73*(1-.29*(t-.56))
    const dx=r*cos(a),dz=r*sin(a)
    const full=turn(w*(dx+.39*(t-.5)),h*(1.8*t-.91),d*dz)
    const color=mix(tint,t>.53?0xbd3a26:0x61411a,t>.53?blush*(t-.53)*1.73:.95*(.54-t))
    const tone=-.041+.41*(full[1]-y)/h-.346*(full[2]-z)/d+.19*(full[0]-x)/w
    return [full,mix(color,tone<0?ink:cream,abs(tone)*.87)]
  }
  const n=9
  for(let k=0;k<n;k++)for(let i=0;i<7;i++){
    const a=k*tau/n,b=a+tau/n
    const v=[pt(a,i/7),pt(a,(i+1)/7),pt(b,(i+1)/7),pt(b,i/7)]
    pen.face(v.map(q=>q[1]),...v.map(q=>q[0]))
  }
  const end=turn(.31*w,h*.98,.08*d)
  pen.rod(turn(.18*w,h*.84,0),end,.004,0x62562a,5)
  if(pen.rand()<.37){
    const tip=turn(-1.41*w,.27*h,.51*d)
    for(const s of [-1,1]){
      pen.face([0x283f19,0x497d26,0x9cb431,0x588138],end,turn(-.51*w,h*.89,s*.28*d+.28*d),tip,turn(-.54*w,h*1.01,.24*d))
    }
  }
}

export const slice={x:23.38,y:2.362,z:67.115}
function cutMango(pen){
  const {x,y,z}=slice
  pen.turned(x,y,z,[[-.038,.087,teak],[-.026,.119,brass],[-.015,.123,gold],
    [-.011,.118,cream],[-.017,.094,0x9f652b]],22)
}

export function ripeMango(root){
  const {patch,feather,spot,finish}=plumage()
  // Curve a scored cheek of mango back on its skin. The orange wedges
  // fan apart toward the rim. Keep a clear strip on the left for Pip.
  patch(36,13,(u,v)=>{
    const a=tau*u,t=v*PI*.5,r=sin(t)
    return [12+62*cos(a)*r,4-19*cos(t),39*sin(a)*r,cos(a)<-.5?0x7b872c:0xd86a21,.62+.47*r]
  })
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
    if(abs(i)+abs(j)===3)continue
    const x=i*22+12,z=j*21
    patch(28,11,(u,v)=>{
      const a=tau*u,k=sin(v*PI*.74)**.28
      const side=t=>Math.sign(t)*abs(t)**.51*k
      const dx=side(cos(a)),dz=side(sin(a))
      const high=31-2*i*i-2*j*j
      const tint=v>.85?0xffdd56:v>.07?0xffaa16:0xec6615
      const cap=easeOff(v)
      return [x+dx*11*cap+v*i*1.66,3+v*high-.91*(i*dx+j*dz),
        z+dz*11*cap+v*j*1.34,tint,.76+.21*v+.087*dx]
    })
  }
  function easeOff(v){return v<.91?1:(1-v)*11}
  for(const s of [-1,1])feather((t,w,h)=>[-58-23*t+w*.29,-14+t*14+h,54*s*t+w],10,0x5f8d32)
  spot(-33,25,-5,9,7,6,0xffb628)
  spot(-36,30,-7,3,1.4,2,0xffeca3)
  const m=finish(root,'Half a mango · split down to the stone')
  m.position.copy(slice)
}

export function produce(pen,index,j,x,y,z){
  const {turned,rod}=pen
  if(index===1){
    if(j===0){
      order(pen,x,y+.086,z+.031)
      return
    }
    turned(x,y,z,[[0,.2,teak],[.013,.263,gold],[.027,.28,brass],[.031,.267,teak]],16)
    handbell(pen,x,y+.036,z,1.28)
    return
  }
  turned(x,y,z,[[0,.242,ink],[.108,.342,teak],[.117,.347,brass],
    [.139,.354,teak],[.15,.361,brass],[.16,.368,gold],[.166,.358,teak],[.153,.313,ink]],28)
  for(let n=0;n<36;n++){
    const a=tau*n/36
    const q=(t,r,h)=>[x+cos(t)*r,y+h,z+sin(t)*r]
    rod(q(a,.243,.001),q(a+.056,.351,.14),.005,n%3?brass:gold,4,false)
  }
  if(index!==0)return
  for(let k=0;k<35;k++){
    const r=.29*sqrt(k/35),a=k*2.4
    const tone=[0x879829,0xffa318,0xe55619][j+1]
    mango(pen,x+r*sin(a),y+.336-.49*r+.024*cos(7*k),z+r*cos(a),.069,.093,.057,mix(tone,0xeebe3a,.51*pen.rand()))
  }
  if(j===0)cutMango(pen)
}

// A single instanced patch for the flower seller. Jasmine, pink oleander
// and marigolds have different petal counts and different arrangements.
export function jasmine(root,x,y,z){
  const ink=new T.Color(),stamp=new T.Object3D()
  const batch=new T.InstancedMesh(petal(),new T.MeshBasicMaterial({
    vertexColors:true,toneMapped:false,side:T.DoubleSide,
  }),3200)
  let count=0
  function print(a,b,c,u,v,w,pitch,yaw,roll,tone){
    stamp.position.set(a,b,c)
    stamp.scale.set(u,v,w)
    stamp.rotation.set(pitch,yaw,roll,'YXZ')
    stamp.updateMatrix()
    batch.setMatrixAt(count,stamp.matrix)
    batch.setColorAt(count++,ink.setHex(tone))
  }
  function bud(x,y,z,i,tone,r,lean){
    const petals=i===0?12:i===1?6:7
    const angle=i===0?1.03:i===1?.31:.537
    const size=i===0?.72:.86
    for(let j=0;j<petals;j++){
      const a=tau*j/petals+y*21
      const t=angle+.21*cos(j*4.13)
      print(x+.44*r*cos(a),y+.11*r*cos(a+lean),z+.44*r*sin(a),.63*r,r*size*.58,r*.47,
        -1.17+lean,-a,t,tone)
    }
    print(x,y+.34*r,z,.49*r,.49*r,.3*r,-1.3,lean,1.16,0xf6b536)
  }
  for(let i=0;i<3;i++){
    const cx=x+(i-1)*.85
    for(let j=0;j<67;j++){
      const r=sqrt(j/67),a=j*2.401
      const dy=.286-.14*r*r+.026*cos(j*3.17)
      const tone=[j%2?0xff9926:0xffb43a,j%4?0xf27c91:0xfbb8a4,j%2?0xffecc8:0xf4f2cc][i]
      bud(cx+.301*r*cos(a),y+dy,z+.301*r*sin(a),i,tone,.067+.009*cos(a*5),.52*r)
      if(j%4===0)print(cx+.242*cos(a),y+.195,z+.24*sin(a),.151,.056,.063,
        -1.1,-a,.09,0x3b7541)
    }
  }
  for(let i=0;i<=66;i++){
    const u=i/66
    bud(x-1.46+u*2.92,y+1.4-.349*abs(sin(u*tau)),z+.69,2,i%5?cream:gold,.056,.23)
  }
  batch.name='Loose blossoms and a length of jasmine'
  batch.count=count
  root.add(batch)
}

// As her hands separate the garland goes taut. Fit a constant length
// of thread to the two moving fingertips and distribute blossoms by
// distance, so they neither stretch nor bunch at the foot of the loop.
export function stringFlowers(c){
  const a=new T.Vector3(),b=a.clone(),stamp=new T.Object3D()
  const samples=32,flowers=34
  const lengths=new Float32Array(samples+1)
  const patch=new T.InstancedMesh(petal(),new T.MeshBasicMaterial({
    vertexColors:true,toneMapped:false,side:T.DoubleSide,
  }),flowers*7)
  patch.name='A half-strung garland'
  patch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  patch.frustumCulled=false
  patch.visible=false
  c.root.add(patch)
  for(let j=0;j<flowers;j++)for(let k=0;k<7;k++){
    const dye=k===6?0x607238:j%13===3||j%13===5?0xf08425:j%13===4?0xde3921:cream
    patch.setColorAt(j*7+k,new T.Color(dye))
  }
  return actor=>{
    const right=actor.getObjectByName('Right pinch'),left=actor.getObjectByName('Left pinch')
    patch.visible=!!(right&&left)
    if(!patch.visible)return
    right.getWorldPosition(a)
    left.getWorldPosition(b)
    const dy=b.y-a.y,h=Math.hypot(a.x-b.x,a.z-b.z)
    const sway=.033*sin(3.83*c.time)
    const measure=depth=>{
      let total=0
      for(let i=1;i<=samples;i++){
        const slope=dy-4*depth*(1-(2*i-1)/samples)
        lengths[i]=total+=Math.hypot(h,slope)/samples
      }
      return total
    }
    let lo=0,hi=.341
    for(let n=0;n<8;n++){
      const mid=(lo+hi)/2
      if(measure(mid)<.642)lo=mid
      else hi=mid
    }
    const d=(lo+hi)/2,length=measure(d)
    for(let j=0,i=1;j<flowers;j++){
      const distance=length*j/(flowers-1)
      while(i<samples&&lengths[i]<distance)i++
      const u=(i-1+(distance-lengths[i-1])/(lengths[i]-lengths[i-1]))/samples
      const t=4*u*(1-u)
      const x=a.x+u*(b.x-a.x),y=a.y+u*dy-d*t,z=a.z+u*(b.z-a.z)+sway*t
      for(let k=0;k<7;k++){
        const m=k*1.047+j*2.4,r=k===6?.011:.016
        stamp.position.set(x+r*.41*cos(m),y+r*.41*sin(m),z)
        stamp.rotation.set(-1.32,.31*j,m)
        stamp.scale.set(r*.73,r,r*.77)
        stamp.updateMatrix()
        patch.setMatrixAt(j*7+k,stamp.matrix)
      }
    }
    patch.instanceMatrix.needsUpdate=true
  }
}
