import {makeOutcrop} from '../outcrop.mjs'
import {navigation, bankAroundRoof} from './navigation.mjs'
import {makeChallenges} from './challenges.mjs'
import {makeWeave} from './weave.mjs'
import {makeDiscovery} from './discovery.mjs'
import {makeReading} from './reading.mjs'
import {dialogueFor} from './dialogue.mjs'
import {makeCaptions} from './captions.mjs'
import {Vector3} from '../vendor/three.js'
import {makeSites} from './sites.mjs'
import {Journey, beats, carry, storm, inReach} from './journey.mjs'
import {aim, distance, drift, glidePath, perchBelow, rest} from './flight.mjs'
import {makePeople} from './people.mjs'
import {makeBoat} from './boat.mjs'
import {makeHome} from './home.mjs'
import {makeLandmarks} from './landmarks.mjs'
import {makeRoutes} from './routes.mjs'
import {makeWeather} from './weather.mjs'
import {makeFlood} from './flood.mjs'
import {makeAudio} from './audio.mjs'
import {makeWildlife} from './wildlife.mjs'
import {makeCinema} from './cinema.mjs'
import {makeHud} from './hud.mjs'

const flightLines={
  3:'Something heavy is knocking against the gate.',
  4:'The grass beside the stream bends without breaking.',
  6:'Kayal wears one in her hair and puts the other in her father’s hat.',
  7:'Stay below the gusts until the far bank.',
  9:'Dev taught Pip to peck the moss from the flood mark.',
  12:'Kayal and Ilango’s father always tips his hat. Today he hasn’t looked up.',
  15:'Tara promised Ravi one more crossing after the rescue.',
  17:'Balu and Asha are aboard. Stay ahead of the bow.',
  20:'Only the garden still has room for water.',
}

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

export function makeAdventure(ctx, options, host) {
  const {gardens} = ctx
  const sites=ctx.sites=makeSites(gardens.height)
  const flood=makeFlood(ctx), boat=makeBoat(ctx), people=makePeople(ctx)
  const home=makeHome(ctx), landmarks=makeLandmarks(ctx), routes=makeRoutes(ctx)
  const wildlife=makeWildlife(ctx), cinema=makeCinema(ctx), weather=makeWeather(ctx), audio=makeAudio(ctx)
  const world=flightWorld(gardens,flood,landmarks)
  let storage
  if(!options.has('take'))try {storage=window.localStorage} catch {}
  const story=new Journey(storage)
  if(options.has('start')||options.get('mode')==='free')story.mode='free'
  else if(options.get('mode')==='story' && story.mode!=='story')story.select(story.checkpoint===beats.length?'after':'story')
  else if(options.get('mode')==='after' && story.finished)story.select('after')
  const outcrop=makeOutcrop(ctx)
  const blocked=world.blocked
  world.blocked=(x,y,z,r)=>blocked(x,y,z,r) || (story.step<0 && outcrop.blocked(x,y,z,r))
  const bow=new Vector3()
  const spots=['safe','steps','palace','ridge','ravi','field']
  const rides=[bow,outcrop.branch,...wildlife.backs,sites.nest,...spots.map(key=>sites[key])]
  const touchdown=new Vector3()
  let settling=0
  function nearby(){
    return rides.find(p=>p.y>0 && Math.hypot(p.x-g.x,p.z-g.z)<.34 && g.y>p.y-.09 && g.y<p.y+.5)
  }
  let g, time=0, perch=null, route=null, landing=null, waypoint=null, prior=null, tilt=0
  const f={sites,boat,actors:people.actors,water:flood.water}
  const hud=makeHud(ctx,story,{action,choose,watch,point})
  const challenges=makeChallenges(ctx,story)
  const weave=makeWeave(), discovery=makeDiscovery(ctx,story)
  const reading=makeReading(dialogueFor)
  const captions=makeCaptions(reading)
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
    g=game
    weave.cancel()
    story.resetSkim()
    f.rescueProgress=0
    f.jettyProgress=0
    f.question=null
    cancelFlight()
    if(story.mode==='free')return
    if(story.mode==='after')return position(sites.sapling,sites.nest,true)
    if(story.step===0)return position(sites.start,sites.twig)
    if(story.step===3 && !story.memory && !story.cinematic)story.remember()
    if(story.step===21 && story.bank){
      if(story.bank==='signal')return position(sites.nest,sites.berm,true)
      return position(sites.berm,story.bank==='loosen'?sites.nest:sites.gate)
    }
    const previous=beats[story.step-1]
    const p=sites[previous.site]
    const q=sites[story.goal.site]
    position(p,q===p?sites.mullai:q,previous.action==='land'||[3,12].includes(story.step))
  }
  function choose(mode) {
    if(mode==='assist'){
      story.assist=!story.assist
      story.save()
      if(route && !waypoint){
        route=null
        fly()
      }
      if(weave.active && story.assist && story.step!==24){
        weave.cancel()
        act('land')
      }
    }else if(mode==='sound'){
      story.muted=!story.muted
      audio.mute(story.muted)
      story.save()
    }else if(mode==='sun'){
      story.sun=({day:'dusk',dusk:'night',night:'dawn',dawn:'day'})[story.sun]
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
    const {id,offering}=story.cinematic||{}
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
    }else if(offering){
      weave.start(24,story.salvaged,story.assist)
    }else if(id==='crossing'){
      position(sites.nest,sites.safe,true)
    }else if(id==='channel'){
      g.heading=g.chase=aim(g,sites.jetty)
    }else if(id==='reply' && !story.memory){
      story.remember()
    }else if(id==='bank'){
      story.age=999
      story.callAge=999
    }
    host.resetInput()
    host.center()
  }

  function goal(){ return waypoint ? sites[waypoint] : sites[story.goal?.site] }
  function near(){return !waypoint && story.goal && inReach(g,goal(),story.goal)}
  function nearMemory(){ return !story.memory && !route && !waypoint && distance(g,sites.basket)<2.8 && !near() }
  function point(site){
    host.closeMap()
    if(weave.active || landing)return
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
    route=navigation(g,sites,world,story.goal,story.assist,waypoint)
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
    if(story.step<24 || story.outcome.salvaged)perches.push(sites.nest)
    if(story.step>=24)perches.push(sites.sapling)
    let target=perches.concat(bow).find(p=>distance(p,g)<2.5)
    if(!target)target=perchBelow(g,world,world.water)
    if(!target)return hud.tell('Fly lower over a branch, roof or dry ground')
    settle(target)
  }
  function act(type,dt) {
    if(story.act(type,g,sites,dt)){
      if(route || story.cinematic)rest(g,g)
      route=waypoint=null
      hud.tell('')
      if(story.cinematic)host.resetInput()
    }
  }
  function action(key) {
    if(!g || f.paused)return
    if(story.cinematic){
      if(key==='skip')finishScene()
      else if(key==='call' || key==='silent')story.answerFather(key==='silent')
      return
    }
    if(landing || weave.active)return
    if(key==='call' && story.step===18 && !route && !waypoint && story.answerFromWater()){
      hud.tell('Kayal answers from the landing')
      return
    }
    if(key==='open'){
      if(story.step!==21 || story.bank!=='decide' || !near() || route)return
      key='call'
    }else if(story.step===21 && story.bank==='decide' && near() && (key==='main' || key==='call')){
      return hud.tell('Choose a signal with 1 or 2, or tap either choice')
    }
    if(key==='salvage' && !route && !waypoint && story.relayWarning()){
      host.resetInput()
      return
    }
    if(key==='salvage' && !route && !waypoint && story.takeHighRoad()){
      fly()
      return
    }
    if(key==='salvage'){
      if(!route && near() && story.saveBinding()){
        story.callAge=0
        host.center()
      }
      return
    }
    if(key==='main'){
      if(nearMemory())return story.remember()
      if(!route && near() && ['land','call'].includes(story.goal.action))key=story.goal.action
      else if(goal())return fly()
      else if(story.mode==='free')key='story'
      else key='call'
    }
    if(key==='story')choose(story.finished && story.checkpoint===beats.length?'after':'story')
    if(key==='glide')fly()
    if(key==='land')land()
    if(key==='call' && story.step===19 && near() && (f.question??0)<.62)return
    if(key==='call' && story.callAge>=.65){
      if(!story.goal && !landing && !waypoint)discovery.call()
      act('call')
    }
  }
  function move(dt,controls){
    const input=controls.turn||controls.lift||controls.thrust||story.step<0 && (controls.boost || !perch && controls.fold)
    const cut=story.cinematic
    if(cut && cut.t>=cut.duration)finishScene(false)
    if(weave.active)return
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
        if(site && story.goal?.site===site){
          if(story.step===24)story.receiveBinding()
          else if(!story.assist && (story.step===1 || story.step===5 || story.bank==='loosen'))
            weave.start(story.bank==='loosen'?21:story.step,story.salvaged,story.assist)
          else act('land')
        }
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
        if(!waypoint && !story.assist && story.goal){
          if(story.goal.action==='circle')hud.tell(matchMedia('(pointer:coarse)').matches
            ? 'Hold and drag left to follow the ring' : 'Hold W and A to follow the ring')
          if(story.goal.site==='lake')hud.tell(matchMedia('(pointer:coarse)').matches
            ? 'Hold to skim across the lake' : 'Hold W to skim across the lake')
        }
        if(waypoint==='basket' && !story.memory)story.remember()
        route=waypoint=null
      }
    }else{
      if(story.goal?.action==='circle')controls=bankAroundRoof(g,goal(),controls)
      if(story.step<0)g.frame(dt,{...controls,manual:true})
      else {
        g.frame(dt,controls)
        drift(g,world,sites,storm(story.step),dt,time)
      }
    }
    const beat=story.goal
    if(!waypoint && !story.cinematic && beat && (!route || story.assist) &&
      (beat.action==='circle' || (beat.action==='fly' && (!route || beat.site==='lake')))){
      act(beat.action,dt)
    }
  }
  function update(game,dt,controls,aerial,editing,paused) {
    g=game
    time+=dt
    const weaving=weave.active
    if(weaving && weave.update(dt,controls,paused || !!story.cinematic,story.assist)){
      host.resetInput()
      if(story.step===24)story.leafUnder=weave.leafUnder
      act('land')
    }
    if(dt){
      story.leadHome(g,sites.ferry,controls,dt)
      if(!story.assist)story.scout(g,sites.landing,controls,dt)
      const motion=reading.update(story.cinematic,story.outcome,dt)
      if(motion)story.tick(motion)
      if(!weaving || story.cinematic)move(dt,controls)
    }
    const step=story.step
    reading.update(story.cinematic,story.outcome,0)
    f.dialogue=reading.line
    if(!story.replay){
      const listening=step===19 && !route && near() && !story.cinematic
      f.question=listening ? (f.question??0)+dt : null
    }
    let incline=0
    if(route && !waypoint && story.goal?.action==='circle' && near())incline=.46
    else if(!perch && near() && story.goal.action==='land'){
      const p=goal()
      incline=Math.max(0,Math.min(.6,Math.atan2(g.y-p.y,Math.hypot(g.x-p.x,g.z-p.z)+.1)-.12))
    }else if(perch===sites.twig||perch===sites.grass)incline=.16
    tilt+=(incline-tilt)*(1-Math.exp(-dt*7))
    Object.assign(f,{game:g,dt,time,step,relay:story.outcome.relay,lotus:story.outcome.lotus,leafUnder:story.outcome.leafUnder,salvaged:story.outcome.salvaged,bank:story.bank,waypoint,activity:weave.active,landing:!!landing,gliding:!!route,aerial,editing,paused,mode:story.mode,age:story.age,cinematic:story.cinematic,
      callAge:story.callAge,carry:carry(step),perched:!!perch,storm:storm(step),tilt,sun:story.mode==='free'?story.sun:'day'})
    // Tara follows each new section of the signal without rowing backwards
    // when Pip loses the ring. Scene replays leave the live trip untouched.
    if(!story.replay){
      const previous=f.rescueProgress || 0
      f.jettyProgress=step===17 && !story.cinematic
        ? Math.max(f.jettyProgress||0,Math.min(1,(12-distance(g,sites.jetty))/8.5)) : 0
      f.rescueProgress=step===18 ? Math.max(previous,1-distance(g,sites.cloth)/55) :
        story.goal?.action==='circle'?Math.max(previous,story.lap):0
      f.ferrySpeed=dt?Math.min(1,Math.max(0,f.rescueProgress-previous)*6/dt):0
    }
    flood.update(f)
    boat.update(f)
    boat.bow.getWorldPosition(bow)
    if(perch===bow)rest(g,bow)
    const surface=world.water(g.x,g.z)
    if(!perch&&!landing&&surface>0)g.y=Math.max(g.y,surface+.095)
    people.update(f)
    home.update(f)
    landmarks.update(f)
    routes.update(f)
    wildlife.update(f)
    outcrop.update(f)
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
    challenges(f,dt)
    if(f.question!=null && !story.replay)
      f.challengeHint=f.question<.62?'Kayal whistles twice…':'Two notes. A space for yours.'
    if(!waypoint && !f.challengeHint && !f.cinematic)f.challengeHint=step===22 && !story.salvaged
      ? 'The grass is cinched tight. Only the twig will come free.' : flightLines[step] || ''
    if(step===24 && !waypoint && !f.cinematic)f.challengeHint=f.salvaged?'The children have brought something for the sapling.':'Mullai is waiting with her basket.'
    if(step===18 && !route && !waypoint && !f.cinematic)f.challengeHint='Recognize the whistle? Call back to find their landing.'
    if(f.lotus && !waypoint && !f.cinematic){
      if(step===8)f.challengeHint='Two lotuses. One for each bank.'
      if(step===12)f.challengeHint='Kayal’s father, Ravi. Tuck the first flower into his hat.'
      if(step===13)f.challengeHint='One flower left for Kayal.'
      if(step===15 && f.relay)f.challengeHint='Both flowers for Kayal, then. She can keep one for him.'
    }
    discovery.update(f,dt)
    captions(f.dialogue,reading.auto)
    return f
  }
  function camera(view) {
    f.view=view
    f.deciding=story.bank==='decide' && !route && !landing && !waypoint && !f.aerial && !f.editing && near()
    cinema.update(f)
    view.updateMatrixWorld()
    f.rain=weather.update(f)
    if(options.has('take'))f.recordTime=time
    audio.update(f)
    hud.update(f,{goal:goal(),waypoint,near:near(),gliding:!!route,landing:!!landing,memory:nearMemory()})
  }
  return {story,world,sites,action,checkpoint,update,camera,menu:hud.menu,finishScene,reading,watch,people,audio}
}
