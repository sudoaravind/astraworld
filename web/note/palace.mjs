import {wicks} from './oil.mjs'
import {lotus,mouth,lip,turn,aisle,stair,lotusView,underStep,listenClose,startPhrase,phrase,flutter} from './palace-echo.mjs'
import {take,frame,p,ease} from './palace-shots.mjs'
import {CatmullRomCurve3,Vector3} from '../vendor/three.js'
import {carry,hold,compose} from './direction.mjs'
import {listenFor,orient} from './crosswind.mjs'
import {aim,glidePath} from '../story/flight.mjs'
import {capital,quayBlocked,quayHeight} from './palace-quay.mjs'
import {roomBlocked,aviary,parakeet,grate,rail,gallery,screen} from './palace-hall.mjs'

const {abs,min}=Math
const delta=(pt,x,y,z)=>p(pt.x+x,pt.y+y,pt.z+z)

const court={
  height:(c,x,z)=>quayHeight(x,z),
  blocked:(c,x,y,z,r)=>roomBlocked(x,y,z,r,c.local.open)||quayBlocked(x,y,z,r),
}

function setGallery(c){
  c.sun='night'
  const s=c.local
  s.open=0
  s.hall=aviary(c)
  c.lamps=wicks(c,[
    [-4.78,3.73,81.43,4,2.23],[-1.24,3.73,86.89,4,2.23],
    [-4.78,3.73,93.75,4,2.23],[-1.24,3.73,100.01,4,2.23],
    [-7.138,3.99,104.828,2.37,5.264],[-12.265,3.89,102.05,2.812,5.364],
    ...(c.id===9?
      [[-27.21,3.67,105.43,4.5,5.61],[-33.64,3.73,99.43,5.88,2.23]]:
      [[-11.814,3.62,92.803,3.71,2.842],[-10.018,.917,115.026,2.76,.331]]),
  ])
  s.call=0
  s.repeat=0
  s.hall.update(c.time,{open:s.open})
}

function air(c){
  return c.local.call?1-ease(c.time-c.local.call,.2,2.43):0
}

const south=p(-3,3.814,80.44)
const arrival=take(p(-3.52,3.027,102.94),p(-6.51,3.734,105.94),39,
  p(-5.247,3.455,104.479),p(-7.933,3.665,105.963),35)
const source=c=>c.g.z>109?mouth:c.g.z>98?grate:lotus
function through(c){
  const s=c.local
  c.marker=s.bearing=null
  c.prompt('')
  c.hint('')
  c.flags.pipHallDraft=!!s.surge
  const arch=c.distance(lotus)<3.08
  const steps=c.distance(mouth)<4.65
  c.flags.pipPalaceEntry=arch?'arcade':steps?'pool':'gallery'
  const finish=()=>{
    c.relay={arch,steps}
    c.g.speed*=.16
    c.g.climb*=.39
    c.g.bank*=.41
    c.next()
  }
  if(arch){
    s.heard=true
    s.pulse=c.time
    c.sound('water',lotus)
    c.variant='echo'
    c.say([hold(1.793,lotusView)],finish)
  }else if(steps){
    c.sound('whisper',mouth)
    finish()
  }else{
    c.sound('imitate',parakeet)
    s.call=c.time
    c.say([hold(2.477,arrival)],finish)
  }
}

const hall={
  ...court,title:'The long hall',
  setup(c){
    setGallery(c)
    if(c.fresh)c.spawn(south,gallery)
    if(c.flags.bellEcho){
      c.sound('mimic',parakeet,c.flags.bellEcho)
      c.local.call=c.time
    }else c.sound('reply',parakeet)
    c.hint('Whistle two notes. Listen for a bird who knows the third.')
  },
  before(c,dt,input){
    orient(c,input)
    // Cross into the side arcade to get out of the current, or ride
    // the high draft all the way to the birds on the north gallery.
    const {g}=c
    const height=ease(g.y,3.91,4.86)
    const draft=height*(1-ease(abs(g.x+3),.61,2.07))*ease(g.z,82,87)*(1-ease(g.z,95,99.1))
    if(draft>.32 && g.speed>2 && input.thrust>=0){
      g.speed=min(13.4,g.speed+4.78*draft*dt)
      g.reserve=min(1,g.reserve+.67*draft*dt)
      if(!c.local.surge){c.local.surge=true;c.sound('wind')}
    }
  },
  draw(c){
    c.local.hall.update(c.time,{open:0,call:air(c),pulse:flutter(c),answer:!!flutter(c)})
  },
  action(c,key){
    if(key==='call'||key==='main'){
      startPhrase(c,source(c))
      return true
    }
    if(key==='alt')listenFor(c,c.g.z<87?gallery:source(c),'whisper')
  },
  update(c,dt){
    const s=c.local,g=c.g
    const side=c.distance(lotus)<3.08
    const end=phrase(c,parakeet)
    if((side&&end&&s.from===lotus)||c.distance(mouth)<4.65||
        (c.distance(gallery)<1.28||c.distance(parakeet)<4.07||c.distance(grate)<2.76)&&g.y<5.42){
      return through(c)
    }
    const still=side&&abs(g.speed)<1.28&&!c.perched
    if(side&&s.pulse!=null&&s.from===lotus&&c.time-s.pulse<4.26&&abs(g.speed)<1.25)return through(c)
    if(side&&(still||c.perched)){
      s.rest=(s.rest??0)+dt
      if(s.rest>1.14&&!s.replyAt){
        c.sound('last',lotus,'First bird')
        return through(c)
      }
    }else s.rest=0
    c.prompt(c.t<s.repeat?'':'Whistle two notes',g.z<87?'Face the gallery':'Face the vent')
    if(side)c.hint('Hover by the bronze lotus. Listen for the answer.')
    else if(g.y>5.72)c.hint('The voice is under the low roof beside the inner pool.')
    else if(g.z>=99||c.distance(south)>25)c.hint('Listen for the birds along the south edge of the inner pool.')
    else if(s.pulse!=null&&s.from===lotus)c.hint('One note from the floor of the east arcade. Two from the cages ahead.')
    else if(g.z>86)c.hint('Bank east between the pillars, or ride the draft to the cages.')
    else if(c.flags.bellEcho)c.hint('The same bell, further up the hall. Try whistling two notes.')
    else c.hint('Whistle two notes. Listen for a bird who knows the third.')
  },
}

const song=p(grate.x,grate.y-.068,grate.z-.118)
const twoShot=frame(delta(rail,.659,.157,-.167),delta(rail,0,.042,.217),39)
const endShot=frame(delta(rail,.574,.132,-.132),delta(rail,0,.038,.199),38)
const eyes=take(delta(parakeet,-.097,.087,-.289),delta(parakeet,.012,.038,.017),38,
  delta(parakeet,-.037,.069,-.272),delta(parakeet,.005,.043,0),36)
const pip=take(delta(rail,-.149,.047,.09),delta(rail,0,.009,0),34,
  delta(rail,-.123,.031,.101),delta(rail,-.003,.013,0),32)
const above=take(delta(grate,.288,.298,-.418),delta(grate,.023,-.056,-.068),39,
  delta(grate,.129,.182,-.341),delta(grate,.014,-.061,-.055),37)
const beak=take(delta(song,-.201,.043,.061),delta(song,0,.003,.022),35,
  delta(song,-.147,.026,.079),delta(song,.008,.005,.022),35)

function landing(c,mark,face,arrive){
  const s=c.local,g=c.g
  const world={height:c.height,blocked:(...args)=>c.gardens.blocked(...args)||court.blocked(c,...args)}
  c.marker=s.bearing=null
  s.signal=s.soundAt=s.replyAt=0
  s.glide=glidePath(g,mark,world,true,aim(mark,face))
  s.arrive=arrive
  c.lock=true
  c.perched=false
  c.prompt('')
  c.hint('')
  c.sound('wing')
}

function hear(c){
  const s=c.local
  const outside=s.outside
  s.phase='song'
  c.perched=true
  c.variant=outside?'steps':'grille'
  // A breath, a note, then the sound of the well backing up. The
  // sequence works from either side of the gallery.
  c.sound('pair',c.g,'Pip')
  // The water crosses the frame as we arc round the bird. Keep the
  // bronze rim in the left third until we move in for the reaction.
  const surge=c=>{
    const span=1.405+.064*ease(c.camera?.aspect??16/9,.56,1.244)
    return compose(underStep(c),span,.083-.149*ease(c.elapsed/c.line.seconds))
  }
  const shots=outside?
    [hold(2.834,surge),hold(1.449,compose(listenClose,.911,.162))]:
    [hold(2.983,above),hold(1.38,compose(beak,.967,-.152))]
  c.say(shots,()=>{
    s.phase='swing'
    c.lock=false
    c.flags.pipHeardFirst=true
    if(outside)c.flags.pipAtSteps=true
    c.spawn(outside?lip:song,outside?stair:rail,true)
    c.hint(outside?'Rise over the steps. The green bird is at the top.':'Fly up to the green parakeet above the drain.')
    c.prompt(outside?'Face the gallery':'Face the swing')
    const tail=delta(song,-.055,.006,.056)
    c.shot=outside?frame(delta(lip,-.226,.093,.441),delta(lip,.07,.14,-.066),52):
      frame(delta(tail,-.24,.133,-.478),delta(rail,.121,-.61,0),44)
  })
}

function confide(c){
  const s=c.local
  s.phase='memory'
  c.perched=true
  c.variant=c.flags.sawCage?'visitor':s.outside?'steps':'grille'
  const still=compose(carry(twoShot,endShot,0,0),1.355)
  const space=compose(carry(frame(delta(parakeet,-.059,.082,-.286),delta(parakeet,-.014,.038,.003),39),
    frame(delta(parakeet,.034,.125,-.292),delta(parakeet,-.006,-.031,.007),55),3,4,.0,.691),.944,-.215,.005)
  c.say([
    ['Pip',c.flags.sawCage?'The bird in the bell cage knows our whistle.':s.outside?'He finished it. How does he know our whistle?':'How does he know our whistle?',still],
    ['Parakeet','Mullai whistled it all the way up those steps.',eyes],
    ['Parakeet','They moved him downstairs in the hot weather.',pip],
    hold(1.71,space),
    ['Parakeet','I still leave him this end.',space],
  ],()=>{
    c.lock=false
    c.spawn(rail,screen,true)
    c.next()
  })
}

function crossing(g,target){
  if(g.z<98.8&&g.x< -6.77)return turn
  if(g.z<102.27)return aisle
  if(target===mouth&&g.z<109)return stair
  if(target!==mouth&&g.z>108)return aisle
  return target
}

function nearParakeet(c){
  const d=c.distance(rail)
  return !c.local.shown&&d<1.974&&d<c.distance(grate)
}

const birds={
  ...court,title:'The empty swing',
  setup(c){
    const s=c.local
    setGallery(c)
    const arch=c.arrival?.arch||c.flags.pipPalaceEntry==='arcade'
    const pool=c.arrival?.steps||c.flags.pipPalaceEntry==='pool'
    if(c.fresh){
      if(arch)c.spawn(delta(lotus,.334,.044,.741),turn)
      else if(pool)c.spawn(delta(mouth,0,.661,2.573),mouth)
      else c.spawn(gallery,grate)
    }
    s.phase='find'
    s.steps=arch||pool
    c.hint(s.steps?'The low note came back from the pool steps.':'Something stirs the feather on the bronze drain.')
    c.sound('whisper',s.steps?mouth:grate)
  },
  draw(c){
    const s=c.local,line=c.line?.index
    const listening=s.phase==='song'&&c.line
    const location=s.outside?mouth:grate
    if(listening&&!s.heard&&c.elapsed>.778){
      c.sound('last',location,'First bird')
      s.heard=true
      s.pulse=c.time
    }
    const surge=listening?line===0?ease(c.elapsed,1.238,2.763):1:
      s.phase==='swing'||s.phase==='memory'?1:0
    if(surge>.17&&!s.flood){c.sound('water',location);s.flood=true}
    const breath=listening&&line===0&&c.elapsed>.76
    if(listening)c.g.pitch=-.19*ease(c.elapsed,.47,1.49)
    const down=s.phase==='find'||s.phase==='song'||s.phase==='look'
    const turn=s.phase==='memory'&&line>=3?ease(c.elapsed,.497,1.53):0
    s.hall.update(c.time,{open:0,answer:breath||s.shimmer>c.time,surge,call:air(c),pulse:flutter(c),
      look:down?.9:line===2?ease(c.elapsed,.3,.86):0,turn:line===4?1:turn})
  },
  action(c,key){
    const s=c.local
    if(c.lock)return true
    if(s.phase==='swing'){
      if(c.distance(rail)<1.63&&['main','call','land'].includes(key)){
        c.shot=null
        landing(c,rail,parakeet,confide)
        return true
      }
      if(key==='main')listenFor(c,crossing(c.g,rail),'reply')
      else if(key==='call'){c.sound('imitate',parakeet);s.call=c.time}
      return
    }
    const outside=c.distance(mouth)<2.21,below=c.distance(grate)<1.926
    const ask=key==='main'&&nearParakeet(c)
    if(!ask&&(outside||below)&&['main','land','call'].includes(key)){
      s.outside=outside
      landing(c,outside?lip:song,outside?mouth:grate,hear)
      return true
    }
    if(ask){
      s.phase='look'
      landing(c,rail,grate,()=>{
        c.perched=true
        c.variant='hush'
        c.say([['Parakeet','Shh. Down there.',eyes],hold(1.82,above)],()=>{
          s.phase='find'
          s.shown=true
          s.steps=false
          c.spawn(rail,grate,true)
          c.lock=false
          c.sound('whisper',grate)
        })
      })
    }else if(key==='call'){
      startPhrase(c,s.steps?mouth:grate)
      s.shimmer=c.time+1.74
    }else if(key==='main'||key==='alt'){
      if(key==='alt')s.steps=!s.steps
      listenFor(c,crossing(c.g,s.steps?mouth:grate),'whisper')
    }
  },
  before(c,dt,input){if(!c.lock)orient(c,input)},
  update(c,dt,input){
    const s=c.local
    if(s.glide){
      if(s.glide(c.g,dt)){s.glide=null;s.arrive(c)}
      return
    }
    phrase(c,parakeet)
    if(input.lift||input.thrust||input.turn)c.shot=null
    const toRail=c.distance(rail),toWell=c.distance(grate),toPool=c.distance(mouth)
    if(s.phase==='swing'){
      c.prompt(toRail<1.63?'Land by the swing':c.g.z>108?'Face the gallery':'Face the swing')
      c.hint(c.g.z>108?'Fly up the steps and through the pillars.':toRail<1.63?'The green parakeet is listening too.':'Fly up to the brass swing.')
      return
    }
    if(c.t>(s.draft??0)){
      s.draft=c.t+3.71
      s.shimmer=c.time+1.71
      c.sound('whisper',s.steps?mouth:grate)
    }
    const main=toPool<2.21?'Listen at the steps':nearParakeet(c)?'Listen to the parakeet':
      toWell<1.926?'Listen at the drain':s.steps?'Face the steps':'Face the drain'
    c.prompt(main,s.steps?'Face the drain':'Face the steps')
    const site=s.steps?mouth:grate
    if(!s.bearing&&!s.replyAt&&c.t>(s.indicate??0))c.marker=c.distance(site)>6.55?crossing(c.g,site):null
    if(min(toWell,toPool)<.56 && abs(c.g.speed)<.22){
      s.still=(s.still??0)+dt
      if(s.still>.78){
        s.outside=toPool<toWell
        landing(c,s.outside?lip:song,s.outside?mouth:grate,hear)
      }
    }else s.still=0
    if(toPool<3.3)c.hint('Jasmine petals are moving against the current.')
    else if(nearParakeet(c))c.hint('The parakeet is looking at the floor.')
    else if(toWell<2.47)c.hint('Listen beside the loose feather.')
    else if(s.steps)c.hint(c.g.z<101?'Through the arch and down to the inner pool.':'Dive toward the lamp on the lowest step.')
    else c.hint('The bronze drain is below the green parakeet’s cage.')
  },
}

const keeper=p(screen.x+.619,2.246,screen.z-1.163)
const pinAt=p(screen.x+.19,3.582,screen.z-1.732)
const carpenter=delta(keeper,.32,0,1.063)

function openScreen(c){
  const s=c.local
  s.phase='test'
  const outside=take(delta(keeper,-.206,1.352,1.828),delta(keeper,-.138,1.426,.142),39,
    delta(keeper,-.357,1.398,1.227),delta(keeper,-.22,1.487,-.123),37)
  const pin=take(delta(pinAt,.25,.077,-.265),delta(pinAt,.012,-.046,0),37,
    delta(pinAt,.381,.103,-.203),delta(pinAt,.098,-.052,.014),36)
  const opening=take(p(-11.01,2.814,105.144),p(-13.278,3.679,104.611),46,
    p(-12.07,3.468,104.931),p(-16.524,3.622,104.49),48)
  c.say([
    ['Keeper','Try it again.',outside],
    hold(2.46,pin),
    hold(2.51,compose(opening,1.31)),
  ],()=>{
    s.phase='leave'
    s.open=1
    c.spawn(rail,p(-24.73,3.68,screen.z),true)
    c.hint('Fly through the raised shutter. Follow the lamps.')
    c.sound('wind')
  })
}

// Follow the clear bay round the end of the reading gallery. This
// curve is tested against the close palace mesh along its entire length.
export const wayOut=new CatmullRomCurve3([[-25.064,3.604,104.38],[-28.527,3.602,104.23],[-30.616,3.598,103.248],[-31.937,3.841,99.37],[-33.826,3.76,98.127],[-36.564,3.665,97.74],[-40.448,4.961,97.997]].map(v=>new Vector3(...v)))
export const firstLight=wayOut.getPointAt(1)

// The turn is flyable. The same hook of jasmine that led Pip to the
// captive shows where the air bends between the last two colonnades.
function nextBay(g){
  if(g.x> -24.3)return wayOut.points[0]
  if(g.x> -29.7&&g.z>101.9)return wayOut.points[2]
  if(g.z>99.84)return wayOut.points[3]
  if(g.x> -33.4)return wayOut.points[4]
  return firstLight
}

const eastern={
  ...court,title:'The storm shutter',
  setup(c){
    setGallery(c)
    const s=c.local
    c.spawn(rail,screen,true)
    s.phase='wait'
    c.hint('A carpenter is testing the storm shutter.')
    openScreen(c)
  },
  draw(c){
    const s=c.local
    const test=s.phase==='test'&&c.line
    const i=test?c.line.index:3
    const u=test?c.elapsed/c.line.seconds:1
    const reach=i===0?ease(u,.22,.97):i===1?1:i===2?1-ease(u,.1,.74):0
    const tug=i===0?0:i===1?ease(u,.36,.78):1
    const lift=i===0?.042*ease(u,.51,1):i===1?.042+.074*ease(u,.76,1):i===2?.116+.884*ease(u,0,.748):1
    s.open=lift
    if(tug>.93&&!s.loose){s.loose=true;c.sound('pin',pinAt)}
    if(lift>.14&&!s.roll){s.roll=true;c.sound('rustle',screen)}
    const drop=i<1?0:i===1?ease(u,.829,.927):1
    const letGo=i<1?0:i===1?ease(u,.755,.89):1
    if(drop>.839&&!s.landed){s.landed=true;c.sound('tap',pinAt)}
    const contact=i===0?ease(u,.754,.981):i===1?1-ease(u,.751,.812):0
    const pin=s.hall.update(c.time,{open:lift,pull:tug+drop,tension:contact,look:.72,turn:1-ease(c.time,1,3.45),surge:1,exit:lift>.34?wayOut:null})
    const mark=delta(pin,.007+.03384*contact+.138*letGo,-.085+.01*contact+.149*drop+.017*letGo,.126*letGo)
    const at=delta(keeper,-.117,0,-.186)
    const hand={mark,weight:reach,shaft:delta(mark,.027,-.107,0),pinch:true,curl:contact}
    c.actor('Keeper',at,-2.19,i===0?'look':'idle',1,
      {look:i===0?delta(carpenter,0,1.432,0):mark,lean:.072,smile:-.24,hands:[hand]})
    const steady=delta(screen,-.012,1.334+1.205*lift,-.184)
    const near=delta(carpenter,-1.349,0,-.171)
    const take=1-ease(lift,.248,.4)
    c.actor('Villager4',near,1.57,'steady',.877*take,
      {look:delta(steady,0,.47*lift,0),lean:.094*take,hands:[-1,1].map(side=>({
        mark:delta(steady,0,0,-side*.198),support:1,weight:take,tilt:.121+.39*lift,curl:.067,
      }))})
  },
  before(c,dt,input){orient(c,input)},
  update(c){
    const {g,local:s}=c
    if(g.x< -25&&abs(g.z-screen.z)<1.95&&g.y<5.22)s.through=true
    if(g.x< -39.7||g.y>12||g.x>17||g.z<77||g.z>121){
      c.flags.pipThroughGallery=!!s.through
      c.next()
      return
    }
    c.prompt('Face the next opening')
    if(g.x< -31.8||g.z<100)c.hint('Turn toward the light beyond the last colonnade.')
    else if(g.x< -19.1)c.hint('Follow the petals to the right. Bank left beyond the pillars.')
    else if(c.distance(screen)<3.68)c.hint('Through the raised shutter, then around the last column.')
    else if(c.t>8)c.hint('Fly east along the gallery, or climb above the roofs.')
  },
  action(c,key){
    if(key==='main')listenFor(c,nextBay(c.g),'wind')
    if(key==='call')c.sound('reply',parakeet)
  },
}

export const scenes={6:capital,7:hall,8:birds,9:eastern}
