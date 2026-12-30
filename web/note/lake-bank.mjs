import * as T from '../vendor/three.js'
import {plumage} from './plumage.mjs'

const {sin,cos,PI,abs,hypot,max,min}=Math
const tau=2*PI
const moss=0x467844,jade=0x32695b
export const pool={x:-154,y:.16,z:109}

// All measurements here are in millimetres. The chorus stands on the
// lichen, just clear of the reflection plane. Leave a flat shelf for feet.
function dome(x,z){
  const r=hypot(x/533,z/402)
  return 116-17*r*r-154*r**7+2*sin(.018*x+.023*z)*cos(.05*z)
}

// Sample the painted rock directly. The flight collision surface above
// it includes clearance for a wing and would leave the toes in midair.
export function frogSeat(i){
  const x=.08*cos(i*2.4),z=.211*(i-1)
  const h=(a,b)=>dome(a*1000,b*1000)*.001
  return {x:pool.x+x,y:h(x,z)-.002,z:pool.z+z,
    pitch:Math.atan((h(x,z-.027)-h(x,z+.027))/.054),
    roll:Math.atan((h(x+.027,z)-h(x-.027,z))/.054)}
}

export function shelfHeight(x,z){
  if(abs(x-pool.x)>.74||abs(z-pool.z)>.59)return 0
  const dx=(x-pool.x)*1000,dz=(z-pool.z)*1000
  return max(0,dome(dx,dz)*.001, .164*(1-T.MathUtils.smoothstep(hypot(dx/591,dz/468),.62,1.16)))
}

export function frogBank({root}){
  const {patch,spot,finish,rand,feather}=plumage()
  const slate=[0x193941,0x245052,0x335456,0x52635f]
  const patina=[0x31533c,0x435635,0x687133,0x827139,0xaf8e46]
  const pigment=(colors,x)=>colors[min(colors.length-1,Math.floor(colors.length*x))]
  patch(76,37,(u,v)=>{
    const a=tau*u+.21*sin(v*16), r=v*(1.05+.049*sin(a*7)+.06*cos(3*a))
    const x=533*r*cos(a),z=402*r*sin(a)
    const q=.47+.26*cos(a*11+r*6)*sin(a*4+r*9)+.39*rand()
    const y=dome(x,z)+sin(13*a)*r**3*4.7
    const color=y<21?0x163d46:y<51||q<.426?pigment(slate,rand()):pigment(patina,rand())
    return [x,y,z,color,.86+.17*rand()]
  })
  // Fine brush marks on the wet rock and broken reflected highlights.
  for(let i=0;i<238;i++){
    const a=tau*rand(),r=.22+.69*rand(),x=502*r*cos(a),z=385*r*sin(a)
    const y=dome(x,z)
    const scale=1+rand()**3*5
    if(abs(x)<180&&abs(z)<253&&scale>3)continue
    const color=rand()>.84?0xd99146:rand()<.26?0xa2b951:0x22453f
    patch(6,3,(u,t)=>{
      const b=t*PI
      return [x+scale*1.6*cos(tau*u)*sin(b),y+scale*.76*cos(b)+.8,z+scale*sin(tau*u)*sin(b),color]
    })
  }
  for(let i=0;i<48;i++){
    const a=tau*(i+.1)/48,r=.968+.2*rand(),x=513*r*cos(a),z=387*r*sin(a)
    const w=13+54*rand()
    spot(x,6,z,w*1.32,.5*w,w,pigment(slate,rand()))
    if(i%2||x>131&&z>6)continue
    const start=max(1,dome(x,z))
    for(let j=0;j<7;j++){
      const b=a+(rand()-.5)*3,len=64+91*rand()
      const height=len*.94*(.37+rand())
      feather((t,w,h)=>[x+len*.64*t*t*cos(b)-w*sin(b),
        start-15+height*t+27*sin(PI*t)+h,z+len*.64*t*t*sin(b)+w*cos(b)],
        4+rand()*6,rand()>.5?jade:moss,1.02,j%5===0?0xe2b443:0xa9c645)
    }
  }
  // A few small, notched pads hug this end of the lotus pond.
  for(let i=0;i<11;i++){
    const a=i*2.4,r=590+358*rand(),w=47+rand()*99
    const x=r*cos(a),z=r*sin(a)
    if(x>160&&z>305)continue
    patch(50,12,(u,t,i)=>{
      const b=a+tau*.963*u,d=w*t*(.96+.035*sin(b*9))
      return [x+d*cos(b),13+3.4*t*sin(5*b)+12*t**6,z+d*sin(b),
        t>.85?0x849637:i%5===0?0x639742:0x42814c,.81+.38*rand()]
    })
  }
  const rock=finish(root,'Lake · a shelf of moss above the water')
  rock.position.set(pool.x,0,pool.z)
  const feet=Array.from({length:3},()=>new T.Vector3(0,4,0))
  rock.material.uniforms.feet={value:feet}
  rock.material.fragmentShader=rock.material.fragmentShader.replace('void main(){',`
    uniform vec3 feet[3];
    void main(){
      float height=P.y+.0024*sin(P.z*57.+P.x*23.);
      if(height<0.)discard;
      float shade=1.;
      for(int i=0;i<3;i++){
        vec3 d=(P-feet[i])/vec3(.077,.05,.077);
        shade-=.81*exp(-dot(d,d));
      }`).replace('C*wash+edge',`
        (C*wash+edge)*max(.31,shade)*mix(vec3(.23,.43,.67),vec3(1.),smoothstep(.003,.074,height))
        +vec3(.19,.31,.29)*(1.-smoothstep(.003,.013,height))`)
  return rock
}
