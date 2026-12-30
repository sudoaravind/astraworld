import {aim} from '../story/flight.mjs'
import {listenFor,orient} from './crosswind.mjs'
import {driftwood,snagTime,ferryLog,floodStart} from './river-drift.mjs'
import {ease} from './river-camera.mjs'

const {min,abs,sin,cos,atan2,hypot}=Math
const quay={x:19,y:.5,z:59.813}

// Pip is still on the jasmine at the end of the confession. The player
// can leave, come straight back, or follow a surge all the way to the
// ferry. It is the same tree, rope and two passages seen from the skiff.
export function freshet(c){
  const s=c.local
  if(s.log)return
  s.log=driftwood(c)
  s.log.update(c.time,0)
  s.hiss=c.t
  c.sound('rain',floodStart)
}

export function leave(c,launch){
  const s=c.local,g=c.g
  s.phase='away'
  c.shot=null
  c.prompt('')
  c.hint('')
  if(!s.run){
    s.run=c.t
    c.sound('water',floodStart)
  }
  if(launch){
    s.turn=c.t
    s.faceOut=g.heading
    const a=aim(g,floodStart)-g.heading
    s.angle=atan2(sin(a),cos(a))
  }
}

export function bearAway(c,dt,input){
  const {local:s,g}=c
  if(s.turn){
    const u=(c.t-s.turn)/.696
    if(input.turn)s.turn=0
    else {
      g.chase=g.heading=s.faceOut+ease(u)*s.angle
      if(u<1){
        g.bank=.39*sin(s.angle)*sin(u*Math.PI)
        c.coasting=true
        return
      }
      s.turn=0
      c.sound('wing')
      c.perched=false
      g.climb=1.38
      g.speed=3.72
    }
    c.coasting=false
  }
  orient(c,input)
  if(!s.run||s.homeward)return
  // A skim over the white water is a chance to pull up hard for the
  // return. Drift past it and the player can still climb back normally.
  const q=s.log.at
  const d=hypot(q.x-g.x,q.z-g.z)
  if(d<5.91&&g.y<1.24&&g.speed>2.4){
    g.reserve=min(1,g.reserve+dt*1.316)
    if(!s.skim){
      s.skim=true
      c.sound('water',q)
    }
  }
}

export function riverSound(c){
  const s=c.local
  if(!s.log)return
  const run=s.run?c.t-s.run:0
  s.log.update(c.time,s.chosen?run+2.16*(c.time-s.chosen):run)
  c.storm=s.chosen?s.weather+(.539-s.weather)*ease((c.time-s.chosen)/7.66):
    .164+.375*ease(run/8.265)
  if(!s.spill&&run>=snagTime){
    s.spill=true
    c.sound('water',ferryLog)
    c.sound('bell',quay)
  }
  if(s.phase==='space'&&!s.run&&c.t-s.hiss>2.682&&!s.echo){
    s.echo=true
    c.sound('water',floodStart)
  }
}

export function turnBack(c){
  const {local:s,g}=c
  const q=s.log.at
  const t=c.t-s.run
  if(s.turn)return
  if(!s.out&&c.t-s.run<1.12){
    c.hint('Follow the sound of the water.')
    return
  }
  const near=c.distance(s.rest)<2.46
  if(!s.homeward&&c.distance(s.twig)>12.47)s.out=true
  if(s.out&&!s.homeward&&c.distance(s.twig)<8.63)s.homeward=true
  const heard=t>snagTime-.34&&c.distance(ferryLog)<13.48
  if(heard&&!s.homeward&&!s.found){
    s.found=c.t
    c.flags.sawSnag=true
    c.sound('rustle',quay)
  }
  const gap=abs(g.z-ferryLog.z)
  if(heard&&!c.flags.ferryGap&&abs(g.x-ferryLog.x)<3.43&&gap>1.951&&gap<5.25&&g.y<2.683){
    c.flags.ferryGap=g.z>ferryLog.z?1:-1
    s.homeward=true
    c.sound('wing')
    c.toast(g.z>ferryLog.z?'There’s room for a boat by the quay.':'The near bank is clear.')
  }
  if((s.found&&c.t-s.found>3.72)||g.x<11||c.distance(s.twig)>51)s.homeward=true
  const target=s.homeward||near?s.rest:q
  if(!s.bearing)c.marker=c.distance(target)>(s.homeward?11:16)?target:null
  c.prompt(near?'Settle on the branch':s.homeward?'Face the window':'Face the tree',
    near||s.homeward?'':'Turn for home')
  if(near)c.hint('Mullai is waiting.')
  else if(s.homeward)c.hint('Climb back to the jasmine under the pink blossoms.')
  else if(s.found)c.hint('Try the gap on either side of the tree, or head home.')
  else if(s.out)c.hint(t<snagTime?'Follow the white water past the ferry.':'The tree caught on the ferry rope.')
  else c.hint('A tree came down in the rain. It’s drifting toward the market.')
}

export function lookBack(c,key){
  const s=c.local
  if(s.turn)return
  if(key==='alt')s.homeward=true
  if(key==='alt'||key==='main'){
    const home=key==='alt'||s.homeward
    listenFor(c,home?s.twig:s.log.at,home?'rustle':'water')
  }
}
