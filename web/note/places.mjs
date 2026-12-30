import * as T from '../vendor/three.js'
import {buildInlet,inlet,throat,inMouth,inletBlocked,cutDelta} from './inlet.mjs'
import {waterGate} from './inlet-view.mjs'
import {makeActors} from './cast.mjs'
import {riverVisit} from './river-visit.mjs'
import {aviary,roomBlocked,parakeet} from './palace-hall.mjs'
import {buildQuay,quayHeight,quayBlocked} from './palace-quay.mjs'
import {jasmineBranch} from './river.mjs'
import {newBasket} from './home-art.mjs'
import {lakeChorus} from './lake-chorus.mjs'
import {frogBank,shelfHeight,pool} from './lake-bank.mjs'
import {cavern,height,blocked} from './cave-art.mjs'

export function makeRoom(){
  const room=new T.Scene()
  room.background=new T.Color(0x103337)
  const lamp=new T.DirectionalLight(0xffcf91,2.2)
  lamp.position.set(4,8,3)
  room.add(new T.HemisphereLight(0xffefce,0x96c3be,1.85),lamp)
  return room
}

// Admission depends on the actual flight through the arch. Heading, bank,
// velocity, wing phase and height above water survive both crossings.
export function crossGate(g,inside){
  const q=inside?throat:inlet
  const sign=inside?-1:1
  if(!inMouth(g,q,1.62)||sign*(g.z-q.z)<.041)return false
  g.x-=sign*cutDelta.x
  g.z-=sign*cutDelta.z
  return true
}

export function makePlaces(ctx,addSet){
  const {scene,gardens,sites}=ctx
  function group(name){
    const root=new T.Group()
    root.name=name
    scene.add(root)
    return root
  }
  const greenery=group('Jasmine and the river sill')
  const basin=group('The water gate')
  const quay=group('Spice merchants and garlands')
  const room=group('Aviary · open to the river')
  const cottage=group('Mullai’s workbench')
  const shore=group('Frog bank')
  const garden=root=>({root,sites,gardens,height:gardens.height})
  const bells=buildQuay(garden(quay))
  buildInlet(garden(basin))
  const released=group('Aviary · empty swing')
  const hall=aviary(garden(released),{empty:true})
  let residents,occupied,pair,chapterId=0
  function tendGallery(f){
    const near=Math.hypot(f.game.x-parakeet.x,f.game.z-parakeet.z)<57
    if(released.visible){if(near||chapterId===21)hall.update(time,{release:f.release,spent:true});return}
    if(!room.visible||!near)return
    if(!occupied){
      const flock={...garden(room),castModels:ctx.castModels}
      residents=makeActors(flock)
      flock.bird=residents.bird
      occupied=aviary(flock)
    }
    occupied.update(time,{open:chapterId>=10?1:0,pull:chapterId>=10?2:0,surge:chapterId>=10?1:0})
    if(chapterId===1){
      const swing=room.getObjectByName('The empty swing')
      const foot=new T.Vector3(0,-.676,0).applyQuaternion(swing.quaternion).add(swing.position)
      pair??=makeActors({...garden(room),castModels:ctx.castModels})
      pair.bird('Royal',foot,2.86+.147*Math.sin(1.81*time),true,1.08)
      pair.update(f.dt)
    }
    residents.update(f.dt)
  }
  jasmineBranch(garden(greenery))
  newBasket(garden(cottage))
  const stones=frogBank(garden(shore))
  const chorus=lakeChorus(shore,stones)
  let lastCall
  const workshop=addSet(cottage,{id:14,sites},true)
  if(workshop)workshop.name='The potting table, window and tools'
  let crypt,visitor,encounter,inside=false,time=0,guest
  const player=new T.Vector3()
  function chamber(){
    if(crypt)return crypt
    crypt=makeRoom()
    const root=new T.Group()
    crypt.add(root)
    visitor={...garden(root),id:22,visiting:true,local:{},g:player,callAge:99,dt:0,time}
    addSet(crypt,{id:20,sites},true)
    const art=visitor.local.art=cavern(visitor)
    encounter=riverVisit(visitor,ctx.castModels)
    encounter.chapter(chapterId)
    art.animate(time)
    return crypt
  }
  const renderGate=waterGate(ctx,chamber)
  function chapter(n=0){
    pair?.dispose()
    pair=null
    chapterId=n
    chorus.reset()
    lastCall=0
    encounter?.chapter(n)
    room.visible=n>0&&n<21&&(n<7||n>9)
    released.visible=!n||n>=21
    // An occupied sill belongs to its performers for the duration of a
    // conversation. Keep a single basket and workbench at the same mark.
    cottage.visible=![1,2,3,4,5,14,21,22].includes(n)
    greenery.visible=n===0||n>=6
  }
  function wrap(land){
    return {
      water:(x,z)=>inside?0:land.water(x,z),
      height:(x,z)=>inside?height(visitor,x,z):Math.max(land.height(x,z),quayHeight(x,z),shelfHeight(x,z)),
      blocked:(x,y,z,r,camera)=>inside?blocked(visitor,x,y,z,r,camera):
        land.blocked(x,y,z,r,camera)||quayBlocked(x,y,z,r)||inletBlocked(x,y,z,r)||
        (room.visible||released.visible)&&roomBlocked(x,y,z,r,room.visible&&chapterId<10?0:1),
    }
  }
  function cross(g){
    if(!crossGate(g,inside))return false
    if(!inside)chamber()
    inside=!inside
    return true
  }
  function inspect(c,input){
    guest=c
    encounter?.inspect(c,input)
  }
  function update(f){
    time=f.time
    const p=f.game
    if(crypt&&(inside||Math.hypot(p.x-inlet.x,p.z-inlet.z)<48)){
      Object.assign(player,p)
      if(!inside)player.sub(cutDelta)
      visitor.time=f.time
      visitor.callAge=f.callAge
      visitor.dt=f.dt
      if(inside)encounter.animate(f.dt,guest)
      visitor.local.art.animate(time)
    }
    f.shoreCue=null
    if(!inside&&chapterId!==10){
      const close=Math.hypot(p.x-pool.x,p.z-pool.z)<6.4
      if(close&&f.callAge<lastCall&&f.callAge<.2)chorus.call(time)
      lastCall=f.callAge
      chorus.draw(p,time,0,(name,position,voice)=>{f.shoreCue={name,position,voice}})
    }
    if(!inside)tendGallery(f)
    if(!inside&&chapterId!==6)bells(f.time)
  }
  chapter()
  return {stones,chorus,bells,chapter,wrap,cross,update,renderGate,inspect,
    arrive:c=>encounter.arrive(c),before:(c,input)=>encounter.before(c,input),
    action:(c,key)=>encounter?.action(c,key),
    get held(){return !!encounter?.held},
    get lamps(){return visitor?.fire},
    get ready(){return Promise.all([encounter?.ready,pair?.ready,residents?.ready])},
    above:g=>({...g,x:g.x+cutDelta.x,z:g.z+cutDelta.z}),
    reset(underPalace=false){
      if(underPalace)chamber()
      inside=underPalace
      guest=null
    }, get inside(){return inside}, get room(){return inside?crypt:null}}
}
