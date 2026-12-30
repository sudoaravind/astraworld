import * as T from '../vendor/three.js'
import {aim} from '../story/flight.mjs'
import {forkTail,flySwallow} from '../wildlife/swallow.mjs'

const {sin,cos,atan2,PI,exp,min,max,hypot,abs}=Math
const {smoothstep}=T.MathUtils

// A call gets a bearing, never starts a flight. A single bank or a camera
// drag can break the look. The heading takes the shortest arc across north.
export function listenFor(c,target,voice,source){
  c.local.bearing=target
  c.local.until=c.t+2.34
  c.local.signal=voice?c.t+.38:0
  c.local.voice=voice
  c.local.source=source
}

export function orient(c,input){
  const {local:s,g}=c
  if(s.signal&&c.t>s.signal){
    if(s.bearing)c.sound(s.voice,s.bearing,s.source)
    s.signal=0
  }
  if(!s.bearing)return
  if(input.turn || c.t>s.until){
    c.marker=s.bearing=null
    return
  }
  const yaw=aim(g,s.bearing)-g.heading
  const arc=atan2(sin(yaw),cos(yaw))
  const step=max(-2.06,min(2.06,arc*4.43))
  g.heading+=step*c.dt
  if(c.perched)g.chase+=step*c.dt
  c.marker=abs(arc)>.71||c.distance(s.bearing)>22?s.bearing:null
}

// These are the fork-tails from the garden. Their flight line is in the
// same valley, so a player banking wide can see the whole flock turn.
export function homebound(c,points){
  const path=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)))
  const length=path.getLength()
  const birds=Array.from({length:3},forkTail)
  c.root.add(...birds)
  const centre=new T.Vector3(),tangent=new T.Vector3()
  let flown=1.3
  const track=path.getSpacedPoints(Math.ceil(length))
  let nearest=0
  function fly(dt){
    // Reading a line for longer must not move the drafting window.
    const {g}=c,t=c.t+c.excursion
    let best=Infinity
    for(let i=nearest;i<track.length;i++){
      const d=hypot(g.x-track[i].x,g.z-track[i].z)
      if(d<best){best=d;nearest=i}
    }
    const lead=nearest-flown
    const near=1-smoothstep(best,1,18)
    flown+=dt*min(13.7,max(3.4,6.21+lead*1.42+min(4,abs(g.speed)*.6)*near))
    for(const [i,m] of birds.entries()){
      const progress=flown-i*.421
      const u=min(1,max(0,progress/length))
      path.getPointAt(u,centre)
      path.getTangentAt(u,tangent)
      const bank=(i-1)*.51+.38*sin(3.1*t+i)+.25*cos(17*u+i)
      const a=max(0,progress-length)/5
      const side=bank+5.1*(1-cos(a)),ahead=5.1*sin(a)
      m.position.set(centre.x+side*tangent.z+ahead*tangent.x,
        centre.y+.13*sin(5*t+i)+.077*i+.64*sin(a),
        centre.z-side*tangent.x+ahead*tangent.z)
      m.rotation.set(-tangent.y*.68,atan2(tangent.x,tangent.z)+a,.47*sin(3*t+i)-min(1,a)*.52,'YXZ')
      m.scale.setScalar(smoothstep(m.position.distanceTo(c.camera.position),.11,.59))
      flySwallow(m,36*c.time+i,smoothstep(cos(c.time*3.2+i),-.81,.54))
    }
    return flown
  }
  // A player can join either wing of the formation and leave it at will.
  // Test the ribbon behind the actual lead bird, not a checkpoint radius.
  fly.slipstream=()=>{
    if(flown>=length+1||c.g.speed<1.12)return false
    const lead=birds[0].position
    const dx=lead.x-c.g.x,dz=lead.z-c.g.z
    const x=-sin(c.g.heading),z=cos(c.g.heading)
    const ahead=x*dx+z*dz
    return ahead>-.54&&ahead<6.23&&abs(x*dz-z*dx)<1.93&&abs(lead.y-c.g.y)<1.73
  }
  fly.bearing=()=>path.getPointAt(min(1,(nearest+12)/track.length))
  fly.hide=()=>{for(const bird of birds)bird.visible=false}
  return fly
}

// A burst timed behind another bird carries into the next bank. The
// player still has the full pitch, yaw and flare of a solo flight.
export function draft(c,dt,input){
  const {local:s,g}=c
  const inLine=s.flock?.slipstream()
  const stroke=input.boost&&!s.stroke
  s.stroke=input.boost
  if(inLine&&!s.drafting&&c.t>(s.rustle??0)){
    c.sound('rustle')
    s.rustle=c.t+1.61
  }
  s.drafting=inLine
  if(inLine){
    g.reserve=min(1,g.reserve+dt*.62)
    if(stroke&&c.t>(s.nextLift??0)){
      s.carry=c.t+.97
      s.nextLift=c.t+1.81
      c.sound('wind')
      c.flags.firstDraft=true
    }
  }
  if(c.t<s.carry&&input.thrust>=0&&!c.perched){
    g.speed=min(g.speed+dt*7.27,14.07)
    g.reserve=min(1,g.reserve+dt*.22)
  }
}
