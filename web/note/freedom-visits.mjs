import {court,lotusCourt} from '../gardens/plan.mjs'
import {bearing,direction,offset} from './freedom-flight.mjs'
import {between,clamp,ease,track} from './river-camera.mjs'
import {compose,hold} from './direction.mjs'
import {jasmine,perch} from './wild-temple.mjs'
import {parakeet} from './palace-hall.mjs'
import {reprise} from './village.mjs'
import {listenFor} from './crosswind.mjs'

const trips=[
  ['falls','the falls','Dip into the spray','freeFalls'],
  ['palace','the palace gallery','Listen at the swing','freePalace'],
  ['lake','the shallows','Skim the lake','freeLake'],
  ['nandhi','Nandhi’s court','Whisper to Nandhi','freeNandhi'],
  ['village','the kite','Whistle together','freeVillage'],
  ['branch','the cottage','Go home'],
]

export function visits(c){
  const bull={x:lotusCourt.x,y:court+.89,z:lotusCourt.z-28.42409}
  jasmine(c)
  const child=reprise(c)
  const places={...c.sites,village:child.p,palace:parakeet,branch:c.local.spots.branch,nandhi:offset(bull,0,2.52,1)}
  let trip,crossing,practice=false
  function another(){
    trip=trip===undefined?trips.findIndex(([,,,flag])=>!c.flags[flag]):(trip+1)%trips.length
    if(trip<0)trip=0
    const goal=places[trips[trip][0]]
    c.marker=goal
    listenFor(c,goal,'reply')
  }
  function clear(){
    trip=undefined
    c.marker=c.local.bearing=null
  }
  function remember(flag){
    c.flags[flag]=true
    c.save()
    clear()
  }
  function visit([id,,,flag]){
    const again=c.flags[flag],p=places[id]
    if(id==='village'){
      clear()
      child.join()
    }else if(id==='nandhi'){
      const side=c.g.x<p.x?-1:1,ear=perch(side)
      c.local.alight(ear,p,()=>{
        c.variant=side<0?'left':'right'
        remember(flag)
        c.sound('whisper',ear)
        // Look back along the aisle. Both birds can be seen on the
        // carved ears by the time Nandhi finishes the answer.
        const answer=compose(track(offset(bull,side*.54,4.17,5.25),
          offset(bull,side*.102,3.398,3.592),offset(bull,0,2.466,1.054),38,
          offset(bull,0,2.508,1.097)),1.423)
        const opposite=perch(-side)
        const ask=track(offset(ear,.104*side,.078,.304),offset(ear,.061*side,.033,.249),
          offset(ear,-side*.044,-.018,0),35,offset(ear,-side*.014,.004,0))
        const listen=track(offset(opposite,-.154*side,.069,.334),offset(opposite,-.082*side,.034,.273),
          offset(opposite,.052*side,-.013,0),35,offset(opposite,.024*side,.004,0))
        c.say(again?[hold(3.13,answer)]:[
          ['Pip',c.flags.wildEar?'I asked her.':'Is there room for two?',ask],
          ['Nandhi',c.flags.wildEar?'I see you brought a friend.':'He can have the other ear.',answer],
          hold(1.782,listen),
        ])
      })
    }else if(id==='palace'){
      remember(flag)
      c.variant='swing'
      const empty=offset(p,-.295,-.05,.036)
      c.sound('swing',empty)
      const lens=compose(track(offset(empty,-.388,.223,-.846),offset(empty,-.173,.119,-.518),
        offset(empty,0,.087,0),39,offset(empty,0,.045,0)),1.176)
      c.say(again?[hold(2.141,lens)]:[['First bird','It still squeaks.',lens]])
    }else{
      remember(flag)
      c.sound('water',p)
      c.g.reserve=1
      c.g.climb=id==='falls'?4.79:1.26
      c.g.speed=Math.max(c.g.speed,id==='falls'?8.618:6.411)
      c.g.stroke=.39
      c.perched=false
      c.local.echo=c.t+.421
    }
  }
  function find(){
    if(practice)return {
      main:['Race the swallows',()=>c.revisit(4)],
      alt:['Ride the monsoon',()=>c.revisit(11)],
      extra:['Just fly',()=>{practice=false;clear()}],
      hint:'You’ll return here after the flight.',
    }
    const near=trips.slice(0,-1).find(([id])=>c.distance(places[id])<
      ({village:14.27,nandhi:2.87,palace:5.66,lake:14,falls:7.417})[id]&&(id!=='lake'||c.g.y<1.551))
    if(near)return {main:[near[2],()=>visit(near)],hint:''}
    if(trip===undefined)return {main:['Where next?',another],alt:['Return to a flight',()=>{practice=true}],hint:''}
    const [id,label]=trips[trip]
    return {main:['Somewhere else',another],alt:['Just fly',clear],
      hint:`Look ${direction(c,places[id])} for ${label}.`}
  }
  function overHorns(dt){
    const {local:l}=c
    if(!c.perched||c.distance(places.nandhi)>1.2){
      crossing=null
      return false
    }
    if(!crossing){
      const side=c.g.x<bull.x?-1:1
      // Wait just beyond the ear until the reply. From the shoulder
      // the straight path to the far side would pass through the horns.
      if(c.line?.speaker==='Pip'){
        const a=c.time*3.7
        const p=offset(c.g,side*(.47+.235*Math.cos(a)),.232+.092*Math.cos(2*a),-.177+.202*Math.sin(a))
        l.friend=between(l.friend,p,1-Math.exp(-9*dt))
        l.yaw=Math.atan2(-side*Math.sin(a),Math.cos(a))
        c.bird('Royal',l.friend,l.yaw,false,1.08).rotation.z=-side*.46
        c.companion=null
        return true
      }
      crossing={from:l.friend,side,to:perch(-side),start:c.time}
      c.sound('wing',l.friend)
    }
    const {from,side,to,start}=crossing
    const t=clamp((c.time-start)/.937),rise=Math.sin(Math.PI*t)
    const p=between(from,to,ease(t))
    p.y+=.711*rise
    p.z+=.377*rise
    const face=bearing(to,c.g)
    const heading=face-side*Math.PI*(1-ease((t-.591)/.409))
    l.yaw=heading
    l.friend=p
    c.companion=null
    const bird=c.bird('Royal',p,heading,t===1,1.08)
    bird.rotation.z=-side*.379*rise
    return true
  }
  return {find,overHorns,next:another,clear,child}
}
