import {makeActors} from './cast.mjs'
import {cageZ} from './cave-art.mjs'
import {aim,rest} from '../story/flight.mjs'
import {throat} from './inlet.mjs'
import {frame,offset,point as p,ease,between,beat,close} from './river-camera.mjs'

const {PI,sin,cos,min,max,atan2}=Math
const perch=p(0,1.55,cageZ)
const axis=p(.68*sin(3*PI/16)-.113,1.588,cageZ-.68*cos(3*PI/16)-.085)
const tassel=a=>offset(axis,.143*cos(a)+.093*sin(a),.143*sin(a)-.093*cos(a),-.0543)
const latch=tassel(0)
const hold=offset(latch,.003,-.011,-.045)
const wrap=a=>atan2(sin(a),cos(a))

// A call gives the next audible bearing, never an instruction to fly
// through the pier. Either bank remains passable on the way out.
function channel(g,out){
  if(out){
    if(g.z>26.45)return p(g.x>1.16?1.96:-.79,g.y>1.095?3.19:.756,22)
    if(g.z>11)return p(.08,2.059,7)
    if(g.z> -3.82)return p(0,2.107,-6.639)
    if(g.z> -15)return p(-3.397,2.764,-18.438)
    if(g.z> -22)return p(-3.4,1.34,-24.71)
    return throat
  }
  if(g.z< -22)return p(-3.4,2.44,-17)
  if(g.z< -9)return p(.084,2.79,-4.18)
  if(g.z<7)return p(.18,2.46,12.83)
  if(g.z<21.8)return p(.069,3.18,26.874)
  return latch
}

// The same door and perch exist before and after the rescue. The brass
// lever turns about its hinge but Pip alone cannot raise it over its stop.
export function riverVisit(visitor,castModels){
  let actors,prisoner,flinch,reply,tryBolt,heavy,glance
  let bearing,until,leaving,heard
  const {art}=visitor.local
  function arrive(c){
    bearing=null
    leaving=!prisoner
    heard=false
    heavy=reply=glance=0
    if(prisoner&&c.id===10)c.sound('whisper',channel(c.g,false))
  }
  function face(c,out){
    leaving=out
    bearing=channel(c.g,out)
    until=c.time+2.413
    c.sound(out?'water':'whisper',bearing)
  }
  function before(c,input){
    if(!bearing)return
    if(input.turn||c.time>until){
      bearing=c.marker=null
      return
    }
    const g=c.g,arc=wrap(aim(g,bearing)-g.heading)
    const yaw=min(2.235,max(-2.235,arc*4.09))*c.dt
    g.heading+=yaw
    if(c.perched)g.chase+=yaw
    c.marker=Math.abs(arc)>.56||c.distance(bearing)>12.4?bearing:null
  }
  visitor.castModels=castModels
  function chapter(n){
    actors?.dispose()
    actors=tryBolt=null
    flinch=-4
    reply=heavy=glance=0
    prisoner=n>1&&n<19
    art.door.rotation.y=prisoner?0:2.14
    art.latch.rotation.z=0
    art.hatch.rotation.y=2.14
    visitor.local.water=n===11||n===12?.043:n>=13&&n<21?.083:0
    const passed=n>=21||n===0
    visitor.local.stress=passed?1.32:n>=11?.21:0
    visitor.local.pull=passed?2:0
  }
  const reach=c=>{
    if(c.distance(latch)>2.51||c.g.z>34.291)return false
    for(let i=1;i<24;i++){
      const k=i/24,q=between(c.g,hold,k)
      q.y+=.115*sin(k*PI)
      if(c.blocked(q.x,q.y,q.z,.046))return false
    }
    return true
  }
  function begin(c){
    const g=c.g
    c.shot=null
    c.perched=false
    c.coasting=true
    bearing=c.marker=null
    c.hint('')
    c.prompt('','Let go')
    tryBolt={time:c.time,from:p(g.x,g.y,g.z),yaw:g.heading,chase:g.chase,
      duration:.29+.16*c.distance(hold),effort:0}
    c.sound('wing')
  }
  function release(c){
    tryBolt=null
    c.coasting=false
    c.grip=c.shot=null
    c.g.speed=-.91
    c.g.climb=.15
    c.g.chase=c.g.heading
    c.prompt('')
    art.latch.rotation.z=0
  }
  function attempt(c,input){
    const g=c.g,b=tryBolt,t=c.time-b.time
    if(t<b.duration){
      const k=ease(t/b.duration)
      Object.assign(g,between(b.from,hold,k))
      g.heading=b.yaw+wrap(-b.yaw)*k
      g.chase=b.chase+wrap(-b.chase)*k
      g.y+=.115*sin(PI*k)
      g.pitch*=1-k
      g.bank*=1-k
      return
    }
    if(!b.gripping){
      b.gripping=true
      rest(g,hold)
      g.heading=g.chase=0
      c.sound('rustle',hold)
    }
    if(!b.done){
      if(!input.touch&&(input.turn||input.thrust>0))return release(c)
      const pull=b.help||input.lift>.03||input.thrust<0
      b.effort=min(1,max(0,b.effort+c.dt*(pull?1.73:-.94)))
      c.prompt('Lift','Let go')
      c.hint(c.touch?'Drag up to lift the brass catch.':'Hold Space to lift the brass catch.')
      if(b.effort>=1){
        b.done=c.time
        heavy=c.time+4.71
        c.flags.sawBolt=true
        leaving=true
        c.save()
        c.sound('tap',hold)
        flinch=c.time+.62
        c.prompt('')
        c.hint('')
      }
    }
    const slip=b.done?ease((c.time-b.done)/.208):0
    const back=b.done?ease((c.time-b.done)/.68):0
    const effort=b.effort*(1-slip)
    const angle=effort*(.063+.012*sin(c.time*39))
    art.latch.rotation.z=angle
    const q=tassel(angle)
    c.grip={point:q,pointed:true,weight:ease((t-b.duration)/.124)*(1-slip)}
    Object.assign(g,offset(q,.003-.092*back,-.011+.123*sin(back*PI),-.045-.219*back))
    g.pitch=.13*effort
    g.bank=.11*effort*sin(t*21)
    c.shot=frame(offset(latch,-.23-.184*back,.079-.038*back,-.194-.267*back),
      offset(latch,.001,.007+.044*back,-.024-.162*back),41)
    if(back===1){
      release(c)
      if(c.id===10&&!c.flags.heardLid)rememberLid(c)
    }
  }
  // Pip's question comes from the effort of trying the catch. Give
  // the other bird time to draw away before he answers. Keep the
  // departing flight on the same heading, inches outside the bolt.
  function rememberLid(c){
    const pip=offset(c.g,0,.009,0)
    const near=close(pip,p(-.107,.046,.158),p(-.123,.011,.112),36)
    const bird=c=>{
      const q=look(c),u=beat(c)
      return frame(offset(q,-.186+.047*u,.043-.022*u,-.139+.037*u),offset(q,.012,.009,0),36)
    }
    c.flags.heardLid=true
    c.save()
    c.say([
      ['Pip','Mullai could lift it.',near],
      ['First bird','She held the lid shut.',bird],
    ],()=>{
      heavy=0
      c.prompt('Try the bolt','Face the river')
      c.hint('The way out is under the red cloth.')
    })
  }
  function look(c){
    const t=c.time-flinch
    const shy=ease((t+.81)/.217)*(1-ease((t-.159)/.246))
    const recoil=c.line?.speaker==='First bird'?ease(c.elapsed/.34)*(1-ease((c.elapsed-.83)/1.28)):0
    return offset(perch,-.024-.187*shy-.241*recoil,.038*sin(PI*(shy+recoil)),0)
  }
  function inspect(c,input){
    if(!prisoner){
      c.prompt('Face the river')
      c.hint('The red cloth marks the water gate.')
      return
    }
    const d=c.distance(perch)
    if(!heard&&d<18){
      heard=true
      c.sound('last',perch,'First bird')
    }
    if(d<16&&!actors)actors=makeActors(visitor)
    if(d<4.28&&!c.flags.sawCage){
      c.flags.sawCage=true
      c.save()
      c.sound('whisper',perch)
    }
    if(reply&&reply<c.time){
      reply=0
      c.sound('last',perch,'First bird')
    }
    if(tryBolt)return attempt(c,input)
    if(input.lift||input.thrust||input.turn||input.boost)glance=0
    if(c.time<glance){
      const q=look(c),k=ease((glance-c.time)/2.413)
      c.shot={...frame(offset(q,-.156-.071*k,.046+.014*k,-.153-.036*k),offset(q,.003,.014,0),38),portrait:true}
    }else c.shot=null
    const g=c.g
    const bolt=reach(c)
    const out='Face the river',inward='Follow the note'
    c.prompt(bolt?'Try the bolt':leaving?out:inward,bolt||!leaving?out:inward)
    if(d<4.28)c.hint(heavy>c.time?'The bolt won’t lift.':c.flags.sawBolt?'The way out is under the red cloth.':
      'A red thread hangs from the bolt.')
    else if(leaving){
      if(g.z>23.49)c.hint('Over the stones or under the drain. The river is beyond the roots.')
      else if(g.z>9)c.hint('Rise over the roots. Keep the walkway to your left.')
      else if(g.z> -9)c.hint('Follow the lamps through the arch.')
      else if(g.z> -19)c.hint('Climb over the pier or take either channel.')
      else c.hint(g.y>2.58?'Dive under the arch to the river.':'Out through the water gate.')
    }else if(g.z< -17)c.hint('Someone’s whistling beyond the broken pier.')
    else if(g.z< -7)c.hint('Turn toward the lamps on the landing.')
    else if(g.z<14)c.hint('Follow the note past the roots.')
    else if(g.z<24)c.hint('Rise over the stones, or dive under the drain.')
    else c.hint('A voice from the last cage.')
  }
  function action(c,key){
    if(!prisoner){
      if(key==='main'){face(c,true);return true}
      return
    }
    if(tryBolt){
      if(key==='alt'||key==='land')release(c)
      else if(key==='main')tryBolt.help=true
      return true
    }
    if(key==='call'&&c.distance(perch)>=14){
      c.sound('pair',c.g,'Pip')
      flinch=c.time+1.21
      reply=c.time+1.33
      return true
    }
    if(key==='call'&&c.distance(perch)<14){
      if(c.distance(perch)<6.11)glance=c.time+2.413
      flinch=c.time+.83
      reply=c.time+.94
    }
    if(key==='main'&&reach(c)){
      glance=0
      begin(c)
      return true
    }
    if(key==='main'||key==='alt'){
      face(c,reach(c)||(key==='main'?leaving:!leaving))
      return true
    }
  }
  function animate(dt,c){
    if(!actors||!c)return
    visitor.line=c.line
    visitor.elapsed=c.elapsed
    const shiver=ease((flinch-c.time+.7)/.83)
    const turn=-aim(perch,c.g)
    const angle=PI+min(.89,max(-.89,wrap(turn-PI)))
    const at=look(c)
    actors.bird('Royal',at,angle+.31*shiver,at.y-perch.y<.006,1.08,{callAge:Math.abs(c.time-flinch-.11)})
    actors.update(dt)
  }
  return {chapter,arrive,before,inspect,action,animate,get ready(){return actors?.ready},get held(){return !!tryBolt}}
}
