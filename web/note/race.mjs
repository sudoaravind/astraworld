import * as T from '../vendor/three.js'
import {garland,petal} from './flower-ring.mjs'
import {swallowModel} from '../wildlife/swallow.mjs'

const {PI,sin,cos,atan2}=Math

// A tenth of a second between samples is enough to reconstruct a clean lap.
// Store centimetres so the high course costs under a kilobyte in a save.
export function paceBird(c,limit=10){
  const material=new T.MeshBasicMaterial({color:0xe0fff8,transparent:true,depthWrite:false,
    side:T.DoubleSide,toneMapped:false,forceSinglePass:true})
  const bird=swallowModel(material)
  bird.name='Flight · personal best'
  // A turquoise edge stays visible against the brightest strip of water.
  // Keep the streamers visible when Pip catches up and the birds overlap.
  const teal=material.clone()
  teal.color.setHex(0x00e7cb)
  const rim=bird.clone()
  rim.scale.setScalar(1.15)
  rim.traverse(m=>{m.material=teal;m.renderOrder=-1})
  const ribbon=teal.clone()
  const tails=new T.InstancedMesh(new T.SphereGeometry(1,6,4),ribbon,34)
  const pose=new T.Object3D()
  for(let i=0;i<tails.count;i++){
    const k=Math.floor(i/2)/(tails.count/2-1)
    pose.position.set((i%2?1:-1)*(.08+.105*k),-.028+.054*k,-.08-.94*k)
    pose.scale.set(.014-.012*k,.009-.008*k,.052-.027*k)
    pose.updateMatrix()
    tails.setMatrixAt(i,pose.matrix)
  }
  bird.add(rim,tails)
  bird.visible=false
  c.root.add(bird)
  const prior=new T.Vector3(),pos=new T.Vector3(),heading=new T.Vector3()
  let samples
  function reset(start){
    bird.visible=false
    samples=[]
    prior.copy(start)
    record(0,0,start)
  }
  function record(t,dt,g){
    if(!samples||t>limit)return
    const next=samples.length/30
    if(t+1e-7>=next){
      pos.copy(prior).lerp(g,dt?1-(t-next)/dt:0)
      samples.push(Math.round(pos.x*100),Math.round(pos.y*100),Math.round(pos.z*100))
    }
    prior.copy(g)
  }
  function draw(t,path){
    const i=Math.floor(t*10)*3
    bird.visible=false
    if(!Array.isArray(path)||i+5>=path.length)return
    pos.fromArray(path,i)
    heading.fromArray(path,i+3).sub(pos)
    bird.position.copy(pos).addScaledVector(heading,t*10-i/3).multiplyScalar(.01)
    const alpha=T.MathUtils.smoothstep(bird.position.distanceTo(c.g),.12,.65)
    bird.visible=true
    // Keep the near ends clear of the chase camera on an exact rematch.
    tails.scale.z=.32+.68*alpha
    ribbon.opacity=(.28+.54*alpha)*T.MathUtils.smoothstep(t,.12,.55)
    teal.opacity=.82*alpha
    material.opacity=.74*alpha
    bird.rotation.set(-atan2(heading.y,Math.hypot(heading.x,heading.z)),atan2(heading.x,heading.z),0,'YXZ')
    bird.children[0].rotation.z=-(bird.children[1].rotation.z=.24+.82*sin(35*t))
    for(let j=0;j<2;j++)rim.children[j].rotation.z=bird.children[j].rotation.z
  }
  return {reset,record,draw,finish(t){
    bird.visible=false
    return t<=limit?samples:undefined
  }}
}

export function practiceTarget(race){
  return race.flock.splits[race.gate]-(race.flock.splits[race.gate-1]??0)
}

export function raceClock(race){
  if(race.recovered){
    return 'Practice · Gate '+(race.gate+1)+' target '+practiceTarget(race).toFixed(2)+' s'
  }
  const pip='Pip '+race.seconds.toFixed(1)+' s'
  if(race.seconds>=race.flock.duration)return pip+'   Swallows finished'
  if(race.delta==null)return pip+'   Swallows '+race.flock.duration.toFixed(2)+' s'
  const gap=Math.abs(race.delta)
  const split=gap<.01?'Even':gap.toFixed(2)+' s '+(race.delta<0?'ahead':'behind')
  return pip+'   Gate '+race.gate+' · '+split
}

// Aim a little way into a bend. This changes the camera boom only. Heading,
// turn rate and altitude still come entirely from the pilot's inputs.
export function bankView(race,g,dt,manual){
  const gate=race.course.gates[race.gate]
  const {x,y,z}=gate.point
  const dx=x-g.x,dz=z-g.z,dist=Math.hypot(dx,dz)
  const delta=atan2(-dx,dz)-g.chase
  const turn=atan2(sin(delta),cos(delta))
  const {smoothstep,damp,clamp}=T.MathUtils
  const weight=manual?0:smoothstep(dist,.35,2.6)*(1-smoothstep(Math.abs(turn),1.32,2.14))
  const yaw=clamp(turn*.62,-.54,.54)*weight
  const pitch=clamp(.15+.74*atan2(y-g.y,dist),-.24,.53)*weight
  race.pan=damp(race.pan??0,yaw,7.5,dt)
  race.tilt=damp(race.tilt??0,pitch,7.5,dt)
}

export function raceCourse(c,start,bend,end,high){
  const p=new T.Vector3().copy(start),q=new T.Vector3().copy(bend),r=new T.Vector3().copy(end)
  const finish=r.clone().lerp(q,.19)
  // Telegraph the turn before Pip reaches the arch. The returning flock
  // takes an extra dogleg over the treetops on its second challenge.
  const track=high ? [
    p.clone().lerp(q,.30).setY(6.15),
    q.clone().add(new T.Vector3(10.5,3.4,4.6)),
    q.clone().add(new T.Vector3(3.3,2.25,2.08)),
    q.clone().add(new T.Vector3(-2.7,.55,-1.65)),finish,
  ] : [p.clone().lerp(q,.46),p.clone().lerp(q,.885),finish]
  const gates=track.map((point,i)=>{
    const prev=i?track[i-1]:p
    const normal=point.clone().sub(prev).setY(0).normalize()
    const last=i===track.length-1
    const radius=last?2.55:high?1.56:i?2.1:1.75
    const ring=garland(radius,last)
    ring.root.name=last?'Finish garland':'Garland '+(i+1)
    ring.root.position.copy(point)
    ring.root.rotation.y=atan2(normal.x,normal.z)
    c.root.add(ring.root)
    return {point,normal,radius,...ring}
  })
  const previous=new T.Vector3(),here=new T.Vector3()
  const above=new T.Vector3(),center=new T.Vector3()
  // Near the rim the gate centre can be far off-axis even on a clean
  // line. Test the projected crossing before asking for a late correction.
  const velocity=new T.Vector3(),intercept=new T.Vector3()
  function onTarget(index,lead=.23){
    const {normal,point,radius}=gates[index],g=c.g
    velocity.set(-sin(g.heading)*g.speed,g.climb,cos(g.heading)*g.speed)
    const across=normal.dot(velocity)
    if(Math.abs(across)<.01)return false
    intercept.copy(g).sub(point)
    const time=-normal.dot(intercept)/across
    return time>=0 && time<=lead && intercept.addScaledVector(velocity,time).length()<radius+.08
  }
  function marker(index,camera){
    const gate=gates[index]
    if(!gate || !camera || onTarget(index))return null
    const {point,radius}=gate
    center.copy(point).applyMatrix4(camera.matrixWorldInverse)
    if(center.z>-.05)return {side:center.x<0?-1:1,back:true}
    center.applyMatrix4(camera.projectionMatrix)
    if(Math.abs(center.x)>.91)return {side:Math.sign(center.x)}
    const x=50+50*center.x
    if(center.y>.72 || center.y<-.64)return {x,y:center.y>0?21:76,lift:Math.sign(center.y)}
    above.copy(point)
    above.y+=radius*1.14
    above.project(camera)
    // Let the loop fill the screen without a numbered label over Pip.
    if(above.y>.78 || above.y<-.68)return null
    return {x:50+50*above.x,y:50-50*above.y}
  }
  const trail=new T.InstancedMesh(petal(),new T.MeshBasicMaterial({color:0xffdf79,toneMapped:false,vertexColors:true,side:T.DoubleSide}),21)
  trail.frustumCulled=false
  c.root.add(trail)
  const pose=new T.Object3D()
  function reset(){
    previous.copy(start)
    for(const gate of gates)gate.passed=null
  }
  function retry(index){
    // On the inlet bend a straight line from the preceding checkpoint
    // clips the arch. Resume on the clear approach to this opening.
    const {point,normal}=gates[index]
    previous.copy(point).addScaledVector(normal,-4.6)
    c.spawn(previous,point)
  }
  function cross(index){
    const gate=gates[index]
    const {point,normal,radius}=gate
    here.copy(c.g)
    const d0=normal.dot(previous)-normal.dot(point),d1=normal.dot(here)-normal.dot(point)
    const hit=d0*d1<=0 && d1!==d0 && previous.lerp(here,d0/(d0-d1)).distanceTo(point)<=radius+.18
    previous.copy(here)
    if(hit)gate.passed=c.time
    return hit
  }
  function draw(index){
    const target=gates[index],next=gates[index+1]
    trail.visible=!!next
    if(next){
      // A moving strand of falling petals traces the turn beyond the ring.
      for(let i=0;i<trail.count;i++){
        const u=((i+c.time*6)%trail.count)/trail.count
        pose.position.copy(target.point).lerp(next.point,u)
        pose.position.y+=.21*sin(PI*u)+.08*sin(12*u+c.time*3)
        pose.rotation.set(c.time*2+i,4*u+i,c.time*3+i)
        pose.scale.set(.045,.09,.026).multiplyScalar(sin(PI*u)**.44)
        pose.updateMatrix()
        trail.setMatrixAt(i,pose.matrix)
      }
      trail.instanceMatrix.needsUpdate=true
    }
    for(const [i,gate] of gates.entries()){
      const t=gate.passed==null?0:(c.time-gate.passed)/.38
      // On the switchback, the third opening sits directly behind the
      // first. Show the next bend with falling petals until it becomes live.
      gate.root.visible=t<1 && i<=index+(high?0:1)
      if(!gate.root.visible)continue
      gate.fly(c.time,t)
      const material=gate.petals.material
      material.color.setScalar(i===index?1.1+.16*sin(c.time*6):t?1.8:.54)
    }
  }
  function hide(){
    trail.visible=false
    for(const g of gates)g.root.visible=false
  }
  return {reset,retry,cross,draw,gates,marker,hide,track,onTarget}
}
