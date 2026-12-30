import {onWater} from '../wildlife/wash.mjs'
import {take,p,ease} from './palace-shots.mjs'
import {hold} from './direction.mjs'
import {outside,followVoice,search,fromGate,bank,upstream,firstRain} from './river-search.mjs'
import {firstLight} from './palace.mjs'
import {homebound,orient,listenFor,draft} from './crosswind.mjs'
import {duckFamily} from './lake-eddy.mjs'
import {mahseer} from '../wildlife/mahseer.mjs'
import {frogBank,frogSeat,pool} from './lake-bank.mjs'
import {lakeChorus,ripple,landing} from './lake-chorus.mjs'
import {cascadePools} from '../story/sites.mjs'

const {sin,cos,hypot,atan2,min,max}=Math
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)

function remember(c,key,text){
  if(c.flags[key])return
  c.flags[key]=true
  c.save()
  c.toast(text)
}

function chorus(c){
  const frogs=c.lakeChorus??lakeChorus(c.root,frogBank(c))
  let called=-Infinity
  const tip=frogSeat(2)
  function heard(name,position,voice){
    c.sound(name,position,voice)
    if(name==='water')remember(c,'wildChorus','Two croaks and a splash.')
  }
  return {
    call(){
      if(frogs.call(c.time))called=c.time
    },
    // As the smallest singer springs from the lip, make room in the
    // frame for its landing. Steering away immediately releases the look.
    frame(offset){
      const {g}=c,age=c.time-called
      const u=ease(age,.24,.97)*(1-ease(age,1.87,2.53))*
        (1-ease(c.distance(pool),.89,1.91))*(1-ease(g.speed,.48,2.7))
      if(u>0){
        offset.set(tip.x+landing.x,.018,tip.z+landing.z).sub(g).clampLength(0,.513)
        offset.multiplyScalar(u*.424)
      }
      return u
    },
    draw:()=>frogs.draw(c.g,c.time,c.line?.index===1?c.elapsed/c.line.seconds:0,heard,!!c.line),
  }
}

// Commit to a ballistic arc at takeoff. A sharp bank by Pip leaves
// the first fish behind and the next comes up on the new heading.
function shoal(c){
  const jumps=[.568,.49,.593].map((span,i)=>{
    const {fish:m,swim}=mahseer()
    onWater(m)
    c.root.add(m)
    m.scale.setScalar([.94,.812,1.05][i])
    return {m,swim,span,wake:ripple(c.root),start:-10}
  })
  const pads=(c.gardens.lotusPads??[]).filter(p=>distance(p,c.sites.lake)<49)
  const clear=(x,z)=>c.height(x,z)<=0&&!pads.some(p=>(x-p.x)**2+(z-p.z)**2<(p.radius+.17)**2)
  let next=0,index=0,run=0
  return ()=>{
    const {g,time}=c
    const low=distance(g,c.sites.lake)<41 && g.y<.69 && g.speed>1.6 && c.height(g.x,g.z)<=0
    if(!low)run=0
    if(low && time>next){
      const dx=-sin(g.heading),dz=cos(g.heading),side=index%2?.42:-.42
      const x=g.x+dx*1.17+dz*side,z=g.z+dz*1.17-dx*side
      const yaw=-g.heading-side*.34
      const dart=jumps[index%3]
      const speed=min(5.3,g.speed),length=speed*dart.span
      if(clear(x,z)&&clear(x+sin(yaw)*length,z+cos(yaw)*length)){
        index++
        Object.assign(dart,{start:time,x,z,dx:sin(yaw),dz:cos(yaw),yaw,speed})
        next=time+.081+dart.span*.622
        c.sound('water',{x,y:0,z})
        if(++run===3)remember(c,'wildCarp','A third mahseer broke the surface.')
      }
    }
    for(const {m,wake,swim,span,start,x,z,dx,dz,yaw,speed} of jumps){
      const age=time-start
      // Begin and end below the water, far enough for the caudal
      // fin to follow the body through the surface before it disappears.
      const t=age-.057
      m.visible=t<span+.083
      if(t>=span+.55){wake(0,0,0,0);continue}
      if(m.visible){
        m.position.set(x+dx*speed*t,4.9*t*(span-t),z+dz*speed*t)
        m.rotation.set(atan2(9.8*(t-span*.5),speed),yaw+.065*sin(t*28),.31*sin(t*12),'YXZ')
        swim(36*t+.48*cos(8*t))
      }
      const phase=t<span?max(0,t)/span:(t-span)/.55
      const d=t<span?0:span*speed
      wake(x+dx*d,z+dz*d,.07+phase*.46,t<0?0:1-phase)
    }
  }
}

// Two small memories for flights beyond the lake. The falls are the
// same five spray pools Pip crossed on the way home.
function farBank(c){
  const l=c.local
  if(c.distance(c.sites.banyan)<15){
    if(c.callAge<.2 && !l.singing){
      l.singing=true
      l.reply=c.time+.66
    }
    if(l.singing && c.time>=l.reply){
      l.singing=false
      c.sound('reply',c.sites.banyan)
      remember(c,'wildBanyan','A second voice in the roots.')
    }
    c.hint('Little voices in the banyan. Can they copy a call?')
    return true
  }
  const spray=cascadePools.findIndex(p=>c.distance(p)<5)
  if(spray<0)return false
  if(l.pool!==spray){
    c.sound('water',cascadePools[spray])
    if(l.pool===undefined)c.toast('The spray feels cold this far up.')
    else remember(c,'wildSpray','The lower pool catches the morning sun.')
    l.pool=spray
  }
  c.hint('The falls break into little curtains of mist.')
  return true
}

export const lakeHorn=p(-151.2,4.47,89.2)
const bell=p(-169,15.44,45.358)
const current=p(-129,1.05,95.14)
const bend=p(-119,.75,82.23)
const outlet=p(-117.5,.741,72.623)
function crossing(g){
  if(g.z<85.5&&g.x> -126)return outlet
  if(g.x< -136)return current
  return bend
}
const aboveWall=p(-119,12.1,106.52)
const rim=p(-146,.87,108.966)

function shallows(c){
  const s=c.local
  s.seen=true
  c.marker=null
  s.bearing=null
  c.hint('')
  c.prompt('')
  c.sound('water',pool)
  const wake=take(p(-148.42,.403,107.135),p(-152.419,.5,109),38,
    p(-151.62,.314,108.379),p(-154.108,.267,109.188),37)
  const green=take(p(-153.644,.241,109.472),p(-154,.193,109.167),35,
    p(-153.717,.21,109.342),p(-154,.183,109.226),36)
  c.say([hold(2.62,wake),hold(1.86,green)],()=>{
    s.pond=c.t
    c.g.speed*=.39
    c.sound('bell',bell)
    c.hint('The bell carries across the lake.')
    c.prompt('Face the current')
  })
}

export const lake={
  title:'First light',
  setup(c){
    if(c.fresh)c.spawn(firstLight,p(-115,6.244,108.378))
    const flock=homebound(c,[
      [firstLight.x,firstLight.y,firstLight.z],[-48,6.4,99],[-67,5.41,102],[-81,11.1,104.2],
      [-96,11.97,106.6],[-110,8.77,108.1],[-127,9.66,110.8],[-139,3.04,110.4],[-151,.79,109.2],
    ])
    Object.assign(c.local,{chorus:chorus(c),family:duckFamily(c,ripple),shoal:shoal(c),flock})
    c.hint('The swallows are heading east, over the far rooftops.')
    c.sound('reply',firstLight)
    outside(c)
  },
  fromGate,
  before(c,dt,input){orient(c,input);draft(c,dt,input)},
  update(c){
    const s=c.local,g=c.g
    if(!s.seen&&upstream(c))return
    if(!s.family.following&&farBank(c))return
    if(!s.seen){
      const rise=g.x> -104
      if(c.distance(pool)<16 || distance(g,c.sites.lake)<39 && g.y<8)return shallows(c)
      if(followVoice(c))return
      c.prompt('Face the swallows','Face home')
      if(s.river&&g.x> -25)c.hint('Nandhi’s bell across the lake. Mullai’s window upstream.')
      else if(s.river&&g.x> -49)c.hint('Bank left with the swallows. Follow the river to the lake.')
      else if(s.river&&g.x> -89)c.hint('Climb with them over the tiled roof.')
      else if(rise && g.x< -66 && g.y<9)c.hint('Rise above the long tiled roof.')
      else if(g.x> -66)c.hint('The swallows are heading east, over the far rooftops.')
      else c.hint('The water opens up behind the palace. Dive toward the lake.')
      if(c.t>24&&!s.bearing)c.marker=bank(c)??(rise?aboveWall:rim)
      return
    }
    s.family.update(c.dt)
    if(s.family.following)return
    const duck=c.distance(s.family.little.position)
    const since=c.t-s.pond
    // The outlet is the same stretch of river that passes under the
    // palace. Players taking a direct line to the bell can cut inland.
    if((g.z<80.64 && g.x< -108)||(g.z<91.4 && g.x< -136)){
      c.flags.wildOutlet=g.x> -124.5 && g.y<1.86 && c.height(g.x,g.z)===0
      c.sound(c.flags.wildOutlet?'water':'wind')
      c.next()
      return
    }
    const near=duck<6.71&&duck<c.distance(pool)&&!c.flags.wildDuck
    const frogs=!near&&c.distance(pool)<6.4
    c.prompt('Face the current',near?'Lead the duckling':frogs?'Answer the frogs':!c.flags.wildDuck?'Face the duckling':'','Face the bell')
    if(near)c.hint('Her mother is on the far side of the floating leaves.')
    else if(frogs&&!c.flags.wildChorus)c.hint('Try a call near the frogs.')
    else if(g.x> -134&&g.z<104)c.hint('Skim the narrow channel, or take the shorter flight to the bell.')
    else if(g.y<2.6&&!c.flags.wildCarp&&distance(g,c.sites.lake)<41)c.hint('There’s a shoal of mahseer in the shallows.')
    else c.hint('The red leaves drift into the river that runs under the palace.')
    if(since>12&&!s.bell){s.bell=true;c.sound('bell',bell)}
  },
  action(c,key){
    const {seen,family,chorus}=c.local
    if(!seen&&search(c,key,aboveWall))return true
    if(family.action(key))return
    if(key==='main'){
      listenFor(c,seen?crossing(c.g):bank(c)??(c.g.x> -104?aboveWall:rim),seen?'water':'reply')
    }else if(key==='extra'&&seen){
      listenFor(c,lakeHorn,'bell')
    }else if(key==='call'||key==='alt'){
      const duck=c.distance(family.little.position)
      if(key==='alt')c.sound('call')
      if(seen&&!c.flags.wildDuck&&duck<6.71&&duck<c.distance(pool))family.call()
      else if(c.distance(pool)<6.4){
        if(key==='alt')listenFor(c,pool)
        chorus.call()
      }
      else if(seen&&key==='alt'&&!c.flags.wildDuck)listenFor(c,family.little.position,'cheep')
      else c.sound(seen?'bell':'reply',seen?bell:rim)
    }
  },
  draw(c,dt){
    const s=c.local
    // Roaming below the palace doesn't advance the sky above it.
    const elapsed=c.t
    const morning=elapsed>7
    c.sun=morning?'predawn':'night'
    c.dayPhase=morning?ease(elapsed,7,12.43):ease(elapsed,0,7)
    if(s.seen){c.sun='dawn';c.dayPhase=0}
    else firstRain(c)
    s.flock(dt)
    s.chorus.draw()
    s.family.draw()
    s.shoal()
  },
}
