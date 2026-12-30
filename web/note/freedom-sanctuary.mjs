import * as T from '../vendor/three.js'
import {beat,between,close,ease,frame,point as p,track} from './river-camera.mjs'
import {makeGarden} from './freedom-garden.mjs'
import {makeFriends} from './freedom-friends.mjs'
import {visits} from './freedom-visits.mjs'
import {bearing,callFriend,direction,follow,gardenSpots,ground,offset,pairShot,reply,seat,shot} from './freedom-flight.mjs'

const nests=['branch','fork']
const stages={branch:'freeRose',fork:'freeInlet'}
const names={branch:'the window rose',fork:'the inlet rose'}
const on=(c,p)=>c.perched&&c.distance(p)<.08
const byDuck=c=>c.g.y<=2.6&&c.distance(c.local.duck.p)<4.4&&!c.height(c.g.x,c.g.z)
const weavingView=p=>shot(offset(p,-.08,-.13,0),-.036,.16,-.76,41)
const matView=p=>shot(offset(p,.04,0,0),-.16,.33,.86,40)

function setup(c){
  const l=c.local
  c.pullback=.21
  l.spots=gardenSpots(c)
  const {branch,mat}=l.spots
  l.beside=offset(mat,.23,0,.02)
  l.giveRoom=(c.flags.freeReunion??c.flags.riverReunion)==='branch'
  l.man=ground(c,mat.x+.2,mat.z-(l.giveRoom?1.02:.55))
  l.garden=makeGarden(c,l.spots)
  Object.assign(l,makeFriends(c))
  l.visits=visits(c)
  l.calm=0
  l.thread=new T.Mesh(new T.PlaneGeometry(.006,1),
    new T.MeshBasicMaterial({color:0xffc150,side:T.DoubleSide,toneMapped:false}))
  l.thread.name='Nest · the last strand'
  l.thread.visible=false
  c.root.add(l.thread)
  c.spawn(branch,mat,true)
  refresh(c)
}

function gardenStory(c){
  const l=c.local, {mat,pool}=l.spots
  const eyes=offset(l.man,0,1.46,0)
  const face=l.giveRoom?
    track(offset(eyes,-.22,-.42,1.15),offset(eyes,.28,-.085,.8),
      offset(eyes,0,-.147,0),39,offset(eyes,0,-.046,0)):
    track(offset(eyes,-.32,-.05,1.16),offset(eyes,.064,.076,.82),
      offset(eyes,0,-.153,0),39,eyes)
  l.face=face
  const scarf=track(offset(mat,-.21,.31,.63),offset(mat,.125,.09,.31),
    offset(mat,.06,-.022,.16),35,offset(mat,.021,.012,.016))
  const bed=track(offset(mat,.27,.29,.69),offset(mat,.21,.28,.35),mat,41,offset(mat,-.21,-.01,.015))
  const done=c.flags.freeCare===3
  l.request=c.flags.freeCare?null:bed
  const leaf=l.garden.leaf.position
  const inlet=c=>{
    const k=ease(c.elapsed/1.91)
    const eye=between(offset(leaf,.45,.83,-.51),offset(leaf,.031,.087,-.116),k)
    return frame(eye,leaf,38)
  }
  c.say(done?[
    ['Gardener','I found a rose on the bandage this morning.',bed],
    ['Gardener','A swallow with very good manners.',face],
  ]:[
    ['Pip','That’s my scarf.',scarf],
    ['Gardener',l.giveRoom?'She caught her wing on a shutter. She likes a little room, too.':
      'She caught her wing on a shutter. I thought you’d let her borrow it.',face],
    ['Gardener',c.flags.freeCare?'Stay with her a little. She’ll tell you when she’s ready.':
      'Will you bring her a drop from the inlet?',bed],
    ['Pip','I know just the leaf.',c.flags.freeCare?scarf:inlet],
  ])
  if(!done)l.task='care'
}

function parakeet(c){
  const b=c.sites.basket
  const view=close(offset(b,.032,.061,.027),p(-.21,.1,.33),p(-.08,.04,.19),34)
  const two=track(offset(b,-.26,.23,.66),offset(b,-.06,.09,.45),offset(b,-.076,.06,.045),38)
  const repeat=c.flags.freeParakeet
  c.spawn(offset(b,-.21,.017,.08),b,true)
  c.flags.freeParakeet=true
  c.save()
  c.say(repeat?[
    ['Parakeet','Caught him teaching the wrens our escape call.',view],
    ['Parakeet','Now every breakfast sounds like a prison break.',two],
  ]:[
    ['Pip','You found us!',two],
    ['Parakeet','I saved you a place. Did she tell you?',view],
    ['Royal','She did. You can have the middle.',two],
    ['Parakeet','Good. You snore. I used to stay awake to hear it through two floors of stone.',view],
  ])
}

// Start at either tree. A strand can be taken to any available fork,
// including a different one from the one Pip set out from.
function chooseTree(c,id){
  const l=c.local, stage=c.flags[stages[id]]??0
  l.task=id
  c.spawn(l.spots[id],stage?l.spots.down:l.spots.straw,true)
  c.toast(stage?'The softest tufts grow by the water.':'Look for the gold stalks on the path.')
}

function carry(c,kind){
  const l=c.local, {spots}=l
  const water=kind==='water'
  const stage=kind==='straw'?0:1
  const available=nests.filter(id=>(c.flags[stages[id]]??0)===stage)
  const target=water?'mat':available.includes(l.task)?l.task:available[0]
  c.flags.freeCarry=kind
  c.flags.freeTo=target
  c.save()
  l.task=water?'care':target
  c.spawn(water?{x:c.g.x,y:.19,z:c.g.z}:offset(spots[kind],0,.07,0),spots[target])
  c.sound(water?'water':'rustle')
}

function emptyBill(c){
  delete c.flags.freeCarry
  delete c.flags.freeTo
  c.save()
}

function deliver(c,id){
  const l=c.local, {spots}=l
  if(id==='mat'){
    c.flags.freeCare=1
    c.spawn(l.beside,spots.mat,true)
    c.sound('water')
    l.task='care'
  }else{
    const lining=c.flags.freeCarry==='down'
    c.flags[stages[id]]=lining?2:1
    c.spawn(spots[id],lining?spots.pool:spots.down,true)
    c.sound('rustle')
    c.toast(lining?'He’s holding the other end.':'The loop holds. Now for a soft lining.')
    l.task=id
  }
  emptyBill(c)
}

function beginPull(c,id){
  const l=c.local
  l.pulling=id
  c.spawn(l.spots[id],l.spots.pool,true)
}

function pull(c){
  const l=c.local, id=l.pulling, p=l.spots[id]
  const drop=p.y-c.g.y
  if(c.distance(p)>2.4 || drop<-.65){
    l.pulling=null
    c.toast('The end slipped loose. It’s still on the branch.')
  }else if(drop>=.73){
    l.task=l.pulling=null
    c.flags[stages[id]]=3
    c.save()
    c.spawn(p,l.spots.pool,true)
    c.sound('rustle')
    c.say([
      ['Royal',id==='branch'?'Can you see the window from here?':'The opening faces the water.',weavingView(p)],
      ['Pip',id==='branch'?'Yes. And he can see us.':'You can hear the rain coming from miles away.',shot(p,.16,.12,.54,39)],
    ])
  }else{
    c.progress(Math.max(0,drop/.73))
  }
}

function tree(c,id){
  const l=c.local, p=l.spots[id], stage=c.flags[stages[id]]??0
  const sit=()=>c.spawn(p,l.spots.pool,true)
  const rest=['Rest together',sit]
  const rose=id==='branch'
  const visit=[c.flags.freeCare===3?'Talk to him':'Visit the sanctuary',()=>gardenStory(c)]
  const start=[stage?'Find soft down':'Build a nest',()=>chooseTree(c,id)]
  const build=stage===2?['Pull the thread',()=>beginPull(c,id)]:stage===3?rest:start
  if(stage===2)return {main:build,alt:rose?visit:rest,hint:'Your friend has the far end of the weave.'}
  if(stage===3&&on(c,p))return {main:rose?visit:['Call to him',()=>callFriend(c)],
    alt:['Take flight',()=>{c.perched=false}],hint:rose?'Call and he’ll finish the song.':'Two birds in the shade of the inlet rose.'}
  return {main:rose&&stage===0&&!l.task?visit:build,alt:rose&&stage===0&&!l.task?build:rose?visit:rest,
    hint:stage===3?'There’s room for two.':rose?'A swallow rests on a red scarf below.':'The fork will hold a hanging nest.'}
}

function bedside(c){
  const l=c.local, {mat,pool}=l.spots
  const stage=c.flags.freeCare??0
  const talk=['Talk to him',()=>gardenStory(c)]
  if(stage===3)return {main:['Fly with her',()=>l.swallow.join()],alt:talk,hint:'The swallow knows your voice.'}
  if(stage===2)return {main:['Lead her out',()=>{
    c.spawn(l.beside,pool,true)
    l.leading=true
    l.swallow.join()
  }],alt:talk,hint:'Her wings are open. Fly with her over the bank.'}
  if(stage===1)return {main:on(c,l.beside)?null:['Sit beside her',()=>c.spawn(l.beside,mat,true)],alt:talk,
    hint:on(c,l.beside)?'Stay still while she drinks.':'Sit on the edge of the scarf.'}
  return {main:['Visit the sanctuary',()=>gardenStory(c)],hint:'Her water bowl is empty.'}
}

function carried(c){
  const {freeCarry:kind,freeTo:id}=c.flags, {spots}=c.local
  const water=kind==='water'
  const delivery=water?'Fill her bowl':kind==='down'?'Line the nest':'Loop the straw'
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
    if(!c.flags.freeCare)return `Skim the inlet ${direction(c,spots.pool)} and scoop water in a leaf.`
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
  if(l.pulling)return {hint:'Dive gently to draw the strand tight.',alt:['Let go',()=>{l.pulling=null}]}
  if(l.leading)return {hint:'Fly out over the bank. She’ll try her wings beside you.',alt:['Rest',()=>{l.leading=false}]}
  if(c.flags.freeCarry)return carried(c)
  if(duck.playing)return {hint:'Skim the inlet with him. Keep close to the water.',alt:['Stop playing',duck.stop]}
  const wet=c.g.y<1.55&&!c.height(c.g.x,c.g.z)&&c.distance(spots.pool)<13
  const scoop=wet&&!c.flags.freeCare?['Scoop water',()=>carry(c,'water')]:null
  const nearby=byDuck(c)
  if(nearby||scoop){
    const play=nearby?[c.flags.freeDuck?'Splash again':'Call the duckling',duck.call]:null
    return {main:scoop??play,alt:scoop&&play,hint:scoop?'A curled leaf will hold a drop.':'A duckling is watching your wake.'}
  }
  const hint=taskHint(c)
  if(c.distance(c.sites.basket)<1.68)return {main:['Visit the parakeet',()=>parakeet(c)],hint:hint||'A familiar green face at the window.'}
  if(c.distance(spots.mat)<2.26){
    const bed=bedside(c)
    if(!c.flags.freeCare&&hint)bed.hint=hint
    return bed
  }
  for(const id of nests)if(c.distance(spots[id])<2.6){
    const branch=tree(c,id)
    if(hint)branch.hint=hint
    return branch
  }
  for(const kind of ['straw','down']){
    const available=nests.some(id=>(c.flags[stages[id]]??0)===(kind==='down'?1:0))
    if(available && c.distance(spots[kind])<2.35)return {main:[kind==='straw'?'Pluck straw':'Gather down',()=>carry(c,kind)],
      hint:kind==='straw'?'One golden strand can hold a nest.':'White tufts soft enough for a lining.'}
  }
  if(hint)return {hint,alt:['Just fly',()=>{l.task=null}]}
  return l.visits.find()
}

function refresh(c){
  const {main,alt,hint}=options(c)
  c.hint(hint)
  c.prompt(main?.[0],alt?.[0])
}

function action(c,key){
  const l=c.local
  if(key==='main'||key==='alt'){
    options(c)[key]?.[1]()
    if(!c.line)refresh(c)
    return true
  }
  if(key==='land'&&!c.perched&&!l.pulling){
    const tree=nests.find(id=>c.distance(l.spots[id])<2.6)
    if(tree){c.spawn(l.spots[tree],l.spots.pool,true);return true}
    if(c.distance(l.spots.mat)<2.26){c.spawn(l.beside,l.spots.mat,true);return true}
  }
  if(key==='call'){
    if(c.distance(l.spots.branch)<3){
      c.sound('pair')
      l.whistle=c.t
    }else if(byDuck(c)&&!l.leading&&!c.flags.freeCarry)l.duck.call()
    else callFriend(c)
  }
}

function update(c,dt){
  const l=c.local
  reply(c)
  if(l.whistle!==undefined && c.t-l.whistle>=.83){
    c.sound('last',l.man)
    l.whistle=undefined
    l.answered=c.t
  }
  c.progress(null)
  l.duck.update(dt)
  if(l.duck.playing)c.progress(l.duck.progress)
  if(l.pulling)pull(c)
  if(c.flags.freeCare===1&&on(c,l.beside)){
    l.calm+=dt
    if(l.calm>=2.6){
      c.flags.freeCare=2
      c.save()
      c.sound('rustle')
    }else c.progress(l.calm/2.6)
  }else l.calm=0
  if(l.leading&&c.distance(l.spots.mat)>6){
    l.leading=false
    l.task=null
    c.flags.freeCare=3
    c.save()
    c.sound('wing')
    c.toast('She’s keeping up! Call her at the red scarf any time.')
  }
  refresh(c)
}

function draw(c,dt){
  const l=c.local, {spots,man}=l
  l.garden.update(c.flags,c.flags.freeCarry,c.time)
  l.duck.draw(dt)
  l.swallow.draw(dt)
  const singing=l.whistle!==undefined||c.t-l.answered<.64
  const ask=c.line&&c.line.shot===l.request
  const point=ask?Math.sin(Math.PI*beat(c)):0
  const glance=l.giveRoom && c.line && c.line.shot===l.face?ease((c.elapsed-.18)/1.65):0
  const gaze=singing?spots.branch:ask?spots.pool:between(spots.mat,c.g,glance)
  const action=singing?'whistle':ask?'point':l.giveRoom||c.flags.freeCare===3?'idle':'reach'
  c.actor('Gardener',man,bearing(man,glance?spots.mat:gaze)+glance*.46,action,ask?point:1,
    l.giveRoom?{look:gaze}:null)
  c.bird('Parrot',offset(c.sites.basket,.033,.052,.02),-1.04,true,1.36)
  const tree=nests.find(id=>on(c,spots[id]))
  const perch=l.pulling||tree
  const other=perch?seat(spots[perch]):l.visits.otherEar()
  follow(c,dt,other,other?bearing(other,c.g):0)
  c.shot=null
  l.thread.visible=!!l.pulling
  if(l.pulling){
    const p=spots[l.pulling], end=offset(c.g,-.07,.02,.03), start=offset(p,0,-.18,0)
    const line=new T.Vector3().subVectors(end,start)
    l.thread.position.copy(start).lerp(end,.5)
    l.thread.scale.y=line.length()
    l.thread.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),line.normalize())
    c.shot=shot(offset(p,-.09,-.34,0),-.44,.14,1.25,47)
  }else if(tree){
    const b=spots[tree]
    c.shot=c.flags[stages[tree]]?weavingView(b):
      pairShot(c,offset(b,-.08,.018,0),-.1,.084,.43,38)
  }
  else if(on(c,l.beside))c.shot=matView(spots.mat)
}

export const sanctuary={title:'Life goes on',setup,action,update,draw}
