import {aim} from '../story/flight.mjs'
import {between,blend,ease,offset} from './river-camera.mjs'

export {between,blend,ease,offset}
const {sin,cos,atan2,hypot,max}=Math
export const bearing=(from,to)=>atan2(to.x-from.x,to.z-from.z)
export const ground=(c,x,z)=>({x,y:c.height(x,z),z})
export const shot=(target,x,y,z,fov=42)=>({eye:offset(target,x,y,z),target,fov})
// Allow for both wingspans on portrait screens. Move along the same
// sightline so the branch stays between the birds and the Gardener.
export function pairShot(c,target,x,y,z,fov){
  const width=Math.max(1,.91/(c.camera?.aspect||1))
  return shot(target,x*width,y*width,z*width,fov)
}
export const seat=p=>offset(p,-.205,0,.02)

export function gardenSpots(c) {
  const {basket,twig,nest}=c.sites
  return {
    branch:offset(basket,-1.12,-.2,3.93),fork:offset(nest,.1,-1.3,-.05),
    window:offset(basket,.018,.027,.039),
    door:ground(c,basket.x+.56,basket.z+.75),
    mat:offset(basket,-5.7,-1.31,.95),straw:offset(twig,0,.74,0),
    down:offset(ground(c,twig.x-3.7,twig.z+6.7),0,.6,0),
    pool:offset(twig,2.6,.2-twig.y,9.2),
  }
}

// A relative turn stays meaningful even if Pip has circled the garden.
export function direction(c,target) {
  const delta=aim(c.g,target)-c.g.heading
  const angle=atan2(sin(delta),cos(delta))
  if(hypot(c.g.x-target.x,c.g.z-target.z)<4){
    if(target.y<c.g.y-1)return 'below'
    if(target.y>c.g.y+1)return 'above'
  }
  if(Math.abs(angle)>2.48)return 'behind you'
  if(Math.abs(angle)<.28)return 'ahead'
  return angle<0?'to your left':'to your right'
}

// Use Pip’s chase axis to avoid crossing her body at speed. The lead
// compensates for damping so the companion stays visible even in a dive.
export function follow(c,dt,resting,face) {
  const {g,time:t,local:l}=c
  const speed=Math.abs(g.speed), h=g.chase
  const dive=ease(speed/6), close=1-ease((c.callAge-.4)/2)
  const lead=g.speed*.111+.17+.24*dive+.094*sin(1.8*t)
  const side=.26+.08*dive+.042*cos(1.8*t)-close*.07
  const target=resting??offset(g,-cos(h)*side-sin(h)*lead,
    .055+.067*dive+.042*sin(t*3.7)+g.climb*.115,sin(h)*-side+cos(h)*lead)
  const p=l.friend??=target
  const next=between(p,target,1-Math.exp(-dt*(resting?11:9)))
  if(!resting){
    next.y=max(next.y,c.height(next.x,next.z)+.13)
    if(c.gardens.blocked?.(next.x,next.y,next.z,.05)){
      Object.assign(next,offset(g,0,.14,0))
    }
  }
  const landed=resting && hypot(next.x-target.x,next.y-target.y,next.z-target.z)<.014
  const heading=resting?face:close>.6&&speed<1?bearing(next,g):-h+.15*sin(t*1.8)
  const yaw=l.yaw??heading
  l.yaw=yaw+atan2(sin(heading-yaw),cos(heading-yaw))*(1-Math.exp(-9*dt))
  l.friend=landed?target:next
  c.bird('Royal',l.friend,l.yaw,!!landed,1.08)
}

export function callFriend(c) {
  c.local.echo=c.t+.47
  c.sound('call')
  c.callAge=0
}

export function reply(c) {
  if(c.t>=c.local.echo){
    c.local.echo=undefined
    c.sound('reply',c.local.friend)
  }
}
