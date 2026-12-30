import {take,cut,p,ease,mixPoint} from './palace-shots.mjs'
import {capital} from './palace-quay.mjs'
import {hall,lantern,jasmineFall,roomBlocked,aviary,parakeet,grate,snares} from './palace-hall.mjs'

const {sin,cos,PI,abs,min,max,hypot}=Math
const front=p(0,1.86,0), doorway=p(0,2.16,26)
const approach='Reach the birds through the far arch. Stay out of the amber light.'
const echo='Call to make the caged birds answer. The guards turn toward the sound.'

function patrol(c){
  const s=c.local
  for(const [i,guard] of s.guards.entries()){
    const phase=c.t-1.26-i*3.77
    const turned=c.t<guard.listen
    // The first sentry always covers the centre of the carpet until distracted.
    // His partner ranges further, leaving a gap for a well-timed low pass.
    guard.x=(i?1.74:.65)*sin(phase*.84)
    guard.a=turned?guard.side*1.39:PI+(i?1.68:.31)*sin(phase*1.24)
    s.material.uniforms.watch.value[i].set(guard.x,guard.z,guard.a)
    const model=c.actor('Guard'+(i+1),guard,guard.a,turned?'point':'walk',.77)
    guard.hand??=model.getObjectByName?.('Wrist')
  }
}

// Test the same geometry from eye level that Pip has to fly around.
// A dark screen or a column breaks contact even in the middle of a sweep.
function spotted(c,guard){
  const dx=c.g.x-guard.x,dy=c.g.y-1.48,dz=c.g.z-guard.z
  const d=hypot(dx,dz)
  if(d>7 || c.g.y>3.47 || d>.56 && dx*sin(guard.a)+dz*cos(guard.a)<.75*d)return false
  const n=Math.ceil(d/.13)
  for(let i=1;i<n;i++){
    const t=i/n
    if(roomBlocked(c,guard.x+dx*t,1.48+dy*t,guard.z+dz*t,0))return false
  }
  return true
}

const infiltration={
  title:'The long hall',interior:true,blocked:roomBlocked,
  setup(c){
    const s=c.local
    const pen=hall(c,27)
    s.guards=[10,20].map(z=>({...p(0,0,z),listen:0,lamp:lantern(pen)}))
    s.alarm=0
    s.seen=false
    s.jasmine=jasmineFall(pen)
    s.safe=front
    s.echoAt=0
    c.spawn(front,doorway)
    patrol(c)
    c.sound('reply',doorway)
    c.hint(approach)
    c.say([
      ['Guard','Two men for one gardener. What do they think he’ll do? Plant something?',
        cut(.43,
          take(p(-1.3,.38,5.86),p(-.46,.77,10),47,p(-.99,.69,7.6),p(-.56,1.08,10)),
          take(p(.27,1.43,8.5),p(-.49,1.35,10),37,p(.13,1.49,9),p(-.53,1.4,10)))],
      ['Guard','A sunbird followed him across. Keep the lamps low. Watch the carpet.',
        cut(.57,
          take(p(.36,1.49,18.53),p(1.48,1.32,20),37,p(.92,1.36,18.84),p(1.52,1.27,20)),
          take(p(2.39,.64,19.24),p(1.736,.46,19.826),38,p(1.83,.38,18.11),p(1.45,.23,19.62),52))],
      ['Pip','Somebody’s calling from the other end of the hall.',
        cut(.41,
          take(p(.216,1.91,.094),p(-.016,1.856,.02),33,p(.204,1.896,-.096)),
          take(p(.078,1.924,-.25),p(-.04,1.88,.13),47,p(.42,3.22,-.84),p(0,2.43,13),53))],
    ])
  },
  draw(c){
    const s=c.local
    s.material.uniforms.clock.value=c.time
    s.material.uniforms.alert.value=s.alarm
    if(s.draft)s.jasmine(s.seen?-1:c.t-s.draft.start,s.draft.height,24.4)
    // The lantern sweeps the carpet before control returns to the patrol.
    if(c.line){
      const u=c.elapsed/c.line.seconds
      for(const [i,guard] of s.guards.entries()){
        const turn=c.line.index===i?sin(PI*min(1,u)):0
        const yaw=guard.a+(i?-.74:.59)*turn
        c.actor('Guard'+(i+1),guard,yaw,'walk',.36*turn)
        s.material.uniforms.watch.value[i].z=yaw
      }
    }
    for(const {lamp,hand} of s.guards){
      if(!hand){lamp.visible=false;continue}
      hand.getWorldPosition(lamp.position)
      lamp.rotation.z=.15*sin(c.time*4.4)
    }
  },
  action(c,key){
    if(key!=='call' && key!=='main')return
    const s=c.local
    if(c.t<s.echoAt)return
    if(key==='main')c.sound('call')
    s.answer=c.t+.34
    s.echoAt=c.t+4.72
    c.prompt('')
  },
  update(c,dt){
    const s=c.local,g=c.g
    if(s.answer && c.t>=s.answer){
      s.answer=0
      c.sound('reply',doorway)
      const ahead=s.guards.filter(guard=>guard.z>g.z)
      for(const guard of ahead){
        guard.listen=c.t+2.75
        guard.side=guard.x>0?1:-1
      }
      if(ahead.length)c.toast(ahead.length===2?'Both heads turn toward the aviary.':'The last guard turns toward the aviary.')
    }
    patrol(c)
    const seeing=s.guards.find(guard=>spotted(c,guard))
    // Even a glimpse counts. Dropping the alarm or retrying from a
    // checkpoint never erases it. Restarting the scene is a fresh attempt.
    if(seeing)s.seen=true
    if(!s.seen && g.z>21.4 && !s.draft)s.draft={start:c.t,height:g.y}
    s.alarm=min(1,max(0,s.alarm+dt*(seeing?2.12:-2.9)))
    c.progress(s.alarm||null)
    if(s.alarm>=1){
      c.sound('alarm')
      c.spawn(s.safe,doorway)
      s.alarm=0
      s.echoAt=0
      s.answer=0
      c.progress(null)
      c.toast('Spotted! Rise above the lamps or slip behind the screens.')
      return
    }
    if(g.z>12 && g.z<13 && !seeing)s.safe=p(0,2.16,12)
    if(g.z>24.8 && abs(g.x)<2.1 && g.y<5.16){
      c.flags.pipHallClear=true
      if(!s.seen){
        c.flags.pipHallUnseen=true
        c.save()
      }
      c.sound('reply',doorway)
      c.next()
      return
    }
    c.prompt(c.t>=s.echoAt?'Call to the birds':'')
    if(seeing)c.hint('He can see me. Climb!')
    else if(g.z>22)c.hint('The birds are beyond the garland. Fly under the flowers.')
    else if(abs(g.x)>3.32){
      if(g.z>(g.x>0?9.5:14.5))c.hint('Follow the shutters to the last opening, then turn in toward the cages.')
      else c.hint(g.x>0?'Duck under the red silk.':'Rise over the green silk.')
    }
    else if(c.t>5 && g.z<10)c.hint(echo)
    else c.hint(approach)
  },
}

const perch=p(0,2.297,7.72)
const parrotFace=take(p(-.128,2.362,7.975),p(.015,2.336,8.237),36,p(-.049,2.372,7.986))
const pipFace=take(p(-.168,2.342,7.82),p(.006,2.300,7.72),36,p(-.139,2.318,7.814))
const pair=take(p(-.685,2.46,7.68),p(0,2.31,7.97),37,p(-.648,2.36,7.81))
const swing=take(p(-.093,2.386,7.926),p(-.096,2.326,8.242),44,p(-.167,2.298,7.93),p(-.179,2.294,8.26),49)
const feather=take(p(.37,.593,3.936),p(.026,.098,4.193),40,p(.186,.342,3.765),p(.036,.115,4.194),37)

function confide(c){
  c.spawn(perch,parakeet,true)
  c.hint('')
  c.prompt('')
  c.sound('reply',parakeet)
  c.say([
    ['Parakeet','You’ve got his colour.',pair],
    ['Pip','Whose?',pipFace],
    ['Parakeet','The first golden bird. The gardener brought him in a basket. They hung him here next to me.',cut(.61,parrotFace,swing)],
    ['Pip','Where is he now?',pair],
    ['Parakeet','Below us, in a cave. Listen at the grate. When the river’s low, we can still sing together.',
      cut(.56,
        take(p(.68,2.82,7.65),p(.05,1.48,6.76),46,p(.19,2.91,7.44),p(0,.16,4.25),36),
        feather)],
  ],()=>{
    c.local.below=true
    c.spawn(perch,grate)
    c.hint('Dive to the gold feather on the round grate. Listen for the first bird.')
    c.sound('reply',grate)
  })
}

const birds={
  title:'The captive birds',interior:true,blocked:roomBlocked,
  setup(c){
    aviary(c)
    c.spawn(p(0,2.36,.35),parakeet)
    c.hint('Find the green parakeet in the big cage. Call close to the bars.')
    c.sound('reply',parakeet)
    c.say([
      ['Pip','All these voices. I thought there was a whole wood in here.',
        take(p(1.334,1.748,1.54),p(1.701,1.69,3.07),42,p(.062,3.08,3.68),p(0,2.31,8.4),46)],
      ['Parakeet','Quick, before the man with the nets comes back.',parrotFace],
    ],()=>{
      if(!c.fresh && c.flags.pipHallUnseen)c.toast('Neither guard saw me. Only the jasmine stirred.')
    })
  },
  draw(c){
    const s=c.local
    s.material.uniforms.clock.value=c.time
    const line=c.line?.index
    const u=c.line?c.elapsed/c.line.seconds:0
    // He turns toward the empty end of his swing, then looks down.
    const glance=line===2&&!s.below?ease(u,.52,.69):s.below&&line===1?ease(u,.12,.49):0
    const bird=c.bird('Parrot',parakeet,2.67+1.55*glance,true,2.68)
    if(bird.rotation)bird.rotation.x=.33*(line===4?ease(u,0,.32):s.below?1-glance:0)
    s.swing.rotation.x=.073*sin(3*c.time)
    const answer=s.below&&line!==undefined
    const breath=answer?max(0,sin(4.6*c.elapsed))**4:0
    s.feather.rotation.x=.13*breath
    s.feather.position.y=.026*breath
    s.water(c.time,answer)
  },
  action(c,key){
    if(c.local.below){
      if(key==='call')c.sound('reply',grate)
      return
    }
    if(c.distance(parakeet)<2.56 && ['main','call','land'].includes(key)){
      if(key==='main')c.sound('call')
      confide(c)
      return true
    }
    if(key==='call'){
      c.sound('reply',parakeet)
      c.toast('A voice from the big cage in the middle.')
    }
  },
  update(c){
    if(c.local.below){
      if(c.distance(grate)<1.32){
        c.flags.pipHeardFirst=true
        c.spawn(p(.13,.135,4.04),p(0,0,4.37),true)
        c.sound('whisper',grate)
        c.hint('')
        c.say([
          ['Pip','There. He’s singing into the water.',
            take(p(-.37,.36,3.88),p(.08,.134,4.129),36,p(-.212,.169,4.18),p(.079,.131,4.098),33)],
          ['Parakeet','Tell him I keep his place on the swing.',swing],
          ['Pip','I will. I promise.',take(p(.252,.19,4.214),p(.124,.141,4.04),36,p(.245,.152,4.158))],
        ],()=>c.next())
      }else if(hypot(c.g.x,c.g.z-grate.z)<1.6)c.hint('Just below you. Fold your wings and drop to the grate.')
      return
    }
    c.prompt(c.distance(parakeet)<2.56?'Talk to the parakeet':'')
  },
}

const knot=p(0,1.58,8)
const catcher=p(-1.86,0,9.56), gardener=p(1.87,0,10.6)
const exit=p(0,2,21)
const loose='Dive under the weighted hem as it rises, then fly toward daylight.'

function spring(c){
  const s=c.local
  c.spawn(knot,exit)
  s.phase='caught'
  s.drop=c.time
  c.sound('rustle',knot)
  c.prompt('')
  c.hint('')
  const bound=cut(.41,
    take(p(1.06,.54,5.31),p(0,2.29,8),57,p(.67,.71,5.26),p(0,1.59,8),51),
    take(p(.24,1.65,7.8),p(-.015,1.57,8),37,p(.117,1.64,7.72),p(-.034,1.57,8)))
  const trapper=take(p(-1.43,1.34,8.45),p(-1.81,1.41,9.49),39,p(-1.15,1.42,8.98))
  const man=take(p(1.58,1.45,8.42),p(1.74,1.34,10.39),38,p(1.16,1.46,8.86),p(1.25,1.38,10.08),36)
  c.say([
    ['Pip','That’s his call. Where is he?',bound],
    ['Catcher','Mind her wing. Hold the cord there.',
      cut(.53,take(p(-2.61,2.36,7.4),p(-.68,1.43,8.67),51,p(-2.46,1.88,7.64)),trapper)],
    ['Gardener','Stop! Where did you learn that whistle?',man],
    ['Catcher','You taught me that one yourself.',
      take(p(-1.337,1.48,8.583),p(-1.89,1.41,9.59),34,p(-1.387,1.45,8.866),p(-1.867,1.414,9.59))],
    ['Gardener','Pip, I didn’t know he’d use it on you.',
      take(p(.45,1.388,9.61),p(1.25,1.379,10.09),37,p(.777,1.44,9.348),p(1.296,1.403,10.1))],
    ['Pip','You said it was just ours.',take(p(-.186,1.627,8.159),p(.013,1.59,8.01),34,p(-.134,1.599,8.118))],
  ],()=>{
    s.phase='snared'
    s.begin=c.t
    c.hint(loose)
    c.prompt('Tug the loose cord')
    c.sound('wing')
  })
}

function hem(c){
  const s=c.local
  if(s.phase==='caught')return max(.03,5.7-9*(c.time-s.drop))
  if(s.phase==='flying')return min(5.9,s.release+(c.t-s.chase)*4.5)
  if(s.torn)return 1.24
  return .21+.94*(.5-.5*cos(2.9*(c.t-s.begin)))
}

function lastNet(c){
  const u=c.t-c.local.chase
  return max(.84,5.85-5.8*u)
}

function netEdge(c,x,z,r=.065){
  if(c.local.phase==='snared' && abs(hypot(x,z-knot.z)-1.46)<.145+r)return hem(c)
  if(c.local.phase==='flying' && abs(z-16)<.12+r && abs(x)<3+r)return lastNet(c)
  return Infinity
}

const escape={
  title:'A borrowed whistle',interior:true,
  setup(c){
    const s=c.local
    snares(c,hall(c,22))
    s.phase='whistle'
    s.repeat=4.6
    c.spawn(p(0,1.68,0),knot)
    c.sound('pair',knot,'Catcher')
    c.hint('Follow the gardener’s two notes down the gallery.')
    c.say([
      ['Pip','Two notes. He’s waiting for me to finish.',cut(.57,
        take(p(.19,1.79,.2),p(-.015,1.693,.018),35,p(.165,1.711,.11)),
        take(p(.23,1.81,-.35),p(0,1.67,.09),45,p(.04,1.99,-.77),knot,48))],
    ])
  },
  before(c){
    // A falling edge can move through a stationary bird between physics steps.
    // Carry her down with the braid before the next collision query.
    const g=c.g
    const edge=netEdge(c,g.x,g.z)
    if(g.y+.065>edge)g.y=edge-.09
  },
  blocked(c,x,y,z,r=.065){
    if(roomBlocked(c,x,y,z,r))return true
    return c.local.phase==='snared' && y+r>3.39 || y+r>netEdge(c,x,z,r)
  },
  draw(c){
    const s=c.local
    s.material.uniforms.clock.value=c.time
    const hidden=s.phase==='whistle'
    const line=s.phase==='caught'?c.line?.index:undefined
    const u=c.line?c.elapsed/c.line.seconds:0
    const step=hidden||line<2?0:line===2?ease(u,0,.49):1
    const faceMan=line===2?ease(u,.14,.52):line===3?1:line===4?1-ease(u,0,.3):0
    const whistle=line===0?1-ease(u,.52,.86):0
    const chasing=s.phase==='flying'
    const turn=chasing?ease(c.t-s.chase,0,.7):0
    const reach=step*(line===2?ease(u,.41,.64):1)
    const man=mixPoint(gardener,p(1.3,0,10.1),step)
    const guard=p(2.41-.55*step,0,11.57-.73*step)
    const runner=chasing?min(1,(c.t-s.chase)/2.1):0
    man.z+=4.29*runner
    guard.z+=3.14*runner
    const walking=step>0&&step<1 || runner>0&&runner<1
    const hunter=c.actor('Catcher',catcher,2.28-.96*faceMan-2.02*turn,
      whistle?'whistle':chasing?'point':'reach',whistle||1)
    hunter.visible=!hidden
    c.actor('Gardener',man,-2.61+1.07*faceMan+2.48*turn,walking?'walk':'reach',chasing?1:reach).visible=!hidden
    c.actor('Guard',guard,-2.54+2.13*turn,walking?'walk':step?'reach':'idle').visible=!hidden
    s.cord.visible=!hidden && !chasing
    if(s.cord.visible){
      const wrist=hunter.getObjectByName?.('Wrist')
      if(wrist)wrist.getWorldPosition(s.cord.position)
      else s.cord.position.set(-1.48,1.14,9.16)
      s.cord.lookAt(-2.38,5.82,8.63)
      s.cord.scale.z=hypot(-2.38-s.cord.position.x,5.82-s.cord.position.y,8.63-s.cord.position.z)
    }
    s.hoist.visible=s.bell.visible=!hidden
    if(!hidden){
      const y=hem(c)
      s.hoist.position.y=max(4.59,y)
      s.hoist.scale.y=max(0,5.82-s.hoist.position.y)
      s.bell.position.set(0,y,8)
      s.bell.scale.y=max(.015,4.59-y)/4.5
    }
    if(s.depart && c.line?.index===1){
      const fly=ease(u)
      Object.assign(c.g,mixPoint(s.depart,p(0,1.58,33),fly),{pitch:.27*sin(PI*fly),bank:-.29*sin(2*PI*fly)})
    }
    s.curtain.visible=s.phase==='flying'
    if(s.curtain.visible){
      const y=lastNet(c)
      s.curtain.position.y=y
      s.curtain.scale.y=(6-y)/5
    }
  },
  action(c,key){
    const s=c.local
    if(s.phase==='whistle' && key==='call'){
      c.sound('pair',knot,'Catcher')
      s.repeat=c.t+4.6
      c.toast('The same two notes, just ahead.')
    }else if(s.phase==='snared' && key==='main'){
      s.torn=true
      c.sound('rustle')
      c.prompt('')
      c.hint('The edge is up! Dive under it and fly for the open arch.')
    }
  },
  update(c){
    const s=c.local,g=c.g
    if(s.phase==='whistle'){
      if(c.t>s.repeat){c.sound('pair',knot,'Catcher');s.repeat=c.t+4.6}
      if(g.z>6.5 && abs(g.x)<3 && g.y<4.6)spring(c)
      else if(g.z>6.5)c.hint('The whistle came from the carpet between the first two pairs of pillars.')
      return
    }
    if(s.phase==='snared'){
      if(hypot(g.x,g.z-knot.z)<1.62)return
      s.release=hem(c)
      s.phase='flying'
      s.chase=c.t
      c.sound('alarm')
      c.prompt('')
      c.hint('Another net! Stay low under the braid, or go around either side.')
    }
    if(g.z>16.34)c.hint(g.y>4.45?'Drop below the flowers at the arch.':'Through the sunlit arch. Leave the palace behind.')
    if(g.z>23.22 && abs(g.x)<1.94 && g.y<4.65){
      s.depart=p(g.x,g.y,g.z)
      c.flags.pipEscaped=true
      c.sound('wind')
      c.hint('')
      c.say([
        ['Gardener','Pip!',take(p(.36,1.13,15.81),p(1.21,1.28,14.39),40,p(.78,1.35,15.59),p(1.33,1.37,14.39))],
        ['Pip','I heard him call again. I didn’t turn.',take(
          p(g.x+.16,g.y+.051,g.z-.32),p(g.x,g.y,g.z),35,
          p(.38,1.84,31.22),p(0,1.57,33),46)],
      ],()=>c.next())
    }
  },
}

export const scenes={6:capital,7:infiltration,8:birds,9:escape}
