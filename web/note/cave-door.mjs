import {cageZ,deck} from './cave-art.mjs'
import {beat,between,close,ease,frame,offset,point as p,track} from './river-camera.mjs'

const {PI,sin}=Math
const branch=p(0,1.55,cageZ)
const threshold=p(0,1.55,34.54)
const portrait={eye:p(-.16,1.606,34.79),target:p(0,1.56,35),fov:31}

// Look from inside at the hat, then back along the perch at the visitor.
export const remember=[
  portrait,
  track(p(.63,1.46,33.7),p(.92,1.8,33.86),p(1.55,1.71,34.35),40,p(1.61,1.86,34.45)),
  close(offset(branch,.012,.011,-.006),p(-.29,.05,-.09),p(-.14,.014,-.078),34),
  close(p(0,1.555,29.6),p(-.27,.1,.26),p(-.135,.032,.13),35),
]

// Keep Pip screen left and the prisoner screen right. The middle bar is
// between their beaks in the wide and just outside both singles.
export const doorway=frame(p(-.61,1.64,34.15),p(0,1.55,34.26),39)
export const listen=[
  close(offset(threshold,0,.009,-.01),p(-.19,.072,.162),p(-.14,.024,.071),32),
  close(p(0,1.554,34),p(-.235,.031,.11),p(-.158,.018,.064),34),
  track(p(-.57,1.6,34.23),p(-.75,1.72,34.03),p(0,1.56,34.3),40,p(0,1.55,34.25)),
  track(p(-.119,1.557,34.395),p(-.196,1.579,34.318),p(0,1.562,34.54),32,p(0,1.554,34.54)),
  track(p(-.43,1.605,34.28),p(-.61,1.64,34.15),p(0,1.551,34.08),37,p(0,1.55,34.26)),
]

function latch(c){
  // Cut on the first movement of the red tassel. Leave the open space
  // framed between his waiting hand and the bird.
  const u=ease(c.elapsed/1.42)
  if(c.elapsed<1.42)return frame(p(.54-.23*u,1.37+.19*u,33.48+.32*u),p(.38,1.509,34.4),37)
  const t=ease((c.elapsed-1.42)/2.91)
  return frame(p(1.27-.8*t,1.83-.19*t,32.27+.66*t),p(.45-.24*t,1.61,34.37),44)
}

function withdraw(c){
  const u=ease(c.elapsed/2.3)
  return frame(p(.42-.14*u,1.58+.036*u,33.7+.52*u),p(.219*(1-u),1.54+.03*u,34.46),38)
}

function firstFlight(c){
  const {royal}=c.local
  // A breath of hesitation, a spring over the perch, then lift into the
  // current. Travel backwards through the opening just ahead of him.
  const t=c.line?ease((c.elapsed-.55)/2.6):1
  return frame(offset(royal,.12+.29*t,.058-.041*t,-.17-.16*t),
    offset(royal,-.012-.054*t,.006,-.01-.04*t),34+9*t)
}

export const release=[
  latch,
  withdraw,
  track(p(.24,1.72,33.51),p(.64,1.55,33.57),p(1.06,1.84,34.24),39,p(1.65,1.72,34.43)),
  firstFlight,
]

export function atDoor(c){
  const s=c.local, i=c.line?.index, t=c.elapsed
  const opening=s.phase==='open'
  const approach=s.phase==='approach'&&c.line
  const reach=opening&&i===0
  const step=reach?ease(t/.81):opening&&i===1?1:opening&&i===2?1-ease(t/1.62):0
  const arm=reach?ease((t-.51)/.69):opening&&i===1?1-ease((t-.26)/1.46):0
  const walk=step>0&&step<1
  s.art.door.rotation.y=opening?2.14*(reach?ease((t-1.31)/1.04):1):0
  const man=p(1.64-.74*step,deck,34.44-.21*step)
  c.actor('Gardener',man,-PI/2+.21*step,arm?'reach':walk?'walk':'idle',arm||1)

  // Two little hops along the perch. The center bar is at z=34.435.
  const a=ease((s.quiet-.41)/.41), b=ease((s.quiet-1.32)/.49)
  const at=between(branch,threshold,(a+b)/2)
  at.y+=.066*sin(PI*a)+.054*sin(PI*b)
  if(c.t<s.startled)at.z+=.37
  let yaw=PI
  if(approach)yaw-=i===0?1.04*ease((t-.36)/.64):i===1?1.04:i===2?1.04*(1-beat(c)):0
  if(s.phase==='space'&&i===2)yaw-=.62*sin(PI*beat(c))
  if(s.phase==='space'&&i===4)yaw-=.97*sin(PI*beat(c))
  if(opening)yaw-=i<2?1.22:i===2?1.22*(1-beat(c)):0
  const flight=opening&&(i===3||!c.line)
  const u=flight?(c.line?ease((t-.93)/2.17):1):0
  s.royal=between(at,p(-.33,1.8,32.84),u)
  s.royal.y+=.135*sin(PI*ease(u/.52))-.065*sin(PI*ease((u-.44)/.56))
  if(flight)s.royal.y-=.008*sin(PI*ease((t-.51)/.41))
  const bird=c.bird('Royal',s.royal,yaw+.22*sin(PI*u),!flight||!!c.line&&t<.86,1.08)
  if(bird.rotation)bird.rotation.z=-.28*sin(PI*u)
}
