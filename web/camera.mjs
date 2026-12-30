import { MathUtils, Vector3 } from './vendor/three.js'
import { clearFoliage } from './camera-foliage.mjs'

const { sin, cos, atan2, hypot, min, max, exp } = Math
const { clamp, smoothstep, lerp } = MathUtils
const angle = a => atan2(sin(a),cos(a))
const offsets=[0,.68,-.68,1.36,-1.36,2.15,-2.15]
const speakers = {
  nest:'Mullai', dev:'Dev', steps:'Dev', ravi:'Ravi', ferry:'Tara',
  launch:'Tara', gate:'Mullai', berm:'Mullai', sapling:'Mullai',
}
const closeAngles={sapling:[1.12,.65],dev:[.82,-.25],berm:[.52,.06]}

// Sweep the whole line, including the eye. A perch can be just 3 cm
// above its support, so taper the probe at that end of the line.
function clearance(world,from,to,padding=0) {
  const dx=to.x-from.x, dy=to.y-from.y, dz=to.z-from.z
  const length=hypot(dx,dy,dz)
  const radius=clamp(length*.026,.045,.11)+padding
  const steps=Math.ceil(length/((radius-padding)*1.6))
  for(let i=1;i<=steps;i++){
    const t=i/steps, x=from.x+t*dx, y=from.y+t*dy, z=from.z+t*dz
    const r=min(radius,.022+length*t*.24+padding*t)
    if(y<world.height(x,z)+min(.04,r) || world.blocked(x,y,z,r))return (i-1)/steps
  }
  return 1
}

// Work in a bird-centred frame. Damping world positions would put the
// camera metres behind Pip on a fast glide and cut through tight turns.
export function makeFlightCamera(camera,world,scene) {
  const eye=camera.position
  const subject=new Vector3(), delta=new Vector3(), candidate=new Vector3()
  const back=new Vector3(), side=new Vector3(), up=new Vector3()
  const foliage=clearFoliage(scene,subject)
  let lastGame, lastGoal, yaw, pitch, radius, pan, lift, weight=0, basePitch, shoulder=0

  function axes(a,b) {
    back.set(sin(a)*cos(b),sin(b),-cos(a)*cos(b))
    side.set(cos(a),0,sin(a))
    up.crossVectors(side,back)
  }

  function takeOver(orbit) {
    // Start dragging from the shot on screen, even mid-circle.
    if(weight && lastGame){
      orbit.yaw=angle(yaw-lastGame.chase)
      orbit.pitch=pitch-basePitch
    }
    orbit.manual=true
  }

  function update(p,target,f,goal,orbit) {
    foliage.value=0
    if(f.aerial)return
    if(f.cinematic){ lastGame=null; return }
    if(f.editing){
      // The palette uses a fixed off-centre portrait of the bird.
      for(let i=0;i<6;i++){
        const {x,y,z}=eye
        if(y>world.height(x,z)+.04 && !world.blocked(x,y,z,.045))break
        eye.lerp(p,.22)
      }
      eye.y=max(eye.y,world.height(eye.x,eye.z)+.04)
      return
    }
    const reset=lastGame!==f.game
    lastGame=f.game
    const dt=f.dt
    if(reset){weight=shoulder=0}
    if(lastGoal!==goal){lastGoal=goal; shoulder=0}
    const baseYaw=atan2(eye.x-p.x,p.z-eye.z)
    const baseRadius=eye.distanceTo(p)
    basePitch=Math.asin((eye.y-p.y)/baseRadius)
    axes(baseYaw,basePitch)
    delta.subVectors(target,eye)
    const baseLift=delta.dot(up)/-delta.dot(back)
    let a=baseYaw, b=basePitch, d=baseRadius, x=0, y=baseLift
    const active=goal && !orbit.manual && !f.waypoint && goal.action!=='fly'
    const site=active && f.sites[goal.site]
    const range=site && hypot(p.x-site.x,p.z-site.z)
    const influence=site ? 1-smoothstep(max(range-goal.range,Math.abs(p.y-site.y)-goal.vertical),0,5) : 0
    if(influence){
      subject.copy(site)
      const circle=goal.action==='circle'
      const actor=(goal.action==='call' || goal.site==='steps') && f.actors[speakers[goal.site]]
      const head=actor?.visible && actor.getObjectByName('Head')
      if(head && actor.position.distanceToSquared(site)<100){
        // Follow the animated pose, including Dev kneeling on the steps.
        head.getWorldPosition(subject)
        subject.y+=.06
      }else if(circle){
        // The flight marker is in the air above the occupied roof.
        subject.y-=.8
      }
      foliage.value=influence*(actor ? .63 : .29)
      delta.subVectors(subject,p)
      const flat=hypot(delta.x,delta.z)
      const aspect=camera.aspect
      const bearing=flat>.055 ? atan2(-delta.x,delta.z) : yaw ?? baseYaw
      const offset=circle ? .13 : actor ? .51 : .74
      let heading=bearing+offset*min(1.18,aspect)*smoothstep(flat,0,.35)
      let elevation=atan2(-delta.y,flat)+(circle ? .6 : actor ? .08 : .32)
      elevation=clamp(elevation,.12,1.32)
      // Look through the open side of the fork, past the bell post, or
      // across the bank in the direction of Mullai's pointing hand.
      const shot=actor && closeAngles[goal.site]
      const close=shot ? 1-smoothstep(flat,1.3,2.5) : 0
      if(close){
        heading+=angle(shot[0]-heading)*close
        elevation=lerp(elevation,shot[1],close)
      }
      const portrait=lerp(max(1,.8/aspect),1,goal.site==='sapling'?close:0)
      const distance=(circle ? 3.5 : actor ? .69 : .36)*portrait
      let fallback=false
      // Both sight lines must be open. Keep a clear shoulder while passing
      // an obstacle instead of swapping sides whenever a twig crosses one.
      for(let i=-1;i<offsets.length;i++){
        if(i===shoulder)continue
        const n=i<0 ? shoulder : i
        const h=heading+offsets[n]
        axes(h,elevation)
        const across=delta.dot(side), vertical=delta.dot(up), depth=-delta.dot(back)
        // Fit both subjects in the central part of a 52° view. Aim halfway
        // between their *directions*, not the midpoint of their positions.
        const r=max(distance,Math.abs(across)/(.55*aspect)-depth,Math.abs(vertical)/.54-depth)
        if(r>max(7,distance))continue
        candidate.copy(p).addScaledVector(back,r)
        if(clearance(world,p,candidate)<1)continue
        const visible=clearance(world,subject,candidate)===1
        if(!visible && fallback)continue
        fallback=true
        a=h; b=elevation; d=r
        const span=r+depth+hypot(across,vertical,r+depth)
        x=across/span; y=vertical/span
        if(visible){shoulder=n; break}
      }
    }else shoulder=0

    if(influence || weight){
      const k=reset ? 1 : 1-exp(-dt*9)
      weight=lerp(weight,influence,k)
      if(weight<.001 && !influence)weight=0
      const turn=reset ? 1 : 1-exp(-dt*12)
      const previous=reset ? baseYaw : yaw
      const desired=angle(a-previous)*influence + angle(baseYaw-previous)*(1-influence)
      yaw=orbit.manual ? baseYaw : previous+desired*turn
      pitch=orbit.manual ? basePitch : lerp(reset?basePitch:pitch,lerp(basePitch,b,influence),k)
      radius=lerp(reset?baseRadius:radius,lerp(baseRadius,d,influence),k)
      pan=lerp(reset?0:pan,x*influence,k)
      lift=lerp(reset?baseLift:lift,lerp(baseLift,y,influence),k)
      axes(yaw,pitch)
      eye.copy(p).addScaledVector(back,radius)
    }else{
      yaw=baseYaw; pitch=basePitch; radius=baseRadius; pan=0; lift=baseLift
    }
    // Even when both endpoints are valid the path between two shots can
    // cross a wall. Keep the intermediate camera on Pip's side of it.
    const clear=clearance(world,p,eye)
    if(clear<1){
      // At a wall the first probe can already touch stone. Try the space
      // overhead before collapsing the camera onto the bird.
      if(clear*radius<.12){
        candidate.copy(p).addScaledVector(back,.048)
        candidate.y+=min(radius,.28)
        if(clearance(world,p,candidate)===1)eye.copy(candidate)
        else eye.lerp(p,1-max(clear,.04/radius))
      }else eye.lerp(p,1-clear)
    }
    eye.y=max(eye.y,world.height(eye.x,eye.z)+.04)
    if(weight || clear<1){
      const size=eye.distanceTo(p)
      target.copy(p).addScaledVector(side,pan*size).addScaledVector(up,lift*size)
    }
  }
  // Authored shots bypass chase positioning but can still clear leaves
  // between the lens and a close subject in the garden.
  function focus(target,width=0) {
    subject.copy(target)
    foliage.value=width
  }
  return {update,takeOver,focus,clear:(p,q,pad)=>clearance(world,p,q,pad)}
}
