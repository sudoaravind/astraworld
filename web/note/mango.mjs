import {aim} from '../story/flight.mjs'
import {p,mixPoint,frame,ease} from './palace-shots.mjs'
import {slice} from './market-goods.mjs'

const {atan2,sin,cos,PI}=Math
const point=p(slice.x-.035,slice.y+.03,slice.z-.006)
const hover=p(slice.x-.058,slice.y+.054,slice.z-.101)
const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t

function path(start,t){
  const q=mixPoint(start,hover,t)
  q.y+=.103*sin(t*PI)
  return q
}

export function canDrink(c){
  const {g}=c
  if(c.distance(hover)>1.92||g.z>hover.z+.047||g.y>3.48||g.y<2.36)return false
  for(let i=1;i<=24;i++){
    const q=path(g,i/24)
    if(c.blocked(q.x,q.y,q.z,.046))return false
  }
  return true
}

export function drink(c){
  const {g,local:s}=c
  s.sip={from:p(g.x,g.y,g.z),heading:g.heading,at:c.t}
  s.signal=0
  c.marker=s.bearing=null
  c.prompt('')
  c.hint('')
  c.perched=false
  c.lock=true
}

export function taste(c,input){
  const {g,local:s}=c
  const sip=s.sip
  const {from,at,heading}=sip
  const t=c.t-at
  const dive=ease(t,0,.654)
  const retreat=ease(t,1.61,2.22)
  const settle=turn(turn(heading,aim(from,hover),ease(t,0,.22)),-.071,dive)
  const yaw=turn(settle,aim(from,p(17.24,2.824,63.55)),ease(t,1.547,2.22))
  const q=path(from,dive-retreat)
  const weight=(ease(t,.623,.816)-ease(t,1.424,1.569))*(1-.69*ease(t,.948,1.09)*(1-ease(t,1.091,1.267)))
  Object.assign(g,q,{heading:yaw,chase:yaw,pitch:-.47*weight,bank:0,speed:0,climb:0,yawSpeed:0})
  c.grip=weight?{weight,point,pointed:true}:null
  if(t>.447){
    const k=ease(t,.461,1.775)
    const tilt=ease(t,.447,.669)
    const mark=p(q.x+.009,q.y+.002-.003*tilt,q.z+.04)
    const eye=p(mark.x-.198-.103*retreat,mark.y+.046-.023*k,mark.z-.067+.113*k)
    c.shot={...frame(eye,mark,38+16*retreat),portrait:true}
  }
  if(t>.806&&!sip.tasted){
    sip.tasted=true
    c.sound('dew',point)
    c.flags.mangoJuice=true
    g.reserve=1
    c.save()
  }
  if(t>1.263&&!sip.again){sip.again=true;c.sound('dew',point)}
  if(retreat===1||t>.26&&(input.thrust||input.lift||input.turn||input.boost)){
    c.lock=false
    c.shot=c.grip=s.sip=null
  }
}
