import {aim} from '../story/flight.mjs'
import {carry} from './direction.mjs'
import {listenFor,orient} from './crosswind.mjs'
import {riverSkim} from './river-skim.mjs'
import {between,ease,frame,offset,track} from './river-camera.mjs'
import {kitePlayer} from './paper-kite.mjs'

const {atan2,sin,cos,abs,min,PI}=Math
const wrap=a=>atan2(sin(a),cos(a))
const bend={x:8.4,y:.31,z:-54.46}

export function landing(c){
  const p=offset(c.sites.landing,0,0,-2.3)
  p.y=c.height(p.x,p.z)
  return p
}

// The line is visible from either bank. A player who never climbs can
// answer the girl from the water just as easily as from the top spar.
export function village(c){
  const s=c.local,g=c.g,p=landing(c)
  const paper=kitePlayer(c,p),{top}=paper
  const pass=riverSkim(c)
  const eyes=offset(p,-.007,.973,.011)
  const near=()=>c.distance(p)<15.3
  const close=()=>c.distance(top)<3.74
  const evening='Let the days pass'
  let landed,leaving,answering,turn,alight,heard,asked=false,watch,selecting=false
  const head=track(offset(eyes,-.862,.416,1.461),offset(eyes,-.629,.392,.925),
    offset(eyes,-.037,-.106,.104),39,offset(eyes,-.021,-.046,.067))
  const face=carry(frame(offset(eyes,.163,.158,.626),eyes,37),
    frame(offset(eyes,.009,.117,.463),offset(eyes,-.003,.019,.009),36),1,2,.06,.98)
  const fromSpar=c=>{
    const k=ease((c.time-landed)/2.77)
    return frame(offset(g,.621-.432*k,.202-.153*k,.554-.589*k),
      offset(g,.02-.019*k,-.043+.044*k,-.009),39)
  }
  function greet(){
    heard=c.time
    c.sound('pair',p,'Child')
  }
  function story(){
    asked=true
    c.flags.homeVillage=true
    c.variant=landed?'kite':'landing'
    pass.stop()
    s.bearing=c.marker=null
    watch=true
    c.hint('')
    c.prompt('')
    c.callAge=0
    c.sound('pair')
    c.say([
      ['Child','That’s Mullai’s tune.',head],
      ['Child','She never lets us sing the end.',face],
      ['Child','She says somebody else has that bit.',face],
    ],()=>{
      answering=true
      greet()
      show()
    })
  }
  function finish(complete){
    answering=false
    c.flags.homeLast=complete
    c.shot=null
    c.variant=''
    if(complete){
      c.sound('last',null,'Pip')
      c.callAge=0
    }
    watch=false
    show()
  }
  function release(){
    leaving=c.time
    landed=null
    c.perched=false
    c.shot=null
    c.sound('wing')
    g.speed=2.43
    g.climb=1.31
    g.reserve=1
  }
  function show(){
    if(turn||alight)return
    const done=c.activity?'Return to the garden':evening
    const race=s.unlocked?'Choose a race':s.course?'Race again':'Race the swallows'
    if(selecting){
      c.prompt('High course · 5 gates','Inlet · 3 gates','Keep flying')
      const best=key=>c.flags[key]?'   '+c.flags[key].time.toFixed(2)+' s':''
      c.hint('High course'+best('highRace')+'   ·   Inlet'+best('inletRace'))
    }else if(answering){
      c.prompt('Finish the tune','Leave it there')
      c.hint('')
    }else if(landed){
      c.prompt(asked?'Dive to the river':'Whistle back',asked?'Take off':'Take off quietly',done)
      c.hint(asked?'Try a low pass down the river.':'The girl below whistles two notes.')
    }else if(close()&&!(c.time-leaving<1.42)){
      c.prompt('Land on the kite',race,done)
      c.hint('Catch the top spar.')
    }else if(near()&&!asked){
      c.prompt('Whistle back',race,done)
      c.hint('The girl on the bank is whistling.')
    }else if(s.diving&&c.t-s.diving<7.19){
      c.prompt(done,race)
      c.hint(g.y>2?'Dive and level out just above the water.':'Stay low. Carry your speed along the river.')
    }else if(c.activity||asked){
      c.prompt(done,race)
      c.hint('')
    }else{
      c.prompt('Face the kite',race,done)
      const dy=top.y-g.y,d=c.distance(top)
      const high=dy<6.6 || d>29&&g.y>9
      const angle=wrap(aim(g,top)-g.heading)
      const turn=abs(angle)<.32?'':abs(angle)>2.67?'Turn around':angle<0?'Bank left':'Bank right'
      if(d<10)c.hint(dy>2.3?'Rise to the top of the kite.':dy< -2.3?'Drop toward the kite.':
        turn?turn+' toward the kite.':'Fly close to land on the kite.')
      else if(d>41)c.hint('Across the river, someone knows your whistle.')
      else c.hint(high?'Land on the kite, or call down by the bank.':'Climb to the kite, or follow its string to the village.')
    }
  }
  function before(dt,input){
    if(alight||turn)return
    if(answering&&(input.lift||input.thrust||input.turn||input.boost))finish(false)
    if(landed&&(input.lift||input.thrust||input.turn||input.boost))release()
    orient(c,input)
  }
  function mount(){
    s.bearing=c.marker=null
    pass.stop()
    const start=offset(g,0,0,0),at=c.t,yaw=g.heading,view=g.chase
    const duration=.37+c.distance(top)*.136
    alight=()=>{
      const u=min(1,(c.t-at)/duration),k=ease(u)
      const a=aim(top,p)
      Object.assign(g,between(start,top,k))
      g.y+=.32*sin(k*PI)
      g.bank*=1-k
      g.pitch=.26*sin(k*PI)
      g.heading=yaw+wrap(a-yaw)*k
      g.chase=view+wrap(a-view)*k
      if(u>=1){
        c.spawn(top,p,true)
        c.coasting=false
        landed=c.time
        c.flags.kiteRide=true
        c.sound('rustle',top)
        if(!asked)greet()
        alight=null
        show()
      }
    }
    c.prompt('')
    c.hint('')
    c.perched=false
    c.coasting=true
  }
  function dive(){
    const yaw=g.heading,at=c.t
    turn=()=>{
      const u=min(1,(c.t-at)/.886)
      g.heading=g.chase=yaw+wrap(aim(g,bend)-yaw)*ease(u)
      if(u>=1){
        turn=null
        c.coasting=false
        release()
        g.speed=4.414
        g.climb=-.977
        s.diving=c.t
        show()
      }
    }
    c.prompt('')
    c.hint('')
    c.coasting=true
  }
  function update(){
    if(turn)return turn()
    if(alight)return alight()
    if(!asked&&(near()||c.distance(top)<14.51)){
      if(heard==null||!answering&&c.time-heard>12)greet()
    }
    show()
    if(pass.update(c.dt))s.diving=null
  }
  function action(key,race){
    const choose=high=>{pass.stop();race(high)}
    const leave=()=>{pass.stop();c.next()}
    if(turn||alight)return true
    if(selecting){
      selecting=false
      if(key==='alt'||key==='main')choose(key==='main')
      else show()
    }else if(answering){
      if(key==='main'||key==='call')finish(true)
      else if(key==='alt'||key==='land')finish(false)
    }else if(landed){
      if(key==='extra')leave()
      else if(key==='main'||key==='call')asked?dive():story()
      else release()
    }else if(key==='alt'){
      if(s.unlocked){selecting=true;show()}
      else choose(false)
    }else if(key==='extra'&&(!asked||close()))leave()
    else if((key==='main'||key==='land')&&close()&&!(c.time-leaving<1.42))mount()
    else if((key==='main'||key==='call')&&near()&&!asked)story()
    else if(key==='main'&&(asked||c.activity))leave()
    else if(key==='call'||key==='main'){
      if(!asked)listenFor(c,top,'pair')
      else if(near())greet()
      else c.sound('reply',s.man)
    }else return false
    return true
  }
  function draw(){
    const w=landed?ease((c.time-landed)/.47)*(1+.21*sin((c.time-landed)*8)):
      leaving?1-ease((c.time-leaving)/.83):0
    paper.draw(c.time,w,watch?g:null,c.time-heard<.684?.88:0)
    const delta=top.y-g.y
    const inFront=ease((cos(g.heading-aim(g,top))-.54)/.42)
    const tilt=.12+.38*ease(g.y/17)+.19*ease(delta/11)
    const goal=s.phase==='rest'&&!landed&&!asked?tilt*inFront*ease((delta+4)/5):0
    c.skyTilt=(c.skyTilt??0)+(goal-(c.skyTilt??0))*(1-Math.exp(-4*c.dt))
    if(landed){
      Object.assign(g,{x:top.x,y:top.y,z:top.z})
      g.bank=paper.kite.rotation.z*.61
      if(!turn)c.shot={...fromSpar(c),portrait:true}
      else c.shot=null
    }
  }
  return {p,top,draw,action,show,before,update,blocked:paper.blocked}
}

// The girl can finish the whistle herself only if she heard the ending.
// Otherwise she waits and the bird from the cage fills in the last note.
export function reprise(c){
  const p=landing(c),paper=kitePlayer(c,p)
  const face=offset(p,-.013,.961,.032)
  let started=-14,sung,known
  function join(){
    started=c.t
    sung=false
    known=c.flags.homeLast||c.flags.freeVillage
    c.sound('pair',known?c.g:p,known?'Pip':'Child')
    if(known)c.callAge=0
    c.flags.freeVillage=true
    c.save()
  }
  function draw(){
    const t=c.t-started
    if(!sung&&t>.846&&t<3){
      c.sound('last',known?p:c.local.friend,known?'Child':'First bird')
      sung=true
    }
    const near=c.distance(p)<18
    const whistling=known?t>.78&&t<1.29:t<.664
    paper.draw(c.time,0,near?c.g:null,whistling?.91:0)
    if(near&&t<2.38&&!c.line){
      const u=ease(t/2.37)
      c.shot=frame(offset(face,-.62+.513*u,.134,.889-.247*u),offset(face,-.045,-.021,.036),39)
    }
  }
  function before(input){
    if(input.thrust||input.lift||input.boost||input.turn)started=-14
  }
  return {p,join,draw,before,blocked:paper.blocked}
}
