import {makeDiscovery} from './discovery.mjs'
import {makeOutcrop} from '../outcrop.mjs'
import {Vector3} from '../vendor/three.js'
import {makeSites} from './sites.mjs'
import {Journey, beats, carry, storm, inReach} from './journey.mjs'
import {aim, distance, drift, glidePath, guidedFlight, perchBelow, rest} from './flight.mjs'
import {makePeople} from './people.mjs'
import {measure,touchesPerson} from '../note/people.mjs'
import {readMark,clearStart} from '../note/free-start.mjs'
import {makeBoat} from './boat.mjs'
import {makeHome} from './home.mjs'
import {makeLandmarks} from './landmarks.mjs'
import {makeRoutes} from './routes.mjs'
import {makeWeather} from './weather.mjs'
import {makeFlood} from './flood.mjs'
import {makeAudio} from './audio.mjs'
import {loadFrog} from '../wildlife/tree-frog.mjs'
import {elephantTrail,clearing} from '../wildlife/trail.mjs'
import {makeWildlife} from './wildlife.mjs'
import {makeCinema} from './cinema.mjs'
import {makeHud} from './hud-free.mjs'

// Keep dry relief for planting, animation and drainage. Flight and camera
// clearance also follow raised streams and flood water.
export function flightWorld(gardens,flood,landmarks) {
  const floor=gardens.height, obstructed=gardens.blocked
  const water=(x,z)=>Math.max(gardens.cascades.water(x,z),flood.water(x,z))
  return {
    water,
    height:(x,z)=>Math.max(floor(x,z),gardens.cascades.bank(x,z),water(x,z)),
    blocked:(x,y,z,r)=>obstructed(x,y,z,r)||landmarks.blocked(x,y,z,r)
  }
}

// The same artist's model walks the old garden route. Leave the Free
// Flight schedule, its prop cues and its optional cottage memory in charge.
function gardener(portrait,flight){
  return function Mullai(){
    const rig=portrait({model:'Gardener',index:0},flight)
    const body={woman:true}
    return {root:rig.root,pose(frame){
      const memory=frame.action==='memory'
      const look=memory?flight.sites.basket:frame.look
      const blocking={basket:frame.carrying,look,smile:memory?.27:undefined}
      rig.pose({...frame,dt:flight.dt,elapsed:frame.dialogue?.elapsed??0,blocking})
      body.figure=rig.root.parent
      measure(body,body.figure.position,body.figure.rotation.y,frame.action,frame.amount,blocking)
      flight.gardener=body
    }}
  }
}

export async function makeAdventure(ctx, options, host) {
  const {gardens} = ctx
  const sites=ctx.sites=makeSites(gardens.height)
  const flood=makeFlood(ctx), boat=makeBoat(ctx)
  const f={sites,boat,water:flood.water,walking:options.get('start')==='mullai'}
  const home=makeHome(ctx), landmarks=makeLandmarks(ctx), routes=makeRoutes(ctx)
  const wildlife=makeWildlife(ctx), cinema=makeCinema(ctx), weather=makeWeather(ctx), audio=makeAudio(ctx)
  let world=flightWorld(gardens,flood,landmarks),places
  const models={...ctx.models}
  if(!f.walking){
    const [{makePlaces},{prepareSets},{loadPortraits}]=await Promise.all([
      import('../note/places.mjs'),import('../note/sets.mjs'),import('../note/portrait.mjs')
    ])
    const [addSet,portrait]=await Promise.all([prepareSets(options,ctx.painted),
      models.Mullai?null:loadPortraits().catch(error=>{
        console.warn('Using the painted gardener',error)
        return null
      }),loadFrog()])
    if(portrait)models.Mullai=gardener(portrait,f)
    places=makePlaces(ctx,addSet)
  }
  const mark=places&&readMark(options.get('start'))
  const people=makePeople({...ctx,models})
  f.actors=people.actors
  let storage
  try {storage=window.localStorage} catch {}
  const story=new Journey(storage)
  story.mode='free'
  function openStory(mode){
    const url=new URL(location.href)
    url.searchParams.delete('start')
    url.searchParams.set('mode',mode)
    location.assign(url)
  }
  document.getElementById('flood-mode').onclick=()=>openStory('flood')
  const discovery=makeDiscovery(ctx,story)
  const outcrop=makeOutcrop(ctx)
  const elephants=elephantTrail(ctx.scene,gardens.height)
  if(mark){
    const p=mark.inside?places.above(mark):mark
    await Promise.all([gardens.prepareView(p),
      Math.hypot(p.x-clearing.x,p.z-clearing.z)<55&&elephants.prepare().catch(error=>console.warn('Elephant trail',error))])
  }
  // Borrow the scene's hour for this visit only. Keep the player's saved
  // lighting preferences and any running day cycle independent.
  let sky=story.cycle?null:mark
  const sun=()=>sky?.sun??story.sun
  const blocked=world.blocked
  world.blocked=(x,y,z,r)=>blocked(x,y,z,r) || elephants.blocked(x,y,z,r) ||
    (f.gardener&&touchesPerson(f.gardener,g,x,y,z,r)) ||
    (story.step<0 && !f.walking && outcrop.blocked(x,y,z,r))
  if(places)world=places.wrap(world)
  const bow=new Vector3()
  const spots=['safe','steps','palace','ridge','ravi','field']
  const rides=[bow,outcrop.branch,...wildlife.backs,sites.nest,...spots.map(key=>sites[key])]
  const touchdown=new Vector3()
  let settling=0
  function nearby(){
    if(places?.inside)return
    return rides.find(p=>p.y>0 && Math.hypot(p.x-g.x,p.z-g.z)<.34 && g.y>p.y-.09 && g.y<p.y+.5)
  }
  let g, time=0, perch=null, route=null, landing=null, waypoint=null, prior=null, tilt=0
  const hud=makeHud(ctx,story,{action,choose,watch,point,sun})
  audio.mute(story.muted)
  // A touch may only grant playback on release. A later gesture can also
  // resume audio interrupted by the OS while the game stayed open.
  for(const key of ['keydown','pointerdown','pointerup'])window.addEventListener(key,audio.unlock,true)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)audio.stop()
  })

  function cancelFlight() {
    route=landing=waypoint=null
    perch=null
    settling=0
    story.resetCircle()
    tilt=0
    host.center()
  }
  function position(p,look,landed=false) {
    rest(g,p)
    g.heading=g.chase=aim(p,look)
    if(landed)perchedAt(p)
  }
  function perchedAt(p) {
    perch=p
    if(p===sites.nest)g.chase=g.heading=.31
    if(p===sites.twig||p===sites.grass)g.chase=g.heading=aim(p,sites.nest)
    if(p===sites.sapling)g.chase=g.heading=2.06
  }
  function checkpoint(game) {
    places?.reset(!!mark?.inside)
    g=game
    cancelFlight()
    if(story.mode==='free'){
      if(mark){
        const start=clearStart(mark,world)
        if(start)Object.assign(g,start)
        else places.reset()
      }
      return
    }
    if(story.mode==='after')return position(sites.sapling,sites.nest,true)
    if(story.step===0)return position(sites.start,sites.twig)
    const previous=beats[story.step-1]
    const p=sites[previous.site]
    const q=sites[story.goal.site]
    position(p,q===p?sites.mullai:q,previous.action==='land'||[3,12].includes(story.step))
  }
  function choose(mode,value) {
    if(mode==='story'||mode==='after')return openStory(mode)
    if(mode==='sound'){
      story.muted=!story.muted
      audio.mute(story.muted)
      story.save()
    }else if(mode==='sun' || mode==='mist' || mode==='cycle'){
      if(mode!=='mist')sky=null
      story[mode]=value
      if(mode==='sun')story.phase=0
      story.save()
    }else if(story.select(mode)){
      prior=null
      host.reset()
      host.resume()
      hud.tell('')
      if(story.volatile)hud.tell('Progress is saved for this visit only')
    }
  }
  function watch(id){
    const state={...g}
    const {age,callAge,sweep,angle}=story
    if(!story.watch(id))return
    prior={state,perch,waypoint,route,landing,tilt,motion:{age,callAge,sweep,angle}}
    cancelFlight()
    const c=story.cinematic
    position(sites[c.site],sites.mullai,['nest','safe','sapling','steps','palace','ridge'].includes(c.site))
    host.resume()
  }
  function finishScene(skipped=true){
    const id=story.cinematic?.id
    if(skipped || story.replay)story.skip()
    else story.cinematic=null
    if(prior){
      Object.assign(g,prior.state)
      Object.assign(story,prior.motion)
      perch=prior.perch
      waypoint=prior.waypoint
      route=prior.route
      landing=prior.landing
      tilt=prior.tilt
      prior=null
    }else if(id==='ending'){
      hud.tell('After the rain  ·  Keep exploring, or return to Free Flight in the pause menu',7)
    }
    host.resetInput()
    host.center()
  }

  function goal(){ return waypoint ? sites[waypoint] : sites[story.goal?.site] }
  function near(){return !waypoint && story.goal && inReach(g,goal(),story.goal)}
  // The older basket memory belongs to a regular Free Flight visit.
  // Keep Continue story available when the player leaves at the window.
  function nearMemory(){ return !mark && !story.memory && !route && !waypoint && distance(g,sites.basket)<2.8 && !near() }
  function point(site){
    host.closeMap()
    if(places?.inside)return hud.tell('Fly out through the water gate to start a glide')
    waypoint=site
    if(site===story.goal?.site)waypoint=null
    route=null
    fly()
  }
  function lift() {
    if(perch){
      g.y+=.19
      for(let i=0;i<15 && world.blocked(g.x,g.y,g.z);i++)g.y+=.09
      perch=null
    }
  }
  function fly() {
    if(landing)return
    if(route){
      route=null
      waypoint=null
      return
    }
    if(!goal())return
    lift()
    host.center()
    route=guidedFlight(g,goal(),world,waypoint?'visit':story.goal.action,waypoint||story.goal.site)
  }
  function settle(p,site) {
    host.resetInput()
    route=null
    waypoint=null
    landing={move:glidePath(g,p,world,true),p,site}
    perch=null
  }
  function land() {
    if(near() && story.goal.action==='land')return settle(goal(),story.goal.site)
    if(perch){lift();return}
    if(story.step<0){
      const p=nearby() ?? perchBelow(g,world,world.water)
      if(!p || g.y-p.y>.55 || world.blocked(p.x,p.y+.05,p.z,.035))return hud.tell('Come within half a metre of the perch')
      if(Math.hypot(g.speed,g.climb)>2.2)return hud.tell('Brake before landing')
      host.resetInput()
      route=waypoint=null
      g.fold=g.stroke=g.braking=0
      g.creep=g.soaring=g.flare=false
      touchdown.subVectors(g,p)
      settling=.18
      perchedAt(p)
      rest(g,g)
      return
    }
    const perches=spots.map(key=>sites[key])
    if(story.step<24)perches.push(sites.nest)
    else perches.push(sites.sapling)
    let target=perches.concat(bow).find(p=>distance(p,g)<2.5)
    if(!target)target=perchBelow(g,world,world.water)
    if(!target)return hud.tell('Fly lower over a branch, roof or dry ground')
    settle(target)
  }
  function act(type) {
    if(story.act(type,g,sites)){
      if(route)rest(g,g)
      route=waypoint=null
      hud.tell('')
      if(story.cinematic)host.resetInput()
    }
  }
  function action(key) {
    if(!g || f.paused)return
    if(story.cinematic){
      if(key==='skip'||key==='main')finishScene()
      return
    }
    if(landing)return
    if(key==='main'){
      if(nearMemory())return story.remember()
      if(!route && near() && ['land','call'].includes(story.goal.action))key=story.goal.action
      else if(goal())key='glide'
      else if(story.mode==='free')key='story'
      else key='call'
    }
    if(key==='story')return choose('story')
    if(key==='glide')fly()
    if(key==='land')land()
    if(key==='call' && story.callAge>=.65){
      if(!places?.inside && !story.goal && !waypoint)discovery.call()
      act('call')
    }
  }
  function move(dt,controls){
    const input=controls.turn||controls.lift||controls.thrust||story.step<0 && (controls.boost || !perch && controls.fold)
    const cut=story.cinematic
    if(cut && cut.t>=cut.duration)finishScene(false)
    if(story.cinematic){
      g.ticks+=dt*60
      return
    }
    if(input && !landing) {
      if(route)route=waypoint=null
      lift()
    }
    if(landing) {
      g.ticks+=dt*60
      if(landing.move(g,dt)){
        perchedAt(landing.p)
        const site=landing.site
        landing=null
        if(site && story.goal?.site===site)act('land')
      }
      return
    }
    if(perch){
      g.ticks+=dt*60
      if(story.step<0)g.reserve=Math.min(1,g.reserve+dt*.8)
      return
    }
    if(route){
      g.ticks+=dt*60
      if(route(g,dt)){
        if(!mark && waypoint==='basket' && !story.memory)story.remember()
        route=waypoint=null
      }
    }else{
      if(story.step<0)g.frame(dt,{...controls,manual:true})
      else {
        g.frame(dt,controls)
        drift(g,world,sites,storm(story.step),dt,time)
      }
    }
    if(!waypoint && !story.cinematic && ((!route && story.goal?.action==='fly')||story.goal?.action==='circle')){
      act(story.goal.action)
    }
  }
  function update(game,dt,controls,aerial,editing,paused) {
    g=game
    time+=dt
    if(dt){
      story.tick(dt)
      if(!f.walking)move(dt,controls)
      if(!route&&!landing&&!story.cinematic&&!perch&&story.step<0&&places?.cross(g)){
        waypoint=null
        hud.tell(places.inside?'Under the palace  ·  Follow the river back to daylight':'The water gate')
      }
    }
    const step=story.step
    let incline=0
    if(route && !waypoint && story.goal?.action==='circle' && near())incline=.46
    else if(!perch && near() && story.goal.action==='land'){
      const p=goal()
      incline=Math.max(0,Math.min(.6,Math.atan2(g.y-p.y,Math.hypot(g.x-p.x,g.z-p.z)+.1)-.12))
    }else if(perch===sites.twig||perch===sites.grass)incline=.16
    tilt+=(incline-tilt)*(1-Math.exp(-dt*7))
    Object.assign(f,{game:g,dt,time,step,aerial,editing,paused,mode:story.mode,age:story.age,cinematic:story.cinematic,
      waypoint,landing:!!landing,callAge:story.callAge,carry:carry(step),perched:!!perch,gliding:!!route,storm:storm(step),tilt,
      sun:step<0?sun():'day',phase:sky?.phase??story.phase,mist:story.mist})
    f.interior=!!places?.inside
    f.portrait=null
    const space=places?.room??ctx.scene
    if(ctx.bird.player.parent!==space)space.add(ctx.bird.player)
    places?.update(f)
    if(f.interior){
      f.footing=false
      return f
    }
    flood.update(f)
    boat.update(f)
    boat.bow.getWorldPosition(bow)
    if(step>=0 && perch===bow)rest(g,bow)
    const surface=world.water(g.x,g.z)
    if(!perch&&!landing&&surface>0)g.y=Math.max(g.y,surface+.095)
    people.update(f)
    if(!f.walking&&people.actors.Mullai.visible)f.portrait=people.actors.Mullai.position
    home.update(f)
    landmarks.update(f)
    routes.update(f)
    wildlife.update(f)
    elephants.update(f)
    outcrop.update(f)
    if(!f.walking)discovery.update(f,dt)
    if(story.step<0 && perch){
      // Match the grasp phase of the authored animation. Keep the
      // displacement local to the moving support throughout touchdown.
      settling=Math.max(0,settling-dt)
      const t=(settling/.18)**2
      rest(g,perch)
      g.x+=t*touchdown.x
      g.y+=t*touchdown.y
      g.z+=t*touchdown.z
    }
    f.footing=story.step<0 && !perch && nearby()
    return f
  }
  function camera(view) {
    f.view=view
    cinema.update(f)
    view.updateMatrixWorld()
    f.rain=f.interior?0:weather.update(f)
    audio.update(f)
    if(!f.walking)hud.update(f,{goal:goal(),waypoint,near:near(),gliding:!!route,landing:!!landing,memory:nearMemory()})
  }
  return {story,world,sites,places,action,checkpoint,update,camera,menu:hud.menu,finishScene}
}
