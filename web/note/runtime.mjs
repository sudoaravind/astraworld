import * as T from '../vendor/three.js'
import {makeFlightCamera} from '../camera.mjs'
import {makeSites} from '../story/sites.mjs'
import {makeHome} from '../story/home.mjs'
import {makeLandmarks} from '../story/landmarks.mjs'
import {makeWeather} from '../story/weather.mjs'
import {makeWildlife} from '../story/wildlife.mjs'
import {makeAudio} from '../story/audio.mjs'
import {loadCast,makeActors,speech} from './cast.mjs'
import {makeCampaign,saveKey} from './campaign.mjs'
import {prepareSets} from './sets.mjs'
import {makeFilms} from './films.mjs'
import {makeUI} from './ui.mjs'
import {direction} from './direction.mjs'
import {bankView} from './race.mjs'
import {scenes} from './scenes.mjs'

function release(root){
  root.removeFromParent()
  const resources=new Set()
  root.traverse(o=>{
    if(o.geometry)resources.add(o.geometry)
    if(o.material)for(const m of [].concat(o.material)){
      resources.add(m)
      if(m.map?.isCanvasTexture)resources.add(m.map)
    }
    if(o.isInstancedMesh)resources.add(o)
  })
  for(const r of resources)r.dispose()
}

function makeRoom(){
  const room=new T.Scene()
  room.background=new T.Color(0x103337)
  const lamp=new T.DirectionalLight(0xffcf91,2.2)
  lamp.position.set(4,8,3)
  room.add(new T.HemisphereLight(0xffefce,0x96c3be,1.85),lamp)
  return room
}

function chase(camera,follow,c,p,orbit) {
  const g=c.g
  const shot=c.line?.shot??c.shot
  const view=direction(typeof shot==='function'?shot(c):shot,c)
  const ratio=Math.max(1,.84/camera.aspect)
  const fov=view ? Math.min(85,(view.fov||48)*Math.sqrt(ratio)) : c.race ? (c.race.high?71:64) : 55
  if(camera.fov!==fov){
    camera.fov=fov
    camera.updateProjectionMatrix()
  }
  if(view){
    follow.focus(view.target,c.focusRadius)
    camera.position.copy(view.eye)
    camera.lookAt(view.target.x,view.target.y,view.target.z)
  }else{
    const race=c.race?.high?c.race:null
    if(race)bankView(race,g,c.dt,orbit.manual)
    const angle=g.chase+orbit.yaw+(race?.pan??0)
    const radius=((c.perched ? .39 : .32+.022*Math.abs(g.speed))+c.pullback)*ratio
    const base=.26-g.pitch*.48+Math.min(.38,g.y*.019)
    orbit.pitch=T.MathUtils.clamp(orbit.pitch,-1.1-base,1.35-base)
    const elevation=base+orbit.pitch-(race?.tilt??0)
    const x=-Math.sin(angle),z=Math.cos(angle)
    const back=radius*Math.cos(elevation)
    camera.position.set(p.x-x*back,p.y+radius*Math.sin(elevation),p.z-z*back)
    const target=p.clone().add(new T.Vector3(x*.08,.072*radius+.08*g.pitch,z*.08))
    follow.update(p,target,{game:g,dt:c.dt},null,orbit)
    camera.lookAt(target)
    camera.rotateZ(.075*g.bank)
  }
  camera.updateMatrixWorld()
}

const hotkeys={KeyX:'call',KeyL:'land',Digit2:'alt',Digit3:'extra',Digit1:'main',Enter:'main'}
export async function startNote(host){
  const {draw,renderer,scene,camera,gardens,bird,water,pollen,canvas,options,orbit,controls,reset}=host
  const [castModels,addSet]=await Promise.all([loadCast(options.get('cast')),prepareSets(options,host.painted)])
  const sites=makeSites(gardens.height)
  const ctx={scene,camera,gardens,sites}
  const home=makeHome(ctx),landmarks=makeLandmarks(ctx),wildlife=makeWildlife(ctx)
  const weather=makeWeather(ctx),audio=makeAudio(ctx)
  const surface=(x,z)=>Math.max(0,gardens.cascades.water(x,z))
  const outdoors={
    water:surface,
    height:(x,z)=>Math.max(gardens.height(x,z),gardens.cascades.bank(x,z),surface(x,z)),
    blocked:(x,y,z,r)=>gardens.blocked(x,y,z,r)||landmarks.blocked(x,y,z,r)
  }
  function mount(c,interior){
    const space=interior?makeRoom():scene
    c.touch=matchMedia('(pointer:coarse)').matches
    c.castModels=castModels
    c.pullback=0
    c.root=new T.Group()
    c.root.name='The Third Note · '+c.id
    space.add(c.root,bird.player)
    c.sound=(name,position,voice)=>c.cues.push({name,position,voice})
    const set=addSet(space,c)
    const actors=makeActors(c)
    c.actor=actors.actor
    c.bird=actors.bird
    return {space,interior,actors,update:actors.update,dispose(){
      set?.removeFromParent()
      actors.dispose()
      release(c.root)
    }}
  }
  // Rehearsals and recordings are isolated from all progress on this device.
  const rehearsal=Number(options.get('rehearse'))
  let storage
  if(scenes[rehearsal]){
    const flags=options.has('capture')?JSON.parse(options.get('flags')??'{}'):{}
    const scratch=new Map([[saveKey,JSON.stringify({id:rehearsal,flags})]])
    storage={getItem:key=>scratch.get(key),setItem:(key,value)=>scratch.set(key,value)}
  }else try{storage=localStorage}catch{}
  const campaign=makeCampaign({scenes,storage,mount,reset,outdoors,sites,gardens,camera})
  const follow=makeFlightCamera(camera,{
    height:campaign.world.height,
    blocked:(x,y,z,r)=>campaign.world.blocked(x,y,z,r,true)
  },scene)
  const ui=makeUI(send)
  const film=makeFilms(canvas,options)
  const recording=!!scenes[rehearsal]&&options.has('capture')
  for(const key of ['pointerdown','pointerup','keydown'])window.addEventListener(key,audio.unlock,true)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&!recording){audio.stop();send('pause')}
  })
  function send(key,n){
    if(key==='free'||key==='flood'){
      const url=new URL(location.href)
      for(const param of ['rehearse','capture','start','cast','castDemo','seconds','clean'])url.searchParams.delete(param)
      if(key==='free')url.pathname=new URL('./',url).pathname
      url.searchParams.set('mode',key)
      location.assign(url)
      return
    }
    if(key==='pause')audio.stop()
    campaign.send(key,n)
  }
  function keydown(event){
    if(event.code==='Escape'){
      event.preventDefault()
      if(!event.repeat)send(campaign.paused?'resume':'pause')
      return true
    }
    if(event.code==='KeyR'){
      event.preventDefault()
      if(!event.repeat)send('restart')
      return true
    }
    if(campaign.paused)return true
    const code=event.code
    const line=campaign.current.line
    if(event.target instanceof HTMLButtonElement && (code==='Space'||code==='Enter'))return true
    const key=line?({KeyX:line.answer?'call':null,Enter:'advance',Space:'advance',KeyP:'auto',KeyK:'skip'})[code]:hotkeys[code]
    if(key){
      event.preventDefault()
      if(!event.repeat)send(key)
    }
    return !!key||!!line
  }
  let time=0,previous,redraw
  function render(dt,input){
    const state=campaign.tick(dt,input)
    return present(state,input,campaign.current.dt)
  }
  function present(state,input,elapsed,poseOnly=false){
    const {current:c,stage:{space,interior}}=campaign
    c.dt=elapsed
    const g=c.g
    time+=c.dt
    const sun=c.sun??({2:'dawn',5:'dusk',10:'dusk',14:'dusk',21:'dawn'})[c.id]??'day'
    const f={game:g,view:camera,dt:c.dt,time,age:c.time,step:6,water:surface,callAge:c.callAge,
      perched:c.perched,storm:c.storm,sun,mode:'note',paused:state.paused,cues:c.cues,interior,
      trails:!c.local.photo,contact:!!c.line}
    if(c.line?.speaker==='Pip')f.speech=speech(c.elapsed,c.line)
    g.ticks=time*60
    f.downstroke=bird.update(g,c.dt,false,f)
    if(poseOnly)return state
    bird.player.visible=!c.hidePip
    const p=bird.player.position
    if(!interior){
      home.update(f)
      landmarks.update(f)
      wildlife.update(f)
    }
    const stopped=input.thrust>0 && g.speed===0 && !c.perched && !c.line
    c.pullback+=((stopped?.6:0)-c.pullback)*(1-Math.exp(-6*c.dt))
    chase(camera,follow,c,p,orbit)
    const playing=film(c,state.paused,state.auto)
    if(interior)f.rain=0
    else{
      f.rain=weather.update(c.storm>0?f:{...f,mode:'free',step:-1})
      // gardens.update also renders the entire reflection. Keep the
      // simulation and sound running, but leave the GPU to the decoder.
      if(!playing){
        water.update(camera,g,f.downstroke)
        gardens.update(camera,p,false,time)
        pollen(time,renderer.getPixelRatio(),Math.hypot(g.speed,g.climb,g.yawSpeed))
      }
    }
    if(recording)f.recordTime=time
    audio.mute(state.muted)
    const played=audio.update(f)
    if(played||state.muted||state.paused)c.cues.length=0
    else if(c.cues.length>6)c.cues.splice(0,c.cues.length-6)
    ui.render(state,c.race,camera,c.cinematic,c.marker)
    redraw=()=>draw(camera,f,space)
    if(!playing)redraw()
    return state
  }
  function frame(now){
    const dt=(now-(previous??now))/1000
    previous=now
    if(!document.hidden)render(dt,controls())
    requestAnimationFrame(frame)
  }
  function run(){
    canvas.focus({preventScroll:true})
    if(recording)return import('./capture.mjs').then(m=>m.prepare({render,present,send,campaign,audio,options,gardens,
      redraw:()=>redraw()}))
    frame(performance.now())
  }
  return {run,keydown,locked:()=>campaign.paused||campaign.current.line||campaign.current.lock}
}
