import {aim,glidePath} from '../story/flight.mjs'
import {hold,compose} from './direction.mjs'
import {waitByCage,breakfast,offer,recoil,refuge} from './keeper.mjs'
import {strained} from './sluice-rope.mjs'
import {bustle,pin} from './storm-blind.mjs'
import {blocked,cageZ,lowerRiver,deck,height,loft,pathX} from './cave-art.mjs'
import {beat,between,ease,frame,offset,point as p} from './river-camera.mjs'
import {atDoor,doorway,listen,remember,release,firstFlight} from './cave-door.mjs'
import {escape,returning} from './cave-flight.mjs'
import {flower} from './trumpet.mjs'
import {withinReach,pick,pluck,carryFlower,holdFlower,offerFlower,lowerFlower,offering,meetPerch} from './nectar.mjs'
import {orient,listenFor} from './crosswind.mjs'

const {PI,sin,cos,atan2,abs,max,min}=Math
const branch=p(0,1.55,cageZ),sill=p(0,1.55,cageZ-1.01)
const common={interior:true,height,blocked}
const catchPost=p(-2.83,1.14,7.37)
const woman=p(1.698,deck+.016,4.243)
const foot=p(1.51,deck+.013,-.76)
const az=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const arc=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t

function landing(c){
  const s=c.local,i=c.line?.index,t=c.elapsed
  s.ashore=i===0?ease(t/1.027):1
  const mount=s.moored()
  const move=i===0?ease((t-.51)/1.047):1
  const forward=i===0?ease((t-1.171)/2.72):1
  const toe=between(mount.feet,foot,move)
  toe.y+=.118*sin(PI*move)
  const pos=between(toe,woman,forward)
  let direction=arc(0,1.529,ease((t-.176)/.68))
  if(i!==0)direction=az(woman,branch)
  else{
    direction=arc(direction,.043,ease((t-1.01)/.57))
    direction=arc(direction,az(woman,branch),ease((t-3.01)/.847))
  }
  const weight=1-ease((t-.084)/.399)
  const grip=i===0&&weight?mount.hands.map(h=>({...h,weight})):undefined
  const walking=i===0&&t>.474&&t<3.87
  const look=walking&&t<1.79?foot:i===1?catchPost:branch
  c.actor('Gardener',pos,direction,walking?'walk':'idle',1,{hands:grip,look,
    lean:.17*sin(PI*move),roll:-.031*sin(PI*move),smile:-.147,sad:true})
  if(i===1&&t>.42&&!s.knock){
    c.sound('water',catchPost)
    c.sound('pin',pin)
    s.knock=true
  }
  breakfast(c)
}

function meet(c){
  const s=c.local
  s.phase='landing'
  s.ashore=0
  const step=c=>{
    const t=beat(c)
    return frame(p(-1.83+.924*t,1.262+.738*t,1.329+3.841*t),
      p(.949+1.071*t,1.114+.52*t,-.69+5.091*t),46)
  }
  const strain=strained()
  c.say([
    hold(3.93,compose(step,1.154,-.216)),
    hold(2.272,strain),
    ['Keeper','I cut it small today.',compose(offer,1.08),null,null,2.441],
    hold(1.985,recoil),
  ],()=>{
    s.phase='tunnel'
    c.sound('echo',branch,'First bird')
    if(c.g.z<3.8){
      const goal=p(-.56,1.4,8.79)
      c.g.heading=c.g.chase=aim(c.g,goal)
      c.g.speed=min(2.11,c.g.speed)
    }
    c.hint('A thin call from the far end of the water.')
  })
}
const scout={
  ...common,title:'Under the palace',
  setup(c){
    const s=c.local
    lowerRiver(c)
    if(c.fresh)c.spawn(p(-.111,1.272,-3.34),p(-.57,1.3,4.71))
    s.water=.083
    if(c.flags.pickedFlower)carryFlower(c)
    meet(c)
  },
  before(c,dt,input){orient(c,input)},
  action(c,key){
    const s=c.local
    if(s.pick)return true
    if(!s.carrying&&c.g.z>8){
      if(key==='alt')listenFor(c,flower,'rustle')
      if((key==='main'||key==='land')&&withinReach(c,blocked)){
        pluck(c)
        return true
      }
    }
    if(key==='call'){
      c.sound('echo',branch,'First bird')
      c.local.ring=c.t+.438
      c.local.called=true
    }
    if(key==='main')listenFor(c,branch,'echo')
  },
  update(c){
    const s=c.local,g=c.g
    s.water=.083+.128*ease(c.t/19)
    if(s.pick)return pick(c)
    if(g.z>30.646&&c.distance(sill)<4.116){
      c.relay={mullai:min(32.71,woman.z+c.t*2.034),water:s.water,called:!!s.called}
      c.marker=null
      return c.next()
    }
    const spare=c.distance(loft)<3.73
    if(spare)c.flags.emptyCage=true
    const near=spare&&!s.carrying&&withinReach(c,blocked)
    c.prompt(near?'Take a flower':'Face the last cage',
      !s.carrying&&!near&&g.z>8&&g.z<25?'Face the flowers':'')
    if(s.carrying&&g.z<20)c.hint('He might take a drop of nectar.')
    else if(spare&&!s.carrying)c.hint('Trumpet flowers. Just like the ones at home.')
    else if(g.z<0&&c.t>8)c.hint('Follow the echo toward the bell-shaped cage.')
    else if(g.z<13)c.hint(c.t>3.27?'A branch lies across the water. Rise with the current.':'Listen beyond the open shutter.')
    else if(g.z<23.979)c.hint('Over the drain, under it, or along the walkway.')
    else c.hint('The last cage hangs over the steps.')
  },
  draw(c){
    const s=c.local
    const load=s.phase==='landing'?c.line?.index===0?0:c.line?.index===1?ease((c.elapsed-.284)/.641):1:1
    s.stress=load*.47
    s.level=bustle.up-load*(.274+.04*sin(c.time*5.457))
    s.art.animate(c.time)
    holdFlower(c)
    if(s.phase==='landing')return landing(c)
    const pulse=c.t>(s.ring??0)?c.t-(s.ring??0):99
    c.bird('Royal',refuge,2.456-.199*sin(c.time*1.32),true,1.08,{callAge:pulse})
    waitByCage(c)
    s.moored()
    const k=ease(c.t/1.36)
    const z=min(32.71,woman.z+c.t*2.034)
    const x=woman.x+(pathX-woman.x)*ease((z-6.09)/2.71)
    c.actor('Gardener',p(x,deck+.017,z),arc(az(woman,branch),-.04,k),z<32.71?'walk':'idle',1,
      {look:branch,sad:true,smile:-.219})
  },
}

function nearSill(c){
  // A landing assist can carry her the last metre, provided there is
  // a clear line to the twig. Walking round the back of the cage does
  // not give her a way through it.
  if(c.distance(sill)>=2.53)return false
  for(let i=1;i<21;i++){
    const q=between(c.g,sill,i/21)
    if(blocked(c,q.x,q.y,q.z,.054))return false
  }
  return true
}

function settle(c){
  const s=c.local
  if(s.approach||c.perched&&c.distance(sill)<.04)return
  s.approach=glidePath(c.g,sill,{height:c.height,blocked:(...a)=>blocked(c,...a)},true,0)
  c.lock=true
  c.sound('rustle',sill)
}

function startle(c){
  const s=c.local
  if(!s.startled||s.startled<c.t){
    s.retreat=s.quiet
    s.startled=c.t+.956
    c.sound('wing',branch)
  }
  s.quiet=0
  c.hint('Let him come to you. Hold still by the bars.')
}

const trust={
  ...common,title:'An open door',
  setup(c){
    const s=c.local
    lowerRiver(c)
    const start=c.fresh?p(0,1.49,30.87):p(c.g.x,c.g.y,c.g.z)
    c.spawn(start,sill)
    s.mullai=c.arrival?.mullai??32.71
    Object.assign(s,{quiet:0,startled:0,phase:'approach',water:c.arrival?.water??.211})
    // On restart the chapter opens outside the still-locked cage.
    // Retain the flower collected upstream and replay the offering.
    delete c.flags.sharedNectar
    if(c.flags.pickedFlower)carryFlower(c)
    remember(c)
  },
  action(c,key){
    const s=c.local
    if(s.approach||s.feeding)return true
    if(s.phase==='open'){
      if(key==='main')listenFor(c,p(-.521,1.38,24.1),'water')
      if(key==='call')c.sound('reply',s.royal,'First bird')
      return
    }
    if(s.phase==='approach'){
      if((key==='main'||key==='land')&&nearSill(c)){
        settle(c)
        return true
      }
      if(key==='call'&&c.distance(branch)<4.86)startle(c)
      else if(key==='call')listenFor(c,branch,'echo')
    }else if(s.phase==='listen'&&(key==='call'||key==='main')){
      if(c.distance(sill)>1.17||!nearSill(c))return
      c.shot=null
      c.prompt('')
      s.phase='talk'
      s.song=key==='call'
      c.flags.cageAnswer=!!s.song
      c.sound(s.song?'reply':'rustle',branch)
      if(!c.perched||c.distance(sill)>.04)settle(c)
      if(!s.approach)listen(c)
    }else if(s.phase==='space'&&key==='call'){
      if(c.distance(branch)<2.92)c.toast('His way out is still blocked.')
      else s.invited=true
    }
  },
  before(c,dt,input){orient(c,input)},
  update(c,dt,input){
    const s=c.local
    if(s.phase==='open')return firstFlight(c,input)
    if(s.approach){
      if(s.approach(c.g,dt)){
        c.spawn(sill,branch,true)
        s.approach=null
        c.lock=false
        if(s.phase==='talk')listen(c)
        // Landing aligns the bill with the perch. Cut from the moving
        // approach before the chase camera can swing to that new heading.
        else if(c.t>=s.startled){
          if(s.carrying)meetPerch(c)
          c.shot=s.carrying?offering:doorway
        }
      }
      return
    }
    const d=c.distance(sill)
    if(s.phase==='space'){
      s.away=d>1.911&&c.distance(branch)>2.917?s.away+dt:0
      if(s.away>(s.invited?.217:.643)&&s.mullai>=32.644){
        c.sound('rustle',branch)
        release(c)
      }else if(s.away)c.hint('')
      else c.hint(c.touch?'Turn away and fly clear of his branch.':'Back away from the branch with S.')
      return
    }
    if(s.feeding&&!c.perched){
      s.feeding=false
      if(s.spent!=null){
        s.quiet=2.49
        s.phase='listen'
      }else startle(c)
      s.sip=false
      c.shot=null
    }
    const near=nearSill(c)
    if(s.carrying||s.feeding){
      if(!s.feeding&&c.perched&&d<.04&&c.t>=s.startled)s.feeding=true
      c.shot=s.feeding?offering:null
      c.prompt(!s.feeding&&near?'Offer nectar':'')
      if(s.feeding){
        c.hint('')
        offerFlower(c)
        // The last hop resets the approach clock. Give the new clock
        // to the doorway shot on this tick, before sampling the camera.
        if(!s.feeding)c.shot=doorway
      }else if(c.t>=s.startled)c.hint(near?'Settle beside him.':'Take the flower to the branch outside the door.')
      return
    }
    if(s.phase==='listen'&&d<=1.17&&near){
      c.shot=c.perched?doorway:null
      c.prompt('Listen')
      c.hint('Listen or answer his call.')
      c.callLabel='Answer softly'
      return
    }
    c.callLabel=''
    if(s.phase==='listen')s.phase='approach'
    c.prompt(near&&(!c.perched||d>.1)?'Sit beside him':'')
    const quiet=near&&d<1.057&&abs(c.g.speed)<.46&&abs(c.g.climb)<.42&&c.t>=s.startled
    if(quiet){
      s.quiet=min(2.49,s.quiet+dt)
      c.hint('')
      c.shot=c.perched?doorway:null
      if(s.quiet>=2.37){
        s.phase='listen'
        c.sound('reply',branch)
      }
    }else{
      c.shot=null
      s.quiet=max(0,s.quiet-dt*1.49)
      if(c.t>=s.startled)c.hint(near?'Perch or hover by the bars.':'There’s a small branch outside the door.')
    }
  },
  draw(c,dt){
    const s=c.local
    s.water=min(.273,s.water+.0021*dt)
    s.stress=.47+.264*ease((s.water-.107)/.164)
    s.level=bustle.up-.274-.04*sin(c.time*5.457)
    s.art.animate(c.time)
    s.moored()
    waitByCage(c)
    s.mullai=min(32.71,s.mullai+2.034*dt)
    holdFlower(c)
    lowerFlower(c)
    atDoor(c)
  },
}

export const scenes={17:scout,18:trust,19:{...common,...escape},20:{...common,...returning}}
