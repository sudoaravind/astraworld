import * as T from './vendor/three.js'
import { Game, floor, ceiling } from './loop.mjs'
import { renderScale } from './resolution.mjs'
import { makeGouache } from './gouache.mjs'
import { wingTrails } from './wing-trails.mjs'
import { brushSheet } from './brushwork.mjs'
import { makeWater, makePollen } from './water.js'
import { makeBird } from './bird.js'
import { crossingStart } from './gardens/crossings.mjs'
import { pavilionStart } from './gardens/pavilion.mjs'
import { cloisterStart } from './gardens/precinct.mjs'
import { loadGardenAssets, makeGardens } from './gardens/world.js'
import { west, north, lotusCourt, court, palaceHall } from './gardens/plan.mjs'
import { readPalette, savePalette, swatches, zones } from './pigments.js'
import { makeAdventure } from './story/play-free.mjs'
import { loadMullaiPaint } from './story/mullai-mesh.mjs'

const $ = id => document.getElementById(id)
const canvas = document.querySelector('canvas')
const menu = $('menu')
const hud = $('hud')
const keys = new Set()
const stick = $('stick')
let gardens, game, journey, overview = false
const options = new URLSearchParams(location.search)
const startSite = options.get('start')
const approach = crossingStart(startSite)
const jade = options.get('water') === 'jade'
const fullQuality = options.get('quality') !== 'balanced'
const waterFloor = jade ? .052 : floor
let walk
let templeIntro = 0
function spawn() {
  const initial = new Game(journey?.world ?? gardens,waterFloor)
  if(journey && journey.story.mode!=='free')return initial
  const shortcuts={
    sluice:[-14.7,1.06,56.23,0],
    gallery:[-3.04,3.79,88.13,.29],
    window:[51.82,5.38,45.32,Math.PI],
    quay:[34,4.8,53.1,1.07],
    valley:[118,13,-23.5,1.185],
    thermal:[169.5,10,-17.7,1.22],
    split:[159,1.45,-15,Math.PI/2],
    branch:[155,4.72,-14.24,Math.PI/2],
    ducks:[172.05,.47,-19.15,0],
    ferry:[8.84,1.67,-50.74,Math.PI],
    falls:[155,4,90,-.84],
    monsoon:[169.5,29,-17.7,1.22],
  }
  if(Object.hasOwn(shortcuts,startSite)){
    const [x,y,z,heading]=shortcuts[startSite]
    return Object.assign(initial,{x,y,z,heading,chase:heading})
  }
  if (startSite === 'cloister') return Object.assign(initial,cloisterStart,{chase:cloisterStart.heading})
  if (startSite === 'pavilion') return Object.assign(initial,pavilionStart,{chase:pavilionStart.heading})
  // Plan coordinates, altitude over water, heading and initial camera tilt.
  const planting = {
    banyan: [300, 618, 6.3, -.8, -.45],
    lake: [1367, 129, 1.16, -.87, -.015],
    rice: [314, 856, 4.35, .98, .06],
    meadow: [957, 577, 1.44, -.22, .12],
    jasmine: [590, 491, 4.4, -.58, 0],
    pond: [875, 588, 2.7, -1.3, .09],
  }
  if (Object.hasOwn(planting,startSite)) {
    const [u,v,y,heading,tilt] = planting[startSite]
    orbit.pitch = tilt
    return Object.assign(initial,{x:west(u),z:north(v),y,heading,chase:heading})
  }
  if (startSite === 'palace') {
    // Level flight passes beneath the garland and clears the raised aisle.
    initial.x = palaceHall.x
    initial.z = north(338)
    initial.y = palaceHall.y + 1.94
    return initial
  }
  if (approach) return Object.assign(initial, approach, {
    chase:approach.heading, y:jade ? waterFloor : approach.y,
  })
  if (startSite === 'market') {
    // Hover out on the river, lined up with the first gap in the cloth roofs.
    initial.x = west(858)
    initial.z = north(994)
    initial.y = 2.76
    initial.chase = initial.heading = 0
    return initial
  }
  if (startSite === 'village') {
    // Look over the painted veranda towards the temple, clear of the ridge.
    initial.x = west(611)
    initial.z = north(877)
    initial.y = 6.85
    initial.chase = initial.heading = Math.atan2(45,43)
    return initial
  }
  if (startSite === 'temple') {
    // Hover above the lotuses on the south side of the tank.
    initial.x = lotusCourt.x + 15.25
    initial.z = lotusCourt.z - 71.05
    initial.y = court + .25
    initial.chase = initial.heading = Math.atan2(15.85,78.63)
    templeIntro = 1
    return initial
  }
  initial.x = west(203)
  initial.z = north(571)
  initial.y = 14.7
  initial.chase = initial.heading = 1.22
  return initial
}
let touch = null
let mouse = null
const orbit = { yaw: 0, pitch: 0, manual: false }
let previous, hintTimer
let cruising=false, flap=false
const fingers=new Map()
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
function motionSetting(id,defaultOn){
  const button=$(id), label=button.textContent, key='pip-'+id
  let preference
  try { preference=JSON.parse(localStorage.getItem(key)) } catch {}
  const enabled=()=>preference ?? (defaultOn !== reducedMotion.matches)
  function show(){
    button.setAttribute('aria-pressed',String(enabled()))
    button.textContent=label+(enabled() ? ' · On' : ' · Off')
  }
  button.onclick=()=>{
    preference=!enabled()
    try { localStorage.setItem(key,JSON.stringify(preference)) } catch {}
    show()
  }
  reducedMotion.addEventListener('change',show)
  show()
  return enabled
}
const steady=motionSetting('steady',false)
const trailsEnabled=motionSetting('trails',true)
for(const button of $('wings').children){
  button.onpointerdown=e=>{
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,button)
    button.classList.add('pressed')
    if(button.dataset.code==='KeyB')flap=true
    hideHints()
  }
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
    fingers.delete(e.pointerId)
    button.classList.remove('pressed')
  }
}

function centerCamera() {
  orbit.yaw = orbit.pitch = 0
  orbit.manual = false
}

function stopDrag() {
  const drag = mouse || touch
  if (!drag) return
  mouse = touch = null
  if (canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id)
  stick.hidden = true
  stick.firstElementChild.style.transform = ''
}

function resetInput() {
  previous = undefined
  keys.clear()
  flap=cruising=false
  for(const button of fingers.values())button.classList.remove('pressed')
  fingers.clear()
  stopDrag()
}
function hideHints() {
  if (!hintTimer) hintTimer = setTimeout(() => hud.classList.add('flying'), 1800)
}
function setOverview(active) {
  overview = active
  resetInput()
  hud.classList.toggle('overview', active)
  $('map').setAttribute('aria-pressed', String(active))
}
$('backToFlight').onclick = $('map').onclick = () => {
  setOverview(!overview)
  canvas.focus({ preventScroll: true })
}
function reset() {
  setOverview(false)
  centerCamera()
  game = spawn()
  journey.checkpoint(game)
  clearTimeout(hintTimer)
  hintTimer = null
  hud.classList.remove('flying')
  hud.hidden = false
}
function show(which) {
  setOverview(false)
  if (which==='paused' || which==='atmosphere') journey.menu()
  if (which==='paused') $('steady').hidden=journey.story.step>=0
  for (const s of menu.querySelectorAll('section')) s.hidden = s.id !== which
  if (!menu.open) menu.showModal()
}
function resume() {
  if (menu.open) menu.close()
  resetInput()
  canvas.focus({ preventScroll: true })
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch { $('expand').hidden = true }
}
$('expand').hidden = !document.fullscreenEnabled
$('expand').onclick = fullscreen
$('help').onclick = () => show('guide')
$('pause').onclick = () => show('paused')
$('colors').onclick = () => show('plumage')
$('sky').onclick = () => show('atmosphere')
$('close').onclick = resume
$('reset').onclick = () => { reset(); resume() }
menu.querySelector('.resume').onclick = resume
menu.querySelectorAll('[data-section]').forEach(b => b.onclick = () => show(b.dataset.section))
menu.oncancel = event => { event.preventDefault(); resume() }
menu.onclick = e => {
  if (e.target !== menu) return
  const rect = menu.getBoundingClientRect()
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) resume()
}

function palette(bird) {
  const fields = []
  function set(values) {
    bird.paint(values)
    fields.forEach((input, i) => {
      input.value = values[i]
      input.parentElement.querySelector('i').style.background = values[i]
      input.parentElement.querySelector('code').textContent = values[i].toUpperCase()
    })
    for (const button of $('choices').children) {
      const preset = swatches[button.textContent]
      button.setAttribute('aria-pressed', preset.every((color, i) => color === values[i]))
    }
    savePalette(values)
  }
  for (const [name, values] of Object.entries(swatches)) {
    const b = document.createElement('button')
    const bar = document.createElement('i')
    bar.style.background = 'linear-gradient(110deg,' + values.map((c,i) => c+' '+i*20+'% '+(i+1)*20+'%').join(',') + ')'
    b.append(bar, name)
    b.onclick = () => set(values)
    $('choices').append(b)
  }
  const labels = ['Crown', 'Back & chest', 'Throat', 'Belly', 'Wings & tail']
  for (let i = 0; i < zones.length; i++) {
    const row = document.createElement('label')
    const input = document.createElement('input')
    input.type = 'color'
    input.setAttribute('aria-label', labels[i])
    input.oninput = () => set(fields.map(f => f.value))
    fields.push(input)
    row.append(document.createElement('i'), labels[i], document.createElement('code'), input)
    $('paints').append(row)
  }
  set(readPalette())
}

const flightKeys = ['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft',
  'Space','ShiftLeft','ShiftRight','KeyB','KeyE','KeyQ','ControlLeft','ControlRight']
window.addEventListener('keydown', e => {
  if (e.metaKey || e.altKey || menu.open || $('load').hidden === false) return
  if (e.ctrlKey && e.code.startsWith('Key')) return
  if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return
  if (walk) {
    if (flightKeys.includes(e.code)) {
      e.preventDefault()
      keys.add(e.code)
    }
    if (!e.repeat) {
      if (e.code === 'KeyH') hud.hidden = !hud.hidden
      if (e.code === 'KeyF') fullscreen()
      walk.key(e.code)
    }
    return
  }
  if(journey.story.cinematic) {
    if (!e.repeat && ['KeyK','Escape','Enter','Space'].includes(e.code)) {
      e.preventDefault()
      journey.finishScene()
    }
    return
  }
  if (!overview && ['KeyG','KeyX','KeyL','Enter'].includes(e.code)) {
    e.preventDefault()
    if (!e.repeat) {
      hideHints()
      journey.action(({KeyG:'glide',KeyX:'call',KeyL:'land',Enter:'main'})[e.code])
    }
    return
  }
  if(!overview && journey.story.step<0){
    if(e.repeat && !keys.has(e.code) && (flightKeys.includes(e.code) || e.code==='KeyV')){
      e.preventDefault()
      return
    }
    if(e.code==='KeyB' && !e.repeat)flap=true
    if(e.code==='KeyV' || e.code==='KeyZ'){
      e.preventDefault()
      if(e.code==='KeyV')keys.add(e.code)
      else if(!e.repeat)cruising=!cruising
      hideHints()
      return
    }
  }
  if (flightKeys.includes(e.code)) {
    e.preventDefault()
    if (overview) return
    keys.add(e.code)
    hideHints()
    return
  }
  if (e.repeat) return
  switch (e.code) {
    case 'KeyM': setOverview(!overview); break
    case 'Escape': e.preventDefault(); overview ? setOverview(false) : show('paused'); break
    case 'KeyP': show('paused'); break
    case 'KeyR': reset(); break
    case 'KeyF': fullscreen(); break
    case 'KeyH': hud.hidden = !hud.hidden; break
    case 'Slash': show('guide'); break
    case 'KeyC': show('plumage'); break
    case 'KeyT': if (journey.story.mode==='free') show('atmosphere'); break
  }
})
window.addEventListener('keyup', e => keys.delete(e.code))
window.addEventListener('blur', resetInput)
document.addEventListener('visibilitychange', resetInput)
canvas.onpointerdown = e => {
  if (mouse || touch || e.button !== 0 || journey?.story.cinematic) return
  if (overview) { setOverview(false); return }
  canvas.setPointerCapture(e.pointerId)
  const start = { id: e.pointerId, x: e.clientX, y: e.clientY }
  if (e.pointerType === 'mouse') {
    mouse = start
    return
  }
  touch = { ...start, turn: 0, lift: 0 }
  stick.style.left = e.clientX + 'px'
  stick.style.top = e.clientY + 'px'
  stick.hidden = false
  hideHints()
}
canvas.onpointermove = e => {
  if (mouse?.id === e.pointerId) {
    orbit.manual = true
    orbit.yaw += (e.clientX - mouse.x) * .006
    orbit.pitch += (e.clientY - mouse.y) * .005
    mouse.x = e.clientX
    mouse.y = e.clientY
    hideHints()
    return
  }
  if (touch?.id !== e.pointerId) return
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y
  const reach = Math.max(1, Math.hypot(dx,dy)/52)
  stick.firstElementChild.style.transform = 'translate('+dx/reach+'px,'+dy/reach+'px)'
  const axis = x => Math.sign(x) * Math.min(1, Math.max(0, (Math.abs(x)-6)/58))
  touch.turn = axis(dx)
  touch.lift = -axis(dy)
}
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
  if (mouse?.id === e.pointerId || touch?.id === e.pointerId) stopDrag()
}
canvas.ondblclick = centerCamera
const held = (...codes) => Number(codes.some(code => keys.has(code)) ||
  [...fingers.values()].some(button=>codes.includes(button.dataset.code)))
function controls() {
  const manual=!walk && journey.story.step<0
  const reverse=held('KeyS','ArrowDown')
  if(reverse)cruising=false
  const forward=Number(!!touch || held('KeyW','ArrowUp') || manual && cruising)
  return {
    thrust: manual && reverse ? -1 : forward-reverse,
    creep: manual && !!(forward && reverse),
    turn: held('KeyD','ArrowRight') - held('KeyA','ArrowLeft') + (touch?.turn || 0),
    lift: held('Space','KeyE') - held('ShiftLeft','ShiftRight','KeyQ','ControlLeft','ControlRight') + (touch?.lift || 0),
    boost: !!held('KeyB') || manual && flap,
    fold: manual && !!held('KeyV'),
  }
}

const compass = ['N','NE','E','SE','S','SW','W','NW']
for (let i=-12;i<=84;i++) {
  const tick = document.createElement('i')
  tick.style.left = i * 14 + 'px'
  if (i%9 === 0) {
    tick.className = 'long'
    const label = document.createElement('b')
    label.style.left = tick.style.left
    label.textContent = compass[(i/9+8)%8]
    $('dial').append(label)
  }
  $('dial').append(tick)
}
function telemetry(flight) {
  const free=flight.step<0 && !flight.walking
  hud.classList.toggle('free',free)
  if(free){
    const {speed,climb,air,reserve,fold}=game
    const ready=flight.footing && Math.hypot(speed,climb)<=2.2
    $('land').classList.toggle('ready',!!ready)
    $('energy').hidden=reserve>=1
    $('energy').value=reserve
    const status=flight.gliding || flight.perched ? '' :
      flight.footing ? (ready ? 'Perch now' : 'Brake to perch') :
      fold>.5 ? 'Wings tucked' : game.flare ? 'Flare' : game.creep ? 'Slow flight' :
      air?.spray>.12 && speed>1 ? 'Waterfall spray' :
      climb < -4 ? 'Dive' : game.y<.31 && speed>3 ? 'Skimming' :
      air?.thermal>.3 && speed>3 && climb>.2 ? 'Thermal  +'+climb.toFixed(1)+' m/s' :
      climb>3.5 ? 'Pull-up' : air?.wind>.15 ? 'Wind SW  '+Math.hypot(air.x,air.z).toFixed(1)+' m/s' :
      cruising ? 'Cruise' : game.soaring ? 'Glide' : ''
    if($('air').textContent!==status)$('air').textContent=status
  }

  const turns = game.heading/(2*Math.PI)
  $('dial').style.transform = 'translateX('+ (Math.floor(turns)-turns)*1008 +'px)'
  $('alt').textContent = game.y.toFixed(game.y < 1 ? 2 : 1)
  $('speed').textContent = Math.hypot(game.speed,game.climb).toFixed(1)
}

export async function start({ stage, asset }) {
  await stage('graphics')
  const painted = options.get('paint') !== 'off'
  const renderer = new T.WebGLRenderer({ canvas, antialias: !painted, powerPreference: 'high-performance' })
  const gl = renderer.getContext()
  // The scene is multisampled once, on the colour and depth pass or on the canvas.
  const samples = painted ? Math.min(4, renderer.capabilities.maxSamples) : gl.getParameter(gl.SAMPLES)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.09
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(52, 1, .018, 950)
  const survey = new T.PerspectiveCamera(12, 1, 100, 10000)
  const stroll = startSite === 'mullai'
  await stage('assets', stroll ? 'Loading the garden path' : null)
  const [water, bird, landscape, , walking] = await Promise.all([
    asset('the sky and water', makeWater(scene, jade)),
    asset('Pip', makeBird(scene)),
    loadGardenAssets(asset),
    asset('Mullai', loadMullaiPaint()),
    stroll ? asset('Mullai’s walk', import('./story/walk.mjs').then(module=>module.prepareWalk())) : null,
  ])
  gardens = await makeGardens(scene,renderer,fullQuality,samples > 1,landscape,stage)
  water.connect(gardens.river)
  const destination = {
    temple:'Lotus Court', market:'the river market', palace:'the palace',
    pavilion:'the pavilion', cloister:'the cloister', village:'the village',
  }
  const place = approach ? 'the bridge' : Object.hasOwn(destination,startSite) && destination[startSite]
  await stage('arrival', place ? 'Preparing ' + place : stroll ? 'Preparing the walk' : null)
  if (startSite === 'temple') await gardens.loadCourt()
  if (startSite === 'market') await gardens.loadMarket()
  if (['sluice','quay','gallery','palace'].includes(startSite)) await gardens.loadPalace()
  if (startSite === 'pavilion') await gardens.loadPavilion()
  const worldContext={renderer,scene,camera,gardens,bird,painted}
  journey = await makeAdventure(worldContext,options,{
    reset,resume,resetInput,center:centerCamera,closeMap:()=>setOverview(false),
  })
  game = spawn()
  journey.checkpoint(game)
  if (approach) await gardens.loadCrossings(game)
  if (startSite === 'cloister') await Promise.all([gardens.loadCourt(),gardens.loadPrecinct(game)])
  if (startSite === 'village') await gardens.loadVillage(game)
  const pollen = makePollen(scene)
  scene.add(new T.HemisphereLight(0xfff3db,0xc2e4ef,1.62))
  function light(color,power,x,y,z) {
    const l = new T.DirectionalLight(color,power)
    l.position.set(x,y,z)
    scene.add(l)
  }
  light(0xffd299,3.75,3,2,9)
  light(0xfff0d1,1.94,-3,6,-4)
  light(0xaad9ff,1.15,3,3,-4)

  if (walking) {
    bird.player.visible = false
    walk = walking({scene, camera, game, world:journey.world, orbit, canvas, hud, resetInput, centerCamera})
  }
  palette(bird)
  // The painted renderer already draws the trails with its own brush texture.
  const plainTrails = !painted && !walking && wingTrails(scene,bird.player,brushSheet())
  const draw = painted ? makeGouache(renderer,scene,samples,bird.player) : (view,f,world=scene)=>renderer.render(world,view)
  worldContext.draw=draw
  const maxSide = Math.min(renderer.capabilities.maxTextureSize,
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), ...gl.getParameter(gl.MAX_VIEWPORT_DIMS))
  let density
  function resize() {
    const w=Math.max(1,canvas.clientWidth), h=Math.max(1,canvas.clientHeight)
    density = window.devicePixelRatio || 1
    renderer.setDrawingBufferSize(w,h,renderScale(w,h,density,maxSide,fullQuality))
    camera.aspect = w/h
    camera.updateProjectionMatrix()
    survey.aspect = w/h
    const range = Math.max(1340, 2340/survey.aspect)
    survey.position.set(0,range*.84,-range*.54)
    survey.lookAt(0,0,0)
    survey.updateProjectionMatrix()
  }
  window.addEventListener('resize',resize)
  resize()
  const target = new T.Vector3(), right = new T.Vector3(), probe = new T.Vector3()
  let pullback=0, reach=0, skimView=0, approachView=0
  function drawFrame(now) {
    // Moving the window to a different display need not resize the CSS box.
    if ((window.devicePixelRatio || 1) !== density) resize()
    const editing = menu.open && !$('plumage').hidden
    const paused = menu.open || overview || document.hidden
    // The first animation timestamp can precede the synchronous opening frame.
    const dt = paused ? 0 : T.MathUtils.clamp((now-(previous ?? now))/1000,0,.1)
    previous = now
    const aerial = overview && !editing
    const input=controls()
    if (walk) {
      walk.update(dt,input)
      const flight = journey.update(game,dt,input,false,false,paused)
      flight.downstroke=0
      journey.camera(camera)
      water.update(camera,game,0)
      gardens.update(camera,game,false,game.ticks/60)
      pollen(game.ticks/60,renderer.getPixelRatio(),game.speed)
      telemetry(flight)
      draw(camera,flight)
      return
    }
    const flight = journey.update(game,dt,input,aerial,editing,paused)
    if(dt && (game.stroke>0 || game.reserve<=.05 || input.thrust<0 || input.fold))flap=false
    const downstroke = bird.update(game,dt,editing,flight)
    flight.downstroke=downstroke
    flight.trails=trailsEnabled()
    const p = bird.player.position
    // Hold the tower in frame until takeoff, then settle into normal chase.
    if (templeIntro && (templeIntro < 1 || game.speed || game.climb || game.yawSpeed)) {
      templeIntro = Math.max(0,templeIntro - dt*.62)
    }
    const intro = editing ? 0 : T.MathUtils.smoothstep(templeIntro,0,1)
    // Show the route back out when a beam or wall stops forward flight.
    const stopped=input.thrust>0 && game.speed===0 && !flight.perched && !editing
    pullback+=(Number(stopped)-pullback)*(1-Math.exp(-dt*(stopped?5:2)))
    const fast = Math.min(1, Math.abs(game.speed)/8)
    // At water level keep the sunbird and its reflection in the same shot.
    const manual=flight.step<0 && !editing && !flight.gliding
    const calm=manual && steady()
    const proximity=manual && flight.perched ? 0 : 1-T.MathUtils.smoothstep(p.y,.12,1.4)
    approachView=T.MathUtils.damp(approachView,Number(!!game.creep || flight.perched),5,dt)
    skimView=T.MathUtils.damp(skimView,proximity,7,dt)
    const skim=manual ? (calm ? 0 : skimView) : jade && !editing ? proximity : 0
    reach=T.MathUtils.damp(reach,Math.min(1,Math.max(0,game.speed)/12),5,dt)
    const distance = editing ? .199 * Math.max(1,.76/camera.aspect) :
      (manual ? (calm ? .42 : .314 + reach*.22 + skim*.135 + pullback*.21) :
        .237 + fast*.024 + intro*.065 + skim*(.163 + .16*fast) + (flight.perched?.108:0)+pullback*.65)*Math.max(1,.865/camera.aspect)
    const heading = editing ? game.heading - 2.08 : game.chase + orbit.yaw
    const dx = -Math.sin(heading), dz = Math.cos(heading)
    const pitch=calm ? 0 : manual ? Math.min(.39,game.pitch) : game.pitch
    const rise = .252 - .34*pitch - .112*skim
    camera.position.set(p.x-dx*distance,p.y+distance*rise,p.z-dz*distance)
    target.set(p.x+dx*.1,p.y+distance*(.109-.202*skim)+.1*pitch,p.z+dz*.1)
    if (editing) {
      const stacked = canvas.clientWidth <= 690
      const offset = stacked ? 0 : Math.min(.46, 204/canvas.clientWidth) * camera.aspect
      camera.position.y = p.y + distance*.22
      target.set(p.x - dz*distance*offset, p.y-(stacked ? .22 : 0)*distance, p.z + dx*distance*offset)
    }
    camera.position.y += intro*distance*.094
    target.y += intro*distance*.094
    const approachTilt=manual && !calm && !orbit.manual ? approachView*.37 : 0
    // Level out at the canopy in Free Flight. Keep the skyline above Pip
    // on high glides and let pitch and approachTilt frame the landing.
    const follow = flight.step<0
      ? .18*T.MathUtils.smoothstep(p.y,14,ceiling) - .04*T.MathUtils.smoothstep(p.y,3,13)
      : .55*T.MathUtils.smoothstep(p.y,1,38)
    const chaseTilt = (calm ? .04 : follow) - .315*intro + flight.tilt + approachTilt
    if (!editing) {
      // Limit the orbit before it flips over the bird or hits the water.
      // Keeping the full orbit radius avoids zooming into the bird at low altitude.
      const elevation = Math.atan(rise + intro*.094)
      const radius = distance / Math.cos(elevation)
      const clearance = p.y - journey.world.height(p.x,p.z) - .045
      const below = Math.asin(T.MathUtils.clamp(clearance / radius, 0, 1))
      const minTilt = Math.max(-1.12, -below - elevation)
      orbit.pitch = T.MathUtils.clamp(orbit.pitch, minTilt-chaseTilt, 1.38-elevation-chaseTilt)
    }
    const tilt = editing ? 0 : chaseTilt + orbit.pitch
    right.set(dz,0,-dx)
    camera.position.sub(p).applyAxisAngle(right,tilt).add(p)
    target.sub(p).applyAxisAngle(right,tilt).add(p)
    if((manual || pullback>.01) && !editing){
      const steps=Math.ceil(camera.position.distanceTo(p)/.08)
      for(let i=1;i<=steps;i++){
        probe.lerpVectors(p,camera.position,i/steps)
        const {x,y,z}=probe
        if(y<=journey.world.height(x,z)+.04 || journey.world.blocked(x,y,z,.045)){
          camera.position.lerp(p,1-Math.max(1,i-1)/steps)
          break
        }
      }
    }
    for(let i=0;i<6;i++){
      const {x,y,z}=camera.position
      if(y>journey.world.height(x,z)+.04 && !journey.world.blocked(x,y,z,.045))break
      camera.position.lerp(p,.22)
    }
    // A steep cascade can still stand between the shortened boom and Pip.
    const eye=camera.position
    eye.y=Math.max(eye.y,journey.world.height(eye.x,eye.z)+.04)
    camera.lookAt(target)
    if (!editing && !calm) camera.rotateZ(game.bank * (manual ? .035 : .085))
    const view = aerial ? survey : camera
    bird.player.visible = !aerial
    journey.camera(view)
    const room=flight.interior&&!aerial?journey.places.room:null
    if(!room){
      water.update(view,game,downstroke)
      gardens.update(view,p,aerial,game.ticks/60,jade || manual && p.y<1 ? bird.player : null)
    }
    if (aerial) {
      const marker = $('location')
      const above=flight.interior?journey.places.above(game):p
      const point = target.set(above.x,0,above.z).project(survey)
      marker.style.left = (point.x+1)*50+'%'
      marker.style.top = (1-point.y)*50+'%'
      marker.firstElementChild.style.transform = 'rotate('+game.heading+'rad)'
    }
    const motion = aerial || editing ? Infinity : Math.hypot(game.speed,game.climb,game.yawSpeed)
    pollen(game.ticks/60,renderer.getPixelRatio(),motion)
    telemetry(flight)
    if(plainTrails&&!room)plainTrails(flight)
    if(!aerial)journey.places?.renderGate(view,room,lens=>{
      const outside=journey.places.above(game)
      water.update(lens,outside,0)
      gardens.update(lens,outside,false,game.ticks/60)
    })
    draw(view,flight,room??scene)
  }
  function frame(now) {
    drawFrame(now)
    requestAnimationFrame(frame)
  }
  await stage('effects')
  if (painted) await draw.compile(camera)
  else await renderer.compileAsync(scene,camera)
  await stage('view')
  if (gl.isContextLost()) throw new Error('WebGL context lost')
  frame(performance.now())
}
