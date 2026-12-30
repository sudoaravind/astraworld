import {cascadePools} from '../story/sites.mjs'
import {paint,workshop,light,gold,ink} from '../story/landmark-paint.mjs'
import {point,frame,offset,between,ease,clamp} from './river-camera.mjs'
import {listenFor,orient} from './crosswind.mjs'
import {hold} from './direction.mjs'
import {wingSpray} from './river-skim.mjs'
import {wingFlash,newBasket} from './home-art.mjs'

const {sin,cos,abs,atan2,hypot,PI,min,max}=Math

// The clink comes from an ordinary water vessel. The handle, turned rim
// and the keeper's grip share a pivot even while he looks away.
function pitcher(c){
  const pen=workshop(c.root,paint(c.gardens),point(0,0,0))
  const bronze=0xa35a28,clay=0x803925
  pen.turned(0,0,0,[[-.349,.001,ink],[-.35,.074,bronze],[-.344,.078,gold],
    [-.338,.074,clay],[-.315,.098,bronze],[-.288,.114,0xd4872f],[-.26,.118,gold],
    [-.239,.114,0xd88523],[-.233,.116,light],[-.229,.112,bronze],[-.226,.112,light],
    [-.222,.11,bronze],[-.199,.084,gold],[-.19,.067,0xe29931],[-.18,.062,bronze],
    [-.16,.061,clay],[-.157,.069,light],[-.149,.072,bronze],[-.146,.068,light],
    [-.147,.061,gold],[-.158,.055,bronze],[-.191,.055,0x255758]],40)
  pen.rod([-.054,0,0],[.054,0,0],.012,clay,12)
  for(const side of [-1,1]){
    pen.rod([side*.042,0,0],[side*.056,0,0],.013,light,12)
    let a=[side*.056,0,0]
    for(let i=1;i<=16;i++){
      const t=i/16
      const b=[side*(.054+.071*sin(t*PI*.59)),-.247*(1-cos(t*PI*.5)),0]
      pen.rod(a,b,.006,gold,8,false)
      a=b
    }
    pen.rod([side*.103,-.247,0],[side*.13,-.247,0],.016,bronze,12)
    pen.rod([side*.13,-.247,0],[side*.135,-.247,0],.009,light,12)
  }
  return pen.finish('Hammered brass · drinking water')
}

function witness(c){
  const x=152.456,z=88.105
  const feet=point(x,c.height(x,z)+.021,z)
  const jar=pitcher(c)
  const rim=offset(feet,-.16,.26,.59)
  let lift=0,look=0,watch,called,tap,answer,rise,back,head
  const gaze=()=>{
    const k=ease((c.time-watch)/2.897)
    const mark=head?head.getWorldPosition(jar.position.clone()):offset(feet,0,1.1,.277)
    const from=offset(feet,.388,.535,1.69),to=offset(feet,-.309,1.164,1.054)
    const eye=between(from,to,k)
    const target=between(offset(rim,.051,.427,.013),offset(mark,-.026,-.032,.007),k)
    return {...frame(eye,target,44-6*k),portrait:true}
  }
  function leave(){
    c.shot=null
    watch=null
    c.callLabel=''
    c.prompt('')
    c.hint('')
  }
  const hands=()=>[{
    mark:jar.position,shaft:offset(jar.position,-.09,0,0),pole:-.64,weight:1,curl:.93,
  }]
  return {
    feet,rim,
    get watching(){return watch!=null},
    before(input){
      if(watch==null)return
      if((input.lift||input.thrust||input.turn||input.boost)&&c.time-watch>.26)return leave()
      if(c.g.speed>.27)input.thrust=-1
    },
    draw(){
      const {g,time}=c
      const distance=c.distance(feet)
      const seen=c.t>.01&&(distance<15.9||called)
      if(seen)rise??=time
      const t=rise?time-rise:0
      if(!tap&&c.t>.1&&distance<20.1){tap=time;c.sound('tap',rim)}
      if(tap&&time-tap>.34&&!answer){answer=true;c.sound('tap',rim)}
      if(t>.19&&!back){back=true;c.sound('water',rim)}
      lift=ease((t-.089)/1.21)
      const glance=watch!=null?called!=null:seen||t>0&&t<5.624
      look+=((glance?1:0)-look)*(1-Math.exp(-(glance?4.64:1.39)*c.dt))
      const turn=atan2(g.x-feet.x,g.z-feet.z)
      const yaw=max(-.55,min(.59,turn))*.47*look
      const dx=-.158,dz=.58-.167*lift
      jar.position.set(x+dx*cos(yaw)+dz*sin(yaw),.291+.446*lift+.013*sin(2.1*time),z+dz*cos(yaw)-dx*sin(yaw))
      jar.rotation.set(-.21*(1-lift)+.03*sin(time*2.96),yaw,.05*sin(t*5.72)*lift)
      const toward=between(offset(feet,0,1.1,.264),g,1/max(1,distance))
      toward.y=min(toward.y,feet.y+1.596)
      const attention=between(rim,toward,look)
      const actor=c.actor('Keeper',feet,yaw,'kneel',1,{
        hands:hands(),lean:.41-.38*lift,sink:.129*(1-lift),look:attention,
        smile:called?-.32:.06,nod:called?.077*sin(PI*ease((time-called)/1.117)):0,
      })
      head??=actor?.getObjectByName('Head')
      if(watch!=null){
        c.hint('')
        c.prompt(called?'Fly on':'Whistle','Look away')
      }
    },
    action(key){
      const close=c.distance(feet)<15.4
      if(watch==null){
        if(!close||key!=='main'&&key!=='call')return false
        if(key==='main'){
          c.local.bearing=c.marker=null
          c.shot=gaze
          c.flags.sawKeeper=true
          watch=c.time
          c.prompt('Whistle','Look away')
          c.hint('')
          return true
        }
      }else if(key!=='call'&&(key!=='main'||called)){leave();return true}
      c.callAge=0
      called=c.time
      c.flags.fallsWhistle=true
      c.sound('pair',c.g,'Pip')
      return true
    },
  }
}

const landing=point(154.1,.31,90.11)
const water=point(141.734,.27,86.394)

export const waterfall={
  title:'Three years later',
  setup(c){
    const s=c.local,f=c.sites.falls,b=c.sites.basket
    newBasket(c)
    c.sun='dawn'
    c.dayPhase=.22
    s.top=offset(cascadePools[0],0,2.72,0)
    c.spawn(s.top,f)
    s.flash=wingFlash(c)
    s.witness=witness(c)
    s.spray=wingSpray(c.root)
    const move=(a,b,k)=>frame(between(a.eye,b.eye,k),between(a.target,b.target,k),a.fov+(b.fov-a.fov)*k)
    const shot=(at,x,y,z,lens)=>frame(offset(at,x,y,z),at,lens)
    const beat=c=>ease(c.elapsed/c.line.seconds)
    const empty=c=>move(shot(offset(b,0,.084,.008),-.355,.198,.313,36),
      shot(offset(b,0,.102,.011),-.186,.074,.201,38),beat(c))
    const returnFlight=c=>{
      const focus=offset(c.g,.013,.009,.018)
      return move(shot(focus,-.142,-.048,.102,40),shot(focus,.293,.212,.298,53),beat(c))
    }
    const reveal=c=>move(shot(offset(f,3,1,3),-15,6.4,-11,42),
      shot(offset(f,8,3.4,7),-12,4.1,-11,43),beat(c))
    c.say([
      ['Intertitle','Three years later',empty],
      hold(2.69,reveal),
      hold(2.78,returnFlight),
    ],()=>{
      c.spawn(s.top,f)
      c.hint(c.touch?'Dive down the falls. Drag down through the spray.':'Dive through the spray with W and Shift.')
    })
  },
  before(c,dt,input){
    const {local:s,g}=c
    s.witness.before(input)
    orient(c,input)
    if(c.perched||input.thrust<=0||c.distance(c.sites.falls)>22)return
    const h=g.y-c.height(g.x,g.z)
    if(h>2.3)return
    // A cushion of air just over the falls. Keep the full dive available
    // until the tips are close to the white water.
    input.lift=min(1,(input.lift||0)+.84*(1-ease((h-.5)/1.8)))
    if(!s.riding){
      s.riding=true
      c.sound('wind')
    }
  },
  update(c,dt,input){
    const {g,local:s}=c
    const d=c.distance(landing),bank=c.distance(s.witness.feet)
    // The first sliver of morning moves with the flight out of the
    // gorge. Hovering by the bank never costs a player the dawn light.
    const openSky=ease((landing.x-g.x)/34)
    c.dayPhase=max(c.dayPhase,min(.22+.78*openSky,c.dayPhase+dt*.31))
    const downstream=c.distance(c.sites.basket)<83||hypot(g.x-landing.x,g.z-landing.z)>48
    if(downstream&&!s.witness.watching){
      c.relay={firstLight:c.dayPhase}
      c.sound('reply',c.sites.basket)
      return c.next()
    }
    const wet=g.air?.spray??0
    const h=g.y-c.height(g.x,g.z)
    if(wet>.23&&h<1.68&&g.speed>4&&!c.perched){
      s.wet=c.t
      if(!s.rinsed){s.rinsed=true;c.sound('water',g)}
    }
    const skim=bank<17.44&&g.y<.413&&c.height(g.x,g.z)===0&&g.speed>6.29
    if(skim&&!s.skim){
      s.skim=c.t
      c.flags.fallsSkim=true
      c.sound('water',g)
    }
    s.spray(c.t,dt,g,skim||c.t-s.wet<.241)
    if((skim||c.t-s.wet<.727)&&input.lift>.28&&!g.fold&&g.speed>5.74&&!s.flare){
      s.flare=c.t
      g.reserve=1
      c.flags.sprayLift=true
      c.sound('wind')
    }
    if(c.t-s.flare<.528&&input.lift>0)g.climb=min(8,g.climb+dt*16.62)
    const open=ease((32-d)/21)*ease((abs(g.speed)-2)/6)
    c.wakeRange=.32*open
    if(s.witness.watching)return
    const home=g.x<148||g.z<80||c.flags.sawKeeper
    const see=bank<15.4
    const q=s.mark=home?c.sites.basket:g.y>3.97&&g.x>152?landing:water
    c.prompt(see?'Watch the bank':home?'Face the pink trees':'Face the pool',see?'Face the pink trees':'')
    if(c.t<1.93)return
    if(s.flare&&c.t-s.flare<.67)c.hint('')
    else if((skim||c.t-s.wet<.7)&&!s.flare&&bank>6.77)c.hint(c.touch?'Lift to ride the spray.':'Release Shift. Space turns dive speed into height.')
    else if(see&&!c.flags.sawKeeper)c.hint('A clink of brass between the reeds.')
    else if(home)c.hint('Fly home toward the pink trees.')
    else if(c.t>7&&g.x>155)c.hint('Follow the water down to the pool.')
    else c.hint('Level out just above the water.')
    if(c.t>11&&!s.bearing)c.marker=q
  },
  action(c,key){
    const s=c.local
    if(s.witness.action(key))return true
    if(key==='main'||key==='alt'){
      listenFor(c,key==='alt'?c.sites.basket:s.mark??landing,'rustle')
      return true
    }
  },
  draw(c){
    const s=c.local
    const t=c.line?.index===2?ease(c.elapsed/c.line.seconds):c.line?0:1
    if(c.line){
      const arc=sin(PI*t)
      Object.assign(c.g,offset(s.top,1.74*(1-t),3.2*(1-t)+arc*.42,1.64*(1-t)))
      c.g.bank=.86*arc+.22*sin(PI*2*t)
      c.g.pitch=-.35*arc
      c.g.climb=-.89*arc
    }
    s.witness.draw()
    const glint=ease(1-(c.t-(s.flare??s.skim??s.wet??-10))/1.381)
    const flash=(ease(t/.25)-ease((t-.34)/.4))*.94
    s.flash(max(flash,glint*(.47+.47*clamp(abs(c.g.bank)*2))))
  },
}
