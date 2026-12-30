import {paceBird,practiceTarget,raceCourse} from './race.mjs'
import {MathUtils,Vector3} from '../vendor/three.js'
import {aim} from '../story/flight.mjs'
import {cascadePools} from '../story/sites.mjs'
import {binding, butterflies, lamplight, newBasket, sickbed, swallows, wingFlash} from './home-art.mjs'

const {sin,cos,abs,atan2,hypot}=Math
const {smoothstep,lerp}=MathUtils
const plus=(p,x=0,y=0,z=0)=>({x:p.x+x,y:p.y+y,z:p.z+z})
const flat=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const face=(from,to)=>-aim(from,to)
function ground(c,p,x,z){
  const q=plus(p,x,0,z)
  q.y=c.height(q.x,q.z)
  return q
}
function frame(target,x,y,z,fov=39){
  return {eye:plus(target,x,y,z),target,fov}
}
const between=(a,b,t)=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t)})
const beat=(c,start=0,end=1)=>c.line?smoothstep(c.elapsed/c.line.seconds,start,end):1
// Move the lens and its mark independently. A held line rests on the last frame.
function track(a,b,t){
  return {directed:true,eye:between(a.eye,b.eye,t),target:between(a.target,b.target,t),fov:lerp(a.fov,b.fov,t)}
}
const take=(a,b,start,end)=>c=>track(a,b,beat(c,start,end))
function turnTo(a,b,t){
  return a+t*atan2(sin(b-a),cos(b-a))
}
// A restrained push-in that also holds if the reader turns off auto-advance.
function portrait(p,x,y,z,fov=38){
  return c=>{
    const a=1-.087*smoothstep(c.elapsed,0,4.6)
    return frame(p,x*a,y*a,z*a,fov)
  }
}
function turn(c,p){
  const d=aim(c.g,p)-c.g.heading
  const a=atan2(sin(d),cos(d))
  if(abs(a)>2.65)return 'Turn around'
  if(abs(a)<.21)return ''
  return a<0?'Bank left':'Bank right'
}
function chirp(c,key){
  if(key!=='call'){
    c.callAge=0
    c.sound('call')
  }
}
function windowSeat(c){
  const b=c.sites.basket
  const man=ground(c,b,.34,.75)
  c.spawn(plus(b,0,.027,0),man,true)
  c.local.man=man
  c.local.face=take(frame(plus(man,0,1.44),-.61,-.08,-.55,38),
    frame(plus(man,-.073,1.405,-.08),-.98,.045,-.39,43))
  c.local.pip=take(frame(plus(b,.002,.024,.013),-.142,.039,.089,36),
    frame(plus(b,0,.055,.025),-.36,.18,.35,42),.18,.95)
  c.local.both=take(frame(plus(b,.118,.144,.36),-1.17,.122,.359,44),
    frame(plus(b,.095,.126,.301),-.941,.134,.337,43),.13,.93)
}

// First lesson. The nursery becomes an ordinary, flyable window after
// the match cut. Nothing advances the final beat except leaving the sill.
function teach(c){
  const s=c.local
  s.phase='listen'
  s.taught=c.time
  c.sound('pair',s.man,'Gardener')
  c.hint('Two notes. The third is yours.')
  c.prompt('Peep','Listen again')
}
function release(c){
  const s=c.local,b=c.sites.basket
  s.phase='release'
  c.storm=0
  c.hidePip=false
  const perch=plus(b,0,.027), sky=plus(b,6,0,5)
  c.spawn(perch,s.man,true)
  const grown=frame(plus(b,0,.021,.012),-.132,.042,.09,35)
  const scarf=frame(plus(b,-.014,.019,.005),-.205,.198,.15,36)
  const wings=c=>{
    const stretch=beat(c,.12,.54)-beat(c,.65,.98)
    return track(frame(plus(c.g,0,-.003),-.12,.046,.17,40),
      frame(plus(c.g,0,-.005,.01),-.077,-.023,.218,41),stretch)
  }
  const farewell=take(frame(plus(b,.13,.145,.35),-.86,.02,.37,46),
    frame(plus(b,.11,.11,.26),-1.43,.22,.55,43),.04,.96)
  c.say([
    ['Gardener','Three weeks. You’ve worn a hole in my best scarf.',take(grown,scarf,.12,.94)],
    ['Gardener','Let me see that wing. All the way up… there!',wings],
    ['Gardener','Go on, Pip. The window stays open.',farewell],
  ],()=>{
    c.spawn(perch,sky,true)
    c.lock=false
    s.phase='fly'
    c.shot=null
    s.free=c.t
    c.prompt('Stretch your wings')
    c.hint(c.touch?'Touch the sky and drag up to fly out of the window.':'Hold W to fly out of the window.')
  })
}
function nursery(c){
  const s=c.local,b=c.sites.basket
  windowSeat(c)
  s.phase='nurse'
  c.storm=.32
  const head=plus(s.man,0,1.44)
  const eye=frame(plus(b,.001,.05,.021),-.117,.028,.084,36)
  const bound=frame(plus(b,-.016,.033,-.008),-.11,.067,.027,36)
  const mouth=frame(plus(b,.005,.059,.037),-.098,.014,.057,37)
  s.face=take(frame(head,-.81,-.09,-.45,38),frame(plus(head,-.018,.018,-.04),-.48,-.105,-.39,37))
  s.pip=take(eye,mouth,.09,.78)
  s.both=take(frame(plus(b,.105,.136,.34),-1.1,.08,.38,43),
    frame(plus(b,.119,.132,.34),-.92,.025,.33,46))
  s.lesson=take(frame(plus(head,-.039,-.012,-.043),-.591,-.069,-.328,39),
    frame(plus(b,.12,.136,.34),-1.11,.082,.31,43),.24,.91)
  s.answer=take(eye,frame(plus(b,.002,.044,.014),-.132,.042,.09,35),.3,.96)
  c.say([
    ['Gardener','Easy, little one. I’ve bound the wing. Can you open your eyes?',take(bound,eye,.13,.78)],
    ['Gardener','I’m the gardener. That’s how I know which flowers you like.',s.face],
    ['Gardener','Try a drop. I saved it from the very last trumpet flower.',s.pip,'Sip nectar'],
  ],()=>{
    c.shot=s.pip(c)
    c.hint('A bead of nectar hangs from the leaf.')
    c.prompt('Sip nectar')
  })
}
const prologue={
  title:'A hole in the silk',
  setup(c){
    const s=c.local
    c.hidePip=c.lock=true
    c.storm=.84
    s.phase='rain'
    const chick=plus(ground(c,c.sites.basket,2.03,.9),0,.01)
    s.man=ground(c,chick,.32,.65)
    c.spawn(chick,s.man,true)
    s.bed=sickbed(c)
    const hush=frame(plus(chick,-.009,.041,.006),-.129,.06,.115,37)
    const head=plus(s.man,-.078,.91,-.194)
    const search=take(frame(head,-.61,-.036,-.55,44),
      frame(plus(head,-.018,-.015,-.02),-.31,-.119,-.49,43),0,.64)
    const shelter=take(frame(plus(chick,.094,.154,.2),-.76,.297,.506,48),
      frame(plus(chick,.067,.12,.148),-.632,.209,.395,48),.62,1)
    s.chick=take(frame(plus(chick,.014,.026,-.009),-.234,.231,.168,39),hush,.04,.92)
    s.discovery=take(hush,frame(plus(chick,-.044,.023,.009),-.067,.114,.076,38),.21,.78)
    c.say([
      ['Gardener','There was a little voice here a moment ago.',s.chick],
      ['Gardener','I can hardly hear you over the rain.',c=>c.elapsed<2.04?search(c):shelter(c),'Peep'],
    ],()=>{
      c.shot=s.chick(c)
      c.hint('Call through the rain so he can find you.')
      c.prompt('Peep')
    })
  },
  action(c,key){
    const s=c.local
    if(s.phase==='rain' && (key==='main'||key==='call')){
      c.callAge=0
      c.sound('whisper')
      c.prompt('')
      c.hint('')
      c.say([['Gardener','There you are. Oh, that wing…',s.discovery]],()=>nursery(c))
    }else if(s.phase==='nurse' && (key==='main'||key==='call')){
      s.sip=c.time
      s.phase='fed'
      c.sound('rustle')
      c.prompt('')
      c.hint('')
      c.say([
        ['Gardener','Pip. That’s the sound you make with your mouth full.',take(s.pip(c),
          frame(plus(c.sites.basket,0,.047,.019),-.163,.054,.124,36),.13,.88)],
        ['Gardener','I whistle while I weed. Two notes from me. Can you sing the third?',s.lesson,'Sing back',.62],
      ],()=>teach(c))
    }else if(s.phase==='listen'){
      if(key==='alt')teach(c)
      if(key==='main'||key==='call'){
        c.callAge=0
        c.sound('last',null,'Pip')
        c.prompt('')
        c.hint('')
        s.phase='answer'
        c.say([['Gardener','There it is! Now I’ll know you anywhere.',s.answer]],()=>release(c))
      }
    }else if(s.phase==='fly' && key==='main' && !s.launched){
      c.perched=false
      c.sound('wing')
      c.prompt('')
      c.hint(c.touch?'Now touch the sky and drag up.':'Now hold W to fly out of the window.')
    }
    return c.lock
  },
  update(c){
    const s=c.local,b=c.sites.basket
    if(s.phase!=='fly')return
    const distance=c.distance(b)
    if(distance>6){c.next();return}
    if(distance>.68 && !s.launched){
      c.sound('wing')
      c.prompt('')
      s.launched=true
      c.hint(c.touch?'Drag up to rise.':'Rise with Space.')
    }
    if(distance<.45 && c.t-s.free>4)c.hint(c.touch?'Hold your finger on the sky. Drag up to clear the sill.':'Hold W to fly. A and D turn. Space lifts you over the sill.')
  },
  draw(c){
    const s=c.local,b=c.sites.basket
    s.bed()
    c.focusRadius=s.phase==='rain'?.68:0
    const whistle=c.time-s.taught<1.1
    let pose='idle',amount=1,yaw=face(s.man,c.g)
    if(s.phase==='rain'){
      pose='kneel'
      if(c.line?.index===1)yaw+=.61*(1-beat(c,.17,.87))
    }else if(s.phase==='release'){
      const wing=c.line.index===1, goodbye=c.line.index===2
      const stretch=wing?beat(c,.23,.45)-beat(c,.65,.88):0
      c.perched=!wing || c.elapsed<.72 || beat(c,.65,.88)>.69
      c.g.y=b.y+.027+.084*stretch
      c.g.heading=turnTo(aim(b,s.man),aim(b,plus(b,6,0,5)),goodbye?beat(c,.21,.68):0)
      pose='reach'
      amount=goodbye?1-beat(c,.12,.77):1
    }else if(whistle)pose='whistle'
    else if(s.launched)pose='wave'
    else if(s.phase==='nurse')pose='reach'
    c.actor('Gardener',s.man,yaw,pose,amount)
    if(!c.line && s.phase==='nurse')c.shot=s.pip(c)
    if(!c.line && s.phase==='listen')c.shot=(whistle?s.both:s.pip)(c)
  },
}

const waterfall={
  title:'Three years later',
  setup(c){
    const s=c.local,f=c.sites.falls,b=c.sites.basket
    newBasket(c)
    s.top=plus(cascadePools[0],0,2.5)
    c.spawn(s.top,f)
    s.flash=wingFlash(c)
    s.scout=ground(c,f,-5,3.38)
    s.aide=ground(c,s.scout,.32,.78)
    // Leave room in the frame for the bird who isn't there. Cut from
    // the single feather at the sill to the whole height of the falls.
    const empty=take(frame(plus(b,0,.02,0),-.205,.198,.15,36),
      frame(plus(b,.071,.087,.18),-.135,.036,-.19,41),.03,.83)
    const falls=take(frame(plus(f,1,.75,1),-16,9,-15,48),frame(plus(f,6,3.4,6),-13,5,-12,47),0,.32)
    const returnFlight=c=>{
      if(c.elapsed<1.64)return falls(c)
      return track(frame(plus(c.g,-.058,0,-.055),-.39,-.11,-.42,43),
        frame(plus(c.g,-.014,-.003,-.013),-.172,-.023,.088,38),beat(c,.31,.91))
    }
    c.say([
      ['Intertitle','Three years later',empty],
      ['Pip','Three monsoons away. I wonder if he still whistles while he weeds.',returnFlight],
      ['Pip','Down the falls. Then the pink trees and his red roof.',c=>{
        const t=beat(c,.02,.91), angle=-.98+1.77*t
        const focus=plus(c.g,-.045*t,.018*t,-.044*t)
        return {...frame(focus,.36*sin(angle),.019+.185*t,.36*cos(angle),44+10*t),directed:true}
      }],
    ],()=>{
      c.spawn(s.top,f)
      c.hint(c.touch?'Drag down to dive through the spray.':'Fly down the falls. Dive with W and Shift.')
    })
  },
  before(c,dt,input){
    // Spray catches a low dive. Keep enough authority to dive through it.
    if(c.perched || !input.thrust || flat(c.g,c.sites.falls)>22)return
    const clearance=c.g.y-c.height(c.g.x,c.g.z)
    const lift=1-smoothstep(clearance,1,3)
    if(!lift)return
    input.lift=Math.min(1,(input.lift||0)+lift*.69)
    if(!c.local.riding){
      c.local.riding=true
      c.sound('wind')
      c.toast('The spray lifts you. Let go of dive to ride it.')
    }
  },
  update(c){
    const f=c.sites.falls,s=c.local
    if(flat(c.g,f)<5.45 && c.g.y>3.15 && c.g.y<16){
      c.sound('water',f)
      c.hint('')
      const {x,y,z,heading,bank,pitch,climb}=c.g
      s.seen={x,y,z,heading,bank,pitch,climb}
      const head=plus(s.scout,0,1.47), partner=plus(s.aide,0,1.44)
      const recognition=take(frame(plus(head,.036,0,-.024),.509,.016,-.421,40),
        frame(plus(head,.15,-.059,-.045),.93,.076,-.85,42),.6,.96)
      c.say([
        ['Scout','Gold under her wing. Look!',c=>c.elapsed<1.14?track(
          frame(c.g,-.175,-.096,.036,40),
          frame(plus(c.g,-.018,.003,.011),-.091,-.079,.036,39),beat(c,0,.39)):recognition(c)],
        ['Scout','Just like the one at the palace.',c=>track(
          frame(plus(c.g,-.024,0,-.015),-.264,-.134,.135,39),
          frame(plus(c.g,-.012,0,-.014),-.132,-.075,.084,41),beat(c))],
        ['Scout','Keep her in sight. I’ll fetch the Captain.',take(frame(plus(head,.16,.01,-.05),1.27,.13,-.8,41),
          frame(between(head,partner,.42),1.83,.28,-.52,43),.12,.86)],
      ],()=>{
        Object.assign(c.g,s.seen)
        c.next()
      })
      return
    }
    const dir=turn(c,f)
    if(flat(c.g,f)<6){
      if(c.touch)c.hint(c.g.y>10?'Drag down toward the white water.':'Drag up through the spray.')
      else c.hint(c.g.y>10?'Drop toward the white water with Shift.':'Climb through the spray with Space.')
    }
    else if(dir)c.hint(dir+' toward the white falls. '+(c.touch?'Drag sideways to turn.':'Steer with A and D.'))
    else if(s.riding)c.hint(c.touch?'Follow the falls. Drag up to rise.':'Follow the falls downstream. Space lifts you higher.')
    else c.hint(c.touch?'Drag down to dive through the spray.':'Fly down the falls. Dive with W and Shift.')
  },
  draw(c){
    const s=c.local
    c.focusRadius=s.seen?1.08:0
    if(!s.seen && c.line){
      const approach=c.line.index===1
      const t=approach?beat(c,0,1):1, arc=sin(Math.PI*t)
      const p=plus(s.top,4.4*(1-t)-arc,4.5*(1-t)+arc*.86,4.3*(1-t)+arc)
      Object.assign(c.g,p)
      c.g.bank=-.45*arc+.24*sin(Math.PI*2*t)
      c.g.pitch=-.41*arc
    }
    const discovery=s.seen && c.line?.index===0
    const order=s.seen && c.line?.index===2
    if(s.seen && c.line){
      const t=discovery?.32*beat(c,0,.54):order?1:.32+.68*beat(c)
      const arc=sin(Math.PI*t)
      Object.assign(c.g,plus(s.seen,-1.6*t,.26*arc,-1.42*t))
      c.g.heading=aim(s.top,c.sites.falls)
      c.g.climb=-2.6
      c.g.bank=.74*arc
      c.g.pitch=.15*arc
    }
    const flash=discovery?beat(c,.035,.17)-beat(c,.28,.43):
      s.seen && c.line?.index===1?.59*(beat(c,0,.22)-beat(c,.42,.86)):0
    s.flash(flash)
    const pivot=order?beat(c,.11,.49):0
    const leave=order?beat(c,.61,1):0
    const scout=ground(c,s.scout,-1.54*leave,-.69*leave)
    let yaw=turnTo(face(scout,c.g),face(s.scout,s.aide),pivot)
    if(discovery)yaw=turnTo(face(scout,s.aide),yaw,beat(c,.36,.56))
    yaw=turnTo(yaw,-2,order?beat(c,.46,.68):0)
    const point=s.seen && !leave
    const amount=point?(discovery?beat(c,.56,.79):1-pivot):1
    c.actor('Scout',scout,yaw,point?'point':leave?'walk':'idle',amount)
    c.actor('Guard',s.aide,turnTo(face(s.aide,s.scout),face(s.aide,c.g),
      !s.seen?0:discovery?beat(c,.62,.92):1))
  },
}

function checkWindow(c){
  const s=c.local,b=c.sites.basket
  s.phase='garden'
  c.hint('')
  c.prompt('')
  s.perch=plus(b,0,.026)
  c.spawn(s.perch,s.man,true)
  c.say([
    ['Pip','He left the window open.',take(frame(plus(b,.15,.37,.17),1.77,.29,1.69,45),
      frame(plus(b,0,.099,.016),.47,.19,.85,39))],
    ['Pip','Wait. That’s a different basket.',take(frame(plus(b,0,.019,.005),-.205,.198,.15,36),
      frame(plus(b,-.014,.022,.004),-.069,.059,.151,38),.08,.91)],
  ],()=>{
    c.spawn(s.perch,s.man,true)
    c.sound('reply',s.man)
    s.singing=c.time
    c.hint('His whistle! Fly along the bank toward the next pink tree.')
  })
}
function listen(c){
  const s=c.local
  s.singing=c.time
  c.sound('pair',s.man,'Gardener')
  c.lock=true
  c.shot=s.both(c)
  c.prompt('Sing the third note','Listen again')
  c.hint('Two notes. The same little gap.')
}
function reunion(c){
  const s=c.local
  const head=plus(s.man,0,1.46)
  c.hint('')
  c.prompt('')
  s.phase='duet'
  s.hover=plus(head,.392,.019,.185)
  s.palm=new Vector3()
  s.yaw=face(s.man,s.hover)
  const close=frame(plus(head,.042,-.025,.025),.256,-.058,.47,38)
  const two=frame(plus(head,.204,-.027,.082),.003,.023,.594,40)
  const reply=frame(plus(s.hover,-.013,0,0),-.064,.013,.168,37)
  s.pip=take(reply,two,.16,.83)
  s.face=take(close,frame(plus(head,.179,-.034,.07),.055,.018,.65,39),.22,.97)
  s.both=take(two,frame(plus(head,.204,-.052,.10),-.042,.018,.726,42))
  s.fingers=c=>track(s.both(c),frame(plus(c.g,-.033,-.016,0),-.09,.081,.232,39),beat(c,.42,.96))
  c.spawn(plus(head,1.56,.82,.43),head)
  c.say([
    ['Gardener','Pip?',take(frame(plus(head,0,-.39,.03),1.28,.5,.63,44),close,.03,.87)],
    ['Gardener','Wait. I’ve been practising.',take(frame(plus(head,.37,.019,.16),.146,.06,.88,42),
      two,.03,.89)],
  ],()=>{
    c.spawn(s.hover,head)
    listen(c)
  })
}
// Pip holds at eye height through the missing note. Only after he knows
// her does he offer a hand, and she crosses the last few inches herself.
function duet(c){
  const s=c.local, line=c.line?.index, t=beat(c)
  const singing=c.time-s.singing<1.12
  const first=!s.remembered && line===0
  const reach=s.remembered && (line===2||!c.line)?beat(c,0,.46):0
  const pose=first?'kneel':singing?'whistle':reach?'reach':s.remembered?'heart':'idle'
  const amount=first?1-beat(c,0,.48):reach||1
  const gardener=c.actor('Gardener',s.man,s.yaw,pose,amount)
  let p=plus(s.hover,0,.018*sin(c.time*4),.013*cos(c.time*3))
  if(!s.remembered && c.line){
    const left=first?1-.76*t:.24*(1-t)
    p=plus(s.hover,1.17*left,.8*left,.245*left)
  }
  if(reach){
    s.hand??=gardener?.getObjectByName?.('Spine')?.children.filter(o=>o.name==='Wrist').at(-1)
    const perch=s.hand?s.hand.localToWorld(s.palm.set(0,-104,0)):plus(s.man,.56,1.15,.16)
    const land=beat(c,.49,.85)
    p=between(p,plus(perch,0,.067),land)
    p.y+=.031*sin(Math.PI*land)
    c.perched=land>.82
  }
  Object.assign(c.g,p)
  c.g.heading=aim(p,s.man)
  if(!c.line)c.shot=s.remembered?s.fingers(c):s.both(c)
}
function findGardener(c){
  const s=c.local,p=s.man
  const d=flat(c.g,p)
  const dir=turn(c,p)
  if(s.reply!=null && s.reply<=c.t){
    s.reply=null
    s.singing=c.time
    c.sound('reply',p)
  }
  if(s.heard && d<6.4 && abs(c.g.y-p.y)<7){reunion(c);return}
  const near=d<10 && abs(c.g.y-p.y)<8
  c.prompt(near&&!s.heard?'Call to him':'')
  if(d<12 && c.g.y>p.y+6)c.hint(c.touch?'Drag down to drop below the canopy.':'Drop below the canopy with Shift.')
  else if(near&&!s.heard)c.hint('A straw hat among the flowers. Call to him.')
  else if(dir)c.hint(dir+' toward his whistle. Call to hear it again.')
  else c.hint(s.heard?'He’s waving! Fly to his straw hat.':'Fly along the bank to the next pink tree. Call and listen.')
}
// At full speed give the player a little over a second to choose the sill.
const windowReach=12.5
const homecoming={
  title:'The open window',
  setup(c){
    const s=c.local,b=c.sites.basket
    newBasket(c)
    s.phase='cottage'
    c.spawn(c.fresh?c.sites.falls:c.g,b)
    s.man=ground(c,c.sites.mullai,0,0)
    c.hint(c.touch?'Look for a red roof under the pink trees. Drag past the circle to sprint.':'Find the red roof under the pink trees. Hold B with W to fly fast.')
  },
  update(c){
    const s=c.local,b=c.sites.basket,d=c.distance(b)
    if(s.phase==='duet')return
    if(s.phase==='garden'){findGardener(c);return}
    const dir=turn(c,b)
    c.prompt(d<windowReach?'Visit the window':'')
    if(d<windowReach)c.hint('The green shutters are open. Perch on the sill.')
    else if(flat(c.g,b)<20 && c.g.y>b.y+5)c.hint(c.touch?'Drag down toward the cottage.':'Descend to the cottage with Shift.')
    else if(c.g.y<4.6 && d<42)c.hint(c.touch?'Drag up over the bank. Look for the red roof.':'Climb above the bank with Space. Look for the red roof.')
    else if(dir)c.hint(dir+' toward the pink trees. '+(c.touch?'Drag sideways to turn.':'Steer with A and D.'))
    else if(d<=55)c.hint('The cottage sits under the pink trees. Slow down near the bank.')
    else c.hint(c.touch?'Fly toward the pink trees. Drag past the circle to sprint.':'Fly toward the pink trees. Hold W and B to fly fast.')
  },
  action(c,key){
    const s=c.local
    if(s.phase==='cottage'){
      if(c.distance(c.sites.basket)<windowReach && ['main','call','land'].includes(key)){
        checkWindow(c)
        return true
      }
      if(key==='call')c.toast('No answer. Look for his red roof.')
      return
    }
    if(s.phase==='garden'){
      if(key==='call'||(key==='main'&&flat(c.g,s.man)<10)){
        chirp(c,key)
        if(c.distance(s.man)<13){
          s.heard=true
          c.toast('He turns at the sound of your voice.')
        }
        s.reply??=c.t+.63
      }
      return
    }
    if(key==='alt')listen(c)
    if(key==='main'||key==='call'){
      c.callAge=0
      c.sound('last',null,'Pip')
      c.prompt('')
      c.hint('')
      s.remembered=true
      c.say([
        ['Gardener','You remembered.',s.pip],
        ['Gardener','I gave that basket to a pair of wrens last spring. Had to make you a new one.',s.face],
        ['Gardener','They had six. You’d have hated sharing.',s.fingers],
      ],()=>c.next())
    }
    return true
  },
  draw(c){
    const s=c.local
    if(s.phase==='duet'){
      c.focusRadius=.44
      duet(c)
      return
    }
    if(s.phase==='garden' && c.line){
      const land=c.line.index===0?beat(c,.02,.71):1
      const p=plus(s.perch,1.02*(1-land),.43*(1-land)+.068*sin(Math.PI*land),.84*(1-land))
      Object.assign(c.g,p)
      c.perched=land>.89
      c.g.heading=turnTo(2.26,aim(s.perch,s.man),c.line.index===1?beat(c,.17,.65):0)
    }
    const singing=c.time-s.singing<1.12
    const to=s.heard||singing?c.g:c.sites.sapling
    c.actor('Gardener',s.man,face(s.man,to),singing?'whistle':s.heard?'wave':'kneel')
  },
}

// The first call scatters the butterflies. A patient Pip can let one
// settle first. Both ways lead to the race, and a loss is a real ending.
function letFly(c,key){
  const s=c.local,b=c.sites.basket
  chirp(c,key)
  s.lift=c.time
  s.phase='scatter'
  c.prompt('')
  c.hint('')
  c.sound('rustle',b)
  c.say([
    ['Gardener',c.t>1.9?'Seven! One on the tip of your tail. That counts.':'Off they go! You never could keep still.',
      portrait(plus(b,0,.095,.09),-.37,.15,.38,45)],
    ['Gardener','Through all three garlands, Pip! Beat the swallows to my hat on the bank.',s.face],
  ],()=>race(c))
}
function race(c,high=false){
  const s=c.local
  s.phase='ready'
  c.toast('')
  s.start=plus(c.sites.basket,2.6,.22,14.92)
  s.bend=plus(c.sites.gate,0,2,4.74)
  s.end=c.sites.berm
  s.man=ground(c,s.end,-1,1.7)
  if(!s.course || s.high!==high){
    s.course?.hide()
    s.flock?.hide()
    const key=high?'upper':'inlet'
    if(!s[key]){
      const course=raceCourse(c,s.start,s.bend,s.end,high)
      s[key]={course,flock:swallows(c,s.start,course.track,s.end,high)}
    }
    Object.assign(s,s[key])
  }
  s.high=high
  s.pan=s.tilt=0
  s.seconds=0
  s.splits=[]
  s.delta=null
  s.best=high?'highRace':'inletRace'
  s.missed=s.recovered=false
  s.retryAt=0
  s.pacePath=high?c.flags.highRace?.path:null
  if(high){
    s.ghost??=paceBird(c)
    s.ghost.reset(s.start)
    if(s.pacePath)c.toast('The turquoise trails mark your best flight.')
  }
  s.course.reset()
  s.gate=0
  c.race=s
  c.progress(0)
  s.whistled=null
  c.prompt('')
  c.spawn(s.start,s.bend)
  c.shot=null
  c.lock=false
  c.sound('wing')
  if(high)return c.hint(c.touch?'High course · 5 gates. Climb, then bank left.':'High course · 5 gates. Space to climb, then bank left.')
  c.hint(c.touch?'Race the swallows · Gate 1 of 3. Drag past the circle to sprint.':'Race the swallows · Gate 1 of 3. Hold W + B to sprint.')
}
// A slow-motion insert along the plane of the last garland. Keep the
// recorded winner in front and compress long gaps to fit both birds.
function photoFinish(c,win){
  const s=c.local,g=c.g,gate=s.course.gates.at(-1)
  const {point,normal:{x,z}}=gate
  const saved={...plus(g),heading:g.heading,bank:g.bank,pitch:g.pitch}
  const gap=Math.min(1,abs(s.seconds-s.flock.duration))
  // The camera rides inside the loop. On narrow screens move the pair
  // farther down its sightline so the lens stays clear of the near rim.
  const depth=MathUtils.clamp(1.18/(c.camera?.aspect||1.78),1,1.75)
  const back=1-depth
  const mark=plus(point,-z*.93*back,(s.high?1.88:1.15)+.341*back,x*.93*back)
  const lane=(along,across,h)=>plus(mark,x*along-z*across,h,z*along+x*across)
  s.flock.hide()
  gate.root.visible=true
  gate.petals.material.color.setScalar(.74)
  return {
    draw(){
      if(c.line.index!==0||c.elapsed>=1.12)return this.end()
      const t=c.elapsed/1.12
      const reach=smoothstep(t,.09,.98)
      const lead=(win?1:-1)*(.071+.032*gap+(.098+.067*gap)*reach)
      const along=(s.high?2.36:2.66)*t-1.33
      const pip=lane(along+lead/2,.2,.061+.012*sin(8*t)+.048*t*t)
      const rival=lane(along-lead/2,-.48,-.078+.017*cos(8*t)+.018*t)
      Object.assign(g,pip,{heading:atan2(-x,z),pitch:.02+.13*t*t,bank:-.19+.24*t})
      s.flock.rival(rival,atan2(x,z),.14-.24*t,c.elapsed)
      const focus=between(pip,rival,.5)
      focus.y-=.015
      this.view={...frame(focus,-z*.93*depth,.341*depth,x*.93*depth,24*Math.sqrt(depth)),directed:true}
    },
    end(){
      gate.root.visible=false
      Object.assign(g,saved)
      s.photo=null
    },
  }
}
function finish(c){
  const s=c.local
  s.phase='rest'
  c.race=null
  s.course.hide()
  c.progress(null)
  const path=s.high?s.ghost.finish(s.seconds):undefined
  c.sound('reply',s.man)
  const returnToVillage=()=>{
    s.photo?.end()
    c.shot=null
    c.variant=''
    c.lock=false
    c.spawn(c.g,c.sites.roof)
    const best=c.flags[s.best]?.time
    c.toast(s.recovered?'Practice complete · '+s.practiceResult:
      'Pip '+s.seconds.toFixed(2)+' s   ·   Swallows '+s.flock.duration.toFixed(2)+' s'+
      (best?'   ·   Best '+best.toFixed(2)+' s':''))
    c.hint('Explore the village across the river, or head home.')
    c.prompt('Go home together',s.unlocked?'High course · 5 gates':'Race again',s.unlocked?'Race inlet again':'')
  }
  // A gate retry starts on a shorter approach. Only a full lap can
  // decide the winner, unlock a course or earn a photo finish.
  if(s.recovered)return returnToVillage()
  c.lock=true
  const win=s.seconds<s.flock.duration
  c.flags.homeWonRace=win
  s.unlocked=s.high||win||!!s.unlocked||c.flags.inletRace?.time<s.flock.duration
  if(!(c.flags[s.best]?.time<=s.seconds)){
    c.flags[s.best]={time:s.seconds,splits:s.splits,path}
    c.save()
  }
  c.variant=s.high?'high':''
  c.hint('')
  c.prompt('')
  const eyes=plus(s.man,0,1.32)
  const hat=c=>track(frame(eyes,.63,-.07,.77,43),frame(eyes,.43,-.04,.64,42),
    c.line?.index===1 ? .6+.4*beat(c,0,.91) : .6*beat(c,.39,1))
  s.photo=photoFinish(c,win)
  const crossing=c=>s.photo?.view??hat(c)
  c.shot=hat(c)
  c.say([
    ['Gardener',win?'Pip by a beak! I owe you a flower.':'The little fork-tail got here first. He’s showing off now.',crossing],
    ['Gardener',win?(s.high?'Five garlands! You’ve flown the petals off my best marigolds.':'See them climbing? They want to try the high course.'):'Once more? I promise to watch with both eyes this time.',hat],
  ],returnToVillage)
}
// The south bank is optional. Children at the ferry know a different
// game with the same whistle, and remember Pip on another visit.
function village(c){
  const s=c.local,p=s.child
  if(s.story)return
  if(c.distance(p)<19){
    c.hint('A child is whistling by the village landing. Call back.')
    if(!s.greeted){
      s.greeted=true
      c.sound('pair',p,'Child')
    }
  }else{
    const dir=turn(c,p)
    c.hint(dir?dir+' toward the village, or head home.':'Explore the village across the river, or head home.')
  }
}
function childStory(c){
  const s=c.local,p=s.child
  s.story=true
  c.flags.homeVillage=true
  const close=portrait(plus(p,0,.94),.48,.09,1.07,42)
  c.say([
    ['Child','You know it too!',close],
    ['Child','The man in the straw hat whistles it here every week.',portrait(plus(p,0,.78),1.57,.35,2.24,47)],
    ['Child','We tried to finish it for him. He said he’d promised that bit to someone.',close],
  ],()=>c.hint('Stay and fly, or head home to the gardener.'))
}
const play={
  title:'By a beak',
  setup(c){
    const s=c.local
    newBasket(c)
    windowSeat(c)
    s.cloud=butterflies(c)
    s.child=ground(c,c.sites.landing,0,-2.3)
    s.phase='butterflies'
    c.lock=true
    c.say([
      ['Gardener','They’ve found the drop of nectar on your beak.',s.both],
      ['Gardener','How many can we get on the basket before you sneeze?',s.pip],
    ],()=>{
      c.hint('Stay still for the butterflies. Call to send them dancing.')
      c.prompt('Scatter the butterflies')
    })
  },
  update(c,dt,input){
    const s=c.local
    if(s.phase==='butterflies'){
      if(input.thrust||input.lift)letFly(c,'main')
      return
    }
    if(s.phase==='rest'){s.seconds+=dt;village(c);return}
    if(s.phase==='ready'){
      if(!input.thrust && c.distance(s.start)<1)return
      s.phase='race'
      c.sound('wing')
      c.prompt('Restart race')
    }
    if(s.phase!=='race')return
    s.seconds+=dt
    if(s.high)s.ghost.record(s.seconds,dt,c.g)
    if(s.course.cross(s.gate)){
      s.missed=false
      c.prompt('Restart race')
      const rival=s.flock.splits[s.gate]
      if(s.recovered){
        const split=s.seconds-Math.max(s.retryAt,s.splits.at(-1)??0)
        s.practiceResult='Gate '+(s.gate+1)+' · You '+split.toFixed(2)+' s · Target '+practiceTarget(s).toFixed(2)+' s'
        c.toast(s.practiceResult)
      }
      s.splits.push(s.seconds)
      s.gate++
      const total=s.course.gates.length
      c.progress(s.gate/total)
      if(s.gate===total){finish(c);return}
      s.delta=s.seconds-rival
      if(s.gate===total-1)s.whistled=c.time
      c.sound('reply',s.man)
    }
    const {point,normal}=s.course.gates[s.gate]
    const next=s.course.gates[s.gate+1]
    if(!s.missed && (normal.dot(c.g)-normal.dot(point)>.28 || s.seconds-Math.max(s.retryAt,s.splits.at(-1)??0)>4)){
      s.missed=true
      s.pacePath=null
      c.toast('')
      c.prompt('Restart race',s.gate?'Retry gate '+(s.gate+1):'',s.high?'Go home':'')
    }
    if(s.missed){
      c.hint('Missed gate '+(s.gate+1)+' of '+s.course.gates.length+' · '+(s.gate?'Retry to practice':'Restart race'))
      return
    }
    if(next && s.course.onTarget(s.gate,s.high?.44:.28)){
      const turnAhead=turn(c,next.point)
      const rise=next.point.y-c.g.y
      const change=abs(rise)>1.1?(rise>0?'Climb':'Dive'):''
      const ahead=[turnAhead,change].filter(Boolean).join(' + ')
      c.hint('Gate '+(s.gate+1)+' of '+s.course.gates.length+'  ·  '+(ahead?'Next → '+ahead:'Straight through'))
      return
    }
    const dir=turn(c,point)
    const dy=c.g.y-point.y
    const climb=abs(dy)>(s.high?.84:1.7) && flat(c.g,point)<(s.high?13:7)
    const move=climb ? [dy>0?'Dive':'Rise',dir].filter(Boolean).join(' + ') : dir
    const course=s.high ? ['Climb, then left','Level off, then right','Dive toward the bend','Bank right','Through the last garland']
      : ['Sprint through the flowers','Bank right as you pass','Through the last garland']
    c.hint('Gate '+(s.gate+1)+' of '+course.length+'  ·  '+(move || course[s.gate]))
  },
  action(c,key){
    const s=c.local
    if(s.phase==='butterflies' && (key==='main'||key==='call'||key==='land'))letFly(c,key)
    else if(s.phase==='race'&&key==='main')race(c,s.high)
    else if(s.phase==='race' && s.missed && key==='alt' && s.gate){
      s.course.retry(s.gate)
      s.pan=s.tilt=0
      s.missed=false
      s.recovered=true
      s.retryAt=s.seconds
      c.prompt('Restart race')
      c.toast('Practice from gate '+(s.gate+1)+' · Your best time is safe.')
    }
    else if(s.phase==='race' && s.missed && key==='extra' && s.high)c.next()
    else if(s.phase==='rest'&&key==='alt')race(c,s.unlocked)
    else if(s.phase==='rest'&&key==='extra'&&s.unlocked)race(c,false)
    else if(s.phase==='rest'&&key==='main')c.next()
    else if(s.phase==='rest'&&key==='call'&&c.distance(s.child)<19&&!s.story)childStory(c)
    else if(key==='call')c.sound('reply',s.man)
    return c.lock
  },
  draw(c){
    const s=c.local
    const quiet=s.phase==='butterflies'
    if(quiet||s.phase==='scatter'){
      s.cloud(c.t,c.time-(s.lift??c.time))
      if(quiet&&!c.line)c.shot=frame(plus(c.sites.basket,0,.055,.025),-.36,.18,.35,42)
    }else{
      s.cloud(0,5)
      s.photo?.draw()
      if(!s.photo)s.flock.draw(s.seconds+(s.phase==='rest' && c.line ? c.elapsed : 0))
      if(s.high && s.phase==='race')s.ghost.draw(s.seconds,s.pacePath)
      if(s.phase!=='rest')s.course.draw(s.gate)
    }
    if(s.phase==='rest')c.actor('Child',s.child,.29,s.greeted?'wave':'whistle')
    const pose=s.whistled!=null&&c.time-s.whistled<1?'whistle':s.phase==='race'?'wave':'idle'
    c.actor('Gardener',s.man,face(s.man,c.g),pose)
  },
}

function eavesdrop(c,roof){
  c.variant=roof?'roof':'window'
  const s=c.local
  c.prompt('')
  c.hint('')
  c.sound('rustle')
  s.perch=roof?plus(c.sites.safe,1.03,-1.15,2.64):plus(c.sites.basket,0,.027)
  c.spawn(s.perch,s.post,true)
  const p=s.perch, head=plus(s.man,0,1.45), captain=plus(s.post,0,1.46)
  const close=roof?frame(p,-.131,.036,-.021,37):frame(p,-.129,.045,.099,37)
  s.pip=take(roof?frame(plus(p,0,-.012,.023),-.26,.115,.045,42):
    frame(plus(p,.032,.017,.022),-.245,.13,.217,40),close,.08,.86)
  s.both=take(s.wide(c),frame(between(head,captain,.38),.28,roof?1.18:.41,2.03,48))
  s.face=take(frame(plus(head,.075,-.043,0),.91,.069,.58,40),frame(head,.479,-.029,.456,39))
  s.turn=take(frame(plus(captain,-.099,-.07,0),-.51,.02,1.02,42),
    frame(captain,-.243,-.059,.56,39),.29,.8)
  const arrive=c=>roof && c.elapsed<1.12?track(
    frame(c.g,-.306,.089,-.031,43),frame(c.g,-.215,.068,-.024,42),smoothstep(c.elapsed,0,1.1)):s.captain(c)
  s.phase='order'
  c.say([
    ['Captain','You caught His Majesty his first golden bird. We need that skill again.',arrive],
    ['Captain','Three nights ago, my scout saw a second at the falls.',s.pip],
    ['Gardener','The King already has one.',s.face],
    ['Captain','And now he wants a pair. Catch her for him.',s.turn],
  ],()=>{
    s.phase='listen'
    c.shot=s.both(c)
    c.hint(roof?'He glances up at the tiles.':'He glances back at the window.')
    c.prompt('Call to him','Stay quiet')
  })
}
function summons(c,answered){
  const s=c.local
  s.phase='refusal'
  c.prompt('')
  c.hint('')
  c.shot=null
  c.flags.homeSpokeUp=answered
  const head=plus(s.man,0,1.44), captain=plus(s.post,0,1.44)
  const silk=take(frame(plus(captain,-.07,-.04,.01),-.64,.008,.778,40),
    frame(plus(captain,-.39,-.496,.29),-.43,.072,.588,40),.3,.76)
  const refuse=take(frame(plus(head,.092,-.057,0),.697,.018,.509,39),
    frame(plus(head,.038,0,.016),.39,-.063,.34,38),.04,.78)
  const roof=c.variant==='roof'
  const sendAway=take(frame(plus(head,.05,0,-.03),.621,.07,-.124,41),
    frame(plus(head,.012,-.014,-.052),.134,roof?.45:.11,-.612,40),.02,.49)
  const pip=take(frame(s.perch,-.147,.037,-.021,38),
    frame(plus(s.perch,.01,-.002,.022),-.092,roof?.062:.032,-.154,40),.54,.99)
  c.say([
    ['Captain',answered?'That call. Your little friend could be worth a field of rice.':'My scout followed her here. Where is she?',s.captain],
    ['Gardener','Her name is Pip. She comes and goes as she pleases.',s.face],
    ['Captain','Then whistle her down. I’ve brought silk to wrap her wings.',silk],
    ['Gardener','No. I won’t catch her. And I won’t give her to you.',refuse],
    ['Captain','Then you’ll come to the capital and tell the King yourself.',take(s.both(c),
      frame(plus(head,1,-.23,.22),1.27,.28,2.85,44))],
    ['Gardener','Pip, wait till we’re gone. Fly somewhere he can’t follow.',c=>beat(c)<.54?sendAway(c):pip(c)],
  ],()=>{
    c.shot=pip(c)
    c.next()
  })
}

const soldiers={
  title:'Three nights later',
  setup(c){
    const s=c.local,b=c.sites.basket
    newBasket(c)
    windowSeat(c)
    s.lamps=lamplight(c)
    s.silk=binding(c)
    c.sun='night'
    c.lock=true
    s.phase='arrival'
    s.door=s.man
    s.man=ground(c,b,.64,1.39)
    s.post=ground(c,b,2.29,1.16)
    s.lead=ground(c,s.post,3.88,.31)
    const captain=plus(s.post,0,1.44)
    s.wide=take(frame(plus(b,1.75,-.34,.93),2.09,.86,3.46,44),
      frame(plus(b,1.16,-.11,1.15),.227,.06,2.43,42),.07,.84)
    s.captain=take(frame(plus(captain,-.16,-.16,.03),-.92,.083,1.37,42),
      frame(plus(captain,-.043,0,.016),-.287,-.078,.679,41),.08,.92)
    s.march=c=>track(frame(plus(s.lead,0,.94,0),-1.36,.081,1.82,48),
      frame(plus(s.lead,-.085,1.43,0),-.97,-.13,.76,42),beat(c,0,.87))
    c.say([
      ['Captain','Gardener! A word, by order of the King.',s.march],
      ['Gardener','Captain. It’s been a long time since you came up this path.',s.wide],
    ],()=>{
      s.phase='perch'
      c.shot=s.wide(c)
      c.hint('Where will you listen?')
      c.prompt('Stay in the window','Hop to the eaves')
    })
  },
  action(c,key){
    if(c.local.phase==='perch' && ['main','alt','land'].includes(key))eavesdrop(c,key!=='main')
    else if(c.local.phase==='listen' && ['main','call','alt'].includes(key)){
      if(key!=='alt')chirp(c,key)
      summons(c,key!=='alt')
    }
    return true
  },
  draw(c){
    const s=c.local
    s.lamps()
    c.focusRadius=s.phase==='arrival'?1.3:.72
    const refusal=s.phase==='refusal', line=c.line?.index??(refusal?5:null)
    const approach=c.line?.shot===s.march
    const step=s.phase==='arrival'?(approach?0:beat(c,0,.34)):1
    const man=between(s.door,s.man,step)
    const glance=s.phase==='listen'?1:!refusal?0:
      line===0?1-beat(c,.04,.46):line===5?beat(c,.03,.33):0
    const yaw=turnTo(face(man,s.post),face(man,c.g),glance)
    const guard=refusal && line>=4?(line===4?beat(c,.29,.86):1):0
    const protest=refusal && line===3
    c.actor('Gardener',man,yaw,step>0&&step<1?'walk':protest?'heart':glance?'reach':'idle',
      protest?beat(c,.02,.41):glance?.48*glance:1)
    if(s.perch){
      if(c.variant==='roof'){
        const hop=s.phase==='order' && line===0?1-smoothstep(c.elapsed,0,.79):0
        Object.assign(c.g,plus(s.perch,-.33*hop,.138*hop+.096*sin(Math.PI*hop),.29*hop))
        c.perched=hop<.16
      }
      const listen=s.phase==='order' && line===1?beat(c,.15,.53):0
      const turn=refusal && line===5?beat(c,.04,.41):listen
      c.g.heading=turnTo(aim(s.perch,s.post),aim(s.perch,s.man),turn)
    }
    for(let i=0;i<3;i++){
      const k=approach?smoothstep(c.elapsed,.19*i,2.87+.22*i):1
      const x=i===1?1.09-1.79*guard:i===2?1.57-2.59*guard:0
      const z=i===1?-.6:i===2?.58+.38*sin(Math.PI*guard)+.32*guard:0
      const p=ground(c,s.post,x+(i===2?3.16:3.88)*(1-k),z+(i===2?-.267:.31)*(1-k))
      if(i){
        const walk=k<1 || guard>0&&guard<1
        c.actor('Guard'+i,p,face(p,man),walk?'walk':'idle')
        continue
      }
      s.lead=p
      const show=refusal && line===2
      const point=refusal && line===4
      const heed=refusal && line===0 && c.flags.homeSpokeUp?1-beat(c,.19,.68):0
      const bearing=turnTo(face(p,man)+.4,face(p,c.g),heed)
      const pose=k<1?'walk':show?'reach':point?'point':'idle'
      const actor=c.actor('Captain',p,bearing,pose,show?beat(c,.21,.64):point?beat(c,0,.3):1)
      s.silk(actor,show?beat(c,.32,.69):0)
    }
  },
}

export const scenes={1:prologue,2:waterfall,3:homecoming,4:play,5:soldiers}
