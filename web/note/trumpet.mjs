import {plumage} from './plumage.mjs'
import {paint,workshop,mix} from '../story/landmark-paint.mjs'
import {shoot} from './creepers.mjs'
import {point as p} from './river-camera.mjs'

const {PI,sin,cos,pow}=Math
const tau=PI*2
export const flower=p(-2.771,1.686,18.563)

// The pedicel is the origin of the prop, whether it is tucked into the
// keeper's spray or held just beyond the tip of Pip's bill. Work in mm
// here so the little curved stamens still read in the macro shot.
function trumpet(root){
  const {patch,spot,feather,finish}=plumage()
  const mouth=0xffc54b
  const curve=t=>7*t*t-3*t
  patch(10,4,(u,t)=>[1.35*sin(tau*u),1.35*cos(tau*u),t*11-1,0x728840])
  patch(35,14,(u,t)=>{
    const a=tau*u
    const r=(2+3.4*t+11*pow(t,5))*(.96+.084*sin(5*a))
    const light=.82+.21*cos(a)+.134*sin(5*a)
    return [r*sin(a),r*cos(a)+curve(t),7+52*t,mix(0xd3442d,mouth,t*t),light]
  })
  for(let i=0;i<5;i++){
    const a=tau*(i+.25)/5
    feather((t,w,h)=>[sin(a)*(2+t*2+h)+cos(a)*w,cos(a)*(2+t*2+h)-sin(a)*w,
      4+12*t],2.26,0x758739,.97,0x9f9923)
    patch(9,7,(u,t)=>{
      const w=(u-.5)*1.48
      const b=a+w*(1-.301*t)
      const r=12+13*t*(1-w*w)+.81*cos(3*b)+.68*sin(9*b)*t
      const z=56+t*(11+i*.436-w*w*10)-3*t*t
      return [r*sin(b),r*cos(b)+4+t*t*2,z,mix(mouth,i%2?0xfb3b28:0xdb2536,t),
        1.13+.14*sin(12*w)+.23*cos(a)]
    })
    const stamen=t=>[sin(a)*7*t,cos(a)*6*t+curve(t)+3*t*t,39+25*t]
    patch(6,5,(u,t)=>{
      const [x,y,z]=stamen(t)
      return [x+.43*cos(tau*u),y+.43*sin(tau*u),z,0xffd579]
    })
    spot(...stamen(1),1.07,.61,1.46,0xff9429)
  }
  spot(0,4,45,6.7,6.7,2.43,0xea7227)
  spot(0,4,49,2.67,2.81,2.94,0xffeb92)
  return finish(root,'A fresh trumpet flower')
}

// A second portion of fresh food, tied to the open door in expectation of
// another bird. The cut stems are wound into the brass with cotton thread.
export function flowers(c){
  const pen=workshop(c.root,paint(c.gardens),{x:0,z:0})
  const {x,y,z}=flower
  const tie=[x+.156,2.149,z-.113]
  const spray=(dx,dy,dz,k)=>{
    const here=[x+dx,y+dy,z+dz]
    const bend=t=>here.map((a,i)=>a+(tie[i]-a)*t+[.078*cos(k),0,.067*sin(k)][i]*sin(PI*t))
    for(let j=0;j<12;j++)pen.rod(bend(j/12),bend((j+1)/12),.0046,0x647833,6,false)
    shoot(pen,...bend(.186),.121)
    shoot(pen,...bend(.574),.232)
    return here
  }
  spray(0,0,.006,0)
  const bloom=trumpet(c.root)
  bloom.position.copy(flower)
  bloom.scale.set(.421,.432,.659)
  bloom.rotation.set(.754,-1.377,.56,'YXZ')
  const others=[]
  for(let i=1;i<17;i++){
    const a=i*2.401
    const h=spray(.185+.172*cos(a),.123+.257*pen.rand(),-.085+.131*sin(a),a)
    const yaw=1.347+(1.113+sin(a))*1.27
    const pitch=.145+pen.rand()*1.3
    const size=.679+pen.rand()*.447
    others.push({h,yaw,pitch,size})
  }
  for(let i=0;i<9;i++){
    const h=2.074+i*.0064
    const a=.22*i
    pen.turned(tie[0]+.003*sin(a),h,tie[2]+.012,[[0,.059,0xbb3224],[.006,.058,i%3?0xcc4835:0xfaba4c]])
  }
  pen.finish('The keeper’s cuttings')
  // Bake the rest of the bunch into one draw.
  const {patch,finish}=plumage()
  for(const {h,yaw,pitch,size} of others){
    const point=(x,y,z,color,light)=>{
      const dy=y*cos(pitch)-z*sin(pitch),dz=z*cos(pitch)+y*sin(pitch)
      return [h[0]*1000+size*(x*cos(yaw)+dz*sin(yaw)),h[1]*1000+size*dy,
        h[2]*1000+size*(dz*cos(yaw)-x*sin(yaw)),color,light]
    }
    patch(20,9,(u,t)=>{
      const a=u*tau
      const r=(2.4+2*t+17*t**4)*(.93+.146*sin(5*a))
      return point(r*sin(a),r*cos(a)+6*t*t,63*t+4*t*sin(5*a),
        mix(0xc11c29,0xff6a26,t),1+.3*cos(a))
    })
    patch(20,3,(u,t)=>{
      const a=u*tau
      const r=(1-t)*22*(.93+.146*sin(5*a))
      return point(r*sin(a),r*cos(a)+6,62-19*t+4*(1-t)*sin(5*a),t===1?0x83321e:0xffc637,1+.3*cos(a))
    })
  }
  finish(c.root,'Trumpet flowers')
  if(c.flags?.pickedFlower)bloom.visible=c.id===18
  return bloom
}
