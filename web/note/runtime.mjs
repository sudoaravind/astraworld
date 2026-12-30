import * as T from '../vendor/three.js'
import {makeFlightCamera} from '../camera.mjs'
import {makeSites} from '../story/sites.mjs'
import {makeHome} from '../story/home.mjs'
import {makeLandmarks} from '../story/landmarks.mjs'
import {makeWeather} from '../story/weather.mjs'
import {clearing,elephantTrail} from '../wildlife/trail.mjs'
import {aboveHerd} from './dusk.mjs'
import {makeWildlife} from '../story/wildlife.mjs'
import {makeAudio} from '../story/audio.mjs'
import {loadFrog} from '../wildlife/tree-frog.mjs'
import {loadPortraits} from './portrait.mjs'
import {firstBird,holdBill} from './first-bird.mjs'
import {loadCast,makeActors,speech} from './cast.mjs'
import {makeCampaign,saveKey} from './campaign.mjs'
import {prepareSets} from './sets.mjs'
import {makePlaces,makeRoom} from './places.mjs'
import {cutDelta} from './inlet.mjs'
import {flightMark} from './free-start.mjs'
import {makeFilms} from './films.mjs'
import {shoulder} from './shoulder.mjs'
import {makeUI} from './ui.mjs'
import {direction,fitShot,makeEdits} from './direction.mjs'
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

export function chase(camera,follow,c,p,orbit) {
  const g=c.g
  const shot=c.line?.shot??c.shot
  const directed=direction(shot,c)
  const view=directed&&fitShot(directed,camera.aspect)
  const wake=orbit.manual?0:c.wakeShift??0
  const ratio=Math.max(1,(.84+.38*wake)/camera.aspect)
  const approach=c.id===4&&c.local.coast?c.local.lens||0:0
  const fov=view?view.fov:c.race?(c.race.high?71:64):55+9*approach
  if(camera.fov!==fov){
    camera.fov=fov
    camera.updateProjectionMatrix()
  }
  if(view){
    follow.range=follow.gaze=follow.tilt=undefined
    follow.focus(view.target,c.focusRadius??(c.id===22?.38:.165))
    camera.position.copy(view.eye)
    camera.lookAt(view.target.x,view.target.y,view.target.z)
  }else{
    const race=c.race?.high?c.race:null
    if(race)bankView(race,g,c.dt,orbit.manual)
    // Let the second bird stay inside the frame while Pip steers. The
    // ordinary camera probe can still tuck the lens under low stone.
    const d=c.companion?p.distanceTo(c.companion):Infinity
    const pair=orbit.manual?0:(c.id===19?1:.103)*(1-T.MathUtils.smoothstep(d,.92,2.36))
    c.twoShot=T.MathUtils.damp(c.twoShot??pair,pair,7,c.dt)
    const side=c.twoShot
    const swing=orbit.manual?0:c.broadside??0
    const angle=g.chase+orbit.yaw+(race?.pan??0)+.224*side+swing
    // Landing and casting off can change speed in a single tick. Ease
    // the arm in bird space before testing it against the walls.
    const wanted=(c.perched ? .39 : .32+.022*Math.abs(g.speed))+c.pullback+(c.wakeRange??0)+.78*side
    follow.range=T.MathUtils.damp(follow.range??wanted,wanted,12,c.dt)
    const radius=follow.range*ratio
    follow.tilt=T.MathUtils.damp(follow.tilt??g.pitch,g.pitch,18,c.dt)
    const base=.26-follow.tilt*.48+Math.min(.38,g.y*.019)-.129*side-.072*swing
    orbit.pitch=T.MathUtils.clamp(orbit.pitch,-1.1-base,1.35-base)
    const elevation=base+orbit.pitch-(race?.tilt??0)-(orbit.manual?0:c.skyTilt??0)
    const x=-Math.sin(angle),z=Math.cos(angle)
    const back=radius*Math.cos(elevation)
    camera.position.set(p.x-x*back,p.y+radius*Math.sin(elevation),p.z-z*back)
    const target=p.clone().add(new T.Vector3(x*.08,.072*radius+.08*follow.tilt,z*.08))
    if(c.frameWith&&!orbit.manual)target.add(c.frameWith)
    // Orbit the two swimmers' midpoint while Pip leads the duckling.
    // A turn around a pad can otherwise send her behind the lens.
    if(wake){
      camera.position.x+=c.frameWith.x*wake
      camera.position.z+=c.frameWith.z*wake
    }
    follow.update(p,target,{game:g,dt:c.dt},null,orbit)
    follow.shoulder(c,p,camera.position,target,angle,elevation,radius)
    if(!orbit.manual){
      // The collision probe may shift sides. Keep looking at Pip
      // through that move. A manual orbit follows the pointer directly.
      target.sub(p)
      follow.gaze??=target.clone()
      follow.gaze.lerp(target,1-Math.exp(-24*c.dt))
      target.copy(p).add(follow.gaze)
    }else follow.gaze=undefined
    // Look a fraction of a second ahead through a close spray of
    // leaves. The garden's trunks, stones and collisions stay solid.
    const lead=c.perched?0:T.MathUtils.smoothstep(g.speed,1,8)
    const sight=target.clone().sub(camera.position).normalize()
    sight.y=.23*sight.y+.77*Math.sin(g.pitch)
    if(wake>.1)follow.focus(c.local.family.little.position,.245)
    else follow.focus(sight.multiplyScalar(lead*3.11).add(target),.193+.784*lead)
    camera.lookAt(target)
    camera.rotateZ(.075*g.bank)
  }
  camera.updateMatrixWorld()
  return view
}

const hotkeys={KeyX:'call',KeyL:'land',Digit2:'alt',Digit3:'extra',Digit1:'main',Enter:'main'}
export async function startNote(host){
  const {draw,renderer,scene,camera,gardens,bird,water,pollen,canvas,options,orbit,controls,reset,graphics}=host
  const [castModels,addSet,portrait]=await Promise.all([
    loadCast(options.get('cast')),prepareSets(options,graphics.painted),loadPortraits(),loadFrog(),
  ])
  const sites=makeSites(gardens.height)
  const ctx={scene,camera,gardens,sites}
  const home=makeHome(ctx),landmarks=makeLandmarks(ctx),wildlife=makeWildlife(ctx)
  const elephants=elephantTrail(scene,gardens.height)
  const trailHead=aboveHerd(gardens.height(clearing.x,clearing.z))
  const weather=makeWeather(ctx),audio=makeAudio(ctx)
  const surface=(x,z)=>Math.max(0,gardens.cascades.water(x,z))
  const first=firstBird(graphics.low)
  const roles={Royal:first.companion,...castModels}
  const places=makePlaces({...ctx,renderer,draw,castModels:roles},addSet)
  const outdoors=places.wrap({
    water:surface,
    height:(x,z)=>Math.max(gardens.height(x,z),gardens.cascades.bank(x,z),surface(x,z)),
    blocked:(x,y,z,r)=>gardens.blocked(x,y,z,r)||landmarks.blocked(x,y,z,r)||elephants.blocked(x,y,z,r)
  })
  function mount(c,interior){
    places.reset()
    places.chapter(c.id)
    c.quay=c.inlet=c.branch=true
    c.lakeChorus=places.chorus
    c.bells=places.bells
    if(!interior&&c.id!==15)c.visit=places
    const space=interior?makeRoom():scene
    c.touch=matchMedia('(pointer:coarse)').matches
    c.castModels=roles
    if(c.id>=15&&!castModels?.Royal)first.prepare().catch(()=>{})
    c.pip=bird.player
    c.sunbird=bird
    c.portrait=portrait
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
      c.local.bed?.dispose?.()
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
  follow.shoulder=shoulder(follow)
  const ui=makeUI(send,graphics)
  const film=graphics.painted?makeFilms(canvas,options,campaign.current):()=>false
  const previousView=camera.clone()
  const edits=makeEdits(canvas,()=>host.recall?.(previousView),options.has('capture')&&options.has('films'))
  const recording=!!scenes[rehearsal]&&options.has('capture')
  for(const key of ['pointerdown','pointerup','keydown'])window.addEventListener(key,audio.unlock,true)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&!recording)send('pause')
  })
  let recovering=false,shot
  if(!recording){
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault()
      send('pause')
      recovering=true
      ui.render({...campaign.tick(0,{}),recovering})
    })
    canvas.addEventListener('webglcontextrestored',()=>{
      // Three restores its buffers. Rebuild our light and river paintings
      // before revealing the very same paused shot.
      gardens.restoreLight()
      previous=undefined
      recovering=false
    })
  }
  function send(key,n){
    if(recovering){
      if(key==='reload')location.reload()
      return
    }
    if(key==='free'||key==='flood'){
      const url=new URL(location.href)
      for(const param of ['rehearse','capture','start','cast','castDemo','seconds','clean'])url.searchParams.delete(param)
      if(key==='free'){
        url.pathname=new URL('./',url).pathname
        url.searchParams.set('start',flightMark(campaign.current,shot,campaign.stage.interior||places.inside))
      }
      url.searchParams.set('mode',key)
      location.assign(url)
      return
    }
    if(key==='pause'){
      film.pause?.()
      audio.stop()
    }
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
    if(ui.tucking)input.fold=true
    const state=campaign.tick(dt,input)
    // Let the outgoing image hold until the incoming stage is ready.
    // A one-tick chase view here would interrupt the dissolve.
    if(campaign.transitioning&&!campaign.paused)return state
    return present(state,input,campaign.current.dt)
  }
  function present(state,input,elapsed,poseOnly=false){
    const {current:c,stage}=campaign
    const space=places.room??stage.space
    const interior=stage.interior||places.inside
    if(bird.player.parent!==space)space.add(bird.player)
    c.dt=elapsed
    const g=c.g
    time+=c.dt
    const sun=c.sun??({2:'dawn',5:'dusk',10:'dusk',14:'dusk',21:'dawn'})[c.id]??'day'
    const f={game:g,view:camera,dt:c.dt,time,age:c.time,step:6,water:surface,callAge:c.callAge,
      carry:c.grip?'silk':c.id===22?c.flags.freeCarry:null,perched:c.perched,storm:c.storm,sun,phase:c.dayPhase??0,timedLight:c.sun!=null,mode:'note',paused:state.paused,cues:c.cues,interior,
      release:c.local.parakeetDoor,trails:!c.local.photo,contact:!!c.line}
    if(c.line?.speaker==='Pip')f.speech=speech(c.elapsed,c.line)
    // Animation keeps moving during a hold. The flight integrator owns its
    // own tick count, so a long read cannot change a gust on takeoff.
    f.downstroke=bird.update({...g,ticks:time*60},c.dt,false,!interior&&!c.race?{...f,step:-1}:f)
    holdBill(bird,c.grip)
    if(poseOnly)return state
    bird.player.visible=!c.hidePip
    const p=bird.player.position
    places.update(f)
    if(!interior){
      home.update(f)
      landmarks.update(f)
      wildlife.update(f)
      elephants.update({...f,cutaway:c.local.clearing?c.root.id:0})
    }
    const stopped=input.thrust>0 && g.speed===0 && !c.perched && !c.line
    c.pullback+=((stopped?.6:0)-c.pullback)*(1-Math.exp(-6*c.dt))
    const view=chase(camera,follow,c,p,orbit)
    shot=view
    if(view && (c.line || view.portrait || c.id===22)){
      const focus=view.focus??camera.position.distanceTo(view.target)
      if(focus<3.7)f.focalPlane=focus
    }
    edits.before(c,camera,view,interior,c.dt)
    previousView.copy(camera)
    if(!places.inside)f.portraits=c.portraitsAt(view?.target??camera.position)
    f.lamps=interior?c.visit?.lamps??c.fire:c.lamps
    const playing=film(c,state.paused,state.auto||!c.line?.text)
    if(interior)f.rain=0
    else{
      f.rain=weather.update(c.storm>0?f:{...f,mode:'free',step:-1})
      // gardens.update also renders the entire reflection. Keep the
      // simulation and sound running, but leave the GPU to the decoder.
      if(!playing){
        water.update(camera,g,f.downstroke)
        const anchor=view&&p.distanceTo(camera.position)>24 ? camera.position : p
        gardens.update(camera,anchor,false,time)
        pollen(time,renderer.getPixelRatio(),Math.hypot(g.speed,g.climb,g.yawSpeed))
      }
    }
    // Keep the empty basket in reach for the time jump. While it is on
    // screen, prepare the waterfall for takeoff. The next distant reverse
    // opens on the clearing after the race or a quiet day at home.
    if(!recording)gardens.reserveView(c.id===1?sites.basket:
      c.id===2&&c.line?.index===0?c.local.top:c.id===3||c.id===4?trailHead:undefined)
    if(recording)f.recordTime=time
    audio.mute(state.muted)
    const played=audio.update(f)
    if(played||state.muted||state.paused)c.cues.length=0
    else if(c.cues.length>6)c.cues.splice(0,c.cues.length-6)
    ui.render(state,c.race,camera,c.cinematic,c.marker,edits.reveal)
    redraw=()=>{
      places.renderGate(camera,interior?space:null,view=>{
        const p=new T.Vector3().copy(g).add(cutDelta)
        water.update(view,{...g,...p,ticks:time*60},0)
        gardens.update(view,p,false,time)
      })
      draw(camera,f,space)
    }
    if(!playing)redraw()
    return state
  }
  function frame(now){
    host.checkDisplay()
    const dt=(now-(previous??now))/1000
    previous=now
    if(!document.hidden&&!recovering)render(dt,controls())
    requestAnimationFrame(frame)
  }
  async function run(){
    // Stream the starting view under the loading screen, before the first
    // whistle or camera move. Distant detail can arrive during flight.
    if(!recording){
      const {stage,current:c}=campaign
      const p=stage.interior?new T.Vector3().copy(c.g).add(cutDelta):c.g
      await Promise.all([elephants.prepare(),gardens.prepareView(p)])
    }else if(rehearsal===5 || options.has('journey'))await elephants.prepare()
    await campaign.stage.actors.ready
    canvas.focus({preventScroll:true})
    if(recording)return import('./capture.mjs').then(m=>m.prepare({render,present,send,negative:edits.negative,campaign,audio,options,gardens,
      redraw:()=>redraw()}))
    frame(performance.now())
    // Compiling the first view under the loader must not consume the
    // opening camera move or a reader's first line.
    previous=undefined
  }
  return {run,keydown,locked:()=>campaign.paused||campaign.current.line||campaign.current.lock}
}
