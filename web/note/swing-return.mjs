import {aim,glidePath} from '../story/flight.mjs'
import {beat,between,ease,frame,offset,point as p,track} from './river-camera.mjs'
import {hold} from './direction.mjs'
import {listenFor} from './crosswind.mjs'
import {parakeet,rail,gallery,screen,roomBlocked} from './palace-hall.mjs'
import {riverGate} from './palace-quay.mjs'
import {turnKey} from './freedom-release.mjs'
import {bearing,follow} from './freedom-flight.mjs'
import {wake} from './flight-trail.mjs'

const {sin,cos,PI,atan2,abs}=Math
const first=offset(rail,-.241,-.002,0)
const pip=offset(rail,.298,-.002,0)
const green=offset(rail,-.048,.033,0)
const crossing=p(-3.01,3.84,69.27)
const river=p(-11.81,.973,55.808)
const turn=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k

function galleryLine(g){
  if(g.z<65&&g.x< -6.18)return p(-3.07,3.863,63.69)
  if(g.z<69.6||g.x>1.4&&g.z<79)return crossing
  if(g.z<76.63)return riverGate
  if(g.z<102.21)return gallery
  return rail
}
function riverLine(g){
  if(g.x< -11&&g.z>100)return offset(screen,-9.3,3.72-screen.y,0)
  if(g.z>101.68&&g.x< -4.18)return gallery
  if(g.z>76.61)return riverGate
  if(g.z>68.14)return crossing
  return river
}

// Come back to the outside of the very same cage. The door slides in
// its brass grooves. Both birds can share the rail without either one
// having to fly back inside.
const pair=c=>{
  const t=beat(c)
  return frame(offset(first,.169-.083*t,.058+.023*t,-.244+.029*t),
    between(first,parakeet,.278-.119*t),39)
}
const unlock=track(p(-8.554,3.935,105.123),p(-8.269,3.807,105.174),
  p(-8.053,3.702,105.633),43,p(-7.862,3.647,105.681))
const hop=c=>{
  const t=ease((c.elapsed-.18)/1.37)
  const at=between(parakeet,green,t)
  return frame(offset(at,.396-.265*t,.13-.064*t,-.426-.024*t),
    offset(between(at,first,.091+.321*t),0,.011+.097*sin(PI*t),0),39)
}
const together=()=>frame(offset(first,.216,.089,-.434),between(first,green,.5),38)

function greet(c){
  const s=c.local
  s.phase='swing'
  c.variant='wingmates'
  c.companion=null
  c.sound('reply',first,'First bird')
  c.say([hold(1.502,pair),hold(2.61,unlock),hold(2.396,hop)],()=>{
    s.phase='home'
    c.flags.broughtGreen=s.reunited=true
    c.variant=''
    s.parakeetDoor=1
    c.g.heading=c.g.chase=aim(pip,gallery)
    s.friend=offset(first,0,0,0)
    s.yaw=bearing(first,green)
    c.shot=together
    c.lock=c.silentCall=false
    c.hint('Fly out into the aisle and call them.')
    c.prompt('Face the river gate')
    c.callLabel='Two notes'
  })
}

function stage(c){
  const {local:s,elapsed:t}=c
  const i=c.line.index
  const k=i===2?ease((t-.575)/.631):0
  const lift=i===2?ease((t-.216)/.521):0
  const at=between(parakeet,green,k)
  at.y+=.115*sin(PI*k)
  const heading=turn(2.794,bearing(green,first),k)
  const bird=c.bird('Parrot',at,heading,k<=0||k>=1,2.242)
  bird.rotation.x=.183*sin(PI*lift)
  bird.rotation.z=.263*sin(2*PI*k)
  const answer=i===2&&t>1.437
  if(i===2)c.g.heading=c.g.chase=turn(aim(pip,parakeet),aim(pip,gallery),ease((t-1.53)/.731))
  c.bird('Royal',first,bearing(first,at),true,1.08,{callAge:answer?t-1.436:99})
  if(k>0&&!s.jump){s.jump=true;c.sound('wing',at)}
  if(k>.92&&!s.landedGreen){s.landedGreen=true;c.sound('imitate',green)}
  if(i===0)turnKey(c,0,0)
  else turnKey(c,i-1,t)
}

function canLand(c){
  if(c.distance(rail)>2.52)return false
  for(let i=1;i<=22;i++){
    const q=between(c.g,pip,i/22)
    if(roomBlocked(q.x,q.y,q.z,.059)||c.gardens.blocked?.(q.x,q.y,q.z,.05))return false
  }
  return true
}

export function swingReturn(c){
  const {local:s,g}=c
  let going=false,declined=false,glide,joined,airborne,trail,signal,call,departed,homeward
  const near=()=>c.distance(rail)<3.33
  const takingOff=()=>s.reunited&&!departed
  const present=()=>s.phase==='home'&&!s.returned&&!s.game.playing
  function face(){
    const q=going?galleryLine(g):riverLine(g)
    listenFor(c,q,going?'imitate':'water')
  }
  function land(){
    going=false
    c.prompt('')
    c.hint('')
    c.marker=s.bearing=null
    c.lock=c.silentCall=true
    c.perched=false
    glide=glidePath(g,pip,{height:c.height},true,aim(pip,parakeet))
    s.phase='rail'
    c.sound('wing')
  }
  function offer(){
    if(!present())return false
    // A bearing expires as we cross it, even if we're a little too
    // high or low. Never bank back into a pillar behind us.
    if((going||takingOff())&&s.bearing&&Math.hypot(g.x-s.bearing.x,g.z-s.bearing.z)<1.132){
      s.bearing=c.marker=null
    }
    if(takingOff()){
      if(g.z<64||abs(g.x+3)>39||c.distance(s.perch)<22){
        departed=true
        c.callLabel=''
        c.marker=s.bearing=null
        return false
      }
      if(!airborne&&!c.perched)c.shot=null
      if(!airborne&&c.distance(pip)>1.41){
        airborne=c.t
        c.sound('wing',first)
      }
      if(airborne&&!joined&&(signal||c.distance(pip)>6.31)){
        joined=c.t
        c.sound('imitate',green)
        if(signal)c.flags.calledGreen=true
      }
      const waiting=!joined
      c.callLabel=waiting?'Two notes':''
      c.prompt('Face the river gate',waiting?'':'Face the shutter')
      c.hint(!airborne?'Fly out into the aisle and call them.':
        waiting?'Whistle from the aisle.':g.z>101?'Two ways out. Under the arch, or through the open shutter.':
        g.z>77?'Through the arch and out over the market.':'The river is just beyond the quay.')
      return true
    }
    if(s.reunited)return false
    if(!near())declined=false
    if(!going&&(!near()||declined)){
      if(c.t>.36&&(c.distance(parakeet)<28||s.game.available()||c.t<6.1)){
        c.prompt(s.game.available()?'Catch his wake':'','Return to the swing')
        c.hint('He turns at the sound of the green bird.')
        if(!call){
          call=c.t
          c.sound('imitate',parakeet)
        }
        return true
      }
      return false
    }
    if(!going)going=true
    if(c.distance(s.perch)<11){
      going=false
      return false
    }
    const within=canLand(c)
    c.prompt(within?'Settle on the rail':'Face the gallery','Turn for home')
    c.hint(within?'The other end is still empty.':g.z<65?'Rise above the market and turn for the river gate.':
      g.z<78?'Through the central arch.':g.z<102?'Fly the length of the gallery.':'The brass swing hangs above the drain.')
    return true
  }
  function action(key){
    if(!present())return false
    if(takingOff()){
      if(key==='call'){
        signal=true
        c.sound('pair')
      }else if(key==='alt'&&joined)listenFor(c,screen,'wind')
      else if(key==='main'){
        face()
        if(c.perched)c.shot=null
      }else return false
      return true
    }
    if(s.reunited)return false
    if(!going&&key==='alt'&&c.distance(s.perch)>12){
      going=true
      face()
      return true
    }
    if(!going&&!near())return false
    if(key==='alt'){
      going=false
      declined=true
      listenFor(c,s.perch,'reply')
    }else if(canLand(c)&&(key==='land'||key==='main'))land()
    else if(key==='call'||key==='main')face()
    else return false
    return true
  }
  function update(dt){
    if(s.phase!=='rail')return false
    if(glide(g,dt)){
      c.spawn(pip,parakeet,true)
      greet(c)
    }
    return true
  }
  function draw(dt){
    if(s.phase==='rail'){
      c.bird('Parrot',parakeet,2.794,true,2.242)
      follow(c,dt,first,bearing(first,parakeet))
      return true
    }
    if(s.phase==='swing'){
      stage(c)
      return true
    }
    if(s.returned||s.phase==='open')return false
    if(!s.reunited){
      if(call&&(c.t-call)<2.19){
        const k=sin(PI*ease((c.t-call)/2.19))
        follow(c,dt)
        const a=s.yaw
        const facing=turn(a,bearing(s.friend,parakeet),k)
        c.bird('Royal',s.friend,facing,false,1.08)
        c.bird('Parrot',parakeet,2.794,true,2.242)
        return true
      }
      return false
    }
    // The two friends leave a breath apart. The heavier bird trails
    // the pilot's actual flight round the pillars instead of flying a
    // straight chord through the palace walls.
    if(!joined)c.bird('Parrot',green,bearing(green,first),true,2.242)
    const arriving=s.phase==='landing'
    const distanceHome=c.distance(s.perch)
    const width=joined?ease((c.t-joined)/.86)*(1-ease((17-distanceHome)/11)):0
    c.wakeRange=1.134*width
    if(!airborne){
      c.bird('Royal',first,s.yaw,true,1.08)
    }else if(!arriving&&!s.game.draw(dt))follow(c,dt)
    if(!trail)trail=wake(green,PI,'Parrot',2.242)
    if(!joined)trail.trace(g)
    if(joined){
      const at=trail.follow(c,.71)
      if(arriving||distanceHome<6.3){
        homeward??={at:offset(at,0,0,0),time:c.time}
        const k=ease((c.time-homeward.time)/1.3)
        const q=between(homeward.at,offset(s.spots.fork,0,.094,0),k)
        q.y+=1.39*sin(k*PI)
        c.bird('Parrot',q,turn(trail.heading,-1.061,k),k>=1,2.242)
      }else homeward=null
    }
    // He stays in the gallery. A player who doubles back can see him
    // looking out of the same door he just opened.
    turnKey(c,1,1.642)
    return true
  }
  return {offer,action,draw,update}
}
