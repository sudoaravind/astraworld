import {
  blocked, cageZ, cavern, deck, height, lantern, lotusPair, pathX, reach, snareZ,
  spread, traps, watchX,
} from './cave-art.mjs'

import {beat,blend,clamp,close,ease,frame,point as p,track} from './river-camera.mjs'
import {atDoor,doorway,listen,remember,release} from './cave-door.mjs'

import {
  cords,cost,daylight,depart,escapeCast,flockPosition,followPip,goBack,impact,impactSeconds,latch,
  flowers,liftTogether,parrots,prisoner,rally,releasePin,ring,riverLevel,ropes,separated,throughFlowers,
} from './cave-flight.mjs'

const {PI,sin,cos,atan2,hypot,abs,max,min}=Math
const shot=(eye,target,fov=43)=>({eye,target,fov})
const branch=p(0,1.55,cageZ), sill=p(0,1.55,cageZ-1.01)
const crossings=[10,23]
const signalAt=i=>crossings[i]+3
const common={interior:true,height,blocked}

function enter(c,start,look){
  c.local.art=cavern(c)
  c.spawn(start,look)
}

function lanternAngle(c,i){
  return c.t<c.local.divert[i]?0:PI/2+1.48*sin(c.t*.83+i*2.3)
}

// Use the same taper, range and bearing as the lantern mesh.
function lit(c,i,{x,y,z}){
  const dx=x-watchX,dz=z-crossings[i],angle=lanternAngle(c,i)
  const front=dx*sin(angle)+dz*cos(angle),side=dx*cos(angle)-dz*sin(angle)
  const taper=clamp((front-.49)/(reach-.49))
  return hypot(dx,dz)<reach&&abs(side)<front*Math.tan(spread)&&
    y>1.72-1.08*taper&&y<1.72+1.43*taper
}

function retreat(c,spotted){
  const s=c.local
  s.retreating=true
  s.crossing=false
  s.seen=0
  c.shot=null
  if(spotted){
    c.sound('alarm')
    c.spawn(p(0,.4,crossings[s.stage]-5.6),branch)
    c.toast('Lantern light! Both of you slip back behind the pillars.')
  }else c.toast('He slips back into cover.')
}

const scout={
  ...common,title:'Under the palace',
  setup(c){
    enter(c,p(0,1.63,.5),branch)
    const s=c.local
    Object.assign(s,{stage:0,divert:[0,0],manZ:1,seen:0,crossing:false,
      flowers:crossings.map((_,i)=>lotusPair(c.root,signalAt(i))),
      lamps:crossings.map(z=>lantern(c.root,z))})
    c.hint('Slip past the first lantern. Skim the river or climb above the light.')
    c.prompt('Warn','Distract')
    c.say([
      ['Gardener','See the light moving on the pillars?',track(p(2.94,2.21,-.21),p(1.65,1.91,.02),p(1.87,1.91,1.23),43,p(.27,1.63,7.6))],
      ['Pip','Two guards. I can go low enough to see my own beak in the water.',track(p(-1.92,1.6,4.82),p(.46,.14,9.15),p(-3.23,1.65,10),54,p(-.84,.72,15.32))],
      ['Gardener','Past the white lotuses, give me a call when it’s safe to cross.',track(p(.67,2.05,1.29),p(1.24,1.84,.63),p(2.04,1.75,1),39,p(2.06,1.88,1))],
      ['Pip','If the light turns back, listen for my warning.',close(c.g,p(.25,.073,.19),p(.135,.021,.131),36)],
    ])
  },
  action(c,key){
    const s=c.local,i=s.stage
    if(i===2)return
    if(key==='alt'){
      if(c.distance(p(watchX,1.72,crossings[i]))>7)return c.toast('Get closer to the guard’s side of the river.')
      if(s.divert[i]>0&&c.t<s.divert[i]+1.4)return c.toast('Let him look away before you try again.')
      if(i&&c.g.y>.84)return c.toast('The second guard ignores the flutter. Splash the water instead.')
      s.divert[i]=c.t+(i?3.65:6.5)
      c.sound(i?'water':'rustle',p(watchX,1,crossings[i]+3.8))
      c.toast(i?'He hears the splash. Call quickly!':'The guard turns toward a flutter in the dark.')
    }
    if(key==='main'){
      c.sound('whisper')
      if(s.crossing)retreat(c,false)
      else c.toast('He stays in the shadows.')
    }
    if(key==='call'&&!s.crossing){
      if(c.g.z<signalAt(i))c.toast('Call from beyond the white lotuses.')
      else if(s.retreating)c.toast('Let him reach cover first.')
      else{
        s.crossing=true
        c.sound('reply',p(pathX,1.95,s.manZ))
      }
    }
  },
  update(c,dt,input){
    const s=c.local,i=s.stage
    if(i===2){
      s.manZ=min(34,s.manZ+dt*2.65)
      if(s.manZ===34&&c.distance(branch)<4.2)c.next()
      else c.hint(c.distance(branch)<4.2?'Wait by the cage for him.':'Join him at the bell-shaped cage at the back of the cavern.')
      return
    }
    const z=crossings[i]
    if(s.retreating){
      s.manZ=max(z-5,s.manZ-dt*4.8)
      s.retreating=s.manZ>z-5
      c.hint('He’s going back into cover.')
      return
    }
    const seen=lit(c,i,c.g)||s.crossing&&lit(c,i,p(pathX,1.54,s.manZ))
    s.seen=seen?s.seen+dt:max(0,s.seen-dt*3)
    if(s.seen>.37)return retreat(c,true)
    if(s.crossing){
      s.manZ+=dt*3.18
      c.hint(seen?'Warn him now!':'He’s crossing. Warn him or draw the light away.')
      c.shot=abs(c.g.speed)<.2&&!input.turn&&!input.lift?
        shot(p(-1.76,3.24,z+4.7),p(pathX,1.52,s.manZ),52):null
      if(s.manZ>=z+5){
        c.shot=null
        s.stage++
        s.crossing=false
        s.seen=0
        c.progress(s.stage/2)
        c.sound('wing')
        if(s.stage===2)c.prompt('')
        c.toast(s.stage===2?'He sees the cage.':'He’s clear. One more guard.')
      }
    }else{
      s.manZ=min(z-5,s.manZ+dt*2.65)
      c.hint(seen?'Dive out of the light!':c.g.z>=z+3?
        'Call him across when the guard turns away.':i?
          'Skim past the second guard. A splash near him will draw his eye.':
          'Fly beyond the first guard. The light misses the water.')
    }
  },
  draw(c){
    const s=c.local
    s.art.animate(c.time)
    const ready=s.stage<2&&!s.crossing&&!s.retreating&&c.g.z>=signalAt(s.stage)
    c.callLabel=ready?'Call him across':''
    for(const [i,flower] of s.flowers.entries()){
      flower.position.y=.012+.012*sin(c.time*2.8+i)
      flower.material.color.setScalar(i===s.stage?1.13:.46)
    }
    // The patrol sweeps during the briefing, then returns to the exact
    // bearings the player will face when the flight clock starts.
    const preview=c.line?sin(PI*beat(c))*sin(c.time*1.45):0
    s.lamps.forEach((lamp,i)=>{
      lamp.rotation.y=lanternAngle(c,i)+(i?-1.87:1.26)*preview
      c.actor('Guard'+(i+1),p(watchX,deck,crossings[i]),lamp.rotation.y,'reach')
    })
    if(c.line){
      const i=c.line.index
      const turn=i===0?.26:i===1?.26+1.43*beat(c):1.69
      c.actor('Gardener',p(pathX,deck,1),-turn,i===0?'point':i===2?'reach':'idle',sin(PI*beat(c)))
      return
    }
    const walking=s.retreating||s.crossing||s.manZ<(s.stage<2?crossings[s.stage]-5:34)
    c.actor('Gardener',p(pathX,deck,s.manZ),s.retreating?PI:s.manZ===34?-1.11:0,walking?'walk':'kneel')
    c.bird('Royal',branch,PI,true,1.08)
  },
}

function settle(c){
  c.spawn(sill,branch,true)
  c.sound('rustle',sill)
}

const makeRoom=c=>c.touch?'Hold a second finger down to turn in place, then fly away from the cage.':
  'Back away from the cage with S. Leave him a clear flight out.'

const trust={
  ...common,title:'The other side of the bars',
  setup(c){
    enter(c,p(0,1.55,29.6),branch)
    Object.assign(c.local,{quiet:0,startled:0,phase:'approach'})
    c.hint('Approach the little branch at the front of the cage.')
    c.say([
      ['Royal','That hat. I remember that hat.',remember[0]],
      ['Gardener','I’ll wait where you can see me.',remember[1]],
      ['Royal','He used to put a flower on the end of a stick. I’d come right to him.',remember[2]],
      ['Pip','Would you mind if I sat here a little while?',remember[3]],
    ])
  },
  action(c,key){
    const s=c.local
    if(s.phase==='approach'){
      if((key==='main'||key==='land')&&c.distance(sill)<2.55){
        settle(c)
        return true
      }
      if(key==='call'){
        s.startled=c.t+.89
        s.quiet=0
        c.toast('He flinches. Give him a moment of quiet.')
      }
    }else if(s.phase==='listen'&&(key==='call'||key==='main')){
      if(c.distance(sill)>1.35)return c.toast('Come back to his branch.')
      const answer=key==='call'
      s.phase='space'
      c.prompt('')
      c.shot=null
      c.progress(null)
      c.sound(answer?'reply':'wing',branch)
      c.say([
        ['Royal',answer?'I forgot I could make that sound.':'It’s been so long since anybody sat still with me.',listen[0]],
        ['Pip','Your friend upstairs asked me to tell you. He’s saving your place on the swing.',listen[1]],
        ['Royal','He used to fall asleep right in the middle.',listen[3]],
        ['Pip','Would you like me to open the door?',listen[4]],
        ['Royal','Yes. But move back first. Both of you.',listen[2]],
      ],()=>c.hint(makeRoom(c)))
    }else if(s.phase==='space'&&key==='call'){
      if(c.distance(branch)<3.26)return c.toast('Give him another wing’s length.')
      s.phase='open'
      c.hint('')
      c.sound('bell',branch)
      c.say([
        ['Gardener','I can lift the catch from the side. You can stay on your branch.',release[0]],
        ['Royal','You’re taking your hand away?',release[1]],
        ['Gardener','Yes.',release[2]],
        ['Royal','Wait. I want to do this part myself.',release[3]],
      ],()=>{c.shot=release[3];c.next()})
    }
  },
  update(c,dt){
    const s=c.local,d=c.distance(sill)
    if(s.phase==='space'){
      c.hint(c.distance(branch)>=3.26?'Call the Gardener to open the cage.':makeRoom(c))
      return
    }
    if(s.phase==='listen'){
      c.shot=d<1.35?doorway:null
      c.prompt(d<1.35?'Listen':'')
      c.hint(d<1.35?'He’s come closer. Call softly or listen.':'Come back to the little branch.')
      return
    }
    c.prompt(d<2.55&&!c.perched?'Sit beside him':'')
    if(d<1.35&&abs(c.g.speed)<.55&&abs(c.g.climb)<.42&&c.t>=s.startled){
      s.quiet=min(2.1,s.quiet+dt)
      c.hint('Stay still. He’s watching your wings.')
      if(c.perched)c.shot=doorway
      if(s.quiet>=2.1){
        s.phase='listen'
        c.sound('reply',branch)
      }
    }else{
      c.shot=null
      s.quiet=max(0,s.quiet-dt*1.6)
      c.hint(d<2.55?'Perch or hover quietly by the bars.':'Approach the little branch at the front of the cage.')
    }
    c.progress(s.quiet?s.quiet/2.1:null)
  },
  draw(c){
    const s=c.local
    s.art.animate(c.time)
    atDoor(c)
  },
}

const mouth=p(0,1,-4)
const netBottom=[1.15,.02], netHeight=[5.12,2.24]
const diveHint=c=>c.touch?'Drag down under the weights. For a fast escape, bank left and call.':
  'Hold Shift to dive under the weights. Bank left and call for a fast escape.'

function flightStart(c,i){
  const s=c.local
  const start=i?p(0,.64,17.75):p(0,1.72,32.59)
  c.spawn(start,mouth)
  s.last=start
  s.lastZ=start.z
  s.passed=[]
  s.joined=false
  s.answerAt=null
  s.glide=0
  s.bank=0
  s.trail=[]
  s.wake=p(start.x,start.y,start.z+.04)
  s.friend=p(start.x-.33,start.y+.08,start.z+.25)
  s.yaw=PI
  s.asked=i===1
  s.called=i===1
  c.callLabel=i?'':'Call on the dive'
  c.shot=null
}

function hitsNet(c,i){
  const z=traps[i], bottom=c.local.art.nets[i].position.y, d=c.g.z-z
  const cross=d*(c.local.lastZ-z)<=0
  return (abs(d)<.23||cross)&&c.g.y>bottom-.16&&c.g.y<bottom+netHeight[i]+.13
}

function drop(c,i,dt){
  const s=c.local,z=traps[i],net=s.art.nets[i]
  if(c.g.z>z+8.9&&s.fall[i]===0)return false
  if(s.fall[i]===0)c.sound('rustle',p(0,3.1,z))
  const prev=s.fall[i]
  s.fall[i]=min(1,prev+dt/.78)
  net.position.y=blend(5.42,netBottom[i],s.fall[i]**2)
  if(prev<1&&s.fall[i]===1)c.sound(i?'water':'bell',p(0,netBottom[i],z))
  if(hitsNet(c,i)){
    c.sound('alarm')
    c.toast(i?'The weights hit water. Climb over the short net.':'A thread caught your wing. Skim beneath the bronze weights.')
    flightStart(c,i&&s.called?1:0)
    return true
  }
  return false
}

// Follow the line Pip actually flew, even when she turns after the gap.
// The royal bird hesitates on the upstream side until he hears her.
function followTrail(c,dt){
  const {g,local:s}=c, bird=s.wake
  const last=s.trail.at(-1)??bird
  if(c.distance(last)>.055)s.trail.push({...p(g.x,g.y,g.z),bank:g.bank})
  // Keep enough speed in reserve to join Pip even if she boosts through
  // both openings. Follow the recorded turn, never a shortcut across it.
  let stride=dt*(s.joined?12:8)
  while(s.trail.length&&stride>0){
    if(!s.called&&bird.z<=traps[0]+1.32)break
    const point=s.trail[0], d=hypot(point.x-bird.x,point.y-bird.y,point.z-bird.z)
    if(s.trail.length<3&&c.distance(bird)<(s.joined?.17:.32))break
    const k=min(1,stride/(d||1))
    if(hypot(point.x-bird.x,point.z-bird.z)>.01)s.yaw=atan2(point.x-bird.x,point.z-bird.z)
    bird.x=blend(bird.x,point.x,k)
    bird.y=blend(bird.y,point.y,k)
    bird.z=blend(bird.z,point.z,k)
    s.bank=blend(s.bank,point.bank,k)
    stride-=d
    if(k===1||!d)s.trail.shift()
  }
  // Slide from the wake to her wingtip. On a clean run he surges ahead
  // for the first time, then looks back to make sure she's still there.
  const side=.19-.026*(s.joined?ease((c.t-s.call)/.41):0)
  const lead=s.joined&&s.passed[1]&&s.passed[0]?ease((c.t-s.passed[1])/.52):0
  s.glide=lead
  const dx=side*cos(s.yaw)+.35*lead*sin(s.yaw)
  const dz=-side*sin(s.yaw)+.35*lead*cos(s.yaw)
  const dy=.042*ease((netBottom[0]-.16-bird.y)/.08)+.067*sin(PI*lead)
  const at=p(bird.x+dx,bird.y+dy,bird.z+dz)
  if(!blocked(c,at.x,at.y,at.z,.04)&&at.y>height(c,at.x,at.z))s.friend=at
  else s.friend={...bird}
}

const escape={
  ...common,title:'As low as the river',
  setup(c){
    c.local.art=cavern(c)
    c.local.flowers=flowers(c)
    c.local.pin=releasePin(c)
    flightStart(c,0)
    Object.assign(c.local,{fall:[0,0],manZ:33,splash:0})
    c.hint(diveHint(c))
    c.say([
      ['Royal','The river’s moving. I can feel it on my feet.',riverLevel],
      ['Gardener','The ropes are running out! Get down, both of you!',ropes],
      ['Pip','Watch my tail. Where I go, you go.',followPip],
    ])
  },
  action(c,key){
    const s=c.local
    if(key==='call'){
      if(!s.called){
        s.called=true
        c.callLabel=''
        s.call=c.t
        s.joined=!s.asked
        if(s.joined)s.answerAt=c.t+.57
        else{
          c.sound('reply',s.friend)
          c.toast('He follows your wake.')
        }
      }else c.sound('reply',s.friend)
    }
  },
  update(c,dt){
    const s=c.local,g=c.g
    if(drop(c,0,dt)||drop(c,1,dt))return
    if(s.answerAt!=null&&c.t>=s.answerAt){
      c.sound('whisper',s.friend)
      s.answerAt=null
    }
    for(let i=0;i<2;i++){
      if(s.passed[i]!=null||!throughFlowers(s.last,g,i))continue
      s.passed[i]=c.t
      c.sound('wing',g)
      if(i&&s.passed[0]&&s.joined){
        c.sound('pair',s.friend)
        c.toast('Royal takes the lead!')
      }
    }
    s.last=p(g.x,g.y,g.z)
    s.lastZ=g.z
    s.manZ=max(snareZ,s.manZ-dt*max(3.14,g.speed*.68))
    followTrail(c,dt)
    if(g.y<.56&&abs(g.speed)>1&&c.t>s.splash){
      c.sound('water',g)
      s.splash=c.t+1.6
    }
    const clear=g.z<traps[0]-.42
    if(!s.called&&clear){
      c.callLabel='Call him through'
      c.hint('Call him through the gap beneath the weights.')
      if(!s.asked){
        s.asked=true
        c.say([
          ['Royal','I can’t see you through the cords!',cords],
          ['Pip','Close your eyes. Listen for me on the other side.',separated,'Call him through'],
        ])
      }
    }else if(!clear)c.hint(s.called?'He heard you! Dive through the flowers on the left.':diveHint(c))
    else if(g.z>traps[1])c.hint(s.joined?'Climb over the flags. Try the garland on the right.':
      'The short net sinks. Climb above its top rope.')
    else c.hint(g.z>1?'Head for daylight beyond the columns.':'Let him catch up at the mouth of the cavern.')
    if(g.z<=1&&s.called&&s.friend.z<2.1){
      s.manZ=snareZ
      s.lead=p(g.x,g.y,g.z)
      s.tail={...s.friend}
      c.sound('alarm',ring)
      c.say([
        ['Gardener','Pip, keep going!',impact],
        ['Royal','Pip… he’s still in there.',cost],
        ['Pip','There’s a whole cage of wings behind him.',parrots],
        ['Royal','Pip?',goBack],
      ],()=>{c.shot=goBack;c.next()})
      c.line.seconds=impactSeconds
    }
  },
  draw(c){
    const s=c.local
    s.art.animate(c.time)
    s.flowers()
    if(!c.line)c.pullback=.28+.21*clamp(1-(c.camera?.aspect??1))
    escapeCast(c)
    flock(c)
  },
}

function flock(c){
  for(let i=0;i<12;i++){
    const {at,yaw,rest}=flockPosition(c,i)
    c.bird(i===3?'Parrot':'Flock'+(i+1),at,yaw,rest,1.12).visible=at.z> -4
  }
}

function towards(c,point){
  const delta=atan2(c.g.x-point.x,point.z-c.g.z)-c.g.heading
  const angle=atan2(sin(delta),cos(delta))
  if(hypot(c.g.x-point.x,c.g.z-point.z)<2.2&&abs(c.g.y-point.y)>1.6)return c.g.y>point.y?'below':'above'
  return abs(angle)>2.32?'behind you':abs(angle)<.36?'ahead':angle<0?'on your left':'on your right'
}

// The exit is open. Royal waits until Pip calls or banks back into the cave.
// Play the turn in the world so that either approach starts at Pip's actual pose.
function returnForHim(c){
  const {g,local:s}=c
  s.phase='turn'
  s.turnAt=c.t
  s.bearing=g.heading
  const delta=atan2(g.x-ring.x,ring.z-g.z)-g.heading
  s.arc=atan2(sin(delta),cos(delta))
  s.waiting={...s.friend}
  c.lock=true
  c.turnOnly=false
  c.callLabel=''
  c.cinematic=true
  s.turnLength=.65+Math.abs(s.arc)/3
  c.perched=false
  c.prompt('')
  c.hint('')
  c.sound('reply',s.friend)
}

function lookBack({g,t,local:s,camera}){
  const k=s.phase==='choose'?0:ease((t-s.turnAt)/s.turnLength)
  const r=(.73+.28*sin(PI*k))*max(1,.85/(camera?.aspect||1))
  return frame(p(g.x+r*sin(g.heading),g.y+.15+.24*sin(k*PI),g.z-r*cos(g.heading)),
    p(g.x-.125,g.y+.04,g.z+.32*k),46)
}

function turnTogether(c){
  const {g,local:s}=c
  const t=ease((c.t-s.turnAt)/s.turnLength),u=ease((t-.09)/.91)
  g.chase=g.heading=s.bearing+t*s.arc
  g.bank=.22*s.arc*sin(t*PI)
  const a=sin(PI*u)
  s.friend.x=blend(s.waiting.x,g.x-.28,u)-.13*a
  s.friend.y=blend(s.waiting.y,g.y+.078,u)+.15*a
  s.friend.z=blend(s.waiting.z,g.z,u)+.25*a
  if(t<1)return
  s.phase='latch'
  c.lock=false
  c.cinematic=false
  c.shot=null
  c.spawn(c.g,ring)
  c.hint('Double back over the low net. Find the parakeet beyond the Gardener.')
  c.say([
    ['Parakeet','Pip! Over here! They moved us downstairs after you got away.',parrots],
    ['Pip','Can you get that net off him?',prisoner],
    ['Parakeet','All of us together could. See the red silk on our latch?',track(p(-3.63,1.98,17.31),p(-2.08,1.41,18.11),p(-2.8,1.57,19.19),41,latch)],
  ])
}

const rescue={
  ...common,title:'A cageful of wings',
  setup(c){
    enter(c,p(0,3.16,0),mouth)
    const s=c.local
    s.art.nets.forEach((mesh,i)=>mesh.position.y=netBottom[i])
    Object.assign(s,{phase:'choose',lift:0,manZ:snareZ,lastZ:c.g.z,friend:p(-.34,3.23,-.24)})
    c.shot=lookBack
    c.turnOnly=true
    c.hint('He opened my window. He’s still in there.')
    c.callLabel='Call Royal back'
  },
  action(c,key){
    const s=c.local
    if(s.phase==='choose'){
      if(key==='main'||key==='call')returnForHim(c)
      return true
    }else if(s.phase==='latch'&&key==='main'&&c.distance(latch)<2.52){
      s.phase='call'
      s.opened=c.time
      c.prompt('')
      c.sound('bell',latch)
      c.hint('Call the captive birds out of the open cage.')
    }else if(s.phase==='call'&&key==='call'){
      if(c.distance(latch)>4.6)return c.toast('Come closer to the birds so they can hear you.')
      s.phase='ring'
      s.rallied=c.time
      c.sound('reply',latch)
      c.say([
        ['Parakeet','I’ve seen the keeper lift it. Take the brass ring above his hat!',rally],
        ['Royal','Pip, when you lift, I’ll lift.',liftTogether],
      ])
    }else if(s.phase==='ring'&&key==='main'&&c.distance(ring)<2.34){
      s.phase='lifting'
      c.marker=null
      c.spawn(ring,mouth)
      c.sound('rustle')
      c.prompt('Let go')
      c.shot=()=>frame(p(.86-.52*s.lift,2.31+.26*s.lift,12.4-.73*s.lift),
        p(pathX,2.17+.63*s.lift,snareZ),49)
    }else if(s.phase==='lifting'){
      if(key==='main'){
        s.phase='ring'
        s.lift=0
        c.shot=null
        c.progress(null)
      }
      return true
    }
  },
  before(c,dt,input){
    if(c.local.phase==='choose'){
      // Stay in the opening while the player looks between him and the sky.
      input.thrust=input.lift=0
    }
    if(c.local.phase==='lifting')input.thrust=0
  },
  update(c,dt,input){
    const s=c.local,g=c.g
    if(s.phase==='choose'){
      if(c.t>4)c.hint('Bank back into the cave or call Royal.')
      if(cos(g.heading)>.64)returnForHim(c)
      return
    }
    if(s.phase==='turn')return turnTogether(c)
    if(s.phase==='exit')s.art.nets[1].position.y=.02+5.9*ease((c.t-s.free-.55)/.72)
    if(hitsNet(c,1)){
      const leaving=s.phase==='exit'
      c.spawn(p(0,leaving?1.34:3.1,s.lastZ<traps[1]?5.5:10.5),leaving?mouth:ring)
      c.toast(leaving?'The mesh is rising. Slip underneath.':'Fly over the top rope.')
    }
    if(hitsNet(c,0)){
      c.spawn(p(0,.55,s.lastZ<traps[0]?21.5:26.5),ring)
      c.toast('Skim under the long net.')
    }
    s.lastZ=g.z
    if(s.phase==='latch'){
      const near=c.distance(latch)<2.52
      c.hint(near?'Pull the red silk to open the cage.':g.z<8?'Fly back over the short net toward the Gardener.':
        'The parakeet’s cage is '+towards(c,latch)+'. Reach the red silk.')
      c.prompt(near?'Pull the latch':'')
    }else if(s.phase==='call'){
      c.hint(c.distance(latch)>4.6?'The open cage is '+towards(c,latch)+'.':'Call the captive birds out of the open cage.')
    }else if(s.phase==='ring'){
      const near=c.distance(ring)<2.34
      c.marker=near?null:ring
      c.shot=near?frame(p(.74,2.77,12.29),p(pathX,2.17,snareZ),49):null
      c.hint(near?'Take hold, then climb with the flock.':'The brass ring above his hat is '+towards(c,ring)+'.')
      c.prompt(near?'Take the ring':'')
    }else if(s.phase==='lifting'){
      g.y=max(g.y,ring.y)
      s.lift=g.y-ring.y
      c.hint('Climb! Lift the net together.')
      c.progress(clamp(s.lift/1.62))
      if(s.lift>=1.62){
        s.phase='exit'
        s.free=c.t
        c.progress(null)
        c.prompt('')
        c.spawn(p(pathX,ring.y+s.lift,snareZ),p(pathX,2,0))
        c.sound('wing',ring)
        c.toast('He’s out! The flock lifts the last net.')
      }
    }else if(s.phase==='exit'){
      const t=c.t-s.free
      s.manZ=max(-1.4,snareZ-t*2.81)
      c.shot=t<.93&&!input.thrust&&!input.turn?
        frame(p(.02,2.73,11.22-t),p(pathX,3.18-1.65*ease(t/.93),s.manZ),49):null
      c.hint(g.z>0?'Fly out with him into the day.':'Wait by the light for the Gardener.')
      if(s.manZ<=0&&g.z<=0){
        s.departed=true
        c.sound('pair')
        c.say([
          ['Gardener','I had a speech ready for the king.',daylight[0]],
          ['Pip','You can give it to the kingfishers.',daylight[1]],
          ['Royal','What do you call that smell?',daylight[2]],
          ['Gardener','Wet earth. Come on, there’s a whole garden of it.',daylight[3]],
        ],()=>{c.shot=daylight[3];c.next()})
      }
    }
  },
  draw(c,dt){
    const s=c.local,g=c.g
    s.art.animate(c.time)
    s.art.hatch.rotation.y=s.opened===undefined?0:2.17*ease((c.time-s.opened)/.52)
    // Keep the latch visible on approach and Pip visible on the way out.
    // Only the camera can pass through faded bars.
    const roost=s.art.hatch.parent
    const clearance=hypot(g.x-roost.position.x,g.z-roost.position.z)
    let alpha=1
    if(!c.line && s.phase==='latch')alpha=.19+.81*ease((clearance-1.53)/1.06)
    if(!c.line && (s.phase==='ring'||s.phase==='call'))alpha=.095+.905*ease((clearance-1.69)/1.03)
    for(const {material} of [roost,s.art.hatch]){
      material.opacity=alpha
      material.transparent=alpha<1
      material.depthWrite=alpha===1
    }
    // Give him time to duck out, then let the abandoned net collapse
    // onto the paving as the flock catches the second curtain.
    const slack=s.free===undefined?0:ease((c.t-s.free-.39)/.61)
    s.art.net.position.y=deck+s.lift*(1-slack)
    s.art.net.scale.y=1-.88*slack
    flock(c)
    if(s.departed)return depart(c)
    const rise=s.free===undefined?0:ease((c.t-s.free)/.46)
    c.actor('Gardener',p(pathX,deck,s.manZ),PI,rise===1?'walk':'kneel',1-rise||1)
    if(s.phase==='choose'||s.phase==='turn'){
      const waiting=s.phase==='choose'
      const t=waiting?0:ease(((c.t-s.turnAt)/s.turnLength-.11)/.76)
      if(waiting)s.friend.y=3.23+.026*sin(4*c.t)
      const royal=c.bird('Royal',s.friend,(1-t)*(.96+.26*sin(c.time*2)),false,1.08)
      if(royal.rotation)royal.rotation.z=-.56*sin(PI*t)
      return
    }
    const lift=s.phase==='lifting'||s.phase==='ring'&&c.time-s.rallied>1.6
    const x=lift?pathX-.27:g.x-.28*cos(g.chase)
    const z=lift?snareZ-.21:g.z-.28*sin(g.chase)
    const k=1-Math.exp(-dt*(lift?4:10))
    s.friend.x=blend(s.friend.x,x,k)
    s.friend.y=blend(s.friend.y,lift?ring.y+s.lift+.075:g.y+.078,k)
    s.friend.z=blend(s.friend.z,z,k)
    c.bird('Royal',s.friend,lift?PI-.83:-g.chase,false,1.08)
  },
}

export const scenes={17:scout,18:trust,19:escape,20:rescue}
