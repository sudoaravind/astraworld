import {CatmullRomCurve3, Vector3} from '../vendor/three.js'
import {wetted,waterline} from './waterline.mjs'
import {aim} from '../story/flight.mjs'
import {hold} from './direction.mjs'
import {driftwood,ferryLog as bough} from './river-drift.mjs'
import {buildQuay,quayBlocked,quayHeight} from './palace-quay.mjs'
import {buildInlet,inMouth,inlet,inletBlocked,cutDelta} from './inlet.mjs'
import {skiff} from './river-skiff.mjs'
import {between,offset,frame,point as p,clamp,ease} from './river-camera.mjs'
import {listenFor,orient} from './crosswind.mjs'

const {sin,cos,atan2,PI,min,max,hypot}=Math
const track=pts=>new CatmullRomCurve3(pts.map(a=>new Vector3(...a)))
// Run below the pink trees, out past the awnings, then turn into the
// tributary on the west side of the landing, clear of the stone steps.
const path=track([[49.1,0,50.94],[39,0,53.5],[28,0,55.01],[13,0,55.71],[-6.1,0,55.97],
  [-11.12,0,56.74],[-14.03,0,58.96],[inlet.x,0,61.2],[inlet.x,0,64.9]])
export const approach=path.getLength()
const length=approach
const south=p(17.61,.86,51.862)
const north=p(17.61,.86,58.263)
const nearBank=g=>g.z>bough.z?north:south

// Offset the skiff across the channel only after the decision. Ease both
// tracks back onto one centre line in time for the narrow river gate.
export function riverCourse(distance,side=0){
  const at=d=>{
    const q=path.getPointAt(clamp(d/length))
    const bank=ease((27.74-q.x)/8.43)*ease((q.x-4.9)/9.11)
    if(side)q.z=blendBank(q.z,side>0?north.z:south.z,bank)
    return q
  }
  const pos=at(distance),b=at(distance+.17),a=at(distance-.17)
  return Object.assign(pos,{axis:atan2(b.x-a.x,b.z-a.z)})
}
const blendBank=(a,b,t)=>a+(b-a)*t
const station=(s,x,y,z)=>{
  const {axis}=s.boat
  return offset(s.boat,x*cos(axis)+z*sin(axis),y,z*cos(axis)-x*sin(axis))
}
const stepOff=p(51.67,5.83,44.35)
const launchLine=p(49.1,1.29,50.94)

export function pilot(c,look,amount=1){
  const s=c.local
  const {bow,feet,hands,lean,work}=s.mount(s.boat,s.rowing)
  const at=station(s,0,1.05,3.76)
  const watcher=look??at
  if(amount>0)c.actor('Gardener',feet,s.boat.axis,'row',amount,
    {look:watcher,hands,lean,roll:-.025*work,sad:true,smile:-.27})
  s.bow=bow
  s.rowingWork=work
}

export function onProw(s,behind=0,wide=1){
  return frame(station(s,.714+(2.19+1.76*wide)*behind,1.46+behind*(.25+1.27*wide),
    .604-3.914*behind),station(s,0,1.086,2.08+wide*.53),49+4*wide)
}

function travel(c){
  const s=c.local,b=s.boat
  s.drift.update(c.time)
  if(s.phase==='basket')s.distance=min(length-5.68,s.distance+c.dt*.329)
  const progress=clamp(s.distance/length)
  Object.assign(b,riverCourse(s.distance,s.side))
  s.rowing=s.phase==='channel'&&s.distance<s.limit-.047
  pilot(c,s.phase==='basket'||s.phase==='inspect'?c.g:null)
  s.pressure(b,b.axis,c.time,s.rowing?1:.16)
  if(s.boarded){
    const f=ease((c.time-s.boarded)/s.duration)
    const q=between(s.from,s.bow,f)
    q.y+=.69*sin(PI*f)
    const turn=s.phase==='basket'?ease((c.time-s.talkAt)/.7)*(1-ease((c.time-s.talkAt-4.6)/.68)):0
    const angle=-b.axis-s.face,rest=s.face+atan2(sin(angle),cos(angle))*f
    Object.assign(c.g,q,{heading:rest+turn*2.75,chase:rest,speed:0,climb:0,pitch:-.242*sin(PI*f),
      bank:-.33*sin(2*PI*f)})
    c.perched=f>.971
    if(!c.line){
      const behind=1-ease((progress-.63)/.28)
      const wide=ease((progress-.037)/.31)
      c.shot=onProw(s,behind,wide)
    }
  }
}

function launch(c){
  const s=c.local
  s.boarded=null
  c.coasting=false
  c.lock=false
  c.shot=null
  c.prompt('')
  c.spawn(offset(c.g,0,.044,0),inlet)
  c.g.speed=3.16
  c.g.climb=.41
  c.sound('wing')
}

function wicker(c){
  const s=c.local
  s.phase='basket'
  s.talkAt=c.time
  c.flags.riverBasket=true
  c.prompt('')
  c.hint('')
  c.shot=null
  c.say([
    ['Pip','Is that the basket?',()=>frame(station(s,-.56,.83,1.15),station(s,0,.227,.631),38)],
    ['Mullai','I could feel his heart through the wicker.',()=>{
      const d=ease(c.elapsed/3.24)
      return frame(station(s,.711-.22*d,1.48+.159*d,1.021-.53*d),station(s,.019,1.579,-.067),36)
    }],
  ],()=>{s.phase='channel'})
}

function blocked(c,...args){
  return inletBlocked(...args)||quayBlocked(...args)||!!c.local.drift?.blocked(...args)
}

function sight(c){
  const t=ease(c.elapsed/2.84)
  return frame(between(p(21.825,.914,52.17),p(20.517,1.43,52.39),t),
    between(p(17.99,.324,54.387),p(17.713,.424,55.212),t),41-3*t)
}

function whichSide(c,call=false){
  const s=c.local,g=c.g
  if(s.side)return
  const d=Math.abs(g.z-bough.z)
  const near=Math.abs(g.x-bough.x)<(call?9.52:3.62)
  // A low pass is legible from the skiff. A high crossing needs a call.
  const clear=(near&&d>1.998&&d<5.287&&g.y<(call?7.1:2.68))
  const beyond=g.x<8.44&&g.z>48.2&&g.z<62.4
  if(!clear&&!(call&&beyond))return
  s.side=g.z>bough.z?1:-1
  c.flags.riverBank=s.side
  c.marker=null
  s.bearing=null
  s.quick=c.t+5.24
  c.sound('paddle',s.boat)
  c.toast(s.side>0?'Mullai steers close to the quay.':'Mullai swings out toward the bank.')
}

export const crossing={
  title:'Along the palace wall',
  height:(c,x,z)=>quayHeight(x,z),
  blocked,
  setup(c){
    const s=c.local
    c.sun='morning'
    c.dayPhase=.375
    c.storm=s.weather=c.arrival?.storm??.539
    if(!c.inlet)buildInlet(c)
    if(!c.quay)buildQuay(c)
    s.mount=skiff(c,wetted(c.gardens))
    s.pressure=waterline(c.root,3.47,5.51)
    s.boat=p(49.1,0,50.94)
    s.distance=0
    s.phase='inspect'
    s.side=c.flags.ferryGap||0
    if(s.side)c.flags.riverBank=s.side
    s.limit=21.02
    s.drift=driftwood(c)
    if(c.fresh)c.spawn(stepOff,launchLine)
    c.sound('rain',bough)
    c.say(s.side?[
      ['Pip',s.side>0?'Keep close to the quay. There’s room.':'Keep to the near bank. There’s a gap.',sight],
    ]:[
      hold(2.84,sight),
      ['Mullai','Pip, can we get past that tree?',()=>{
        const k=ease(c.elapsed/2.63)
        return frame(station(s,-.841+.263*k,1.562+.116*k,1.117-.333*k),station(s,.012,1.546,.049),41-3*k)
      }],
    ],()=>{
      s.phase='channel'
      c.perched=false
      c.g.speed=2.21
      c.g.climb=-.657
      c.g.heading=c.g.chase=aim(c.g,launchLine)
      if(s.side)s.quick=c.t+7.31
      c.hint(s.side?'Mullai takes the gap you found. The boat landing is under the red cloth.':
        'Dive to the skiff, then fly low through either gap beside the fallen tree.')
      c.prompt(s.side?'Face the arch':'Face the tree')
    })
  },
  before(c,dt,input){
    const s=c.local
    if(s.boarded&&c.time>s.boarded+s.duration&&(input.lift||input.thrust||input.turn||input.boost))launch(c)
    if(s.boarded)return
    orient(c,input)
    if(skim(c)){
      c.g.reserve=min(1,c.g.reserve+dt*.65)
      c.g.speed=min(14.31,c.g.speed+dt*3.26)
    }
  },
  action(c,key){
    const s=c.local
    if(s.boarded){
      if(c.time<s.boarded+s.duration)return true
      if(key==='main'||key==='land')launch(c)
      else if(!c.flags.riverBasket&&(key==='call'||key==='alt'))wicker(c)
      return true
    }
    if(key==='call'){
      whichSide(c,true)
      if(!s.side)c.sound('water',nearBank(c.g))
      else c.sound('echo',inlet)
      return
    }
    if((key==='main'||key==='land')&&s.side&&s.bow&&c.distance(s.bow)<5.68&&s.distance<length-6.6){
      s.boarded=c.time||.01
      s.face=c.g.heading
      c.marker=null
      s.bearing=null
      s.from=p(c.g.x,c.g.y,c.g.z)
      s.duration=.54+.093*c.distance(s.bow)
      c.sound('wing')
      c.coasting=true
      c.lock=false
      return true
    }
    if(key==='main'){
      const mark=s.side?inlet:c.g.x>29?bough:nearBank(c.g)
      listenFor(c,mark,s.side?'echo':'water')
      return true
    }
  },
  update(c,dt){
    const s=c.local
    const g=c.g
    if(!s.side){
      whichSide(c)
      // A pilot who crosses well above the river can still go straight
      // inside. Mullai checks the passage herself, at half speed.
      if(!s.side&&g.x<5.21&&g.z>44&&g.z<70){
        s.side=-1
        s.cautious=true
      }
    }
    const approach=s.distance
    const progress=approach/length
    s.limit=s.side?length-2.69:21.02
    const rate=s.cautious&&s.distance<44?2.12:c.t<s.quick?4.27:2.87+.67*ease((.92-progress)/.31)
    s.distance=min(s.limit,s.distance+dt*rate*(1+.047*sin(c.time*3.76)))
    c.storm=s.weather+(.749-s.weather)*ease(c.t/26)
    if(s.boarded){
      if(c.time>=s.boarded+s.duration)c.prompt('Take flight',c.flags.riverBasket?'':'Ask about the basket')
      else c.prompt('')
      c.hint('')
    }else{
      const land=s.side&&s.bow&&c.distance(s.bow)<5.68&&s.distance<length-6.6
      c.prompt(land?'Land on the skiff':s.side?'Face the arch':g.x>29?'Face the tree':'Face the nearer gap')
      const d=c.distance(inlet)
      if(!s.side){
        if(g.x<16)c.hint('Call from clear water to show Mullai the way through.')
        else if(g.x<30)c.hint('Fly low between the tree and either bank. Call if you cross high.')
        else if(c.t>3)c.hint('The fallen tree is caught beside the ferry steps.')
      }else if(d<16)c.hint(g.y>2.4?'Come down under the roots.':'The current turns under the arch.')
      else c.hint(land?'Rest on the prow or fly ahead to the water gate.':'Past the market, look for the red cloth at the waterline.')
      if(skim(c)&&!s.skim){
        s.skim=true
        c.sound('water')
      }
    }
    if(inMouth(g)&&g.z>=inlet.z+.16){
      const transformed=offset(g,-cutDelta.x,0,-cutDelta.z)
      c.relay={...transformed,speed:g.speed,heading:g.heading,climb:g.climb,bank:g.bank,
        chase:g.chase,pitch:g.pitch,boarded:!!s.boarded,approach,bankSide:s.side,
        oarTime:c.time-c.dt,rowingWork:s.rowingWork,strokeAfter:(s.strokeAt??0)-c.time+c.dt}
      c.flags.skimmedCrossing=!!s.skim
      c.next()
    }else if(s.distance>=length-2.69&&s.boarded)launch(c)
  },
  draw:travel,
}

function skim(c){
  const g=c.g
  return !c.perched&&g.y<.69&&g.speed>3&&g.z>50&&g.z<60&&g.x> -9
}
