import {hold} from './direction.mjs'
import {skiff} from './river-skiff.mjs'
import {paint} from '../story/landmark-paint.mjs'
import {cavern,blocked,height} from './cave-art.mjs'
import {channel,riverPath,shoal} from './river-art.mjs'
import {throat} from './inlet.mjs'
import {pilot,approach,riverCourse,onProw} from './river-launch.mjs'
import {cutDelta} from './inlet.mjs'
import {offset,point as p,frame,ease} from './river-camera.mjs'
import {listenFor,orient} from './crosswind.mjs'

const {min,max,sin,abs,atan2,cos}=Math
const landing=p(.522,0,-.76),lamp=p(.28,1.36,-1.15)
const lean=(a,b)=>atan2(sin(a-b),cos(a-b))
const lane=s=>s.side===1?'Jasmine drifting in the near channel.':'Jasmine drifting past the far pillar.'

// A real centreboard needs clear water on both sides. Pip can cut across
// the broken span at any height. Mullai takes the side Pip scouts first.
function move(c,dt){
  const s=c.local,b=s.boat
  if(s.approach<approach-3.24){
    s.approach=min(approach-3.24,s.approach+dt*(s.boost>c.t?4.16:3.52))
    Object.assign(b,riverCourse(s.approach,s.bank))
    b.x-=cutDelta.x
    b.z-=cutDelta.z
    s.rowing=true
    return
  }
  const limit=s.side?landing.z:shoal.z-6.13
  const waiting=b.z>=limit-.03
  s.rowing=!waiting
  if(s.rowing){
    const speed=(s.side&&s.boost>c.t?4.36:3.06)*(.963+.044*sin(3.76*c.time))
    const at=z=>channel.x+riverPath(z-channel.z,s.side??0)+.522*ease((z+6.15)/5.21)
    const slope=(at(b.z+.32)-at(b.z-.32))/.64
    const dz=min(limit-b.z,dt*speed/Math.hypot(1,slope))
    // The outdoor course has a little yaw left as the bow comes
    // through. Centre the keel gradually before the broken pier.
    const next=b.x+(at(b.z+dz)-b.x)*(b.z<throat.z+.53?min(1,dt*4.1):1)
    const yaw=atan2(next-b.x,dz)
    b.axis+=lean(yaw,b.axis)*min(1,dt*5.71)
    b.z+=dz
    b.x=next
  }else b.axis+=lean(0,b.axis)*min(1,dt*4.1)
}

function castOff(c){
  const s=c.local
  c.lock=false
  c.shot=null
  c.spawn(offset(s.bow??c.g,0,.093,0),offset(shoal,0,1.23,0))
  c.g.speed=3.14
  c.g.climb=.73
  s.boarded=false
  c.sound('wing')
}

function scout(c,calling=false){
  const s=c.local,g=c.g
  if(s.side)return
  const side=Math.sign(g.x-shoal.x)
  const gap=abs(g.x-shoal.x)
  if(g.z>shoal.z-(calling?8.93:4.44)&&gap>(calling?.81:1.765)&&
      (calling||g.z<shoal.z+3.66)){
    s.side=side
    s.boost=c.t+3.21
    c.flags.channelBank=side
    c.sound('paddle',s.boat)
    c.toast(side>0?'Mullai brings the bow round.':'She steers into the far channel.')
  }
}

function tieUp(c){
  const s=c.local
  s.phase='landing'
  c.shot=null
  c.prompt('')
  c.hint('')
  c.marker=null
  const from=p(s.boat.x,s.boat.y,s.boat.z)
  const dir=s.boat.axis
  const distance=landing.z-from.z
  const duration=3.094
  const steer=z=>channel.x+riverPath(z-channel.z,s.side)+.522*ease((z+6.15)/5.21)
  s.dock=()=>{
    const t=c.line?min(1,c.elapsed/duration):1
    const k=1-(1-t)**1.37
    const z=from.z+distance*k
    s.boat.z=z
    s.boat.x=steer(z)+(from.x-steer(from.z))*(1-k)
    s.boat.axis=dir*(1-ease(3*t))+atan2(steer(z+.14)-steer(z),.14)*ease(3*t)
    s.rowing=k<.81&&distance>1
    if(t>.51&&!s.heard){
      s.heard=true
      c.sound('echo',p(0,1.55,28),'First bird')
    }
  }
  c.say([hold(duration,()=>{
    const t=ease(c.elapsed/duration)
    return frame(p(-1.475-.36*t,1.35-.77*t,1.32+1.11*t),offset(s.boat,0,1.18-t*.28,.44+.98*t),43+3*t)
  })],()=>{
    c.relay={moored:true,side:s.side}
    c.next()
  })
}

export const escort={
  title:'Beneath the steps',
  interior:true,height,blocked,
  setup(c){
    const s=c.local,a=c.arrival
    s.art=cavern(c)
    s.phase='scout'
    s.mount=skiff(c,paint(c.gardens))
    s.boarded=!!a?.boarded
    s.boat={...offset(throat,0,-throat.y,-1.948),axis:0}
    s.approach=a?.approach??approach
    s.bank=a?.bankSide??-1
    if(a?.approach!=null){
      Object.assign(s.boat,riverCourse(a.approach,s.bank))
      s.boat.x-=cutDelta.x
      s.boat.z-=cutDelta.z
    }
    s.boost=0
    c.sun='morning'
    c.lock=s.boarded
    c.spawn(offset(throat,0,.14,.72),p(shoal.x,1.28,shoal.z))
    if(a){
      const {x,y,z,heading,chase,speed,climb,pitch,bank}=a
      Object.assign(c.g,{x,y,z,heading,chase,speed,climb,pitch,bank})
    }
    c.hint('The channel divides around the broken pier.')
  },
  before(c,dt,input){orient(c,input)},
  action(c,key){
    const s=c.local
    if(s.boarded){
      if(key==='main'||key==='land'||key==='call')castOff(c)
      return true
    }
    if(key==='call'){
      scout(c,true)
      if(s.side){
        s.boost=c.t+3.86
        listenFor(c,lamp,'echo')
      }else{
        c.sound('water',shoal)
        c.toast('The skiff won’t clear the broken stone.')
      }
    }
    if(key==='land'&&c.height(c.g.x,c.g.z)<.1){
      c.toast('The stone paths on either side are dry.')
      return true
    }
  },
  update(c,dt,input){
    const s=c.local,g=c.g
    move(c,dt)
    if(s.boarded){
      c.prompt('Take flight')
      if(s.boat.z>throat.z+1.49||input.thrust||input.turn||input.lift)castOff(c)
      return
    }
    c.prompt('')
    if(!s.side)scout(c)
    if(s.side&&g.z> -4.18&&s.boat.z> -9.41){
      tieUp(c)
      return
    }
    if(!s.side){
      c.hint(g.z>shoal.z+2.77?'Call from either bank to show Mullai which way to come.':
        c.t<2.7?'Jasmine drifts into both channels.':'Fly either side of the pier where the boat will clear the stones.')
    }else if(g.z< -11.1){
      c.hint(c.t<7?lane(s):'Where the two currents meet, the petals slip under the roots.')
    }else if(g.z<=-4.18){
      c.hint(g.x< -2.42?'The water turns toward the hanging roots.':g.y>3.27?'Duck under the stone arch.':'Through the roots to the landing.')
    }else{
      c.hint('A call brings the skiff in faster.')
    }
    // A player waiting on the landing can watch the turn. Moving a wing
    // or changing heading releases the camera at once.
    const still=!input.thrust&&!input.turn&&!input.lift&&abs(g.speed)<.36
    s.rest=still?(s.rest||0)+dt:0
    c.shot=null
    if(s.side&&s.rest>1.32&&g.z>s.boat.z+6.1&&s.boat.z>throat.z+3.7&&s.boat.z< -8.3){
      const b=s.boat,d=s.side
      c.shot=frame(offset(b,1.43*d,1.493,2.879),offset(b,0,1.283,.29),45)
    }
  },
  draw(c){
    const s=c.local
    s.dock?.()
    s.art.animate(c.time)
    pilot(c,s.side?lamp:c.g)
    if(s.boarded){
      Object.assign(c.g,s.bow,{heading:-s.boat.axis,chase:-s.boat.axis,speed:0})
      c.perched=true
      c.shot=onProw(s)
    }
  },
}
