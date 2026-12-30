import { makeRiver, channel, blocked, height } from './river-art.mjs'

import {offset,point as at,track} from './river-camera.mjs'
import {castOff,commotion,inspectBasket,land,landing,lesson as calls,sparrow,watch as patrol} from './river-lesson.mjs'

const { abs, atan2, cos, min, max, sin, hypot, PI }=Math
const { gate, stream, radius, spread }=channel
const shot=(eye,target,fov=45)=>({eye,target,fov})
const signals=c=>c.prompt('Warn','Distract')

function launch(c,patrols) {
  const s=c.local
  s.boat=at(0,0,0)
  s.patrols=patrols.map(([x,z])=>({
    x,z,post:z,turn:0,away:0,dx:-Math.sign(x),dz:0,exposure:0
  }))
  s.follow=false
  s.rowing=false
  s.splash=0
  s.animate=makeRiver(c)
  s.briefing=true
  c.spawn(at(1,2.04,-2.6),at(1,2,6))
  signals(c)
}

// Only the bird can choose a course. The keel trails her by a boat length
// and never drifts on a warning. Don't let the bow enter a blind sluice.
function row(c,dt) {
  const s=c.local, b=s.boat, practice=!s.patrols.length
  const limit=practice?(s.step==='lead'?12:5):s.found?gate+3:gate-6
  const gap=min(limit,c.g.z-2.15)-b.z
  s.rowing=s.follow && gap>.01
  if(!s.rowing)return
  const move=min(dt*3.2,gap)
  const x=(!practice && b.z>=gate-6)?stream:max(-4.45,min(4.45,c.g.x))
  const side=max(-move*.82,min(move*.82,x-b.x))
  b.x+=side
  // Line up with the narrow passage before committing the bow.
  if(practice || b.z<gate-6 || abs(x-b.x)<1.35)b.z+=move
  s.splash-=dt
  if(s.splash<=0){
    c.sound('water',b)
    s.splash=1.45
  }
}

function signalsAction(c,key) {
  const s=c.local
  if(key==='land' && abs(c.g.x)<6.2){
    c.toast('The stone paths on either bank are dry.')
    return true
  }else if(key==='main'){
    s.follow=s.rowing=false
    c.sound('whisper')
    c.toast('He lays the paddle down.')
  }else if(key==='call'){
    s.follow=true
    c.toast(c.g.z-s.boat.z<2.25?'Fly ahead. He’ll follow your flight.':'He’s following.')
  }else if(key==='alt'){
    c.sound('pair')
  }
}

function draw(c){
  const s=c.local, b=s.boat
  let facing=0
  if(s.briefing){
    if(c.id===15)facing=inspectBasket(c)
    else for(const p of s.patrols)sweep(c,p,c.time)
  }else if(s.arrived)landing(c)
  else if(c.line)facing=atan2(c.g.x-b.x,c.g.z-b.z)
  s.animate()
  if(s.arrived&&c.perched)c.g.y=b.y+.986
  c.actor('Gardener',at(b.x,b.y+.12,b.z-.18),facing,s.rowing?'row':s.follow?'idle':'kneel')
  for(const [i,p] of s.patrols.entries()){
    const guard=c.actor('Guard'+(i+1),at(p.x,.64,p.z),atan2(p.dx,p.dz),p.away>c.t?'point':'walk')
    p.hand??=guard?.getObjectByName?.('Wrist')
  }
}

function sparrows(c){
  const s=c.local
  for(let i=0;i<6;i++){
    const side=i%2?1:-1, t=max(0,c.time-(s.scatter??Infinity)-i*.062)
    c.bird('Flock'+(i+1),sparrow(i,t),-side*.63,!t,1.2).visible=t<3.3
  }
}

function lesson(c,key){
  const s=c.local
  if(key==='land')return signalsAction(c,key)
  if(key==='call' && s.step==='scatter'){
    c.toast('The boat holds while you try a distraction.')
    return
  }
  signalsAction(c,key)
  if(s.step==='cast' && key==='call'){
    s.step='stop'
  }else if(s.step==='stop' && key==='main'){
    if(s.boat.z<.3){
      c.toast('Let him take a stroke first.')
      s.step='cast'
      return
    }
    s.step='scatter'
    const b=s.boat,side=c.g.x<0?-1:1
    c.say([
      ['Gardener','I heard the warning even over the paddle.',track(offset(b,-side*1.21,.56,2.11),offset(b,-side*.54,1.25,1.23),offset(b,0,.92,0),39,offset(b,0,1.09,0))],
      ['Pip','Now for a commotion. Watch the sparrows in the lilies.',track(at(side*2.31,.7,3.38),at(side*4.36,.57,4.77),at(side*5.11,.41,5.47),37,at(side*5.27,.386,5.74))],
    ])
  }else if(s.step==='scatter' && key==='alt' && abs(c.g.x)>=2.6 &&
      hypot(abs(c.g.x)-5.25,c.g.y-.39,c.g.z-5.55)<4.25){
    s.scatter=c.time
    s.step='lead'
    s.follow=false
    c.sound('wing',at(5.1,.5,6))
    const side=Math.sign(c.g.x)
    c.say([
      ['Gardener','Every head on the river will turn for that one.',commotion(side)],
      ['Pip','When I call again, follow me through the arch.',track(at(side*3.55,1.47,4.41),at(.5,3.14,7.23),at(0,1.37,11),54)],
    ])
  }else if(key==='alt'){
    c.toast(s.step==='scatter'?'Come closer to the sparrows on the old stakes.':'The sparrows prick up their heads.')
  }
  if(s.step==='scatter')s.follow=false
}

export const practice={
  title:'Three calls on the water',
  interior:true, blocked, height,
  setup(c){
    launch(c,[])
    c.local.step='cast'
    c.say([
      ['Gardener','The old river runs right under the palace. I took the first bird down this way.',calls[0]],
      ['Pip','In that boat?',calls[1]],
      ['Gardener','In a basket between my feet. I could feel his heart through the wicker.',calls[2]],
      ['Pip',c.flags.riverReunion==='branch'?'Keep that distance between us. I’ll call from up ahead.':'This time we’ll bring him up with the lid off.',calls[3]],
      ['Gardener','Can you teach me your calls before we reach the patrols?',calls[4]],
      ['Pip','When you hear this one, follow me.',calls[5]],
    ],()=>castOff(c))
  },
  action:lesson,
  update(c,dt){
    const s=c.local
    row(c,dt)
    if(s.step==='cast')c.hint('Fly ahead of the boat and Call to lead him.')
    if(s.step==='stop')c.hint(s.boat.z<.3?'Fly farther up the river until he rows.':'Warn him to hold still.')
    if(s.step==='scatter'){
      if(c.g.z>9)c.hint('Turn back to the sparrows between the first two arches.')
      else if(c.g.y>4)c.hint('Dip down near the lilies before you distract the sparrows.')
      else c.hint('Fly out over the lilies on either bank. Distract the sparrows.')
    }
    if(s.step==='lead'){
      c.hint(!s.follow?'Call again so he follows.':'Lead the boat through the arch ahead.')
      if(c.g.z>11.5 && s.boat.z>9.15)c.next()
    }
  },
  draw(c){draw(c);sparrows(c)},
}

// A patrol moves along its own bank. Its cone on the water and the
// detection test both use this same animated origin and direction.
function sweep(c,p,time=c.t) {
  const phase=p.post+PI+time*.79
  const turn=p.away>c.t?p.turn:sin(phase)*.76
  p.z=p.post+1.65*sin(phase*.62)
  p.dx=-Math.sign(p.x)*cos(turn)
  p.dz=sin(turn)
}

function spotted(c,p) {
  const s=c.local, b=s.boat
  const checkpoint=p.post-9
  c.shot=null
  s.follow=s.rowing=false
  c.sound('alarm',p)
  c.progress(null)
  c.prompt('')
  c.hint('')
  c.say([
    ['Guard','There! In the water!',shot(at(p.x*.51,1.72,p.z-1.77),at(p.x,1.96,p.z),35)],
    ['Gardener','Back into the shadows. Warn me before the light catches the paddle.',shot(at(b.x+1.34,1.26,b.z+2),at(b.x,.9,b.z))],
  ],()=>{
    b.x=0
    b.z=checkpoint
    p.exposure=0
    c.spawn(at(1,2.03,checkpoint+2.4),at(1,1,p.post))
    signals(c)
  })
}

function watch(c,dt){
  let risk=0
  const s=c.local, b=s.boat
  for(const p of s.patrols){
    sweep(c,p)
    const x=b.x-p.x, z=b.z-p.z, d=hypot(x,z)
    const lit=d<radius && x*p.dx+z*p.dz>d*cos(spread)
    if(lit && s.rowing && p.away<=c.t){
      if(!p.exposure)c.toast('Light on the paddle! Warn him!')
      p.exposure+=dt/1.35
      if(p.exposure>=1){spotted(c,p);return}
    }else p.exposure=max(0,p.exposure-2*dt)
    risk=max(risk,p.exposure)
  }
  c.progress(risk || null)
  return risk
}

function distract(c) {
  const p=c.local.patrols.find(p=>abs(p.post-c.g.z)<9.5)
  if(!p)c.toast('No patrol within earshot.')
  else if(abs(c.g.x)<2.6)c.toast('Call from the reeds on either bank to draw the light away.')
  else{
    p.away=c.t+11
    p.turn=c.g.z<p.z?-PI/2:PI/2
    sweep(c,p)
    c.sound('rustle',c.g)
    c.toast('He’s searching the reeds. The water is dark.')
  }
}

function passage(c){
  const s=c.local, g=c.g
  if(!s.heard && g.z>gate-10){
    s.heard=true
    c.sound('reply',at(stream,1,gate+3))
    c.toast('A muffled voice behind the roots.')
  }
  if(!s.found && g.z>gate+.6 && abs(g.x-stream)<2.35){
    s.found=true
    c.sound('rustle',g)
    c.toast('The petals slip through a crack under the palace.')
  }
  if(s.found && s.boat.z>=gate+.65 && g.z>=gate+.6){
    s.arrived=true
    s.follow=s.rowing=false
    c.shot=null
    c.prompt('')
    c.hint('')
    s.mooring=s.boat.z
    const bow=at(s.boat.x,.986,s.boat.z+1.8)
    c.spawn(bow,at(stream,1.7,gate+7),true)
    c.sound('wing',bow)
    c.sound('reply',at(stream,1,gate+6))
    c.say([
      ['Pip','There. Did you hear him?',land[0]],
      ['Gardener','He used to answer every stroke of the paddle.',land[1]],
      ['Gardener','I’ll leave the boat here. You lead.',land[2]],
    ],()=>{c.shot=land[2];c.next()})
  }
}

function escortHint(c,risk){
  const s=c.local, g=c.g, b=s.boat
  const ahead=s.patrols.find(p=>b.z<p.post+5)
  if(risk)return 'Warn him! A still paddle is invisible.'
  if(s.found && g.z>gate && !ahead){
    if(!s.follow)return 'Call him through the roots.'
    return g.z>gate+2.85?'Wait for the boat under the arch.':'Fly deeper through the roots so the bow clears the arch.'
  }
  if(g.z-b.z>15 && ahead && ahead.away<=c.t)return 'The boat is far behind. Circle back to help him past the lanterns.'
  if(!s.follow)return 'Distract from either bank, or Call to lead him on.'
  if(g.z>gate-13)return 'Follow the white petals under the roots, left of the iron gate.'
  if(ahead && ahead.away>c.t)return 'The lantern has turned. Fly ahead of the boat.'
  if(ahead && ahead.post-b.z<10)return 'Warn to stop him, or lead him wide of the lantern.'
  return 'Lead the boat upstream. Call to follow. Warn to hold.'
}

// When Pip waits for him, cut back to the skiff and the lantern it must
// cross. Any steering hands the view straight back to the player.
function lookBack(c,input){
  const s=c.local,b=s.boat
  c.shot=null
  if(!s.rowing || abs(c.g.speed)>.35 || input.thrust || input.turn || input.lift)return
  const eyeX=b.x+(b.x>0?-1.95:1.95)
  c.shot=shot(at(eyeX,2.82,b.z-3.96),at(.8*b.x+.2*c.g.x,1.01,b.z+1.1),53)
}

export const escort={
  title:'The secret river',
  interior:true, blocked, height,
  setup(c){
    launch(c,[[6.65,12],[-6.65,31]])
    c.say([
      ['Gardener','Two men on the river watch. They’re looking for the flash of a wet paddle.',patrol[0]],
      ['Pip','I can turn their heads if I call from the reeds.',patrol[1]],
      ['Gardener','Or take me round the dark side. I’ll hold as soon as you warn me.',patrol[2]],
      ['Pip','What do we look for at the far end?',patrol[3]],
      ['Gardener','White petals. They drift through a gap in the roots.',patrol[4]],
    ],()=>castOff(c))
  },
  action(c,key){
    if(signalsAction(c,key))return true
    if(key==='alt')distract(c)
  },
  update(c,dt,input={}){
    row(c,dt)
    lookBack(c,input)
    const risk=watch(c,dt)
    if(c.line)return
    passage(c)
    if(!c.line)c.hint(escortHint(c,risk))
  },
  draw,
}
