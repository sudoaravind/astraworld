import {aim} from '../story/flight.mjs'
import {beat,frame} from './river-camera.mjs'
import {bearing,between,ease,offset,pairShot,seat,shot} from './freedom-flight.mjs'

const {sin,cos,PI}=Math

// Move with the pair from the white water to the open palm. Pip is the
// nearer bird. Nobody lands on it. The hand is gone before she turns away.
export const sun=c=>{
  const k=beat(c), mark=between(c.g,c.local.friend,.42)
  return frame(offset(mark,-.49-.27*k,.12+.035*k,-.53+.06*k),mark,36)
}
export const hand=c=>{
  const {bank}=c.local
  const k=ease((c.elapsed-.91)/1.9)
  const mark=offset(bank,.31-.28*k,1.35+.12*k,-.35+.27*k)
  return frame(offset(mark,-1.07+.54*k,.165-.082*k,-.89+.16*k),mark,39)
}
export const openSky=c=>{
  const k=beat(c)
  const mark=between(c.g,c.local.friend,.46)
  return frame(offset(mark,-1.41*cos(k*1.85),.21+.07*k,1.4*sin(k*1.85)),mark,42)
}

export function release(c){
  const l=c.local, {bank}=l, p=c.sites.falls
  const i=c.line.index,t=beat(c)
  const k=i===0?t:i===1?1:1-t
  const bend=sin(PI*k)
  const pip=between(p,offset(bank,.41,1.3,-.45),k)
  const friend=between(offset(p,.23,.096,-.21),offset(bank,.58,1.47,-.56),k)
  const lift=i===2
  pip.x+=bend*(lift?1.14:-.51)
  pip.y+=(lift?.94:.28)*bend+.034*sin(c.time*4)
  pip.z+=(lift?.47:-.14)*bend
  friend.x+=bend*(lift?1.27:-.37)
  friend.y+=(lift?1.05:.33)*bend+.045*cos(4*c.time)
  friend.z+=(lift?.32:-.22)*bend
  const turn=lift?ease(c.elapsed/1.14):0
  c.g.heading=aim(p,bank)+(aim(p,l.spots.branch)-aim(p,bank))*turn-.67*bend
  c.g.bank=(lift?.58:-.33)*bend
  c.g.pitch=(lift?.34:-.12)*bend
  Object.assign(c.g,pip)
  l.friend=friend
  l.yaw=bearing(p,bank)+3.11*turn+.73*bend
  const bird=c.bird('Royal',friend,l.yaw,false,1.08)
  if(bird.rotation)bird.rotation.z=(lift?.44:-.34)*bend
  const offer=i===1?ease(c.elapsed/.61)*(1-ease((c.elapsed-.9)/1.15)):0
  c.actor('Gardener',bank,bearing(bank,p),i===1?'reach':'idle',offer)
}

// On the branch hold the space between Pip and the window. From the sill
// look the other way, over the river he stepped aside to let her see.
export function waiting(c){
  const {perch,spots:{window}}=c.local
  const flying=ease(c.distance(perch)/1.5)
  if(c.local.glide)return shot(offset(c.g,0,.026,0),.075,.031+.14*flying,.37+.28*flying,42)
  if(perch===window){
    const mark=offset(c.g,.026,.056,.046)
    return shot(mark,-.355,.057,-.164,41)
  }
  return pairShot(c,offset(c.g,.045,.039,-.038),-.16,.047,.485,41)
}

export function remember(c){
  const {perch,spots:{window}}=c.local
  const k=beat(c), view=waiting(c)
  const across=perch===window
  const start=across?offset(perch,-.185,.093,-.114):offset(perch,-.185,.086,.579)
  return frame(between(start,view.eye,k),between(offset(perch,0,.014,0),view.target,k),38+3*k)
}

export function otherSeat(l){
  return l.perch===l.spots.window?offset(l.perch,-.139,.017,.007):seat(l.perch)
}

// Listen first. Only after the answer does the other bird come down beside her.
export function duet(c,beat){
  const {incoming,perch,spots:{window,door}}=c.local
  const near=perch===window, other=otherSeat(c.local)
  const k=ease((beat-2.42)/1.54)
  const p=between(incoming,other,k)
  p.y+=sin(PI*k)*.074
  p.z+=sin(PI*k)*.051
  const look=aim(perch,door), turn=aim(perch,other)-look
  c.g.heading=look+Math.atan2(sin(turn),cos(turn))*ease((beat-2.78)/.89)
  c.local.friend=p
  c.bird('Royal',p,bearing(p,perch),k===1,1.08)
  if(c.local.titles)return
  if(beat<1.13)c.shot=near?shot(perch,-.161,.028,.125-.053*beat,37):
    shot(perch,-.21,.042,-.13-.062*beat,32)
  else if(beat<2.66)c.shot=near?shot(offset(door,0,1.45,0),-.88+.16*(beat-1.13),.023,-.52,38):
    shot(offset(door,0,1.45,0),-.49+.12*(beat-1.13),.051,.83,35)
  else{
    const focus=between(p,perch,.52)
    c.shot=near?pairShot(c,offset(focus,0,.02,0),.105-.085*k,.23-.14*k,.62-.31*k,40):
      pairShot(c,offset(focus,0,.021,0),.26-.17*k,.16-.109*k,-.68+.25*k,38)
  }
}

// Match the blue edge of the old broken feather with Pip's own wing.
// Give her a head start of one wingbeat, then let him fly level with her.
export function lastFlight(c,t){
  const {perch,spots:{window}}=c.local
  const u=ease((t-.082)/.918), v=ease((t-.124)/.876)
  const pip=offset(perch,.12*sin(PI*u)+2.9*u,.39*sin(u*PI)+5.7*u,10.4*u)
  const friend=offset(otherSeat(c.local),-.13*sin(PI*v)+2.83*v,.47*sin(v*PI)+5.76*v,10.38*v)
  c.perched=t<.045
  Object.assign(c.g,pip)
  c.local.friend=friend
  c.g.heading=1.58*(1-ease(t/.14))-.25*u
  c.g.bank=.38*sin(2*PI*u)
  c.g.pitch=.36*ease(t/.19)
  const bird=c.bird('Royal',friend,1.67*(1-ease(t/.18))-.16*v,t<.092,1.08)
  if(bird.rotation)bird.rotation.z=-.33*sin(2*PI*v)
  const mark=between(pip,friend,.5)
  mark.y+=.051+.045*sin(PI*u)
  const span=.43+.86*sin(PI*u)+.18*u
  if(perch===window){
    const clear=ease((t-.09)/.21)
    return shot(mark,-.095-.18*clear,.038-.34*span*ease(t/.36),-.19-(span-.19)*clear,56-15*clear)
  }
  return pairShot(c,mark,.056-.27*span*ease(t/.27),.061-.34*span*ease(t/.36),-span,41)
}
