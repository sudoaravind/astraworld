import {Vector3,CatmullRomCurve3} from '../vendor/three.js'
import {aim} from '../story/flight.mjs'
import {homebound,orient,listenFor,draft} from './crosswind.mjs'
import {ease} from './palace-shots.mjs'

const {sin,cos,atan2,abs,min,max}=Math

// A line through the real court, east crossing, rain trees and ferry
// landing. The flock flies this route. Pip is free to take any shortcut,
// drop through a crown or leave to investigate the palace water gate.
export const passage=[
  [-171,5.37,-.52],[-163,9.84,-.63],[-143,14.46,-.85],[-129,11.87,-.57],
  [-114,6.17,.37],[-102,5.94,.864],[-84,4.58,1.82],
  [-72,5.51,2.8],[-65,3.71,4.74],[-58,3.19,8.42],[-50,3.12,8.7],[-41,3.14,8.69],
  [-37,5.54,12.54],[-32,14.67,23.47],[-26,14.71,40.37],[-21,10.63,46.94],[-6,2.21,49.61],
  [7,1.36,50.43],[24,1.08,50.69],[37,3.78,49.24],[48,7.62,47.47],
]
const arc=new CatmullRomCurve3(passage.map(q=>new Vector3(...q)))
const bridge=new Vector3(-120,7,-.28)
const rose=new Vector3(51.738,5.37,41.58)

function toward(c){
  const {g,local:s}=c
  if(g.x< -131)return bridge
  if(g.x>33||c.distance(rose)<28)return rose
  return s.flock.bearing()
}

export function depart(c){
  const {local:s,g}=c
  if(s.flock)return
  s.rest=undefined
  s.flock=homebound(c,passage)
  s.departure=c.t
  s.phase='return'
  c.prompt('Face the bridge','','Skip the flight')
  c.hint('Climb over the palms. The east bridge leads home.')
  if(c.perched){
    // A half-turn on the ear before the first downstroke. Clear the horn
    // and the lamp, even on the far side of Nandhi's head.
    s.turnStart=g.heading
    const first=c.distance(passageStart)<8?passageStart:toward(c)
    const a=aim(g,first)-g.heading
    s.arc=atan2(sin(a),cos(a))
  }
}

const passageStart=arc.getPointAt(.057)
export function guide(c){
  const l=c.local
  if(!l.flock)depart(c)
  else listenFor(c,toward(c),c.g.x>28?'pair':'reply')
}

export function cross(c,dt,input){
  const {g,local:s}=c
  if(!s.flock){
    if(c.lock||!(input.thrust||input.boost||input.lift||!c.perched))return
    depart(c)
    // A player who took off independently has already chosen a heading.
    s.turnStart=undefined
  }
  if(s.turnStart!==undefined){
    const elapsed=c.t-s.departure
    const handover=input.turn||input.thrust||input.lift||input.boost
    if(handover||elapsed>.72){
      if(!handover){
        g.speed=3.48
        g.climb=3.12
        c.perched=false
      }
      s.turnStart=undefined
      c.sound('wing')
    }else{
      g.heading=g.chase=s.turnStart+s.arc*ease(elapsed,0,.69)
      return
    }
  }
  orient(c,input)
  draft(c,dt,input)
  // A headwind crosses the exposed banks. Dip behind the stone rail
  // or fold and trade the height of the palms for speed on the deck.
  const open=ease(g.x,-139,-118)*(1-ease(g.x,-86,-76))
    +ease(g.x,-40,-23)*(1-ease(g.x,-6,10))
  const height=ease(g.y,5.96,12.04)
  const gust=(.63+.37*sin(c.t*2.33))*open*height*(1-.81*g.fold)*ease(abs(g.speed),.3,2.6)
  c.wind={x:-2.82*gust,z:1.82*gust}
  if(gust>.44&&!(c.t<s.rush)){
    c.sound('wind')
    s.rush=c.t+3.41
  }
  if(!s.overBridge&&g.x> -100&&g.x< -83&&Math.abs(g.z-.99)<2.29&&g.y<6.18){
    s.overBridge=true
    c.sound('rustle')
  }
}

export function journey(c,dt){
  const {g,local:s}=c
  if(c.distance(rose)<15.43){
    c.next()
    return
  }
  if(!s.flock)return
  s.flock(dt)
  c.prompt(g.x< -111?'Face the bridge':g.x>32?'Face the window':'Face the swallows','','Skip the flight')
  const far=c.distance(toward(c))>30
  if(!s.bearing)c.marker=far||g.x>31?toward(c):null
  if(g.x< -136)c.hint('Climb over the palms. The east bridge leads home.')
  else if(g.x< -86)c.hint('Dive toward the bridge. The wind is lighter between the rails.')
  else if(g.x< -48)c.hint('Fly between the pillars or climb over the red tiles.')
  else if(g.x< -14)c.hint('The ferry landing lies beyond the red blossoms.')
  else if(g.x<32)c.hint('Head upstream, past the ferry landing.')
  else c.hint('Mullai’s cottage is under the pink tree.')
}

export function rain(c){
  const s=c.local
  if(!s.flock)return
  // A clearing over the river leaves a last shower on the temple side.
  const along=max(ease(c.g.x,-176,38),ease(c.t-s.departure,43,64))
  c.storm=ease(c.t-s.departure,0,3.09)*(.164+.61*ease(along,0,.25)*(1-ease(along,.65,1)))
  c.sun='morning'
  c.dayPhase=.365*min(1,along)
}
