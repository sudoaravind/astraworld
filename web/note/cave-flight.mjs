import {Vector3,CatmullRomCurve3} from '../vendor/three.js'
import {aim,distance,glidePath} from '../story/flight.mjs'
import {lowerRiver,deck} from './cave-art.mjs'
import {beam,roots} from './cave-river.mjs'
import {pin,loop,foothold,curtainZ,bustle,drawLength,silkAt} from './storm-blind.mjs'
import {strained} from './sluice-rope.mjs'
import {hold,carry,compose} from './direction.mjs'
import {beat,between,clamp,ease,frame,offset,point as p,track} from './river-camera.mjs'
import {orient,listenFor} from './crosswind.mjs'
import {wake} from './flight-trail.mjs'
import {throat,cutDelta,inMouth} from './inlet.mjs'

const {PI,abs,max,min,hypot,sin,cos,atan2,exp}=Math
const mouth=p(-.576,.96,-3.76)
const water=p(-.566,.811,curtainZ-1.37)
const under=p(-.57,.781,curtainZ-.536)
const mark=p(0,1.55,31.046)
const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t
const brace=p(1.669,deck+.017,curtainZ+.398)
const other=p(2.537,deck+.017,curtainZ+.41)

const keeperLook=role=>role==='Keeper'?brace:other
function braceBlind(c,start=1){
  const s=c.local
  const y=s.level-.07
  const easeOut=ease((y-1.58)/.58)
  const hands=(base,weight)=>[-1,1].map(side=>({
    mark:p(base.x-side*.185,min(1.971,y),curtainZ+.013),
    weight,support:1,yaw:side*.069,tilt:-.136,curl:.08,
  }))
  for(const [role,base,size] of [['Gardener',brace,1],['Keeper',other,1.065]]){
    const reach=(1-easeOut)*start
    const crouch=clamp((base.y+1.103*size-y)/.561)
    const strain=.064*sin(c.time*4.19)
    const watch=s.phase==='lift'?offset(pin,1.032,-1.267,-.735):
      s.phase==='heave'?offset(keeperLook(role),0,1.147,0):s.phase==='fall'?
      role==='Keeper'?offset(brace,0,1.234,-.26):offset(other,0,1.267,-.146):c.g
    const shift=easeOut*(role==='Keeper'?.448:.29)
    const q=offset(base,0,0,shift)
    c.actor(role,q,PI+(role==='Keeper'?-.136:.059)*easeOut,'steady',max(.06,.673*reach),{
      hands:hands(base,reach),lean:(.094+.231*crouch+strain)*reach,
      sink:crouch*.314*reach,nod:-.099*reach,look:watch,smile:-.37,sad:true,
    })
  }
}

function arrive(c){
  const s=c.local
  s.phase='fall'
  c.prompt('')
  c.hint('')
  c.marker=null
  s.bearing=null
  s.check=offset(c.g,0,0,0)
  // If the beam is directly overhead Pip checks her flight on the nearer
  // side. Everywhere else keep the exact route, even beyond the gate.
  const distance=c.g.z-curtainZ
  s.clear=abs(distance)<.481&&c.g.y>.949?(distance>=0?.61:-.61)-distance:0
  s.load=s.level
  const tumble=c=>{
    const k=beat(c)
    return frame(p(.322+.64*k,2.037-.823*k,curtainZ+2.28),p(2.066,2.617-1.23*k,curtainZ+.243),48-7*k)
  }
  const hem=track(p(1.041,.997,curtainZ+.302),p(1.267,.941,curtainZ+.179),
    p(1.827,1.111,curtainZ+.072),34,p(1.731,1.088,curtainZ+.064))
  c.say([hold(1.34,strained(true)),hold(1.786,tumble),['Keeper','Hold it there!',hem]],()=>{
    // A skipped fall must leave a bird directly under the beam on
    // the same safe side as the last frame of a watched fall.
    clearHem(c,s,1)
    s.phase='under'
    s.level=bustle.braced
    s.stress=1.32
    c.prompt('Face the opening')
    if(c.g.z>curtainZ)c.hint('There’s room for two below the shutter.')
    c.g.speed*=.26
    c.g.climb*=.28
    c.g.yawSpeed=0
  })
}

function clearHem(c,s,strain){
  if(!s.clear)return
  c.g.z=s.check.z+s.clear*strain
  c.g.y=s.check.y+.083*sin(PI*strain)
}

function fall(c){
  const s=c.local,i=c.line.index,t=c.elapsed
  const strain=i===0?ease((t-.227)/.728):1
  s.stress=.963+.357*strain
  const hit=i===1?ease((t-.012)/.724):i>1?1:0
  const give=i===1?ease((t-.736)/.246):i>1?1:0
  const brace=i===1?ease((t-.982)/.59):i>1?1:0
  s.level=s.load-(s.load-bustle.braced-.249)*hit-.398*give+.149*brace
  if(strain>.1&&!s.snap){c.sound('rustle',pin);s.snap=true}
  if(give>.037&&!s.hit){c.sound('footfall',other);c.sound('water',water);s.hit=true}
  clearHem(c,s,strain)
  c.companion=s.wake.follow(c,.307)
  braceBlind(c)
}

function ahead(c){
  const s=c.local
  const z=max(brace.z,s.mullai-2.061*c.t)
  const k=ease((z-brace.z)/4.12)
  const pos=p(brace.x+.379*k,brace.y,z)
  const look=offset(brace,0,1.113,-.386)
  c.actor('Gardener',pos,PI,z>brace.z?'walk':'idle',1,{look,lean:z>brace.z?.119:.033,sad:true})
  const ak=max(other.z,s.keeper-2.241*c.t)
  c.actor('Keeper',p(other.x,other.y,ak),-PI+.044,ak>other.z?'walk':'idle',1,
    {look,lean:.118,sad:true})
}

export const escape={
  title:'Room for two',
  setup(c){
    const s=c.local
    lowerRiver(c)
    if(c.fresh){
      c.spawn(mark,offset(mark,0,0,1))
    }
    s.wake=c.arrival?.wake??wake(p(-.094,1.553,32.442),PI)
    s.keeper=c.arrival?.keeper??8.285
    s.phase='run'
    s.water=c.arrival?.water??.198
    s.level=bustle.up-.274
    s.mullai=c.arrival?.mullai??13.83
    c.prompt('Face the way out')
    c.hint('He’s following your flight.')
    c.sound('wing',s.wake.position)
  },
  before(c,dt,input){
    orient(c,input)
    const s=c.local,g=c.g
    const surf=g.y-s.water
    if(g.speed>2&&surf<.771&&g.z>9.15&&input.thrust>=0){
      g.speed=min(9.74,g.speed+2.713*dt)
      if(!s.skim){c.sound('water');s.skim=true}
    }
  },
  action(c,key){
    if(key==='main'){
      listenFor(c,c.local.phase==='run'?p(-.579,1.39,12):water,'water')
    }
    if(key==='call'){
      c.sound('reply',c.local.wake.position,'First bird')
      c.local.called=true
    }
    if(key==='land'&&c.height(c.g.x,c.g.z)<deck)return true
  },
  draw(c){
    const s=c.local
    s.moored()
    if(s.phase==='fall'&&c.line){fall(c);s.art.animate(c.time);return}
    s.art.animate(c.time)
    if(s.phase==='run')ahead(c)
    else braceBlind(c)
    c.companion=s.wake.follow(c,s.phase==='run'?.54:.41)
  },
  update(c,dt){
    const s=c.local,g=c.g
    s.water=min(.383,s.water+.0227*dt)
    const high=clamp((s.water-.19)/.152)
    s.stress=.601+.362*high
    s.level=bustle.up-.274-.218*high+.034*sin(6.391*c.time)
    if(high>.39&&!s.warning){s.warning=true;c.sound('water',pin)}
    if(high>.76&&!s.groan){s.groan=true;c.sound('pin',pin)}
    // A slow pilot may reach the lintel after the shutter falls.
    if(g.z<beam+.2&&!s.drain){
      s.drain=true
      s.dive=g.y<1.104&&g.x<=.824&&g.x>=-2.664
      c.flags.drainPath=g.x>1.12?'walkway':s.dive?'water':'high'
      c.sound('reply',s.wake.position,'First bird')
    }
    if(g.z<roots&&s.drain&&!s.lift)s.lift=s.dive&&g.y>1.46
    if(s.phase==='under'){
      s.stress=1.32
      s.level=bustle.braced+.023*sin(4.71*c.time)
      if(g.z<curtainZ-.921&&s.wake.position.z<curtainZ-.035){
        c.flags.birdDive=!!s.dive
        c.flags.birdLift=!!s.lift
        c.relay={friend:s.wake.position,water:s.water}
        c.companion=null
        c.next()
      }else if(g.z<curtainZ-.921)c.hint('Give him a moment to get through.')
      else if(g.z>beam)c.hint('Over the lintel, under the dripping stones or along the walkway.')
      else if(g.z>roots)c.hint('Pull up over the roots.')
      else c.hint('Fly low under the shutter.')
      return
    }
    // Water, time and the two people reaching the winch govern the fall.
    // Crossing its plane is never the trigger.
    const ready=s.mullai-2.061*c.t<brace.z+.32 && s.keeper-2.241*c.t<other.z+.24
    if(high>=1&&ready)return arrive(c)
    if(g.z>=beam){
      c.hint(c.t<1.008?'He’s following your flight.':g.y>1.08?'Dive under the low lintel or bank over the walkway.':'Stay low until you clear the dripping stones.')
    }else if(g.z>roots)c.hint('Pull up over the roots.')
    else c.hint('The shutter is rattling.')
  },
}

const home=p(throat.x,1.13,throat.z-1.7)
const ledge=foothold
const station=offset(ledge,.498,-.14,-.373)
const releaseTime=1.25

// On the river side of the shutter the keeper's hands are out of reach
// of the little silk pull. His voice and the metal striking the guide
// give the player a reason to turn. Neither takes over the steering.
function lookBack(c){
  const s=c.local
  s.bearing=null
  c.marker=null
  c.shot=null
  c.hint('')
  c.prompt('')
  s.phase='heard'
  const seam=track(offset(pin,1.52,-1.19,-1.061),offset(pin,.452,-.13,-.619),
    offset(pin,.092,-.193,.043),42,offset(pin,.012,-.073,-.02))
  c.say([['Keeper','The catch is on the river side.',seam]],()=>{
    s.phase='turn'
    c.hint('Look up. The loop hangs beside the weight.')
    listenFor(c,ledge,'pin')
  })
}

// A direct line from the water to the loop can pass through the
// underside of the brass-edged tray. Hover back from the lip before
// climbing, then come forward over it and fold onto the foothold.
function settleAtPin(c,from){
  const points=[from]
  if(from.z>ledge.z-.271){
    points.push(p(from.x,from.y,ledge.z-.394))
  }
  points.push(offset(ledge,.034,.111,-.285),offset(ledge,0,.071,-.107),ledge)
  const path=new CatmullRomCurve3(points.map(q=>new Vector3().copy(q)))
  const length=path.getLength()
  for(let i=1;i<36;i++){
    const q=path.getPointAt(i/36)
    if(c.blocked(q.x,q.y+.016,q.z,.022))return
  }
  const yaw=c.g.heading,span=.393+length*.173
  return t=>{
    const u=ease(t/span),q=path.getPointAt(u)
    q.heading=turn(yaw,0,ease(u/.68))
    q.chase=q.heading
    q.pitch=.204*sin(u*2*PI)
    q.bank=-.248*sin(PI*u)
    q.speed=0
    q.climb=0
    const focus=between(offset(q,0,.007,.017),offset(loop,0,.002,-.022),ease((u-.88)/.12))
    const arm=1-ease((u-.29)/.71)
    c.shot={...frame(offset(focus,-.173-.407*arm,.044+.062*arm,-.088-.119*arm),
      focus,38+6*arm),portrait:true}
    Object.assign(c.g,q)
    return u===1
  }
}

function catchSilk(c,otherBird=false){
  const s=c.local
  s.approach=otherBird?null:settleAtPin(c,offset(c.g,0,0,0))
  if(!otherBird&&!s.approach){
    c.toast('Come round to the front of the ledge.')
    return
  }
  s.phase='catch'
  s.help=otherBird
  if(!otherBird)c.perched=false
  s.started=c.t
  c.marker=null
  s.bearing=null
  c.lock=true
  c.hint('')
  c.prompt('')
  c.sound('wing',loop)
}

function closeBill(c){
  const s=c.local
  const stretch=clamp(s.tug??0)
  const close=s.phase==='grip'?ease((c.t-s.atPin)/.57):1
  const target=offset(loop,0,.002+.01*close,-.022-.03384*close-drawLength*stretch)
  return {...frame(offset(target,-.173+.026*close-.041*stretch,.044-.03*close+.016*stretch,
    -.088+.082*close-.018*stretch),target,38-3*close),portrait:true}
}

function answer(c){
  const s=c.local
  s.phase='grip'
  s.atPin=c.t
  s.tug=0
  c.lock=false
  c.coasting=true
  if(!s.help)c.spawn(ledge,p(ledge.x,ledge.y,ledge.z+1),true)
  c.sound('tap',pin)
  c.shot=closeBill
  c.hint('The pin is still bearing the weight.')
  c.prompt(s.help?'Answer him':'Signal for a lift')
  c.callLabel='Call to Mullai'
}

// Take up the slack only after the people lift the beam. The stage mark
// is on the mandible, so the bird and the bottom of the loop travel the
// same ten centimetres on a weak pull as they do on a continuous one.
function ask(c){
  const s=c.local
  c.variant=s.help?'other':'pip'
  s.phase='lift'
  c.shot=null
  c.prompt('')
  c.hint('')
  c.callLabel=''
  c.sound('call',ledge)
  const lift=track(p(1.118,1.622,curtainZ+.071),p(1.176,1.69,curtainZ+.063),
    p(1.739,1.669,curtainZ+.391),43,p(1.691,1.729,curtainZ+.391))
  c.say([['Mullai','A little higher.',compose(lift,.813,-.059)]],()=>{
    s.phase='pull'
    s.liftAt=c.t
    c.shot=closeBill
    c.callLabel=s.help?'Call to him':'Signal again'
    c.hint(s.help?'Give him the last note.':c.touch?'Drag up to draw the pin.':'Hold S to pull back, or rise to draw the pin.')
    c.prompt(s.help?'Whistle':'Pull together')
  })
}

function work(c,dt,input){
  const s=c.local
  const t=c.t-s.liftAt
  const gain=.5+.5*cos(t*2.038)
  s.lift=.16+.84*ease((gain-.097)/.641)
  const shove=s.help?0:clamp(max(-(input.thrust??0),input.lift??0))
  if(shove>.09)s.guided=false
  const strain=s.guided?1:shove
  const gainful=s.lift>.36
  const prior=s.tug
  if(strain&&gainful){
    s.tug=clamp(s.tug+dt*strain*1.32*(.51+.49*s.lift))
    s.contact=true
    if(!s.guided)c.flags.handPulled=true
  }else s.tug=max(0,s.tug-dt*(strain?.03:.156))
  if(s.tug>prior&&prior<=.013&&!s.scrape){s.scrape=true;c.sound('rustle',pin)}
  if(!s.help&&t>1.16){
    c.hint(!gainful?'Wait for the beam to lift.':s.tug>.17?'Keep pulling.':c.touch?'Drag up to pull.':'Pull back with S or rise.')
  }
  if(!s.help&&s.lift>.78&&t>(s.strainAt??1.5)){
    s.strainAt=t+2.53
    c.sound('footfall',brace)
  }
  if(s.tug>=1)heave(c)
}

function heave(c){
  const s=c.local
  s.phase='heave'
  c.shot=null
  c.callLabel=''
  c.prompt('')
  c.hint('')
  c.sound('pin',pin)
  // Keep the lens, focus and silk on the very last playable pose.
  // The bird's recoil carries the camera away from the ledge.
  const last=closeBill(c)
  const loose=offset(loop,-.158,.038,-.455-drawLength)
  const out=offset(loose,-.414,.141,-.293)
  const tension=c=>{
    const t=beat(c)
    return {...frame(between(last.eye,out,t),between(last.target,loose,t),last.fov+4*t),portrait:true}
  }
  const counter=c=>{
    const t=beat(c)
    return frame(offset(pin,.671+.82*t,.27-.622*t,-.821-1.037*t),
      offset(pin,-.157+.554*t,-.063-1.29*t,0),48)
  }
  const aftermath=compose(carry(frame(p(.419,.941,6.173),p(2.114,1.628,8.205),38),
    frame(p(.836,1.554,6.786),p(2.209,1.922,8.29),36),2,3,.14,.91),1.089,.013)
  c.say([
    hold(releaseTime,tension),
    hold(1.986,counter),
    ['Mullai','What will you tell the king?',aftermath],
    ['Keeper','The river came up too fast.',aftermath],
  ],()=>{
    c.flags.pipPulled=!s.help
    s.level=bustle.up
    s.pull=2
    s.taut=0
    c.grip=null
    c.perched=false
    s.phase='release'
    s.flightStart=c.time
    c.lock=c.coasting=false
    c.shot=null
    if(!s.help){
      c.spawn(offset(ledge,-.158,.03,-.54),p(-.379,1.37,-3.61))
      c.g.speed=2.72
      c.g.climb=-.97
    }
    s.homeAt=c.t
    c.sound('wing')
    c.hint('Back through the roots to the open river.')
  })
}

function freePin(c){
  const s=c.local,i=c.line?.index??-1,t=c.elapsed
  const free=s.phase==='heave'
  const lift=s.phase==='grip'?0:s.phase==='lift'?ease((t-.651)/1.1):s.lift??1
  const taut=ease((c.t-s.atPin)/.47)
  const tug=s.tug
  const slip=!free?0:i===0?ease(t/1.158):1
  const rise=!free?0:i===0?ease((t-.09)/1.079)*.149:i===1?.149+.851*ease(t/1.82):1
  const drop=!free?0:i===0?clamp((t-.063)/.64):1
  s.pull=tug+drop
  s.level=bustle.braced+.117*lift+(bustle.up-bustle.braced-.117*lift)*rise
  if(rise>.13&&!s.rise){s.rise=true;c.sound('rustle',pin)}
  const q=offset(ledge,-.158*slip,.006*sin(PI*tug)+.03*slip,
    .019*taut-drawLength*tug-.456*slip)
  const weight=taut*(1-ease(drop*9))
  s.taut=weight
  const grip=weight?{point:silkAt(tug,taut),pointed:true,weight}:null
  if(s.help){
    c.bird('Royal',q,-.42*slip,tug<.043,1.08,{grip})
  }else{
    c.grip=grip
    c.perched=tug<.043
    Object.assign(c.g,q,{heading:-.429*slip,bank:-.37*sin(PI*slip),
      pitch:-.112*taut+.14*slip,speed:-.908*sin(PI*tug)})
    c.bird('Royal',station,-1.059,false,1.08)
  }
  const shift=i===2?beat(c):i>2?1:0
  if(i<2)braceBlind(c)
  else{
    c.actor('Gardener',offset(brace,0,0,.29),turn(PI,1.602,shift),'idle',1,
      {look:offset(other,0,1.492,.46),sad:true,smile:-.145})
    c.actor('Keeper',offset(other,0,0,.448),turn(PI,4.654,shift*.89),'idle',1,
      {look:offset(brace,0,1.422,.29),sad:true,smile:i===3?.082:-.171})
  }
}

// Follow a safe, continuous line through the same wet stones. Pip can
// either take her own line home or fly with the other bird. A single
// steering input leaves the shared glide with her speed intact.
export const returnLine=new CatmullRomCurve3([
  [-2.98,3.071,6.44],[-1.634,2.721,4.82],[-.414,1.809,2.743],
  [-.541,1.481,-1.13],[-.288,1.389,-3.49],[.054,1.04,-6.714],
  [.26,.831,-11],[.141,1.291,-16.751],[.068,1.182,-20.796],
  [-.139,1.012,-23.13],[-1.58,.798,-25.921],[-3.27,1.077,-28.54],
  [home.x,home.y,home.z],
].map(a=>new Vector3(...a)))
const trackLength=returnLine.getLength()
const route=returnLine.getSpacedPoints(160)
function returningFlight(c,dt){
  const s=c.local
  let best=Infinity
  for(let i=0;i<route.length;i++){
    const d=distance(c.g,route[i])
    if(d<best){best=d;s.nearest=i/160}
  }
  s.gap=best
  if(s.glide){
    if(s.merge){
      if(s.merge(c.g,dt))s.merge=null
    }else{
      s.u=clamp(s.u+dt*(6.65+.839*cos(PI*s.u))/trackLength)
      const at=returnLine.getPointAt(s.u)
      const dir=returnLine.getTangentAt(s.u)
      const ahead=returnLine.getTangentAt(min(1,s.u+.041))
      const yaw=atan2(-dir.x,dir.z)
      const bank=sin(atan2(-ahead.x,ahead.z)-yaw)
      Object.assign(c.g,p(at.x,at.y,at.z),{heading:turn(c.g.heading,yaw,1),chase:turn(c.g.chase,yaw,1-exp(-7*dt)),
        pitch:dir.y,bank:max(-.462,min(.462,bank*2.36)),speed:6.65,climb:dir.y*6.65})
    }
  }
  s.leading=min(1,max(s.leading??0,s.nearest+.026)+(dt/trackLength)*clamp((s.nearest+.115-(s.leading??0))*14)*7.62)
  if(inMouth(c.g,throat)&&c.g.z<=throat.z-.046){
    const g=c.g
    c.relay={x:g.x+cutDelta.x,y:g.y,z:g.z+cutDelta.z,
      heading:g.heading,chase:g.chase,speed:g.speed,pitch:g.pitch,bank:g.bank,climb:g.climb}
    c.next()
    return
  }
  c.prompt(s.glide?'Take the lead':best<1.856?'Fly with him':'')
  if(s.glide)c.hint('')
  else if(c.g.z> -3.6)c.hint('Under the roots, then follow him out.')
  else if(c.g.z> -21.93)c.hint('Beyond the broken pier, look for daylight.')
  else c.hint('Out through the water gate.')
}

function turnHome(c,key){
  const s=c.local
  if(key==='call'){
    const u=min(1,(s.nearest??0)+.127)
    listenFor(c,returnLine.getPointAt(u),'reply')
  }else if(key==='main'){
    if(s.glide){s.glide=c.coasting=false;return}
    if(s.gap>1.86||s.nearest==null)return
    s.u=min(.997,s.nearest+.024)
    const mark=returnLine.getPointAt(s.u)
    const yaw=aim(mark,returnLine.getPointAt(min(1,s.u+.014)))
    s.merge=glidePath(c.g,mark,{height:c.height},true,yaw)
    s.glide=c.coasting=true
    s.bearing=null
  }
}

export const returning={
  title:'The river side',
  setup(c){
    const s=c.local
    lowerRiver(c)
    s.phase='turn'
    s.water=c.arrival?.water??.337
    s.level=bustle.braced
    if(c.fresh)c.spawn(p(-.58,.736,6.62),mouth)
    s.friend=offset(c.arrival?.friend??p(-.634,.611,7.31),0,0,0)
    s.wake=wake(s.friend,PI)
    c.hint('')
    c.sound('rustle',pin)
  },
  before(c,dt,input){
    const s=c.local
    if(s.glide&&(input.lift||input.thrust||input.turn||input.boost)){
      s.glide=c.coasting=false
      c.prompt('')
    }
    if(!c.lock)orient(c,input)
  },
  action(c,key){
    const s=c.local
    if(s.phase==='release')return turnHome(c,key)
    if(s.phase==='grip'){
      if(key==='main'||key==='call')ask(c)
      return true
    }
    if(s.phase==='pull'){
      if(key==='call')s.liftAt=c.t
      if(key==='main'||s.help&&key==='call')s.guided=true
      return true
    }
    if(s.phase!=='turn')return true
    if(c.distance(ledge)<1.78&&['call','land','main'].includes(key)){
      catchSilk(c)
      return true
    }
    if(c.g.z< -6.22&&['call','main'].includes(key)){
      catchSilk(c,true)
      return true
    }
    if(key==='call'||key==='main'){
      if(!s.looked){s.looked=true;lookBack(c)}
      else listenFor(c,ledge,'pin')
    }
  },
  update(c,dt,input){
    const s=c.local,g=c.g
    if(s.phase==='release')return returningFlight(c,dt)
    if(s.phase==='catch'){
      if(s.help?c.t-s.started>.582:s.approach(c.t-s.started))answer(c)
      return
    }
    if(s.phase==='grip'){
      if(!s.help&&(input.thrust<0||input.lift>0)&&c.t-s.atPin>.26)ask(c)
      return
    }
    if(s.phase==='pull'){work(c,dt,input);return}
    s.water=min(.391,s.water+dt*.0028)
    s.level=bustle.braced+.036*sin(c.time*3.739)
    const far=g.z< -6.22,near=c.distance(ledge)<1.78
    if(c.t>1.21&&!s.called){
      s.called=true
      c.sound('pair',brace,'Mullai')
    }
    if(c.t>2.79&&!s.answer){
      s.answer=true
      c.sound('reply',loop,'First bird')
    }
    if(c.t<.78)return
    if(c.t>1.183)c.prompt(near?'Catch the silk':far?'Answer him':s.looked?'Face the loop':'Look back')
    c.hint(near?'A red silk loop, like the one in the gallery.':far?'He’s flown back to the shutter.':
      c.t<4?'Two notes, behind you.':g.y<2.04?'The pin is high on the river side of the shutter.':'The first bird is beside the red loop.')
    if(c.t>7.63&&!s.bearing&&!near&&!far)c.marker=ledge
    if(near||far)c.marker=null
  },
  draw(c){
    const s=c.local
    s.moored()
    if(['grip','lift','pull','heave'].includes(s.phase))freePin(c)
    else if(s.phase==='release'){
      const t=c.time-s.flightStart
      const f=returnLine.getPointAt(s.leading??.041)
      const d=returnLine.getTangentAt(s.leading??.041)
      c.bird('Royal',f,atan2(d.x,d.z),false,1.08)
      c.actor('Gardener',p(brace.x,brace.y,curtainZ+.684-min(7.047,1.36*t)),PI,'walk',1,{look:mouth})
      const walk=min(7.53,max(0,t-1.093)*1.631)
      c.actor('Keeper',p(other.x,other.y,curtainZ+.86-walk),turn(4.654,PI,ease(t/1.262)),
        walk>0&&walk<7.53?'walk':'idle',1,{look:mouth})
    }else{
      const k=ease((c.t-.19)/2.96)
      const at=between(s.friend,station,k)
      at.z-=1.56*sin(PI*k)
      const grab=s.phase==='catch'&&s.help?ease((c.t-s.started)/.582):s.phase==='grip'&&s.help?1:0
      const reach=between(at,ledge,grab)
      reach.y+=.177*sin(PI*grab)
      c.bird('Royal',reach,turn(PI,-.973,k)*(1-grab),grab>=1,1.08)
      braceBlind(c)
    }
    s.art.animate(c.time)
  },
}
