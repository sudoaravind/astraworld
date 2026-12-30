import {CatmullRomCurve3,Vector3} from '../vendor/three.js'
import {aim} from '../story/flight.mjs'
import {paint} from '../story/landmark-paint.mjs'
import {hold,compose} from './direction.mjs'
import {handleAt,parakeet} from './palace-hall.mjs'
import {skiff} from './river-skiff.mjs'
import {pilot} from './river-launch.mjs'
import {beat,between,clamp,ease,frame,offset,point as p,track} from './river-camera.mjs'
import {bearing,ground,pairShot,shot} from './freedom-flight.mjs'

const {sin,cos,PI,atan2,min}=Math
const turn=(a,b,t)=>a+t*atan2(sin(b-a),cos(b-a))
const courtPath=new CatmullRomCurve3([[-7.93,3.628,105.86],[-7.956,3.746,105.626],[-8.089,3.872,105.358],
  [-8.618,3.923,104.934],[-9.145,3.718,104.507],[-10.241,3.703,104.336],[-12.437,3.961,104.392],
  [-15.093,4.167,104.283]].map(a=>new Vector3(...a)))
const green=offset(parakeet,-.017,.043,-.013)
const row=c=>{
  const {boat}=c.local
  const k=beat(c)
  return frame(offset(boat,1.167-.371*k,.414+1.017*k,1.344),
    offset(boat,.116,1.183+.297*k,.174-.15*k),46-9*k)
}

export function otherSeat(l){
  return l.perch===l.spots.window?l.spots.companion:offset(l.perch,-.164,.008,-.003)
}

export function waiting(c){
  const {perch,spots}=c.local
  return perch===spots.window?
    shot(offset(perch,0,.022,.004),-.198,.063,.324,37):
    shot(offset(perch,.009,.026,0),.247,.064,.312,38)
}

function leaveGallery(c){
  const l=c.local
  const k=ease((c.elapsed-.39)/2.58)
  const u=l.takeoff??0
  const at=courtPath.getPointAt(u)
  const look=courtPath.getPointAt(min(1,u+.026))
  const lead=between(at,look,.276)
  const eye=offset(at,-.581-.717*k,.146-.18*k,-.564+.197*k)
  return frame(eye,lead,39+14*k)
}

function atTheDoor(c){
  const l=c.local,hat=offset(l.walker,0,1.422,0)
  const k=beat(c)
  return frame(offset(hat,.112+.629*k,.187-.163*k,1.684-.594*k),offset(hat,-.28+.224*k,-.159+.062*k,.028),44)
}

// Waiting on the branch gives the humans time to get back. Return to
// the actual gallery. This time the keeper opens a door on his own.
export function spareKey(c){
  const l=c.local
  l.phase='open'
  c.companion=null
  c.hint('')
  c.prompt('')
  c.variant=l.reunited?'homeward':'river'
  const latch=track(p(-8.554,3.935,105.123),p(-8.269,3.807,105.174),
    p(-8.053,3.702,105.633),43,p(-7.862,3.647,105.681))
  const quiet=track(offset(green,.231,.051,-.336),offset(green,.152,.022,-.187),green,37)
  l.boat=p(42.55,0,52.796)
  l.mount=skiff(c,paint(c.gardens))
  const from=offset(l.spots.door,2.713,0,.205)
  l.walker=ground(c,from.x,from.z)
  c.say([
    hold(2.61,latch),
    hold(1.827,quiet),
    hold(3.14,leaveGallery),
    hold(2.679,row),
    hold(3.376,atTheDoor),
  ].slice(l.reunited?3:0),()=>{
    for(const name of ['Parrot','Keeper']){
      const actor=c.root.getObjectByName(name)
      if(actor)actor.visible=false
    }
    l.parakeetDoor=1
    l.phase='listen'
    l.returned=true
    l.walker=l.spots.door
    c.variant=''
    c.sun='golden'
    c.dayPhase=.098
    c.storm=0
    c.lock=c.silentCall=false
    c.shot=waiting
    endingChoice(c)
  })
}

export function turnKey(c,i,t){
  const s=c.local
  const k=i===0?ease((t-.669)/1.346):1
  s.parakeetDoor=k
  const handle=handleAt(k)
  const weight=i===0?ease((t-.068)/.471)*(1-ease((t-2.137)/.444)):0
  if(k>.03&&!s.drawn){s.drawn=true;c.sound('pin',handle)}
  const pivot=i<1?0:i===1?ease(t/1.642):1
  const ft=p(handle.x+.237+.29*pivot,2.246,handle.z-.467-.509*pivot)
  const yaw=turn(-.066,-.834,pivot)
  const watch=i===0?handle:parakeet
  const stance=i===0&&k>0&&k<1||i===1&&pivot<1?'walk':'idle'
  const hand={mark:handle,weight,shaft:offset(handle,0,-.086,0),pole:.316,curl:.951}
  const keeper=c.actor('Keeper',ft,yaw,stance,1,{hands:[hand],lean:.073*weight,look:watch,smile:-.259})
  keeper.visible=i<=2
  return keeper
}

export function openDoor(c){
  const s=c.local,i=c.line.index+(s.reunited?3:0),t=c.elapsed
  turnKey(c,i,t)
  const leave=i===2?clamp((t-.381)/2.736):i>2?1:0
  s.takeoff=leave*leave
  const at=courtPath.getPointAt(s.takeoff),dir=courtPath.getTangentAt(s.takeoff)
  const glance=i===0?2.794:i===1?2.794-.519*sin(PI*beat(c)):2.794
  const lift=i===2?ease((t-.314)/.288):i>2?1:0
  const angle=turn(glance,atan2(dir.x,dir.z),lift)
  const hop=i===2&&t>.26||i>2
  const bird=c.bird('Parrot',at,angle,!hop,2.242)
  bird.rotation.z=.413*sin(2*PI*s.takeoff)
  bird.rotation.x=i===2?.279*sin(PI*ease(t/.421)):i===1?.127*sin(PI*beat(c)):0
  bird.visible=i<3
  if(hop&&!s.leapt){s.leapt=true;c.sound('wing',at)}
  const journey=i===3?clamp(t/2.679):i>3?1:0
  c.sun='day'
  c.dayPhase=.43+.57*journey
  c.storm=.067*(1-journey)
  const b=s.boat
  b.axis=1.79+.131*journey
  b.x=42.55+6.51*journey
  b.z=52.796-1.83*journey
  s.rowing=journey<.918
  if(i===3)pilot(c)
  if(i===4){
    const k=clamp(t/3.376)
    const u=1-(1-k)**1.358
    const a=s.spots.door
    s.walker=ground(c,a.x+2.713*(1-u),a.z+.205*(1-u))
    const yaw=turn(-1.647,-.314,ease((k-.64)/.36))
    const foot=c.actor('Gardener',s.walker,yaw,u>.96?'idle':'walk',1,
      {look:offset(a,-.479,.988,-.57),smile:-.17,sad:true})
    foot.visible=true
    if(t>(s.footstep??.18)&&u<.929){
      c.sound('footfall',s.walker)
      s.footstep=t+.461
    }
  }
}

export function endingChoice(c){
  const l=c.local
  c.prompt('Whistle two notes',l.perch===l.spots.window?'Move to the branch':'Cross to the sill','Stay quiet')
  c.callLabel='Whistle two notes'
  c.hint('')
}

// The last note can belong to either of the captives. If Pip keeps her
// distance, Mullai tries the old call and the freed bird answers it.
export function sing(c,quiet=false){
  const s=c.local
  s.phase='duet'
  c.flags.freeReunion=s.perch===s.spots.window?'window':'branch'
  c.variant=c.flags.freeReunion
  const near=c.variant==='window'
  s.quiet=quiet
  c.flags.freeQuiet=quiet
  if(quiet)c.variant+='-quiet'
  s.incoming=offset(s.friend,0,0,0)
  c.prompt('')
  c.hint('')
  c.callLabel=''
  c.silentCall=true
  c.shot=null
  if(!quiet){
    c.sound('pair',s.perch,'Pip')
    c.callAge=0
  }
  const face=offset(s.spots.door,0,1.479,0)
  const hear=near?track(offset(face,-.739,.021,.131),offset(face,-.559,-.061,-.027),
    offset(face,-.041,-.019,-.029),35,offset(face,-.072,-.019,-.067)):
    track(offset(face,.941,-.062,.874),offset(face,.571,.026,.521),
      offset(face,-.039,-.047,.059),36,offset(face,.028,.006,.046))
  const pair=c=>{
    const u=beat(c)
    const mark=offset(between(s.friend,s.perch,.56),0,.018,0)
    return near?pairShot(c,mark,-.096+.149*u,.219-.096*u,.461-.181*u,38):
      pairShot(c,mark,.164-.127*u,.076+.024*u,.439-.158*u,36)
  }
  const wide=compose(near?
    track(offset(s.perch,-.797,.212,.813),offset(s.perch,-.986,.27,1.01),
      offset(s.perch,.161,.106,.127),42,offset(s.perch,.265,.15,.21)):
    track(offset(s.perch,.383,.097,.312),offset(s.perch,.747,.159,.508),
      offset(s.perch,-.18,-.057,-.369),42,offset(s.perch,-.192,-.053,-.361)),1.225,.009)
  c.say([hold(quiet?1.71:1.148,waiting),hold(quiet?2.45:2.926,hear),
    hold(quiet?3.16:2.926,pair),hold(2.792,wide)],()=>{
    c.flags.freeDuet=!quiet
    c.save()
    s.phase='together'
    c.lock=c.silentCall=false
    c.shot=wide({...c,line:{seconds:1},elapsed:1})
    c.prompt('Fly on together','Stay a little longer')
  })
}

export function listen(c){
  const s=c.local,door=s.spots.door
  const singing=s.phase==='duet'
  const steady=s.phase==='together'||s.phase==='flying'
  const i=c.line?.index,t=c.elapsed
  const look=steady||singing&&i>1?1:singing?i===0?.24*ease((t-.29)/.841):.24+.76*ease(t/.573):0
  const voice=singing&&i===1?ease((t-.381)/.171)*(1-ease((t-1.449)/.861)):0
  if(voice>.7&&!s.sang){
    s.sang=true
    c.sound(s.quiet?'pair':'last',offset(door,0,1.49,0),'Mullai')
  }
  const yaw=turn(-.314,bearing(door,s.perch),look)
  const watch=between(offset(door,-.471,.859,-.578),s.perch,look)
  const greeting=s.quiet?(steady||i===3?.65:singing&&i===2?.65*ease((t-1.429)/1.59):0):
    steady||singing&&i>1?1:singing&&i===1?ease((t-1.483)/1.416):0
  c.actor('Gardener',door,yaw,'idle',1,
    {look:watch,whistle:voice,smile:-.089+.78*greeting,nod:.081*sin(PI*greeting),sad:!greeting})
  if(s.phase==='flying')return
  if(!steady&&!singing)return
  const other=otherSeat(s)
  const k=steady||i>2?1:i===2?ease((t-.279)/1.83):0
  const a=between(s.incoming,other,k)
  a.y+=.084*sin(PI*k)
  a.z+=.074*sin(PI*k)
  s.friend=a
  const dir=aim(s.perch,door)
  c.g.heading=turn(dir,aim(s.perch,other),ease((k-.39)/.61))
  if(s.quiet&&i===2&&t>1.527&&!s.replied){
    s.replied=c.time
    c.sound('last',a,'First bird')
  }
  const callAge=s.replied?c.time-s.replied:99
  const glance=s.quiet&&i===2?ease((t-.284)/.97)*(1-ease((t-2.158)/.913)):0
  const angle=turn(bearing(a,s.perch),bearing(a,door),glance)
  c.bird('Royal',a,angle,k===1,1.08,{callAge})
}
