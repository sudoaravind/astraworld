import { cascadePools } from './story/sites.mjs'

const {sin,cos,hypot,min,max,exp} = Math
const unit = x => max(0,min(1,x))

// Updraft centres and outer radii, in metres. The visible seeds orbit
// inside the same cores. There is no steering force toward the centre.
export const columns = [[154,-12,9],[39,54,12],[-57,-20,10],[-176,96,14],[10,-55,10],[116,34,11]]
export function airAt(x,y,z,t) {
  let thermal=0, spray=0
  for(const [u,v,r] of columns){
    const d=((x-u)**2+(z-v)**2)/(r*r)
    if(d<1)thermal=max(thermal,3.8*(1-d)**2)
  }
  thermal*=unit((y-4.8)/3)*unit((65-y)/14)
  for(const p of cascadePools){
    spray=max(spray,unit(1-hypot(x-p.x,z-p.z,(y-p.y)*.65)/6))
  }
  // The upper canopy catches the monsoon. Duck below it for shelter.
  const wind=unit((y-17)/12)*(.92+.48*sin(t*1.8+z*.08)+.22*cos(x*.22-t*3))
  return {thermal,spray,wind,x:wind+spray*sin(t*4+z)*1.6,z:-.55*wind+spray*cos(t*3+x),
    up:spray*(.45+2.7*sin(t*4+x*.9)+1.1*cos(t*7+z))}
}

export function fly(g,input,clearance,dt) {
  const {thrust=0,lift=0,boost,fold,turn=0}=input
  const approach=(a,b,k)=>b+(a-b)*exp(-dt*k)
  const v=g.speed
  const air=airAt(g.x,g.y,g.z,g.ticks/60)
  const brake=thrust<0||!!input.hover
  g.creep=!!brake && !!input.creep
  // Give a tap a complete power stroke even between rendering frames.
  if(boost && !brake && !fold && g.reserve>.05)g.stroke=.19
  else g.stroke=brake || fold ? 0 : max(0,g.stroke-dt)
  const beating=g.stroke>0 && g.reserve>0
  const forward=thrust>0 || beating
  const moving=unit((v-1)/3)
  const tuck=fold && !brake && (forward || v>1 || g.fold>.5)
  // One short sweep in and a slightly longer opening stroke. Reverse
  // from the current extension if the player releases early.
  g.fold=unit(g.fold+dt*(tuck ? 6 : -4.8))
  const spread=1-g.fold
  const dive=unit(-lift)*moving*unit(clearance/.65)
  const pull=unit(lift)*spread
  const extra=unit((v-5.6)/6)
  const updraft=air.thermal*moving*spread*(1-unit(-lift))
  g.soaring=!brake && !beating && (updraft>.2 || v>6.1 || (!forward && moving>.5))
  g.reserve=unit(g.reserve+dt*(beating ? -.42 : boost ? 0 : g.soaring ? .42 : .23))
  const cruise=5.6+(beating ? 4.5*unit(g.reserve*6) : 0)
  const sink=g.fold*(1.6+moving)+(forward ? 0 : .45*moving*spread)
  const vertical=g.creep ? .85*lift : 3.1*(pull-unit(-lift))+pull*extra*5.6-dive*5.3+updraft+air.up*moving-sink
  g.climb=approach(g.climb,vertical,brake || lift*g.climb<0 ? 14 : 9)

  // A flare arrests forward motion first. Leave a pause at zero for
  // touchdown before a sustained brake starts backing up.
  g.braking=brake ? g.braking+dt : 0
  g.flare=brake && v>1.3
  if(brake)g.speed=approach(v,input.hover ? 0 : g.creep ? .87 : g.braking>.42 ? -1.15 : 0,14)
  else {
    // Circle on spread wings without holding thrust. Outside the lift
    // column a released bird glides down and settles back to hover.
    const riding=updraft>.45 && v>3.6
    const target=forward ? cruise : riding ? 4.6 : 0
    const drag=v<target ? (beating?7:4.7)*spread : v>4 ? .32+.37*Math.abs(turn) : 2.6
    let speed=approach(v,target,drag)
    if(tuck && forward && speed<1.1)speed=approach(speed,1.1,7)
    // v² changes by 2gΔh. Only count actual available height and the
    // part of the climb above powered flight and environmental lift.
    const drop=min(max(0,clearance),max(0,-g.climb)*dt)*dive
    const rise=max(0,g.climb-3.1-updraft-air.up*moving)*dt*pull
    if(speed>0)speed=min(15,Math.sqrt(max(0,speed*speed+16*(drop-rise))))
    g.speed=speed
  }
  if(Math.abs(g.speed)<.015)g.speed=0
  if(Math.abs(g.climb)<.01 && !lift)g.climb=0
  g.air=air
  const exposure=moving*(1-.6*g.fold)
  const limit=g.creep ? 1.05 : (2.65-.092*Math.abs(v))*(1-.72*g.fold)
  return {dx:air.x*exposure+(input.wind?.x??0),dz:air.z*exposure+(input.wind?.z??0),limit}
}
