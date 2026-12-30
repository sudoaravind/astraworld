import {draft,homebound,listenFor,orient} from './crosswind.mjs'
import {cradle,offerPalm,raise} from './first-touch.mjs'
import {carry,hold,compose} from './direction.mjs'
import {village} from './village.mjs'
import {evening} from './dusk.mjs'
import {paceBird,practiceTarget,raceCourse} from './race.mjs'
import {MathUtils,Vector3} from '../vendor/three.js'
import {aim,glidePath} from '../story/flight.mjs'
import {waterfall} from './falls.mjs'
import {butterflies, lamplight, newBasket, sickbed, raceTime, swallows} from './home-art.mjs'

const {sin,cos,abs,atan2,hypot,PI}=Math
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
  c.hint('Two notes, then a gap.')
  c.prompt('Sing back','Listen again')
}
function release(c){
  const s=c.local,b=c.sites.basket
  s.phase='release'
  c.storm=0
  c.hidePip=false
  const perch=plus(b,0,.027), sky=plus(b,6,0,5)
  c.spawn(perch,s.man,true)
  const grown=frame(plus(b,0,.021,.012),-.132,.042,.09,35)
  const scarf=frame(plus(b,-.006,.021,.008),-.156,.107,.15,36)
  const morning=take(grown,scarf,.16,.94)
  const wings=c=>{
    const stretch=beat(c,.12,.54)-beat(c,.65,.98)
    const start=frame(plus(c.g,-.006,-.006,.008),-.156,.107,.15,36)
    return track(start,frame(plus(c.g,0,-.005,.01),-.077,-.023,.218,41),stretch)
  }
  const farewell=take(frame(plus(b,.13,.145,.35),-.86,.02,.37,46),
    frame(plus(b,.11,.11,.26),-1.43,.22,.55,43),.04,.96)
  c.say([
    ['Mullai','Three weeks in my good scarf.',c=>({...morning(c),shade:1-smoothstep(c.elapsed,0,.578)})],
    hold(2.73,wings),
    ['Mullai','Go on. I’ll leave it open.',compose(farewell,1.33,.035)],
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
  c.freePoint=null
  c.storm=.32
  const head=plus(s.man,-.05,1.466,-.109)
  const eye=frame(plus(b,.001,.024,.012),-.083,.021,.057,36)
  const bound=frame(plus(b,-.004,.015,-.002),-.081,.039,.022,36)
  const mouth=frame(plus(b,.001,.026,.024),-.083,.008,.021,37)
  s.face=take(frame(plus(head,0,-.049),-.52,-.044,-.451,37),
    frame(plus(head,-.015,-.034,-.031),-.414,-.036,-.353,37))
  s.pip=compose(take(eye,mouth,.09,.78),.974,-.038)
  s.both=compose(take(frame(plus(b,.105,.136,.34),-1.1,.08,.38,43),
    frame(plus(b,.119,.132,.34),-.92,.025,.33,46)),1.278,.034)
  s.lesson=take(frame(plus(head,-.039,-.012,-.043),-.591,-.069,-.328,39),
    frame(plus(b,.12,.136,.34),-1.11,.082,.31,43),.24,.91)
  s.answer=take(eye,frame(plus(b,.002,.024,.011),-.132,.042,.09,35),.3,.96)
  c.say([
    hold(2.47,take(bound,eye,.05,.92)),
    ['Mullai','Last trumpet flower in the garden.',s.face],
    ['Mullai','Here. Just a drop.',s.pip,'Sip nectar'],
  ],()=>{
    c.shot=s.pip(c)
    c.hint('A bead of nectar hangs from the leaf.')
    c.prompt('Sip nectar')
  })
}
// First flight is a free run up the river. The fork-tails cross the
// lip of the garden, bank past the hill and let Pip try their wake.
function practice(c){
  const s=c.local
  s.launched=true
  s.flock=homebound(c,[
    [51.51,5.24,40.197],[55.31,5.927,43.77],[62.64,6.43,50.43],[69.13,5.639,54.427],
    [86.16,3.86,57.87],[117.118,2.84,63.687],[130.372,4.128,76.64],
    [138.756,5.68,87.712],[155.61,6.321,95.076],[168.001,11.17,102.109],
  ])
  s.started=c.t
  c.sound('wing')
  c.prompt('')
}
function firstSpring(c){
  const s=c.local,g=c.g,b=c.sites.basket
  if(!s.launched){
    if(c.distance(b)>.68)practice(c)
    else if(c.t-s.free>4)c.hint(c.touch?'Drag up to clear the sill.':'Hold W to fly. A and D turn. Space lifts you over the sill.')
    return
  }
  const t=c.t-s.started,f=c.sites.falls
  if(flat(g,f)<14.71&&g.y>3.11&&g.y<25){
    c.flags.firstFlight=true
    c.sound('water',f)
    c.next()
    return
  }
  if(t>2.4&&!s.joined){
    s.joined=true
    c.sound('reply',s.flock.bearing())
  }
  const home=c.distance(b)<3.1
  const aimAt=flat(g,f)<35?f:s.flock.bearing()
  const dir=turn(c,aimAt)
  c.prompt(t>5.43?'Face the flock':'',home&&t>7?'Rest at the window':'')
  if(t<1.481)c.hint(c.touch?'Drag upwards to rise.':'Space lifts you over the trees.')
  else if(t<5.68)c.hint(c.touch?'Steer behind the swallows.':'Follow the swallows over the water. A and D turn.')
  else if(c.t<s.carry)c.hint('')
  else if(s.drafting&&!c.flags.firstDraft)c.hint(c.touch?'Drag beyond the circle to catch their wake.':'Tap B in their wake for a longer glide.')
  else if(home)c.hint('You can rest here or fly out to the falls.')
  else if(t>11&&g.x<125&&g.y>14)c.hint('The swallows are down by the river.')
  else if(g.x>130)c.hint(g.y<4?'Climb above the white water.':'Fly over the white falls.')
  else if(dir)c.hint(dir+' toward the falls.')
  else c.hint(c.touch?'Fly toward the falling water.':'Fly toward the falls. B gives a burst of speed.')
  if(t>16&&!s.bearing)c.marker=f
}

const prologue={
  title:'A hole in the silk',
  setup(c){
    const s=c.local
    c.hidePip=c.lock=true
    c.storm=.84
    s.phase='rain'
    const chick=plus(ground(c,c.sites.basket,2.03,.9),0,.084)
    s.man=ground(c,chick,.32,.65)
    c.spawn(chick,s.man,true)
    // The chick fits under the leaf. An adult taking off here needs air
    // above it, level with the basket on the sill.
    c.freePoint={...chick,y:c.sites.basket.y+.025,heading:aim(chick,c.sites.basket)}
    s.bed=sickbed(c)
    const hush=frame(plus(chick,-.01,.026,.007),-.082,.031,.083,36)
    const head=plus(s.man,-.158,.93,-.309)
    const search=take(frame(plus(head,-.031,.019,-.04),-.619,-.133,-.669,41),
      frame(plus(head,-.018,.015,-.02),-.408,-.109,-.474,39),.04,.93)
    s.chick=compose(take(frame(plus(chick,-.021,.021,.002),-.16,.076,.16,42),hush,.07,.93),.973,-.053)
    s.discovery=compose(take(frame(plus(chick,-.009,.027,.007),-.098,.029,.071,36),
      frame(plus(chick,-.022,.021,.011),-.106,.048,.067,38),.21,.91),.986,-.046)
    c.say([
      hold(2.98,s.chick),
      ['Mullai','Where are you?',search,'Peep'],
    ],()=>{
      c.shot=s.chick(c)
      c.hint('She’s listening.')
      c.prompt('Peep')
    })
  },
  before(c,dt,input){
    if(!c.local.launched)return
    orient(c,input)
    draft(c,dt,input)
  },
  action(c,key){
    const s=c.local
    if(s.phase==='fly'&&s.launched){
      if(key==='main'||key==='call')listenFor(c,s.flock.bearing(),'reply')
      else if(key==='alt'&&c.distance(c.sites.basket)<3.1&&c.t-s.started>7)c.next()
      return
    }
    if(s.ready){
      if(key==='main'||key==='call')s.help=true
      return true
    }
    if(s.phase==='rain' && (key==='main'||key==='call')){
      c.callAge=0
      c.sound('whisper')
      c.prompt('')
      c.hint('')
      s.found=c.time
      c.say([
        hold(1.84,s.discovery),
        ['Mullai','Oh, no.',take(frame(plus(s.man,-.156,.95,-.281),-.41,-.068,-.451,38),
          frame(plus(s.man,-.156,.931,-.312),-.352,-.08,-.375,37))],
      ],()=>offerPalm(c))
    }else if(s.phase==='nurse' && (key==='main'||key==='call')){
      s.sip=c.time
      s.phase='fed'
      c.sound('rustle')
      c.prompt('')
      c.hint('')
      c.say([
        hold(1.44,compose(take(s.pip(c),frame(plus(c.sites.basket,0,.026,.012),-.11,.023,.068,36),.13,.88),.974,-.038)),
        ['Mullai','Pip?',s.face],
        ['Mullai','Pip, then.',compose(s.lesson,1.241,.023),'Sing back',.67],
      ],()=>teach(c))
    }else if(s.phase==='listen'){
      if(key==='alt')teach(c)
      if(key==='main'||key==='call'){
        c.callAge=0
        c.sound('last',null,'Pip')
        c.prompt('')
        c.hint('')
        s.phase='answer'
        // Let the same window go dark and reopen on the healed wing.
        c.say([hold(1.92,c=>({...s.answer(c),shade:beat(c,.721,.99)}))],()=>release(c))
      }
    }else if(s.phase==='fly' && key==='main' && !s.launched){
      c.perched=false
      c.sound('wing')
      c.prompt('')
      c.hint(c.touch?'Now touch the sky and drag up.':'Now hold W to fly out of the window.')
    }
    return c.lock
  },
  update(c,dt,input){
    if(c.local.ready)raise(c,dt,input,nursery)
    if(c.local.phase==='fly')firstSpring(c)
  },
  draw(c,dt){
    const s=c.local,b=c.sites.basket
    const hands=s.phase==='rain'&&s.found!=null?cradle(c):undefined
    s.bed()
    s.flock?.(dt)
    c.focusRadius=s.phase==='rain'?.68:0
    const whistle=c.time-s.taught<1.1
    let pose='idle',amount=1,yaw=face(s.man,c.g)
    if(s.phase==='rain'){
      pose='kneel'
      if(s.found==null&&c.line?.index===1)yaw+=.39*(1-beat(c,.12,.81))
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
    if(s.sip!=null && !s.peep && c.time-s.sip>.61){
      s.peep=true
      c.callAge=0
      c.sound('whisper')
    }
    const worried=s.phase==='rain'
    const touch=worried&&s.found!=null?smoothstep(c.time-s.found,.43,2.03):0
    c.actor('Gardener',s.man,yaw,pose,amount,{
      look:plus(s.chickAt||c.g,0,worried?.038:.017),sad:worried,lean:worried?(.119+.181*(s.wing||0))*touch:.049,
      smile:worried?-.58:s.sip!=null?.45:.18,
      hands:hands??(s.spoon?[{mark:s.spoon,weight:1,tip:true,tilt:.067,twist:.9}]:undefined),
    })
    if(!c.line && s.phase==='nurse')c.shot=s.pip(c)
    if(!c.line && s.phase==='listen')c.shot=(whistle?s.both:s.pip)(c)
  },
}

// Join a close take at its actual first mark. Fly the last few metres
// under the player's chase camera, including the turn onto the sill.
// Refuse a shortcut through the cottage or through a low-hanging branch.
function approach(c,to,end,then){
  const s=c.local,g=c.g
  const flight=()=>glidePath(g,to,{height:c.height},true,aim(to,end))
  const preview=flight(),p={...g}
  let complete=false
  while(!complete){
    complete=preview(p,1/120)
    if(c.blocked(p.x,p.y,p.z,.053)){
      c.toast('Come round to the river side.')
      return false
    }
  }
  c.hint('')
  c.prompt('')
  c.marker=null
  c.perched=false
  c.coasting=true
  const glide=flight()
  s.arriving=dt=>{
    if(!glide(g,dt))return
    c.coasting=false
    s.arriving=null
    then(c)
  }
  return true
}

function checkWindow(c){
  const s=c.local,b=c.sites.basket
  s.phase='garden'
  c.hint('')
  c.prompt('')
  s.perch=plus(b,0,.026)
  c.say([
    ['Pip','Still open.',take(frame(plus(b,.15,.31,.17),1.77,.29,1.69,45),
      frame(plus(b,0,.099,.016),.47,.19,.85,39))],
    ['Pip','This isn’t my basket.',take(frame(plus(b,0,.019,.005),-.205,.198,.15,36),
      frame(plus(b,-.014,.022,.004),-.069,.059,.151,38),.08,.91)],
  ],()=>{
    c.spawn(s.perch,s.man,true)
    s.singing=c.time
    c.sound('pair',s.man,'Mullai')
    c.hint('Two notes from the next pink tree.')
  })
}
function listen(c){
  const s=c.local
  s.singing=c.time
  c.sound('pair',s.man,'Mullai')
  c.lock=true
  c.shot=s.both(c)
  c.prompt('Finish the whistle','Listen again')
  c.hint('')
}

const overFlowers=(p,x,y,z)=>plus(p,.707*(x+z),y,.707*(z-x))
const eyeLevel=s=>plus(s.man,.042,1.467,.027)
const waitingAt=p=>overFlowers(p,.411,.009,.165)
const flyIn=p=>plus(p,.53,.448,-.261)
function reunion(c){
  const s=c.local,head=eyeLevel(s)
  c.hint('')
  c.prompt('')
  c.marker=null
  s.phase='duet'
  const around=overFlowers
  const angle=(p,x,y,z,fov)=>({eye:around(p,x,y,z),target:p,fov})
  s.hover=waitingAt(head)
  s.palm=new Vector3()
  s.yaw=face(s.man,s.hover)
  const two=angle(around(head,.185,-.023,.064),.037,.043,.699,39)
  const pip=angle(around(s.hover,-.005,0,.008),-.087,.024,.187,38)
  const close=angle(head,.293,-.024,.477,37)
  s.pip=take(pip,angle(around(s.hover,-.02,-.006,.012),-.09,.015,.201,38),.15,.84)
  s.both=compose(take(two,angle(around(head,.181,-.031,.075),.01,.032,.684,39)),1.34,.029)
  s.face=take(close,angle(around(head,.031,-.006,.015),.269,-.025,.432,37),.26,.94)
  s.fingers=c=>track(angle(around(head,.18,-.155,.116),.12,.042,.923,42),
    angle(around(c.g,-.016,-.019,0),-.061,.072,.234,39),beat(c,.39,.93))
  c.spawn(flyIn(s.hover),head)
  c.say([
    hold(2.58,take(angle(around(head,.061,-.411,.09),1.48,.443,.84,41),
      angle(around(head,.216,-.025,.093),.126,.063,.893,42),.07,.93)),
    ['Mullai','Wait a minute.',s.both,'Finish the whistle',.62],
  ],()=>{
    c.spawn(s.hover,head)
    listen(c)
  })
}

// Hold the distance until Pip chooses to cross it. Take the perch from
// the right index finger of the posed rig, including the weight shift.
function duet(c){
  const s=c.local,line=c.line?.index,t=beat(c)
  const singing=c.time-s.singing<.92
  const first=!s.remembered && line===0
  const reach=s.remembered && (line===2||!c.line)?beat(c,0,.43):0
  const pose=first?'kneel':singing?'whistle':reach?'offer':s.remembered?'heart':'idle'
  const amount=first?1-beat(c,0,.63):reach||1
  let p=plus(s.hover,0,.009*sin(c.time*4),.006*cos(c.time*3))
  if(first){
    p=between(flyIn(s.hover),s.hover,t)
  }
  const gardener=c.actor('Gardener',s.man,s.yaw,pose,amount,{
    look:p,smile:s.remembered?.78:.075,basket:true,
  })
  if(reach){
    s.hand??=gardener?.getObjectByName?.('Right fingers')
    const perch=s.hand?s.hand.getWorldPosition(s.palm):plus(s.man,.54,1.15,.23)
    const land=beat(c,.48,.82)
    p=between(p,plus(perch,-.023,.04,.014),land)
    p.y+=.044*sin(PI*land)
    c.perched=land>.78
  }
  Object.assign(c.g,p)
  c.g.heading=aim(p,s.man)
  if(!c.line)c.shot=s.remembered?s.fingers(c):s.both(c)
}

const windowReach=10
const homecoming={
  title:'The open window',
  setup(c){
    const s=c.local,b=c.sites.basket
    newBasket(c)
    s.phase='cottage'
    s.light=c.arrival?.firstLight??.92
    // A dive flows straight into the return flight. The heading and speed
    // of a live approach belong to the player.
    if(c.fresh)c.spawn(c.sites.falls,b)
    s.man=ground(c,c.sites.mullai,0,0)
    c.hint('The red roof under the pink trees.')
  },
  update(c,dt){
    const s=c.local,b=c.sites.basket,d=c.distance(b)
    if(s.arriving)return s.arriving(dt)
    if(s.phase==='duet')return
    const m=c.distance(plus(s.man,0,1.37)),window=s.phase==='cottage'&&d<windowReach
    if(s.reply!=null&&c.t>=s.reply){
      s.reply=null
      s.singing=c.time
      c.sound('pair',s.man,'Mullai')
    }
    if(m<6.6 && s.heard){
      const head=eyeLevel(s)
      if(!approach(c,flyIn(waitingAt(head)),head,reunion))s.heard=false
      return
    }
    if(m<12 && s.singing==null){
      s.singing=c.time
      c.sound('pair',s.man,'Mullai')
    }
    const nearby=m<11
    c.prompt(nearby?'Call to Mullai':window?'Visit the sill':'')
    const p=s.phase==='cottage'&&!nearby?b:s.man
    const dir=turn(c,p)
    c.marker=s.locate>c.t||c.t>32&&!nearby&&d>13?p:null
    if(nearby)c.hint(s.heard?'She heard you. Come closer.':'A flash of teal under the blossom.')
    else if(window)c.hint('The shutters are open.')
    else if(flat(c.g,p)<19&&c.g.y>p.y+5)c.hint('Drop below the canopy.')
    else if(s.phase==='garden')c.hint(dir?dir+' toward the whistle.':'Follow the bank to the next pink tree.')
    else if(c.t>4&&dir)c.hint(dir+' toward the pink trees.')
    else if(d<45)c.hint('The red roof under the pink trees. Slow down near the bank.')
    else if(c.t>3)c.hint(c.touch?'Drag past the circle for a burst of speed.':'Use B for a burst of speed. Let go to glide.')
  },
  action(c,key){
    const s=c.local
    if(s.arriving)return true
    if(s.phase!=='duet'){
      if(c.distance(plus(s.man,0,1.37))<11 && ['call','main'].includes(key)){
        chirp(c,key)
        s.heard=true
        s.reply??=c.t+.54
        return true
      }
      if(s.phase==='cottage'&&c.distance(c.sites.basket)<windowReach&&['main','land'].includes(key)){
        c.marker=null
        const b=c.sites.basket
        approach(c,plus(b,1.02,.456,.84),b,checkWindow)
        return true
      }
      if(key==='call'){
        s.locate=c.t+3
        if(flat(c.g,s.man)<41)s.reply??=c.t+.69
        else c.toast('Above the pink trees, across the water.')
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
        ['Mullai','Pip.',s.pip],
        ['Mullai','A pair of wrens moved into your basket.',s.face],
        ['Mullai','Six little ones. I couldn’t turn them out.',compose(s.fingers,1.12),null,null,4.52],
      ],()=>{
        c.relay={hand:true,yaw:s.yaw}
        c.next()
      })
    }
    return true
  },
  draw(c){
    const s=c.local
    const early=s.phase==='cottage'?2-smoothstep(c.distance(c.sites.basket),15,85):2
    s.light+=Math.min(Math.max(0,early-s.light),c.dt*.226)
    c.sun=s.light<1?'dawn':'morning'
    c.dayPhase=s.light<1?s.light:s.light-1
    if(s.phase==='duet'){c.focusRadius=.5;duet(c);return}
    if(s.phase==='garden'&&c.line){
      const land=c.line.index===0?beat(c,.02,.71):1
      Object.assign(c.g,plus(s.perch,1.02*(1-land),.43*(1-land)+.068*sin(PI*land),.84*(1-land)))
      c.perched=land>.89
      c.g.heading=turnTo(2.26,aim(s.perch,s.man),c.line.index===1?beat(c,.17,.65):0)
    }
    const singing=c.time-s.singing<1.09
    const to=s.heard||singing?c.g:c.sites.sapling
    c.actor('Gardener',s.man,face(s.man,to),singing?'whistle':s.heard?'wave':'kneel',
      1,{basket:true,look:to})
  },
}

function letFly(c,key){
  const s=c.local
  if(key)chirp(c,key)
  s.lift=c.time
  s.phase='approach'
  c.shot=null
  c.perched=false
  c.g.heading=c.g.chase=aim(c.g,s.start)
  c.g.climb=1.12
  c.g.speed=2.47
  c.sound('wing')
  c.prompt('Face the swallows','Explore','Let the days pass')
  c.hint('Join the swallows above the inlet.')
  s.arrivals=homebound(c,[
    [37.09,3.682,41.218],[40.44,5.22,44.7],[48.361,5.421,50.31],
    [52.46,5.18,54.108],[53.58,5.18,54.48],
  ])
}
function approachRace(c,dt){
  const s=c.local,g=c.g
  if(s.coast){
    const arrived=s.coast(g,dt)
    // Roll onto the starting bearing during the glide. A late snap
    // from the garden heading would whip the lens past the first ring.
    const u=(c.t-s.bankStart)/s.bankTime
    g.heading=turnTo(s.startHeading,s.lineUp,smoothstep(u,0,.91))
    g.chase=turnTo(s.startView,s.lineUp,smoothstep(u,.07,1))
    s.lens=smoothstep(u,.27,1)
    if(arrived){
      s.coast=null
      c.coasting=false
      race(c)
    }
    return
  }
  const d=c.distance(s.start)
  if(d<3.54){
    c.coasting=true
    c.marker=null
    c.hint('')
    c.prompt('')
    s.bankStart=c.t
    s.bankTime=Math.max(.32,.3+d/8)
    s.startHeading=g.heading
    s.startView=g.chase
    s.lineUp=aim(s.start,s.bend)
    s.coast=glidePath(g,s.start,{height:c.height,blocked:c.gardens.blocked},true,s.lineUp)
    return
  }
  const dir=turn(c,s.start)
  const altitude=g.y-s.start.y
  c.marker=d>7||abs(altitude)>2.2?s.start:null
  if(dir)c.hint(dir+' toward the swallows.')
  else if(abs(altitude)>2.2)c.hint(altitude>0?'Dive toward the swallows.':'Climb to meet them.')
  else c.hint('Join the swallows above the inlet.')
}
function race(c,high=false){
  const s=c.local
  s.phase='ready'
  c.broadside=c.wakeRange=0
  c.toast('')
  s.start=plus(c.sites.basket,2.6,.22,14.92)
  s.bend=plus(c.sites.gate,0,2,4.74)
  s.end=c.sites.berm
  s.arrivals?.hide()
  s.bearing=c.marker=null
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
  c.prompt('',s.unlocked?(high?'Switch to inlet':'Switch to high course'):'',c.activity?'Return to the garden':'Leave the race')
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
      gate.fly(c.time-c.elapsed*.77,.142*t,true)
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
  c.sound('wing')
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
    s.village.show()
  }
  // A gate retry starts on a shorter approach. Only a full lap can
  // decide the winner, unlock a course or earn a photo finish.
  if(s.recovered)return returnToVillage()
  c.lock=true
  const win=s.seconds<s.flock.duration
  c.flags.homeWonRace=win
  s.unlocked=s.high||win||!!s.unlocked||c.flags.inletRace?.time<s.flock.duration
  if(!(c.flags[s.best]?.time<=s.seconds)){
    c.raceResult(s.best,{time:s.seconds,splits:s.splits,path})
  }
  c.variant=s.high?'high':''
  c.hint('')
  c.prompt('')
  const eyes=plus(s.man,0,1.466)
  const judge=take(frame(eyes,-.648,.067,-.467,41),frame(eyes,-.636,-.011,-.187,40))
  s.photo=photoFinish(c,win)
  const crossing=c=>s.photo?.view??judge(c)
  c.shot=judge(c)
  c.say([
    hold(1.12,crossing),
    ['Mullai',win?(s.high?'Again? You’ll wear me out just watching.':'Pip. By a beak.'):'That fork-tail’s quick.',judge],
  ],returnToVillage)
}
function wander(c){
  const s=c.local
  s.phase='rest'
  s.arrivals?.hide()
  s.bearing=c.marker=null
  s.course?.hide()
  s.flock?.hide()
  s.ghost?.draw(999)
  s.seconds=0
  c.lock=c.perched=false
  c.race=c.shot=null
  c.progress(null)
  c.sound('wing')
  c.g.climb=1.82
  listenFor(c,s.village.top,'pair')
  s.village.show()
}
const play={
  title:'By a beak',
  blocked(c,...args){return c.local.village?.blocked(...args)},
  setup(c){
    const s=c.local
    newBasket(c)
    s.man=ground(c,c.sites.mullai,0,0)
    s.yaw=c.arrival?.yaw??1.244
    s.palm=new Vector3()
    s.held=plus(s.man,.52,1.18,-.042)
    s.cloud=butterflies(c,s.held)
    s.start=plus(c.sites.basket,2.6,.22,14.92)
    s.bend=plus(c.sites.gate,0,2,4.74)
    s.village=village(c)
    s.phase='butterflies'
    c.spawn(s.held,s.man,true)
    s.seconds=0
    s.unlocked=!!c.flags.highRace||c.flags.inletRace?.time<raceTime(false)
    if(c.activity)return race(c,s.unlocked)
    c.hint('The swallows are racing down the inlet.')
    c.prompt('Join the swallows','Explore','Let the days pass')
  },
  before(c,dt,input){
    const s=c.local
    if(s.phase==='butterflies'&&(input.thrust||input.lift||input.boost))letFly(c)
    if(s.phase==='approach'&&!s.coast)orient(c,input)
    if(s.phase==='rest')s.village.before(dt,input)
  },
  update(c,dt,input){
    const s=c.local
    if(s.phase==='butterflies')return
    if(s.phase==='approach')return approachRace(c,dt)
    if(s.phase==='rest'){s.seconds+=dt;s.village.update();return}
    if(s.phase==='ready'){
      if(!input.thrust && c.distance(s.start)<1)return
      s.phase='race'
      c.sound('wing')
      c.prompt('Restart race','','Leave the race')
    }
    if(s.phase!=='race')return
    s.seconds+=dt
    if(s.high)s.ghost.record(s.seconds,dt,c.g)
    if(s.course.cross(s.gate)){
      s.missed=false
      c.prompt('Restart race','','Leave the race')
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
      c.prompt('Restart race',s.gate?'Retry gate '+(s.gate+1):'','Leave the race')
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
    if(s.phase==='butterflies'){
      if(key==='main')letFly(c,key)
      if(key==='call'){s.lift=c.time;c.sound('rustle')}
      if(key==='land'||key==='alt')wander(c)
      if(key==='extra')c.next()
      return true
    }
    else if(s.phase==='approach'){
      if(!s.coast){
        if(key==='main'||key==='call')listenFor(c,s.start,'reply')
        else if(key==='alt')wander(c)
        else if(key==='extra')c.next()
      }
      return true
    }
    else if(s.phase==='ready'&&s.unlocked&&key==='alt')race(c,!s.high)
    else if(s.phase==='race'&&key==='main')race(c,s.high)
    else if(s.phase==='race' && s.missed && key==='alt' && s.gate){
      s.course.retry(s.gate)
      s.pan=s.tilt=0
      s.missed=false
      s.recovered=true
      s.retryAt=s.seconds
      c.prompt('Restart race','','Leave the race')
      c.toast('Practice from gate '+(s.gate+1)+' · Your best time is safe.')
    }
    else if((s.phase==='ready'||s.phase==='race') && key==='extra')c.activity?c.next():wander(c)
    else if(s.phase==='rest')return s.village.action(key,high=>race(c,high))
    else if(key==='call')c.sound('reply',s.man)
    return c.lock
  },
  draw(c){
    const s=c.local
    const quiet=s.phase==='butterflies'
    if(quiet){
      const actor=c.actor('Gardener',s.man,s.yaw,'offer',1,{look:s.held,basket:true,smile:.75})
      const tip=actor.getObjectByName('Right fingers')
      if(tip)Object.assign(s.held,plus(tip.getWorldPosition(s.palm),-.023,.04,.014))
      Object.assign(c.g,s.held)
      c.shot=frame(plus(s.held,-.016,-.019,0),.122,.072,.205,39)
      s.cloud(c.t,c.time-(s.lift??c.time))
      return
    }
    if(s.phase==='approach'){
      s.cloud(c.t,c.time-s.lift)
      s.arrivals(c.dt)
    }else{
      s.cloud(0,5)
      s.photo?.draw()
      if(!s.photo)s.flock?.draw(s.seconds+(s.phase==='rest' && c.line ? c.elapsed : 0))
      if(s.high && s.phase==='race')s.ghost.draw(s.seconds,s.pacePath)
      if(s.phase!=='rest')s.course.draw(s.gate)
    }
    s.village.draw()
    const pose=s.whistled!=null&&c.time-s.whistled<1?'whistle':s.phase==='race'?'wave':'idle'
    const to=plus(c.g,0,-.86)
    const leave=smoothstep(c.time-(s.lift??-1),0,.83)
    const yaw=turnTo(s.yaw,face(s.man,c.g),leave)
    c.actor('Gardener',s.man,yaw,leave<1?'offer':pose,leave<1?1-leave:1,{look:to,smile:.51,basket:true})
  },
}

function eavesdrop(c,roof){
  const s=c.local
  c.variant=roof?'eaves':'window'
  c.prompt('')
  c.hint('')
  c.shot=null
  c.lock=true
  s.phase='alighting'
  s.perch=roof?s.eaves:plus(c.sites.basket,0,.027)
  s.bearing=c.marker=null
  s.approach=glidePath(c.g,s.perch,{height:c.height},true,aim(s.perch,s.post))
  c.perched=false
}

function atWindow(c){
  const s=c.local,roof=c.variant==='eaves'
  c.sound('rustle')
  c.spawn(s.perch,s.post,true)
  const p=s.perch,head=plus(s.man,.059,1.466,0),keeper=plus(s.post,-.06,1.563,.011)
  s.pip=take(roof?frame(plus(p,0,-.012,.023),-.26,.115,.045,42):
    frame(plus(p,.032,.017,.022),-.245,.13,.217,40),
    roof?frame(p,-.139,.017,.063,36):frame(p,-.134,.031,.092,38),.18,.92)
  const centre=between(head,keeper,.5)
  s.both=take(frame(plus(centre,0,-.18),-.13,roof?.588:.16,2.19,43),
    frame(plus(centre,0,-.135),-.31,.036,1.972,41))
  s.face=take(frame(plus(head,.075,-.018,0),.736,.041,.627,36),frame(head,.514,.021,.454,36))
  s.keeper=carry(frame(plus(keeper,-.095,-.032,.015),-.622,.024,.83,38),
    frame(plus(keeper,-.03,-.006,.005),-.476,.019,.483,37),2,3,.06,.93)
  s.phase='order'
  c.say([
    ['Keeper','I saw a second gold bird at the falls. Three nights ago.',compose(s.both,1.41)],
    ['Mullai','How’s the first one?',s.face],
    ['Keeper','Hasn’t sung since I moved him downstairs.',s.keeper],
    ['Keeper','The king wants a pair.',s.keeper],
    ['Mullai','You want me to catch her.',s.pip],
  ],()=>{
    s.phase='listen'
    c.shot=s.pip(c)
    c.hint('')
    c.prompt('Call to Mullai','Keep quiet')
  })
}

function refusal(c,answered){
  const s=c.local
  c.flags.homeSpokeUp=answered
  s.phase='refusal'
  c.prompt('')
  c.hint('')
  c.shot=null
  const head=plus(s.man,.061,1.466,.004),keeper=plus(s.post,-.061,1.558,.013)
  const request=take(frame(plus(keeper,-.037,-.047,0),-.608,.012,.79,37),
    frame(plus(keeper,-.026,.009,.012),-.433,.002,.58,37))
  const no=take(frame(plus(head,.037,.013,0),.519,.008,.386,36),
    frame(head,.429,-.034,.351,35),0,.85)
  s.leave=take(frame(plus(head,.69,-.159,.01),-.74,.27,2.29,43),
    frame(plus(head,.088,-.069,.01),-.98,.083,1.96,42),.1,.99)
  const recognition=take(frame(plus(keeper,0,-.083,.023),-.76,.38,.645,42),
    frame(plus(keeper,.012,.036,0),-.501,.317,.596,37),.05,.83)
  const offer=answered?[
    ['Keeper',c.flags.fallsWhistle?'I know that whistle.':'That’s her.',recognition],
    ['Mullai','She came back on her own.',s.pip],
    ['Keeper','Same price as the last one, Mullai.',request],
  ]:[
    ['Keeper','Remember what I paid you for him?',request],
    ['Mullai','I remember.',s.pip],
  ]
  s.refuseAt=offer.length
  c.say([
    ...offer,
    ['Mullai','I don’t catch birds anymore.',no],
    hold(3.71,compose(s.leave,1.316,.079)),
  ],()=>{
    c.relay={sill:true}
    c.lock=false
    c.next()
  })
}

const visitor={
  title:'Three nights later',
  setup(c){
    const s=c.local,b=c.sites.basket
    newBasket(c)
    windowSeat(c)
    s.lamps=lamplight(c)
    s.lights=new Float32Array([b.x-1.93,b.y+.93,b.z+.07,2.83,b.x+1.59,b.y+.93,b.z+.07,2.85])
    s.door=s.man
    s.man=ground(c,b,.64,1.39)
    s.post=ground(c,b,2.046,1.13)
    s.eaves=plus(c.sites.safe,1.03,-1.15,2.64)
    s.lead=ground(c,s.post,3.61,.17)
    evening(c)
  },
  before(c,dt,input){
    const s=c.local
    if(s.phase==='bridge')s.bank(input)
  },
  update(c,dt,input){
    const s=c.local
    if(s.phase==='alighting'){
      if(s.approach(c.g,dt))atWindow(c)
      return
    }
    if(s.phase!=='perch'&&s.phase!=='bridge')return
    if(s.phase==='bridge'){
      if(!s.river(dt,input))return
      s.phase='perch'
      c.sun='dusk'
      s.bearing=c.marker=null
      s.doorAt=c.t
      c.sound('footfall',s.post)
    }
    c.dayPhase=Math.min(1,c.dayPhase+dt*.36)
    const d=c.distance(s.eaves),b=c.distance(c.sites.basket)
    if(d>11.2&&b>11.2){
      s.phase='bridge'
      return
    }
    c.hint('The palace keeper is at the door.')
    c.prompt(d<b?'Listen from the eaves':'Listen at the sill',d<b?'Hop to the sill':'Fly to the eaves')
  },
  action(c,key){
    const s=c.local
    if(s.phase==='bridge'){
      if(key==='extra'){
        c.spawn(plus(c.sites.basket,2.87,.653,3.614),s.post)
        c.sun='dusk'
        c.dayPhase=1
        s.phase='perch'
      }else if(key==='call'||key==='main')s.bearingHome()
      else return false
    }else if(s.phase==='perch'&&['main','alt','land'].includes(key)){
      const near=c.distance(s.eaves)<c.distance(c.sites.basket)
      eavesdrop(c,key==='alt'?!near:near)
    }else if(s.phase==='listen'&&['main','call','alt'].includes(key)){
      if(key!=='alt')chirp(c,key)
      refusal(c,key!=='alt')
    }
    return true
  },
  draw(c){
    const s=c.local
    s.evening()
    if(s.clearing)return
    const line=c.line?.index
    c.lamps=s.lights
    s.lamps()
    const arrival=s.phase==='bridge'||s.phase==='perch'||s.phase==='alighting'
    c.focusRadius=arrival?0:.77
    const refusal=s.phase==='refusal'
    const step=s.step=arrival?Math.max(s.step??0,smoothstep(25-c.distance(s.man),0,17)):1
    const man=between(s.door,s.man,step)
    const enter=s.enter=arrival?Math.max(s.enter??0,smoothstep(33-c.distance(s.post),0,25)):1
    const end=refusal&&line>s.refuseAt
    const leave=end?beat(c,.21,1):0
    const at=between(s.lead,s.post,enter-leave)
    at.y=c.height(at.x,at.z)
    const turn=end?beat(c,0,.38):0
    const glance=refusal&&c.flags.homeSpokeUp?
      line===0?beat(c,0,.29):line===1?1-beat(c,.47,.96):0:0
    const cast=turnTo(face(man,s.post),face(man,c.g),glance*.79)
    const nod=refusal&&line===s.refuseAt?.044*sin(2*PI*beat(c)):0
    const hesitates=refusal&&line===1
    const look=glance?c.g:plus(at,0,1.566)
    c.actor('Gardener',man,cast,step>0&&step<1?'walk':hesitates?'hesitate':'idle',
      1,{look,smile:-.38,sad:refusal,nod,turn:-.06*glance,lean:hesitates?.047:0})
    const walk=enter<1||leave>0&&leave<1
    const yaw=turnTo(turnTo(face(s.post,man),face(s.post,c.g),glance*.77),face(s.post,s.lead),turn)
    const keeper=c.actor('Keeper',at,yaw,walk?'walk':s.phase==='order'&&line===3?'offer':'idle',.93,{
      look:turn>.36?plus(s.lead,.6,1.59,.08):between(plus(man,0,1.474),c.g,glance),
      smile:-.42,lean:refusal?.053:0,nod:refusal&&line===s.refuseAt?.091*beat(c):0,
    })
    keeper.visible=leave<1
    if(s.perch&&!arrival){
      Object.assign(c.g,s.perch)
      c.perched=true
      const answer=refusal||s.phase==='listen'||s.phase==='order'&&line===4
      c.g.heading=turnTo(aim(s.perch,s.post),aim(s.perch,s.man),answer?1:0)
    }
  },
}

export const scenes={1:prologue,2:waterfall,3:homecoming,4:play,5:visitor}
