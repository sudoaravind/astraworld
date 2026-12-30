import {startLoop,wrapLoop,thread,instruction,release} from './weave.mjs'
import {aim,glidePath} from '../story/flight.mjs'
import {gardenLanding} from './freedom-landing.mjs'
import {carry as carryShot,hold,compose} from './direction.mjs'
import {wingplay} from './wingplay.mjs'
import {orient,listenFor} from './crosswind.mjs'
import {beat,between,ease,frame,track} from './river-camera.mjs'
import {onLining} from './home-art.mjs'
import {bedContact,makeGarden} from './freedom-garden.mjs'
import {makeFriends} from './freedom-friends.mjs'
import {visits} from './freedom-visits.mjs'
import {bearing,callFriend,direction,follow,gardenSpots,ground,offset,pairShot,reply,seat,shot} from './freedom-flight.mjs'

const nests=['branch','fork']
const stages={branch:'freeRose',fork:'freeInlet'}
const names={branch:'the jasmine',fork:'the inlet rose'}
const on=(c,p)=>c.perched&&c.distance(p)<.08
const byDuck=c=>c.g.y<=2.6&&c.distance(c.local.duck.p)<4.4&&!c.height(c.g.x,c.g.z)
const weavingView=p=>shot(offset(p,-.09,-.075,0),.079,.151,-.694,41)
function matView(c){
  const {spots,leading,swallow}=c.local
  const rise=leading?ease(swallow.preparation):0
  const mark=offset(spots.mat,.044,.024+.039*rise,.012+.019*rise)
  const trio=shot(mark,-.016-.062*rise,.149+.048*rise,.423+.144*rise,41)
  const sip=c.local.offering||c.flags.freeCare===1?1:swallow.drinking
  if(!sip)return compose(trio,1.41)
  const water=shot(offset(spots.mat,-.076,.009,.011),.046,.202,.676,42)
  return compose(frame(between(trio.eye,water.eye,sip),between(trio.target,water.target,sip),41+sip),1.41+.11*sip)
}

// Only the last few wingbeats are assisted. Crossing the valley, choosing
// a branch and letting go of a strand all stay in the player's hands.
function alight(c,target,look,then,landing=true){
  const l=c.local
  const finish=()=>{
    c.spawn(target,look,landing)
    c.lock=false
    l.glide=null
    then?.()
  }
  if(c.distance(target)<.039)return finish()
  const g=c.g, final=aim(target,look)
  const path=landing?gardenLanding(c,target,final):glidePath(g,target,{height:c.height},true,final)
  if(!path){
    c.toast(target===l.beside?'Come around to the hanging edge of the scarf.':'Find a clear approach to the perch.')
    return
  }
  const yaw=g.heading,view=g.chase
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const turn=wrap(final-yaw),pan=wrap(final-view)
  // A pick-up often calls for a half turn to bring the material back.
  // Give the wings and camera time to finish the arc before handing off.
  const pivot=landing?0:.238+.201*Math.abs(pan)
  let at=0,there=false
  l.glide=dt=>{
    there=there||path(g,dt)
    at+=dt
    if(pivot){
      g.heading=yaw+turn*ease(at/pivot*1.17)
      g.chase=view+pan*ease(at/pivot)
    }
    if(there&&at>=pivot)finish()
  }
  c.perched=false
  c.lock=true
  l.bearing=c.shot=c.marker=null
  c.hint('')
  c.prompt('')
}

function setup(c){
  const l=c.local
  c.sun='golden'
  c.dayPhase=.098
  l.game=wingplay(c)
  l.invited=!!c.arrival?.fly&&!c.flags.freeCare
  l.alight=(...args)=>alight(c,...args)
  l.spots=gardenSpots(c)
  const {branch,mat}=l.spots
  l.beside=offset(mat,.23,0,.02)
  l.giveRoom=(c.flags.freeReunion??c.flags.riverReunion)==='branch'
  l.man=ground(c,mat.x+.2,mat.z-(l.giveRoom?1.02:.55))
  l.garden=makeGarden(c,l.spots)
  Object.assign(l,makeFriends(c))
  l.visits=visits(c)
  l.calm=0
  l.drawThread=thread(c)
  l.green=onLining(c.sites.basket,.069,.002,.066)
  l.chair=onLining(c.sites.basket,-.129,.031)
  l.other=onLining(c.sites.basket,-.05,-.064,.0315)
  if(!c.arrival?.fly){
    const perch=c.arrival?.window?l.spots.window:branch
    c.spawn(perch,l.spots.door,true)
    if(c.arrival){
      l.homeAt=c.time
      l.friend=c.arrival.friend
    }
  }else{
    l.friend=c.arrival.friend
    l.yaw=-c.arrival.heading
  }
  refresh(c)
}

function gardenStory(c){
  const l=c.local, {mat,pool}=l.spots
  c.variant=l.giveRoom?'branch':'window'
  const eyes=offset(l.man,0,1.46,0)
  const face=l.giveRoom?
    track(offset(eyes,-.22,-.42,1.15),offset(eyes,.28,-.085,.8),
      offset(eyes,0,-.147,0),39,offset(eyes,0,-.046,0)):
    track(offset(eyes,-.32,-.05,1.16),offset(eyes,.064,.076,.82),
      offset(eyes,0,-.153,0),39,eyes)
  l.face=face
  const scarf=compose(track(offset(mat,.219,.063,.379),offset(mat,.161,.036,.246),
    offset(mat,.008,.01,.021),36,offset(mat,.001,.011,.023)),1.076,.054)
  const bowl=compose(track(offset(mat,-.161,.172,.587),offset(mat,-.374,.093,.429),
    offset(mat,-.208,.038,.018),39,offset(mat,-.283,.036,.018)),1.318)
  const bed=compose(track(offset(mat,.27,.29,.69),offset(mat,.21,.28,.35),mat,41,offset(mat,-.21,-.01,.015)),1.182,.028)
  const done=c.flags.freeCare===3
  l.request=c.flags.freeCare?null:bed
  const takingWing=c.flags.freeCare===2
  c.say(done?[
    ['Mullai','She comes back to sleep under the eaves.',face],
    hold(1.714,bed),
  ]:takingWing?[
    ['Mullai','I heard her trying her wings this morning.',face],
    hold(1.56,scarf),
  ]:c.flags.freeCare?[
    ['Mullai','Look. She’s drinking.',bowl],
  ]:[
    ['Pip','Is that my scarf?',scarf],
    ['Mullai','She flew into the window in the rain.',face],
    ['Mullai','I thought you’d let her borrow it.',bed],
  ])
  if(!done)l.task='care'
  l.visits.clear()
}

function parakeet(c){
  const l=c.local
  alight(c,l.chair,l.green,()=>{
    const closeup=offset(l.green,-.016,.043,.008)
    const look=track(offset(closeup,-.296,.073,.281),offset(closeup,-.201,.034,.206),closeup,37)
    const centre=between(l.other,l.green,.46)
    const two=compose(carryShot(frame(offset(centre,-.166,.193,.481),offset(centre,-.034,.016,0),38),
      frame(offset(centre,-.048,.109,.348),offset(centre,-.016,.015,0),38),1,2),1.266,-.041)
    c.variant='basket'
    const repeat=c.flags.freeParakeet
    c.flags.freeParakeet=true
    c.save()
    c.say(repeat?[
      ['Parakeet','He takes the middle now.',look],
      hold(1.891,two),
    ]:[
      hold(1.034,look),
      ['First bird','Move over.',two],
      ['Parakeet','I did.',two],
    ])
  })
}

// Start at either tree. A strand can be taken to any available fork,
// including a different one from the one Pip set out from.
function chooseTree(c,id){
  const l=c.local, stage=c.flags[stages[id]]??0
  l.task=id
  alight(c,l.spots[id],stage?l.spots.down:l.spots.straw)
  c.toast(stage?'The softest tufts grow by the water.':'Look for the gold stalks on the path.')
}

function carry(c,kind){
  const l=c.local, {spots}=l
  const water=kind==='water'
  const stage=kind==='straw'?0:1
  const available=nests.filter(id=>(c.flags[stages[id]]??0)===stage)
  const target=water?'mat':available.includes(l.task)?l.task:available[0]
  const mark=water?offset(l.garden.leaf.position,0,.061,0):offset(spots[kind],0,.067,0)
  alight(c,mark,spots[target],()=>{
    c.flags.freeCarry=kind
    c.flags.freeTo=target
    c.save()
    l.task=water?'care':target
    c.sound(water?'water':'rustle')
  },false)
}

function emptyBill(c){
  delete c.flags.freeCarry
  delete c.flags.freeTo
  c.save()
}

// Echo the chick's first sip in the window. Mullai has already left
// water out. Pip offers a single drop while the swallow is still lying down.
const tasteTime=1.886
function offer(c){
  const l=c.local, {mat}=l.spots
  l.task='care'
  l.offering=true
  l.tasted=false
  const close=compose(track(offset(mat,.162,.098,.292),offset(mat,.145,.063,.172),
    offset(mat,.117,.013,.004),38,offset(mat,.086,.012,.002)),1.488)
  c.variant='drop'
  c.say([hold(tasteTime,close),hold(.756,matView)],()=>{
    l.offering=false
    c.grip=null
    c.spawn(l.beside,mat,true)
    c.flags.freeCare=1
    c.flags.freeWater=true
    emptyBill(c)
  })
}

function shareDrop(c){
  const {local:l,g}=c
  const {mat}=l.spots,t=c.elapsed+(c.line.index?tasteTime:0)
  l.sipTime=t
  const closer=ease((t-.189)/.387)*(1-ease((t-2.016)/.368))
  const hop=4*closer*(1-closer)
  const near=between(l.beside,offset(mat,.146,-.002,0),closer)
  Object.assign(g,near,{y:near.y+.034*hop})
  g.heading=aim(g,mat)
  c.grip={point:offset(mat,.12,.003,0),weight:ease((t-.389)/.295)*(1-ease((t-1.46)/.219))}
  if(t>.976&&!l.tasted){
    l.tasted=true
    c.sound('water',mat)
  }
}

function deliver(c,id){
  const l=c.local, {spots}=l
  if(id==='mat')return alight(c,l.beside,spots.mat,()=>offer(c))
  const lining=c.flags.freeCarry==='down'
  alight(c,spots[id],lining?spots.pool:spots.down,()=>{
    const shared=id==='fork'&&!lining
    c.flags[stages[id]]=lining||shared?2:1
    c.sound('rustle')
    c.toast(shared?'He brought down for the lining.':lining?'He’s holding the other end.':'The outside is woven. Now for a soft lining.')
    l.task=id
    emptyBill(c)
  })
}

function beginPull(c,id){
  const l=c.local
  alight(c,l.spots[id],l.spots.pool,()=>{
    c.toast('')
    l.pulling=id
    if(id==='fork')startLoop(c)
  })
}

function pull(c,dt,input){
  const l=c.local, id=l.pulling, p=l.spots[id]
  const drop=p.y-c.g.y
  if(!l.loop&&(c.distance(p)>2.4 || drop<-.65)){
    release(c)
    c.toast('The end slipped loose. It’s still on the branch.')
  }else if(l.loop?wrapLoop(c,dt,input):drop>=.73){
    release(c)
    l.task=null
    c.flags[stages[id]]=3
    c.save()
    c.sound('rustle')
    c.variant=id+'-woven'
    alight(c,p,l.spots.pool,()=>c.say([hold(2.786,compose(weavingView(p),1.011))]))
  }else if(!l.loop)c.progress(Math.max(0,drop/.73))
}

function tree(c,id){
  const l=c.local, p=l.spots[id], stage=c.flags[stages[id]]??0
  const sit=()=>alight(c,p,l.spots.pool)
  const rest=['Rest together',sit]
  const rose=id==='branch'
  const visit=[c.flags.freeCare===3?'Talk to Mullai':'Visit the sanctuary',()=>gardenStory(c)]
  const start=[stage?'Find soft down':'Build a nest',()=>chooseTree(c,id)]
  const build=stage===2?[rose?'Pull the thread':'Thread the fork',()=>beginPull(c,id)]:stage===3?rest:start
  if(stage===2)return {main:build,alt:rose?visit:rest,hint:'Your friend has the far end of the weave.'}
  if(stage===3&&!rose&&!on(c,p))return {main:rest,hint:'There’s room for two.'}
  if(stage===3&&on(c,p))return {main:rose?visit:['Call him over',()=>callFriend(c)],
    alt:['Take flight',()=>{c.perched=false}],hint:rose?'Whistle for Mullai.':'Two birds in the shade of the inlet rose.'}
  return {main:rose&&stage===0&&!l.task?visit:build,alt:rose&&stage===0&&!l.task?build:rose?visit:rest,
    hint:stage===3?'There’s room for two.':rose?'A swallow rests on a red scarf below.':'The fork will hold a hanging nest.'}
}

function bedside(c){
  const l=c.local, {mat,pool}=l.spots
  const stage=c.flags.freeCare??0
  const talk=['Talk to Mullai',()=>gardenStory(c)]
  if(stage===3)return {main:['Fly with her',()=>l.swallow.join()],alt:talk,hint:'The swallow knows your voice.'}
  if(stage===2)return {main:['Lead her out',()=>{
    alight(c,l.beside,pool,()=>{
      l.leading=true
      l.swallow.join()
    })
  }],alt:talk,hint:'Fly with her over the bank.'}
  if(stage===1)return {main:on(c,l.beside)?null:['Sit beside her',()=>alight(c,l.beside,mat)],alt:talk,
    hint:on(c,l.beside)?'Stay still while she drinks.':'Sit on the edge of the scarf.'}
  if(on(c,l.beside))return {hint:'Sit quietly until she unfolds her wings.',alt:talk}
  const sit=['Sit beside her',()=>{l.task='care';alight(c,l.beside,mat)}]
  const water=['Face the inlet',()=>{l.task='care';listenFor(c,pool,'water')}]
  return l.task==='care'?{main:sit,alt:water,hint:'Keep her company, or bring water from the inlet.'}:
    {main:['Visit the sanctuary',()=>gardenStory(c)],alt:sit,hint:'A swallow is sheltering in the folds of your scarf.'}
}

function carried(c){
  const {freeCarry:kind,freeTo:id}=c.flags, {spots}=c.local
  const water=kind==='water'
  const delivery=water?'Offer a drop':kind==='down'?'Line the nest':'Loop the straw'
  const alt=['Set it down',()=>{emptyBill(c);c.local.task=null}]
  const allowed=water?['mat']:nests.filter(n=>(c.flags[stages[n]]??0)===(kind==='straw'?0:1))
  const near=allowed.find(n=>c.distance(spots[n])<2.65)
  if(near)return {main:[delivery,()=>deliver(c,near)],alt,hint:water?'A drop for the swallow.':'Set it on the branch.'}
  const other=allowed.find(n=>n!==id)
  return {main:other?['Other tree',()=>{c.flags.freeTo=other;c.save()}]:null,alt,
    hint:`Carry the ${kind} to ${water?'the red scarf':names[id]}, ${direction(c,spots[id])}.`}
}

function taskHint(c){
  const {task,spots}=c.local
  if(task==='care'){
    if(!c.flags.freeCare)return `Sit with the swallow or skim the inlet ${direction(c,spots.pool)} for water.`
    if(c.flags.freeCare<3)return `The swallow is on the red scarf ${direction(c,spots.mat)}.`
  }
  if(nests.includes(task)){
    const stage=c.flags[stages[task]]
    if(stage===2)return `Finish the weave at ${names[task]}, ${direction(c,spots[task])}.`
    if(stage===1)return `Gather white down by the water, ${direction(c,spots.down)}.`
    return `Pluck gold straw from the path ${direction(c,spots.straw)}.`
  }
}

function options(c){
  const l=c.local, {spots,duck}=l
  if(l.glide)return {hint:''}
  if(l.game.playing)return {main:['Break away',l.game.stop],hint:'Skim his splashes, then pull up over the bank.'}
  if(l.pulling)return {hint:instruction(c),alt:['Let go',()=>release(c)]}
  if(l.leading)return {hint:'Fly out over the bank. She’ll try her wings beside you.',alt:['Rest',()=>{l.leading=false}]}
  if(c.flags.freeCarry)return carried(c)
  if(duck.playing)return {hint:'Skim the inlet with him. Keep close to the water.',alt:['Stop playing',duck.stop]}
  const wet=c.g.y<1.55&&!c.height(c.g.x,c.g.z)&&c.distance(l.garden.leaf.position)<3.56
  const scoop=wet&&!c.flags.freeCare?['Scoop water',()=>carry(c,'water')]:null
  const nearby=byDuck(c)
  if(nearby||scoop){
    const play=nearby?[c.flags.freeDuck?'Splash again':'Call the duckling',duck.call]:null
    return {main:scoop??play,alt:scoop&&play,hint:scoop?'A curled leaf will hold a drop.':'A duckling is watching your wake.'}
  }
  if(l.invited&&c.distance(spots.branch)>2.6&&c.distance(spots.mat)>2.26){
    // Approach from the water side. The inlet rose grows between the
    // end of the title flight and the swallow’s mat.
    const garden=c.g.x<36&&c.g.z>45?offset(spots.mat,-.94,.89,4.46):spots.mat
    return {main:['Face the garden',()=>listenFor(c,garden,'pair')],
      alt:['Just fly',()=>{l.invited=false}],hint:'A swallow is sheltering by the cottage.'}
  }
  if(l.game.available())return {main:['Catch his wake',l.game.start],alt:['Face home',()=>listenFor(c,spots.branch,'reply')],
    hint:c.flags.wingSkims===3?'He’s ready for another run.':'His wingtips draw rings in the water.'}
  const hint=taskHint(c)
  if(c.distance(spots.mat)<2.26)return bedside(c)
  if(l.task==='care'&&hint){
    const watered=!!c.flags.freeCare
    const near=c.distance(spots.mat)<7.73
    const mat=near?[watered?'Join her':'Sit with her',()=>alight(c,l.beside,spots.mat)]:
      ['Face the scarf',()=>listenFor(c,spots.mat,'reply')]
    const pool=['Face the inlet',()=>listenFor(c,spots.pool,'water')]
    return {main:watered?mat:pool,alt:watered?null:mat,extra:['Just fly',()=>{l.task=null}],hint}
  }
  if(c.distance(c.sites.basket)<1.498&&!hint)return {main:['Visit the parakeet',()=>parakeet(c)],hint:'A familiar green face at the window.'}
  for(const id of nests)if(c.distance(spots[id])<2.6&&(!hint||l.task===id)){
    if(hint&&(c.flags[stages[id]]??0)<2)break
    return tree(c,id)
  }
  for(const kind of ['straw','down']){
    const available=nests.some(id=>(c.flags[stages[id]]??0)===(kind==='down'?1:0))
    if(available && c.distance(spots[kind])<2.35)return {main:[kind==='straw'?'Pluck straw':'Gather down',()=>carry(c,kind)],
      hint:kind==='straw'?'One golden strand can hold a nest.':'White tufts soft enough for a lining.'}
  }
  if(hint){
    const stage=c.flags[stages[l.task]]??0
    const item=stage===2?l.task:stage?'down':'straw'
    const turn=['Face the straw','Face the down','Face the nest'][stage]
    return {hint,main:[turn,()=>listenFor(c,spots[item],'rustle')],alt:['Just fly',()=>{l.task=null}]}
  }
  return l.visits.find()
}

function refresh(c){
  const {main,alt,extra,hint}=options(c)
  c.hint(hint)
  c.prompt(main?.[0],alt?.[0],extra?.[0])
}

function action(c,key){
  const l=c.local
  if(l.glide)return true
  if(key==='main'||key==='alt'||key==='extra'){
    options(c)[key]?.[1]()
    if(!c.line)refresh(c)
    return true
  }
  if(key==='land'&&!c.perched&&!l.pulling){
    const tree=nests.find(id=>c.distance(l.spots[id])<2.6)
    if(tree){alight(c,l.spots[tree],l.spots.pool);return true}
    if(c.distance(l.spots.mat)<2.26){alight(c,l.beside,l.spots.mat);return true}
  }
  if(key==='call'){
    if(l.game.playing)return l.game.call()
    if(c.flags.freeCarry){
      const mark=l.spots[c.flags.freeTo]
      if(mark)listenFor(c,mark,'reply')
    }else if(l.task==='care'&&!c.flags.freeCare)listenFor(c,l.spots.pool,'water')
    else if(nests.includes(l.task)&&c.flags[stages[l.task]]!==2){
      listenFor(c,l.spots[c.flags[stages[l.task]]?'down':'straw'],'rustle')
    }else if(c.distance(l.spots.branch)<3){
      c.sound('pair')
      l.whistle=c.t
    }else if(c.distance(l.visits.child.p)<14.27)l.visits.child.join()
    else if(byDuck(c)&&!l.leading&&!c.flags.freeCarry)l.duck.call()
    else callFriend(c)
  }
}

function update(c,dt,input){
  const l=c.local
  if(l.glide){
    l.glide(dt)
    if(!l.glide&&!c.line)refresh(c)
    return
  }
  if(l.game.playing){
    l.game.update(dt)
    return
  }
  if(c.distance(l.spots.branch)<2.6||c.distance(l.spots.mat)<2.26)l.invited=false
  reply(c)
  if(l.whistle!==undefined && c.t-l.whistle>=.83){
    c.sound('last',l.man,'Mullai')
    l.whistle=undefined
    l.answered=c.t
  }
  c.progress(null)
  l.duck.update(dt)
  if(l.duck.playing)c.progress(l.duck.progress)
  if(l.pulling)pull(c,dt,input)
  if((c.flags.freeCare??0)<2&&on(c,l.beside)){
    const time=c.flags.freeCare?2.38:3.98
    l.calm+=dt
    c.progress(Math.min(1,l.calm/time))
    if(l.calm>=time){
      c.flags.freeWater??=c.flags.freeCare===1
      c.flags.freeCare=2
      c.save()
      c.sound('rustle')
    }
  }else l.calm=0
  if(l.leading&&c.g.speed>1.39&&c.distance(l.spots.mat)>6){
    l.leading=false
    l.task=null
    c.flags.freeCare=3
    c.save()
    c.sound('wing')
    c.toast('She’s flying with you.')
  }
  refresh(c)
}

function draw(c,dt){
  const l=c.local, {spots,man}=l
  if(l.offering)shareDrop(c)
  l.garden.update(c.flags,c.flags.freeCarry,c.time)
  l.duck.draw(dt)
  l.swallow.draw(dt)
  c.wakeRange=l.swallow.width
  const singing=l.whistle!==undefined||c.t-l.answered<.64
  const ask=c.line&&c.line.shot===l.request
  const point=ask?Math.sin(Math.PI*beat(c)):0
  const glance=l.giveRoom && c.line && c.line.shot===l.face?ease((c.elapsed-.18)/1.65):0
  const gaze=singing?spots.branch:ask?spots.pool:between(spots.mat,c.g,glance)
  const returning=l.homeAt!=null
  const k=returning?ease((c.time-l.homeAt-.571)/5.271):1
  const pos=between(spots.door,man,k)
  pos.y=c.height(pos.x,pos.z)
  const walking=returning&&k>0&&k<1
  const yaw=walking?-1.57:bearing(pos,glance?spots.mat:gaze)+glance*.46
  c.actor('Gardener',pos,yaw,walking?'walk':ask?'point':'idle',ask?point:1,
    {look:walking?man:gaze,whistle:singing?.842:0,smile:singing?.491:.061})
  c.bird('Parrot',l.green,-1.061,true,2.242)
  const tree=nests.find(id=>on(c,spots[id]))
  const perch=l.pulling||tree
  const company=on(c,l.chair)
  const bedside=l.offering||on(c,l.beside)
  const watch=l.offering&&c.line?.index===0?offset(spots.mat,.374,.043,-.146):offset(spots.mat,.131,-.004,-.121)
  const other=company?l.other:bedside?watch:perch?seat(spots[perch]):null
  if(!l.game.draw(dt)&&!l.visits.overHorns(dt))follow(c,dt,other,other?bearing(other,company?l.green:bedside?spots.mat:c.g):0)
  c.shot=null
  c.focusRadius=bedside?.68:undefined
  l.visits.child.draw()
  l.drawThread()
  if(l.pulling||l.offering)return
  if(tree){
    const b=spots[tree]
    c.shot=c.flags[stages[tree]]?weavingView(b):
      pairShot(c,offset(b,-.08,.018,0),-.1,.084,.43,38)
  }
  else if(on(c,l.beside)){
    c.shot=matView(c)
    if(l.calm>1.27&&!c.flags.freeCare)c.hint('She’s stretching her wings.')
  }
  else if(company)c.shot=shot(offset(l.other,.011,.063,.063),-.064,.114,.48,39)
}

export const sanctuary={
  title:'The open window',setup,action,update,draw,
  before(c,dt,input){
    c.local.visits.child.before(input)
    orient(c,input)
  },
  blocked(c,...args){
    return bedContact(c.local.spots?.mat,...args)||c.local.visits?.child.blocked(...args)
  },
}
