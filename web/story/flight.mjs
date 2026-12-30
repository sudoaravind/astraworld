import { lotusCourt } from '../gardens/plan.mjs'
import { rescueOrbit, skimRun } from './journey.mjs'

// The same distance and altitude tests apply to manual flight and glides.
// Gliding is optional. It steers Pip along an arc, and releases on input.
export const distance = (p,q) => Math.hypot(p.x-q.x,p.z-q.z,p.y-q.y)
const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x))
const blend = x => x*x*(3-2*x)
const angle = a => Math.atan2(Math.sin(a),Math.cos(a))

export function aim(p,q) { return Math.atan2(p.x-q.x,q.z-p.z) }
export function rest(g,p) {
  g.x=p.x;g.y=p.y;g.z=p.z
  g.speed=g.climb=g.yawSpeed=g.bank=g.pitch=0
  g.chase=g.heading
}
function easeTurn(g,heading,dt,lookAt) {
  const d=angle(heading-g.heading)
  g.heading+=clamp(d*(1-Math.exp(-8*dt)),-3.1*dt,3.1*dt)
  g.chase+=angle((lookAt??g.heading)-g.chase)*(1-Math.exp(-5*dt))
  g.bank+=(clamp(d,-.46,.46)-g.bank)*(1-Math.exp(-6*dt))
}

export function glidePath(start, end, world, landing=false, face, maxLift=25) {
  const dx=end.x-start.x,dz=end.z-start.z,dy=end.y-start.y
  const span=Math.hypot(dx,dz)
  const n=Math.max(5,Math.ceil(span/.55))
  const from={x:start.x,y:start.y,z:start.z}
  const path = []
  const summit = Math.min(maxLift,span*.24)
  const lift = landing ? Math.min(.42,span*.18) : summit
  // A surface collision query cannot see the hollow interior of the tower.
  // Bow long glides around its 27 m square base, away from the nearest face.
  const ux=dx/(span||1), uz=dz/(span||1)
  const tx=lotusCourt.x-from.x, tz=lotusCourt.z+17.5-from.z
  const along=tx*ux+tz*uz, across=tx*uz-tz*ux
  const reach=Math.min(52,along,span-along)
  const detour=!landing && reach>25 && Math.abs(across)<22
    ? (across>0?-1:1)*(22-Math.abs(across)) : 0
  // Trace a high route with gentler descents over the palace eaves.
  for(let i=0;i<=n;i++) {
    const t=i/n
    const bend=detour && detour*blend(clamp(1-Math.abs(span*t-along)/reach,0,1))
    const x=from.x+dx*t+uz*bend, z=from.z+dz*t-ux*bend
    const rim=Math.min(1,Math.min(i,n-i)/4)
    let y=from.y+dy*t+4*t*(1-t)*lift
    if(i>0 && i<n) {
      y=Math.max(y,world.height(x,z)+.035+rim*(landing?.04:.6))
      if(!landing) {
        while(y<64 && world.blocked(x,y,z,.32)) y+=.4
      }
    }
    path.push({x,y,z})
  }
  for(let i=1;i<n;i++){
    path[i].y=Math.max(path[i].y,path[i-1].y-.47)
    path[n-i].y=Math.max(path[n-i].y,path[n-i+1].y-.47)
  }
  const lengths=[0]
  for(let i=1;i<=n;i++)lengths.push(lengths[i-1]+distance(path[i-1],path[i]))
  const length=lengths[n]
  let index=0,t=0
  const duration=landing ? clamp(.3+length/8,.32,1.12) : 1+Math.min(3,length*.072)+length/16
  const course=span>.1 ? aim(from,end) : start.heading
  return (g,dt)=>{
    t=Math.min(1,t+dt/duration)
    // Short ease-in/out with a steady cruise between the two shoulders.
    const r=Math.min(.4,.75/duration)
    const u=t<r ? t*t/(2*r) : t>1-r ? 1-r-(1-t)**2/(2*r) : t-r/2
    const s=length*(landing ? blend(t) : u/(1-r))
    while(index<n-1 && lengths[index+1]<s)index++
    const a=path[index],b=path[index+1]
    const v=clamp((s-lengths[index])/(lengths[index+1]-lengths[index]||1),0,1)
    const x=a.x+(b.x-a.x)*v, y=a.y+(b.y-a.y)*v, z=a.z+(b.z-a.z)*v
    const speed=Math.hypot(x-g.x,z-g.z)/dt
    g.climb=clamp((y-g.y)/dt,-4,4)
    g.pitch+=(clamp(Math.atan2(g.climb,speed+3),-.48,.48)-g.pitch)*(1-Math.exp(-6*dt))
    const turnIn=blend(clamp(1-(1-t)*duration/Math.min(1.6,duration),0,1))
    const heading=detour?aim(a,b):course
    easeTurn(g,heading+(face===undefined?0:angle(face-heading)*turnIn),dt)
    Object.assign(g,{x,y,z,speed,yawSpeed:0})
    if(t===1)rest(g,end)
    return t===1
  }
}

// Frame the destination from its map marker even when arriving from behind.
const visitHeading={
  market:0, temple:0, palace:0, lotus:Math.atan2(55,99),
  falls:Math.atan2(-14,15), banyan:Math.atan2(-43,81),
}

function lakeGuide(g,target,world) {
  const dx=g.x-target.x,dz=g.z-target.z,span=Math.hypot(dx,dz)
  const ux=span?dx/span:Math.sin(g.heading),uz=span?dz/span:-Math.cos(g.heading)
  const point=d=>({x:target.x+ux*d,y:.9,z:target.z+uz*d})
  // From the reeds, use the same obstacle checks as any glide but skip
  // the climb. A late start continues through the marker for a full run.
  const low=(from,to)=>glidePath(from,to,world,false,undefined,0)
  if(span<=38 && g.y<skimRun.height){
    return low(g,point(Math.min(0,span-skimRun.length-.5)))
  }
  // Arrivals from inland or overhead need space to level out first.
  const entry=point(skimRun.radius-3)
  const approach=glidePath(g,entry,world,false,aim(entry,target),span<=38?0:25)
  const run=low(entry,point(0))
  let ready=false
  return (game,dt)=>{
    if(ready)return run(game,dt)
    ready=approach(game,dt)
    return false
  }
}

export function guidedFlight(g,target,world,action,site) {
  if(action==='fly' && site==='lake')return lakeGuide(g,target,world)
  const circle=action==='circle'
  const {radius,rise}=rescueOrbit
  let theta=Math.atan2(g.x-target.x,g.z-target.z)
  const orbit=()=>({x:target.x+Math.sin(theta)*radius,z:target.z+Math.cos(theta)*radius,y:target.y+rise})
  let end
  if(circle)end=orbit()
  // Keep the story perch on the finial. Sightseers see the whole hall
  // from above the landing on the river side of the palace.
  else if(action==='visit' && site==='palace')end={x:target.x,y:10,z:target.z-38}
  else if(action==='visit' && site==='falls')end={x:target.x-6,y:7,z:target.z-6}
  else if(action==='visit' && site==='lake')end={...target,y:1.45}
  else if(site==='dev')end={x:target.x+2.3,y:target.y+.3,z:target.z+.25}
  else if(site==='nest')end={x:target.x+.27,y:target.y+.17,z:target.z+.025}
  else if(site==='twig'||site==='grass')end={x:target.x+.075,y:target.y+.17,z:target.z+.29}
  else if(site==='sapling')end={x:target.x+.13,y:target.y+.21,z:target.z-.41}
  else if(site==='basket')end={x:target.x,y:target.y+.11,z:target.z+.59}
  else if(action==='land'||action==='call'){
    const near=Math.min(1.55,Math.hypot(g.x-target.x,g.z-target.z)*.6)
    end={x:target.x+Math.sin(theta)*near,z:target.z+Math.cos(theta)*near,y:target.y+(action==='land'?1.12:.84)}
  }else end={...target}
  end.y=Math.max(end.y,world.height(end.x,end.z)+.2)
  while(end.y<66 && world.blocked(end.x,end.y,end.z,.088))end.y+=.175
  const face=(action==='land'||action==='call'||site==='basket') && (end.x!==target.x||end.z!==target.z)
    ? aim(end,target) : action==='visit' ? visitHeading[site] : undefined
  let approach=glidePath(g,end,world,false,face)
  return (game,dt)=>{
    if(approach){
      if(!approach(game,dt))return false
      approach=null
      if(!circle)return true
    }
    theta+=dt*1.12
    const p=orbit()
    game.x=p.x;game.z=p.z;game.y=p.y
    game.speed=radius*1.12
    // Bank along the tangent while keeping the people inside the turn in view.
    easeTurn(game,-theta-Math.PI/2,dt,-theta-Math.PI-.2)
    return false
  }
}

export function perchBelow(game,world,water) {
  const {x,y,z}=game
  const ground=world.height(x,z)
  // Find the top of a branch, tile or bridge even over open water.
  for(let h=y;h>Math.max(ground,y-4);h-=.045){
    if(world.blocked(x,h,z,.035)){
      if(h<=water(x,z))return null
      return {x,z,y:h+.03}
    }
  }
  if(ground>water(x,z) && y-ground<4.1)return {x,z,y:ground+.03}
  return null
}

export function drift(g,world,sites,storm,dt,time) {
  const range=p=>Math.hypot(g.x-p.x,g.z-p.z)
  const spray=clamp(1-range(sites.falls)/21,0,1)*clamp((16-g.y)/4,0,1)
  const sheltered=g.y<3.1 && Math.min(range(sites.reeds),range(sites.lake))<38
  const gust=storm*(sheltered?.05:1)*clamp(Math.abs(g.speed)/3,0,1)
  if(!spray && !gust)return
  const cross=range(sites.palace)<38 ? 2.35 : 1
  const x=g.x+dt*(gust*cross*(.65+.85*Math.sin(time*1.84+g.z*.1))+spray*.5)
  const z=g.z-dt*gust*(.65+.34*Math.sin(time*2.2))
  const y=Math.min(72,Math.max(world.height(x,z)+.095,g.y+spray*dt*1.65))
  if(!world.blocked(x,y,z)) Object.assign(g,{x,y,z})
}
