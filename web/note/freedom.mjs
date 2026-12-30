import {aim,glidePath} from '../story/flight.mjs'
import {makeGarden} from './freedom-garden.mjs'
import {bearing,between,direction,ease,follow,gardenSpots,offset,pairShot,reply} from './freedom-flight.mjs'
import {listen,openDoor,sing,spareKey,waiting,endingChoice} from './freedom-release.mjs'
import {free} from './freedom-credits.mjs'
import {sanctuary} from './freedom-sanctuary.mjs'
import {inlet} from './inlet.mjs'
import {orient,listenFor} from './crosswind.mjs'
import {parakeet} from './palace-hall.mjs'
import {swingReturn} from './swing-return.mjs'
import {wingplay} from './wingplay.mjs'

const {sin,cos,PI}=Math
const near=c=>c.distance(c.local.spots.branch)<5.71
const atHome=c=>c.perched&&c.distance(c.local.perch)<.08

function setup(c){
  const s=c.local
  c.sun='day'
  c.dayPhase=.433
  c.storm=.067
  s.spots=gardenSpots(c)
  s.perch=c.flags.riverReunion==='window'?s.spots.window:s.spots.branch
  s.garden=makeGarden(c,s.spots)
  s.phase='home'
  s.parakeetDoor=0
  s.game=wingplay(c)
  s.trip=swingReturn(c)
  if(c.arrival)Object.assign(c.g,c.arrival)
  else{
    c.spawn(offset(inlet,-.037,.033,-.055),offset(inlet,0,0,-3.071))
    c.g.speed=6.454
  }
  s.friend=offset(c.g,-.103,.054,-.375)
  s.yaw=PI
  c.sound('wing',s.friend)
  c.hint('The rain has passed.')
}

function homeHint(c){
  const {perch,spots:{window,branch},game,returned}=c.local
  if(game.playing||c.local.trip.offer())return
  if(atHome(c)&&returned){
    endingChoice(c)
  }else if(near(c)){
    const wait=returned?'Land':'Wait'
    const sill=wait+' at the window',tree=wait+' on the branch'
    c.prompt(perch===window?sill:tree,perch===window?tree:sill)
    c.hint('')
  }else{
    c.prompt(game.available()&&c.t>.49?'Catch his wake':'')
    const where=direction(c,branch)
    c.hint(c.t<1.163?'':game.available()?'He dips a wing. The river runs all the way home.':
      c.distance(branch)<18?'The jasmine beside the window is '+where+'.':
      c.t<9.36?'Her red roof is '+where+'.':'Call to listen for the way home.')
  }
}

// Watch the last wingbeats from the garden side. The chase camera
// otherwise swings behind the shutter as she turns on the cushion.
function approach(c,mark){
  const {local:s,g}=c, span=Math.max(.01,c.distance(mark))
  const side=mark===s.spots.window?-1:1
  const heading=g.heading, course=aim(g,mark), look=aim(mark,s.spots.door)
  const turn=(a,b,t)=>a+Math.atan2(sin(b-a),cos(b-a))*t
  const initial=offset(s.friend,-g.x,-g.y,-g.z), yaw=s.yaw
  const start=c.time
  let progress=0
  c.shot=()=>{
    const target=between(g,s.friend,.445)
    const wide=1-ease(progress)
    const shot=pairShot(c,target,side*(.094+.131*wide),
      .142+.16*wide,.677+.166*wide,42-2*progress)
    shot.portrait=true
    return shot
  }
  return ()=>{
    progress=Math.max(0,1-c.distance(mark)/span)
    const settle=ease((progress-.62)/.38)
    const lead=ease((c.time-start)/.362)
    g.heading=turn(turn(heading,course,lead),look,settle)
    const q=between(initial,{x:-.287,y:.125,z:.091},lead)
    s.friend=offset(g,q.x-.064*settle,q.y+.028*sin(PI*progress),q.z+.053*settle)
    s.yaw=turn(turn(yaw,-course,lead),bearing(s.friend,g),settle)
    c.bird('Royal',s.friend,s.yaw,false,1.08)
  }
}

function land(c,mark){
  const s=c.local
  s.perch=mark
  s.glide=glidePath(c.g,mark,{height:c.height},true,aim(mark,s.spots.door))
  s.phase='landing'
  s.bearing=c.marker=null
  s.landTogether=approach(c,mark)
  c.lock=c.silentCall=true
  c.perched=false
  c.prompt('')
  c.hint('')
  c.callLabel=''
}

function action(c,key){
  const s=c.local
  if(s.phase==='together'){
    if(key==='main'||key==='alt'||key==='land')free(c,key==='main')
    return true
  }
  if(c.lock)return true
  if(s.trip.action(key))return true
  if(s.game.playing){
    if(key==='main'||key==='land')s.game.stop()
    if(key==='call')s.game.call()
    return true
  }
  if(key==='main'&&s.game.available()){s.game.start();return true}
  if(key==='alt'&&near(c)){
    land(c,s.perch===s.spots.branch?s.spots.window:s.spots.branch)
    return true
  }
  if(atHome(c)&&s.returned&&(key==='main'||key==='call'||key==='extra')){
    sing(c,key==='extra')
    return true
  }
  if(near(c)&&(key==='main'||key==='land'&&!c.perched)){
    land(c,s.perch)
    return true
  }
  if(key==='call'){
    // The old bridge stands on the direct bearing from the gate. From
    // low over the water, listen past its free end before turning inland.
    const low=c.g.x<28 && c.g.z>47 && c.g.z<67 && c.g.y<6.83
    listenFor(c,low?{x:36.87,y:1.57,z:54.26}:s.perch,'reply')
    s.echo=c.t+.71
  }
}

function before(c,dt,input){
  const s=c.local
  if(s.phase==='together'&&(input.thrust||input.lift||input.turn||input.boost)){
    free(c,false)
    return
  }
  if(!c.lock)orient(c,input)
}

function update(c,dt){
  const s=c.local
  if(s.phase==='together'||s.trip.update(dt))return
  if(s.phase==='landing'){
    if(s.glide(c.g,dt)){
      c.spawn(s.perch,s.spots.door,true)
      s.glide=s.landTogether=null
      c.sound('rustle')
      if(!s.returned)return spareKey(c)
      s.phase='listen'
      c.lock=c.silentCall=false
      endingChoice(c)
    }
    return
  }
  if(s.phase==='listen'&&!atHome(c)){
    s.phase='home'
    c.callLabel=''
    c.shot=null
  }
  s.game.update(dt)
  reply(c)
  homeHint(c)
}

function draw(c,dt){
  const s=c.local
  s.garden.update(c.flags,'',c.time)
  if(s.phase==='open'&&c.line){
    openDoor(c)
    return
  }
  if(s.phase==='landing'){
    s.trip.draw(dt)
    if(s.returned)listen(c)
    s.landTogether()
    return
  }
  if(s.trip.draw(dt))return
  if(s.returned)listen(c)
  else c.bird('Parrot',parakeet,2.79,true,2.242)
  if(s.phase==='flying'&&c.line){
    s.view=s.outgoing()
    return
  }
  if(s.phase==='duet'||s.phase==='together')return
  if(s.phase==='listen'){
    const q=offset(s.perch,-.351,.142+.024*sin(c.time*3),.144+.032*cos(c.time))
    s.friend=q
    c.bird('Royal',q,bearing(q,s.perch),false,1.08)
    c.shot=waiting
    return
  }
  if(!s.game.draw(dt))follow(c,dt)
}

export const scenes={
  21:{title:'The third note',setup,action,before,update,draw},
  22:sanctuary,
}
