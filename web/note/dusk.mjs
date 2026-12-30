import * as T from '../vendor/three.js'
import {clearing} from '../wildlife/trail.mjs'
import {fitShot} from './direction.mjs'
import {listenFor,orient} from './crosswind.mjs'
import {point,offset,between,ease} from './river-camera.mjs'

const {sin,cos,min,max}=Math
const stream=[
  point(114,2.34,24.41),point(104.78,1.07,26.06),point(96.39,1.31,36.14),
  point(85.94,2.31,42.16),point(71.4,1.62,45.16),
]

// Pale wings catch the last of the light at the water's edge. A feeding
// pass scatters this particular cloud. There is no fixed order or quota.
function hatch(c){
  const each=51,total=each*stream.length
  const geometry=new T.BufferGeometry(),xyz=[],inks=[],tris=[]
  for(let j=0;j<total;j++){
    const i=xyz.length/3
    for(const side of [-1,1]){
      const k=i+(side>0?4:0)
      xyz.push(0,0,0,0,0,0,0,0,0,0,0,0)
      inks.push(.68,.33,.05,1,.97,.73,1,.82,.32,.92,.46,.1)
      tris.push(k,k+1,k+2,k,k+2,k+3)
    }
  }
  const pos=new T.Float32BufferAttribute(xyz,3)
  geometry.setAttribute('position',pos.setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('color',new T.Float32BufferAttribute(inks,3))
  geometry.setIndex(tris)
  const wings=new T.Mesh(geometry,new T.MeshBasicMaterial({
    side:T.DoubleSide,vertexColors:true,toneMapped:false,transparent:true,opacity:.91,depthWrite:false,
  }))
  wings.frustumCulled=false
  wings.name='Evening hatch · west bridge'
  c.root.add(wings)
  const last=stream.map(()=>-99)
  const tasted=new Set()
  let until=0
  return (dt,input)=>{
    const {g,t}=c
    let close=false
    for(const [i,q] of stream.entries()){
      const d=c.distance(q)
      if(t-last[i]>7&&d<5.8)close=true
      if(t-last[i]>7&&d<1.79&&g.speed>1.963){
        last[i]=t
        tasted.add(i)
        c.flags.westFeed=max(c.flags.westFeed??0,tasted.size)
        c.sound('rustle',q)
        g.reserve=1
        until=t+.871
      }
      const age=t-last[i]
      const shake=ease(age/.63)*(1-ease((age-2.46)/3.77))
      for(let j=0;j<each;j++){
        const id=i*each+j,k=id*8
        const a=id*2.39996+.76*sin(.63*t+j*.64)+.571*t
        const wing=.024+.013*cos(id*17)
        const f=sin(t*29+id)*1.27
        const r=.79+.68*cos(id*4.72)+shake*1.86
        const x=q.x+sin(a)*r,z=q.z+cos(a)*r
        const y=q.y+.51*sin(a*3.26+i)+.36*cos(j*1.93+t*3.03)+shake*1.378
        for(const side of [-1,1]){
          const s=side<0?k:k+4
          const u=cos(a)*side*wing*cos(f),v=-sin(a)*side*wing*cos(f)
          const h=sin(f)*wing
          const dx=sin(a)*wing,dz=cos(a)*wing
          pos.setXYZ(s,x,y,z)
          pos.setXYZ(s+1,x+u+dx*.38,y+h,z+v+dz*.38)
          pos.setXYZ(s+2,x+u-dx*.47,y+h,z+v-dz*.47)
          pos.setXYZ(s+3,x-dx*.44,y,z-dz*.44)
        }
      }
    }
    if(t<until&&input.thrust>0)g.speed=min(12.1,g.speed+dt*5.8)
    pos.needsUpdate=true
    return close
  }
}

const toArch=point(98.7,1.64,32.25)
const lead=point(103.94,1.44,25.48)
function homeward(c){
  const {g}=c
  if(g.x>103.1&&g.z<30.7)return lead
  if(g.x>88.2&&g.z<30.5)return toArch
  if(g.z<35.76&&g.x>89&&g.x<105)return stream[2]
  if(g.x>75&&g.z>32.6)return stream[4]
  return c.sites.basket
}

export const aboveHerd=y=>point(clearing.x+2.6,y+3.32,clearing.z+2.75)

export function evening(c){
  const s=c.local
  const y=c.height(clearing.x,clearing.z)
  const above=aboveHerd(y)
  const flee=hatch(c)
  s.phase='clearing'
  c.spawn(above,stream[0])
  c.sun='golden'
  c.dayPhase=.18
  let light=1
  c.lock=true
  // Come off the animals' eyeline and settle behind Pip on the trail.
  // The animal simulation continues when control returns.
  let lastTrail
  const trail=c=>{
    const k=ease(c.elapsed/4.73)
    const eye=point(clearing.x+2.71-k*2.63,y+2.326-k*.496,clearing.z+7.817+k*1.64)
    const mark=point(clearing.x+.741-2.718*k,y+1.584+.234*k,clearing.z-.56+k*1.18)
    lastTrail={eye,target:mark,fov:38-1.3*k,directed:true,span:1.584,pan:.037,clearance:.53}
    return lastTrail
  }
  // Swing round behind the bird as the player takes the controls.
  // Interpolate range and sightline separately so the lens never passes
  // through the subject, even during an immediate dive towards the river.
  const pass=c=>{
    const {g}=c
    const k=ease(c.t/1.636)
    const last=fitShot(lastTrail??trail({elapsed:0}),c.camera.aspect)
    const {eye,target}=last
    const start=Math.atan2(eye.x-target.x,target.z-eye.z)
    const angle=start+k*Math.atan2(sin(g.chase-start),cos(g.chase-start))
    const lift=.26-g.pitch*.48+min(.38,g.y*.019)
    const radius=(.32+.022*Math.abs(g.speed))*max(1,.84/c.camera.aspect)
    const q=between(target,offset(g,-sin(g.chase)*.08,radius*.072+.08*g.pitch,cos(g.chase)*.08),k)
    const range=Math.hypot(eye.x-target.x,eye.z-target.z)
    const back=range+(radius*cos(lift)+.08-range)*k
    const h=eye.y-target.y
    const height=h+(radius*sin(lift)-radius*.072-.08*g.pitch-h)*k+1.151*sin(k*Math.PI)
    return {eye:offset(q,sin(angle)*back,height,-cos(angle)*back),target:q,fov:last.fov+(55-last.fov)*k,directed:true,fitted:true}
  }
  c.say([['Intertitle','Three nights later',trail,null,null,4.73]],()=>{
    c.lock=c.hidePip=s.clearing=false
    c.sun='sunset'
    c.dayPhase=0
    s.phase='bridge'
    c.shot=pass
    c.g.speed=2.57
    c.hint('Moths are rising under the bridge. Skim through them on the way home.')
  })
  s.evening=()=>{
    s.clearing=s.phase==='clearing'
    if(!s.clearing){
      if(c.shot===pass&&(c.t>=1.636||s.phase!=='bridge'))c.shot=null
      return
    }
    c.hidePip=true
    c.dayPhase=.18+.82*ease(c.elapsed/4.73)
    if(c.elapsed>1.12&&!s.pause){c.sound('footfall');s.pause=true}
    if(c.elapsed>3.38&&!s.breathe){c.sound('wind');s.breathe=true}
  }
  s.bank=input=>{
    orient(c,input)
    if(s.bearing&&c.distance(s.bearing)<2.7)s.bearing=c.marker=null
  }
  s.river=(dt,input)=>{
    const d=c.distance(c.sites.basket)
    const q=homeward(c)
    const close=flee(dt,input)
    const level=ease((75-d)/62)
    light=max(light,min(1+2*level,light+dt*.441))
    c.sun=light<2?'sunset':'dusk'
    c.dayPhase=light-(light<2?1:2)
    if(d<29&&!s.doorstep){
      s.doorstep=true
      c.sound('footfall',s.post)
    }
    if(d<11.2)return true
    c.prompt(q===c.sites.basket?'Face the window':q===stream[4]?'Face the shore':'Face the arch','','Skip the flight')
    if(close)c.hint('Fly through the moths for a full wingbeat.')
    else if(d<32)c.hint('Someone is at the door. The two oil lamps mark the window.')
    else if(c.t>4.37)c.hint(c.g.z<32&&c.g.x>86?'Duck through any arch or climb over the bridge.':'Follow the river to the lamps by the pink tree.')
    return false
  }
  s.bearingHome=()=>listenFor(c,homeward(c),'rustle')
}
