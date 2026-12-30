import * as T from '../vendor/three.js'
import {obstacles} from '../gardens/ground.mjs'
import {paint, workshop, mix} from '../story/landmark-paint.mjs'

const {min,max,abs,sin,cos,PI}=Math

// Basalt shelves on the river bend. The split faces and the wet band
// below the moss follow the same rings used for flight collision.
function shelves(pen){
  const {rand,face}=pen
  for(const s of [-1,1]){
    for(let i=0;i<7;i++){
      const x=s*(7.6+1.1*sin(1.6*i+s)), z=i*3.36-2
      const top=4.9+3.1*rand()+sin(i*.57)*2.4
      const profile=[[-.6,3.7,0x132831],[.5,3.38,0x273834],[.8,3.61,0x384544],
        [top*.56,3.14,0x4a5852],[top*.62,3.28,0x706851],[top*.65,3.03,0x414641],
        [top-.54,2.87,0x617161],[top,2.36,0x64853e]]
      let previous
      const n=11
      for(const [h,r,ink] of profile){
        const rim=[]
        for(let j=0;j<n;j++){
          const a=2*PI*j/n+.21*i
          const span=r*(.91+.09*sin(18*j+i)+rand()*.09)
          rim.push([x+cos(a)*span,h+rand()*.34,z+sin(a)*span])
        }
        if(previous){
          for(let j=0;j<n;j++){
            const k=(j+1)%n
            const color=mix(ink,0x182939,.52*rand())
            const lip=mix(color,0xb7aa66,.13)
            face([color,color,lip,lip],previous[j],previous[k],rim[k],rim[j])
          }
        }
        previous=rim
      }
      face(0x5e823f,...previous)
      for(let j=0;j<14;j++){
        const u=x+(rand()-.5)*2.7,v=z+(rand()-.5)*2.8
        const a=j*2.4
        for(let k=0;k<4;k++){
          const b=a+k*1.56,r=.42+.62*rand()
          const leaf=(t,w)=>[u+r*(t*cos(b)-w*sin(b)),top+1.58*t-t*t+rand()*.16,v+r*(t*sin(b)+w*cos(b))]
          face([0x194b40,0x518246,0xc2bd55,0x336543],leaf(0,0),leaf(.46,.18),leaf(1,0),leaf(.56,-.18))
        }
      }
    }
  }
  const cliffs=pen.finish('Monsoon · the basalt narrows')
  cliffs.userData.solid=true
  return obstacles(cliffs)
}

function limb(c,pen,from,s,z){
  const {rod,face,rand}=pen
  const points=[[0,0,0],[-1.97*s,.6,.23],[-3.33*s,.23,.06],[-4.54*s,.59,-.42],[-5.28*s,.35,-.39]]
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    rod(a,b,.26-i*.046,0x644235,8)
    for(let j=0;j<4;j++){
      const tip=[b[0]-s*rand(),b[1]+.23+rand(),b[2]+(j%2?1:-1)*(.47+.51*rand())]
      rod(b,tip,.035,0x49332a)
      for(let k=0;k<9;k++){
        const angle=k*2.4,r=.28+.58*rand()
        const p=(t,w)=>[tip[0]+r*(cos(angle)*t-sin(angle)*w),tip[1]+.33*sin(t*3)-.29*t,tip[2]+r*(sin(angle)*t+cos(angle)*w)]
        face([0x204533,0x537646,k%3?0x79a147:0xe0a337,0x36583e],p(0,0),p(.48,.23),p(1,0),p(.58,-.19))
      }
    }
  }
  const arm=pen.finish('Monsoon · split bough',s*5.75,4.37,z)
  const local=new T.Vector3(),nearest=new T.Vector3()
  const segments=points.slice(1).map((p,i)=>{
    const a=new T.Vector3().fromArray(points[i]),b=new T.Vector3().fromArray(p)
    const delta=b.sub(a)
    return {a,delta,radius:.39-i*.046}
  })
  let fall,wet=false
  return ()=>{
    if(fall===undefined && c.g.z>from.z+z-6.5){
      fall=c.t
      c.sound('rustle',arm.position)
    }
    const age=fall===undefined?0:c.t-fall
    const drop=max(0,age-.58)
    arm.rotation.z=s*(.027*sin(19*age)+min(1,.84*drop*drop))
    arm.position.y=4.37-4.9*drop*drop
    if(age>1.23&&!wet){c.sound('water',arm.position);wet=true}
    arm.visible=arm.position.y>-3
    if(!arm.visible || abs(c.g.z-arm.position.z)>1)return false
    arm.worldToLocal(local.copy(c.g))
    for(const {a,delta,radius} of segments){
      const t=nearest.subVectors(local,a).dot(delta)/delta.lengthSq()
      nearest.copy(a).addScaledVector(delta,min(1,max(0,t)))
      if(nearest.distanceTo(local)<radius)return true
    }
    return false
  }
}

export function gorge(c,from){
  const material=paint(c.gardens)
  const pen=workshop(c.root,material,from)
  const blocked=shelves(pen)
  const left=limb(c,pen,from,1,8),right=limb(c,pen,from,-1,16)
  return {blocked,hit(){
    material.uniforms.storm.value=c.storm
    return left() || right()
  }}
}
