import {onWater} from '../wildlife/wash.mjs'
import * as T from '../vendor/three.js'
import {paddleRoute} from '../wildlife/paddle.mjs'
import {spotBill} from '../wildlife/waterfowl.mjs'
import {listenFor} from './crosswind.mjs'

const {hypot,min,max,sin,cos,atan2,exp,abs,PI}=Math
const {smoothstep}=T.MathUtils
const chick={x:-157,y:.021,z:114}
const haven={x:-176.8,y:.023,z:114.6}
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const stream=x=>114.6+1.31*sin(.324*(x+162))
const swift=(x,z)=>(1-smoothstep(abs(z-stream(x)),1.09,3.36))*
  smoothstep(x,-176,-171.2)*(1-smoothstep(x,-161,-157.3))

// The first rush of brown leaves from the hills. They bend with the
// seam of faster water. The lilies either side stay almost still.
function driftwood(root){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([
    -.13,.007,0, -.032,.017,.043, 0,.034,0, -.027,.022,-.046,
    .075,.009,.033, .113,.034,.006, .065,.017,-.039,
  ],3))
  geo.setAttribute('color',new T.Float32BufferAttribute([
    1,.31,.018, .65,.11,.025, .83,.37,.026, 1,.56,.061,
    1,.45,.08, .69,.24,.07, .47,.037,.012,
  ],3))
  geo.setIndex([0,1,2,2,3,0,1,2,4,2,3,6,2,6,5,5,4,2])
  const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  const drift=new T.InstancedMesh(geo,paint,221)
  drift.name='Lake · windfall in the current'
  drift.frustumCulled=false
  const m=new T.Object3D()
  const bend=new T.CatmullRomCurve3([[-148,106],[-135,99],[-124,91],[-119,82],[-118.3,74],[-116,66]]
    .map(([x,z])=>new T.Vector3(x,0,z)))
  const pos=new T.Vector3()
  root.add(drift)
  return (g,t)=>{
    drift.visible=dist(g,chick)<73
    if(!drift.visible)return
    for(let i=0;i<drift.count;i++){
      const offset=1.84*sin(i*8.52)+.48*sin(i*.234)
      const u=(i*.863+t*(.086+.031*cos(offset))+.137*sin(i))%1
      let x=-187+u*46,z=stream(x)+offset+.29*sin(i+t*2)
      if(i>=128){
        bend.getPointAt(u,pos)
        x=pos.x+.59*offset
        z=pos.z+.4*cos(i*1.68)
      }
      const fade=smoothstep(u,0,.12)*(1-smoothstep(u,.86,1))
      m.scale.setScalar(fade*(.61+.37*cos(i*233)))
      m.position.set(x,.012+.006*cos(t*4.9+i),z)
      m.rotation.set(.17*sin(i+t*7),t*sin(i)+i,.08*sin(i+2*t))
      m.updateMatrix()
      drift.setMatrixAt(i,m.matrix)
    }
    drift.instanceMatrix.needsUpdate=true
  }
}

// A line of quiet water in Pip's wake lasts long enough to cross the
// stream. A wide bank around the outside of the leaves works too.
export function duckFamily(c,ripple){
  const {root:duck,paddle:parent}=spotBill(),{root:little,paddle:chickStroke}=spotBill(true)
  onWater(duck)
  onWater(little)
  c.root.add(duck,little)
  const p=little.position,q=duck.position
  const swim=paddleRoute(chick,c.gardens.lotusPads)
  const pads=(c.gardens.lotusPads??[]).filter(pad=>dist(pad,chick)<38)
  let course
  const mid=new T.Vector3()
  c.frameWith=new T.Vector3()
  p.copy(chick)
  q.copy(haven)
  const drift=driftwood(c.root)
  const rippleAt=[ripple(c.root),ripple(c.root)]
  const trail=Array.from({length:25},()=>({time:-40,show:ripple(c.root)}))
  let met=-12,following=false,home=!!c.flags.wildDuck,next=0,splash=0,last
  if(home)p.set(q.x-.57,.002,q.z+1.23)
  function release(){
    following=false
    course=null
    c.local.bearing=c.marker=null
    c.progress(null)
    last=null
    for(const wave of trail)wave.time=-40
  }
  function call(){
    if(home)return
    if(following){
      c.sound('duck',q)
      c.marker=q
      last=c.t
      return
    }
    following=true
    c.sound('cheep',p)
    c.toast('She’s following you.')
    last=c.t
  }
  function fly(dt){
    const {g,t}=c
    const gap=dist(p,g)
    const low=g.y<.87&&c.height(g.x,g.z)<=0
    const wake=low&&g.speed>1.24
    if(wake&&t>next){
      Object.assign(trail[splash++%trail.length],{time:t,x:g.x,z:g.z})
      next=t+.082
    }
    let recent=0
    for(const wave of trail){
      const age=t-wave.time
      if(age>2.16)continue
      recent=max(recent,(1-smoothstep(dist(p,wave),.39,1.6))*(1-smoothstep(age,1,2)))
    }
    const flow=swift(p.x,p.z)
    const push=4.22*flow*(1-.96*recent)
    const dx=g.x-p.x,dz=g.z-p.z
    const pace=min(4.81+1.69*recent,max(0,(gap-.305)*8.3))
    const v=pace/max(.001,gap)
    const {x,z}=swim(p,dt*(dx*v+push),dt*(dz*v+.316*push*cos((p.x+162)*.324)))
    if(c.height(x,z)<=0&&dist({x,z},chick)<36){
      if(hypot(x-p.x,z-p.z)>.61*dt)course=atan2(x-p.x,z-p.z)
      p.x=x
      p.z=z
    }
    if(gap>14 || g.y>7.1){
      release()
      c.toast('The duckling lost your trail. Call to her again.')
      return
    }
    if(dist(p,q)<1.83){
      met=t
      home=c.flags.wildDuck=true
      c.save()
      c.sound('duck',q)
      release()
      return
    }
    c.prompt('Face her mother','Break away')
    c.progress(1-min(1,dist(p,q)/dist(chick,haven)))
    if(last!=null&&t-last<2.9)c.marker=q
    else if(!c.local.bearing)c.marker=null
    if(gap>7.3)c.hint('Ease off. She’s falling behind.')
    else if(push>2.7)c.hint('The current is pushing her back. Skim low or go around the leaves.')
    else if(!wake)c.hint('Skim the surface. She can swim in the trail your wings leave.')
    else c.hint('Keep her in the calm water behind you until she reaches her mother.')
  }
  function update(dt){
    const {g,t}=c
    q.set(haven.x+1.31*sin(t*.57),.025,haven.z+1.03*cos(t*.57))
    if(home){
      // After the crossing she settles just outside the stern wake.
      // Ease towards the mother's track a fraction of a second behind.
      const a=1-exp(-3.18*dt),lag=t*.57-.37,side=.193+.054*sin(t*2.37)
      p.x+=a*(haven.x+(1.31+side)*sin(lag)-p.x)
      p.z+=a*(haven.z+(1.03+side)*cos(lag)-p.z)
      const gap=dist(p,q)
      if(gap<.386){
        const k=.386/(gap||1)
        p.x=q.x+(p.x-q.x)*k
        p.z=q.z+(p.z-q.z)*k
      }
    }else if(following)fly(dt)
    else if(dist(p,g)<14.3&&t>(last??-7)+6.1){
      c.sound('cheep',p)
      last=t
    }
    const filming=following||t-met<2.6
    const reunion=smoothstep(t-met,-.18,.83)*(1-smoothstep(t-met,1.7,2.71))
    const ease=1-exp(-5.27*dt)
    let jump=0
    if(filming){
      mid.copy(p).lerp(q,reunion*.62).sub(g).clampLength(0,1.62)
      mid.multiplyScalar(.514+.096*reunion)
      mid.y-=.112
    }else{
      mid.setScalar(0)
      jump=c.local.chorus.frame(mid)
    }
    c.frameWith.lerp(mid,filming?1-exp(-11*dt):ease)
    c.wakeShift=T.MathUtils.damp(c.wakeShift??0,+filming,7,dt)
    // Give the duckling room to go around a leaf, starting just before
    // Pip flies over its rim. Settle back alongside her on open water.
    const bend=filming&&pads.some(pad=>dist(g,pad)<pad.radius+1.46)
    const range=filming?.765+.75*min(.85,max(0,dist(p,g)-.84))+.61*reunion+(bend?.363:0):.139*jump
    c.wakeRange=(c.wakeRange??0)+(range-(c.wakeRange??0))*ease
    c.broadside=(c.broadside??0)+((filming?1.284+.11*reunion+(bend?.261:0):0)-(c.broadside??0))*ease
  }
  function draw(){
    const {g,t,time}=c
    drift(g,time)
    const turn=atan2(1.31*cos(t*.57),-1.03*sin(t*.57))
    const towardChick=atan2(p.x-q.x,p.z-q.z)
    const look=atan2(g.x-p.x,g.z-p.z)
    const angle=(from,to,u)=>from+atan2(sin(to-from),cos(to-from))*u
    parent(time,following?angle(turn,towardChick,.35):turn,c.callAge)
    const chase=angle(towardChick+PI,turn-.42,smoothstep(t-met,.36,1.36))
    chickStroke(time,home?chase:following?(course??look):angle(-1.86,look,.27),c.callAge)
    for(const [i,m] of [duck,little].entries()){
      const phase=(time*1.28+i*.48)%1
      rippleAt[i](m.position.x,m.position.z,(i?.15:.32)+phase*.38,1-phase)
    }
    for(const wave of trail){
      const age=t-wave.time
      if(age>1.37){
        if(wave.visible){wave.show(0,0,0,0);wave.visible=false}
        continue
      }
      wave.visible=true
      wave.show(wave.x,wave.z,.11+age*.53,(1-age/1.37)*.68)
    }
  }
  function action(key){
    if(!following)return false
    if(key==='main')listenFor(c,q,'duck')
    if(key==='alt')release()
    if(key==='call')call()
    return true
  }
  return {little,duck,get following(){return following},call,update,draw,action,release}
}
