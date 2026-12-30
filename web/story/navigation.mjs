import {rescueOrbit} from './journey.mjs'
import {aim, distance, glidePath, guidedFlight, rest} from './flight.mjs'

// Left and right describe Pip's steering, even when the player pans the camera.
export function flightCue(game,target,beat) {
  const range=Math.hypot(target.x-game.x,target.z-game.z)
  const height=target.y-game.y
  const delta=aim(game,target)-game.heading
  const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
  if(Math.abs(height)>beat.vertical && (range<=beat.range || Math.abs(turn)<.25 && Math.abs(height)>range*.25))
    return height>0?'Climb':'Dive'
  if(Math.abs(turn)>Math.PI*.83)return 'Turn around'
  if(Math.abs(turn)>.25)return turn<0?'Left':'Right'
  return 'Ahead'
}

export function navigation(game,sites,world,beat,assist,waypoint) {
  if(waypoint)return guidedFlight(game,sites[waypoint],world,'visit',waypoint)
  const target=sites[beat.site]
  if(!assist && beat.site==='lake'){
    const start=sites.reeds
    const heading=aim(start,target)
    if(distance(game,start)<1){
      game.heading=heading
      rest(game,game)
      return ()=>true
    }
    return glidePath(game,start,world,false,heading)
  }
  if(!assist && beat.action==='circle'){
    // Finish on the tangent. Forward and left now bank around the roof.
    const a=Math.atan2(game.x-target.x,game.z-target.z)
    const start={x:target.x+rescueOrbit.radius*Math.sin(a),z:target.z+rescueOrbit.radius*Math.cos(a),y:target.y+rescueOrbit.rise}
    const heading=-a-Math.PI/2
    const approach=glidePath(game,start,world,false,heading)
    return (g,dt)=>{
      if(!approach(g,dt))return false
      g.heading=g.chase=heading
      return true
    }
  }
  return guidedFlight(game,target,world,beat.action,beat.site)
}

// A full keyboard turn normally traces a circle smaller than the roof.
// Match the turn rate to the ring while the player banks toward its centre.
export function bankAroundRoof(g,target,controls) {
  if(controls.thrust<=0 || !controls.turn || Math.abs(g.y-target.y)>6)return controls
  const dx=g.x-target.x,dz=g.z-target.z,r=Math.hypot(dx,dz)
  if(r<2 || r>12)return controls
  const side=Math.sign(controls.turn)
  const heading=-Math.atan2(dx,dz)+side*(Math.PI/2+Math.atan((r-rescueOrbit.radius)/3))
  const delta=heading-g.heading
  const error=Math.atan2(Math.sin(delta),Math.cos(delta))
  if(Math.abs(error)>1.15)return controls
  const rate=side*Math.max(0,g.speed)/r+2*error
  return {...controls,turn:Math.min(1,Math.max(-1,rate/(2.1-.071*Math.abs(g.speed))))}
}
