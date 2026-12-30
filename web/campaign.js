import * as T from './vendor/three.js'
import { Game, floor } from './loop.mjs'
import { makeFlightCamera } from './camera.mjs'
import { renderScale } from './resolution.mjs'
import { makeWater, makePollen } from './water.js'
import { makeBird } from './bird.js'
import { crossingStart } from './gardens/crossings.mjs'
import { pavilionStart } from './gardens/pavilion.mjs'
import { cloisterStart } from './gardens/precinct.mjs'
import { loadMullaiPaint } from './story/mullai-mesh.mjs'
import { makeGouache } from './gouache.mjs'
import { brushSheet } from './brushwork.mjs'
import { wingTrails } from './wing-trails.mjs'
import { loadGardenAssets, makeGardens } from './gardens/world.js'
import { west, north, lotusCourt, court, palaceHall } from './gardens/plan.mjs'
import { readPalette, savePalette, swatches, zones } from './pigments.js'
import { makeAdventure } from './story/play.mjs'

const $ = id => document.getElementById(id)
const canvas = document.querySelector('canvas')
const menu = $('menu')
const hud = $('hud')
const keys = new Set()
const stick = $('stick')
let gardens, game, journey, overview = false
const options = new URLSearchParams(location.search)
let note
const newStory=options.get('mode')==='story' && !options.has('take')
if(options.get('mode')==='flood')options.set('mode','story')

const startSite = newStory ? null : options.get('start')
const approach = crossingStart(startSite)
const jade = options.get('water') === 'jade'
const fullQuality = options.get('quality') !== 'balanced'
const waterFloor = jade ? .052 : floor
let templeIntro = 0
function spawn() {
  const initial = new Game(journey?.world ?? gardens,waterFloor)
  if(journey && journey.story.mode!=='free')return initial
  if (startSite === 'cloister') return Object.assign(initial,cloisterStart,{chase:cloisterStart.heading})
  if (startSite === 'pavilion') return Object.assign(initial,pavilionStart,{chase:pavilionStart.heading})
  // Plan coordinates, altitude over water, heading and initial camera tilt.
  const planting = {
    banyan: [300, 618, 6.3, -.8, -.45],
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
let flightCamera
let previous, hintTimer

function centerCamera() {
  orbit.yaw = orbit.pitch = 0
  orbit.manual = false
}

function stopDrag() {
  const drag = mouse || touch
  if (!drag) return
  mouse = touch = null
  if (canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id)
  if (drag.brake!=null && canvas.hasPointerCapture(drag.brake)) canvas.releasePointerCapture(drag.brake)
  stick.classList.remove('braking','boosting')
  stick.hidden = true
  stick.firstElementChild.style.transform = ''
}

function resetInput() {
  previous = undefined
  keys.clear()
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
$('map').onclick = () => {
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
  if (which==='paused') journey.menu()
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
  if(note){
    if(note.keydown(e))return
    if(flightKeys.includes(e.code)||e.code==='KeyV'){
      e.preventDefault()
      if(!note.locked())keys.add(e.code)
    }
    return
  }
  if(journey.story.cinematic) {
    if(e.target instanceof HTMLButtonElement && ['Space','Enter'].includes(e.code))return
    if(journey.reading.line && ['Enter','Space','KeyP'].includes(e.code)){
      e.preventDefault()
      if(!e.repeat){
        if(e.code==='KeyP')journey.reading.toggleAuto()
        else journey.reading.advance()
      }
      return
    }
    if(journey.story.steering && flightKeys.includes(e.code)){
      e.preventDefault()
      keys.add(e.code)
      return
    }
    if(journey.story.cinematic.waiting && !e.repeat && ['KeyX','KeyS'].includes(e.code))journey.action(e.code==='KeyS'?'silent':'call')
    if (e.code === 'Enter' || e.code === 'Space') e.preventDefault()
    if (!e.repeat && ['KeyK','Escape'].includes(e.code)) {
      e.preventDefault()
      journey.finishScene()
    }
    return
  }
  if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return
  // Leave Space available for climbing during manual flight.
  if(!overview && journey.story.mode==='story' && journey.story.assist &&
     e.code==='Space' && !$('prompt').hidden && !keys.has('KeyW') && !keys.has('ArrowUp')){
    e.preventDefault()
    if(!e.repeat)journey.action('main')
    return
  }
  if (!overview && ['KeyG','KeyX','KeyL','Enter','Digit1','Digit2'].includes(e.code)) {
    e.preventDefault()
    if (!e.repeat) {
      hideHints()
      journey.action(({Digit1:'open',Digit2:'salvage',KeyG:'glide',KeyX:'call',KeyL:'land',Enter:'main'})[e.code])
    }
    return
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
  }
})
window.addEventListener('keyup', e => keys.delete(e.code))
window.addEventListener('blur', resetInput)
document.addEventListener('visibilitychange', resetInput)
canvas.onpointerdown = e => {
  if(note?.locked())return
  if(note && touch && e.pointerType==='touch' && touch.brake==null){
    // Hold position with a second finger while turning or rising in tight spaces.
    canvas.setPointerCapture(e.pointerId)
    touch.brake=e.pointerId
    touch.boost=false
    stick.classList.remove('boosting')
    stick.classList.add('braking')
    return
  }
  const scouting=journey?.story.steering
  if (mouse || touch || e.button !== 0 || journey?.story.cinematic && !scouting) return
  if (overview) { setOverview(false); return }
  canvas.setPointerCapture(e.pointerId)
  const start = { id: e.pointerId, x: e.clientX, y: e.clientY }
  if (e.pointerType === 'mouse' && !scouting) {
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
    if(note)orbit.manual=true
    else if (!orbit.manual) flightCamera?.takeOver(orbit)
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
  // Pull beyond the stick once to sprint, then steer normally until release.
  if(note && touch.brake==null && Math.hypot(dx,dy)>105){
    touch.boost=true
    stick.classList.add('boosting')
  }
  touch.turn = axis(dx)
  touch.lift = -axis(dy)
}
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
  if(touch?.brake===e.pointerId){
    delete touch.brake
    stick.classList.remove('braking')
  }
  if (mouse?.id === e.pointerId || touch?.id === e.pointerId) stopDrag()
}
canvas.ondblclick = centerCamera
const held = (...codes) => Number(codes.some(code => keys.has(code)))
function controls() {
  const reverse=held('KeyS','ArrowDown')
  const forward=held('KeyW','ArrowUp')
  const hover=touch?.brake!=null
  return {
    thrust: note&&reverse?-1:Math.max(Number(!!touch&&!hover),forward)-reverse,
    turn: held('KeyD','ArrowRight') - held('KeyA','ArrowLeft') + (touch?.turn || 0),
    lift: held('Space','KeyE') - held('ShiftLeft','ShiftRight','KeyQ','ControlLeft','ControlRight') + (touch?.lift || 0),
    boost: keys.has('KeyB')||!!touch?.boost,
    ...(note?{fold:keys.has('KeyV'),creep:!!(reverse&&forward),touch:!!touch,hover}:{}),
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
function telemetry() {
  const turns = game.heading/(2*Math.PI)
  $('dial').style.transform = 'translateX('+ (Math.floor(turns)-turns)*1008 +'px)'
  $('alt').textContent = game.y.toFixed(game.y < 1 ? 2 : 1)
  $('speed').textContent = Math.hypot(game.speed,game.climb).toFixed(1)
}

export async function start({ stage, asset }) {
  await stage('graphics')
  const painted = options.get('paint') !== 'off'
  const renderer = new T.WebGLRenderer({ canvas, preserveDrawingBuffer:newStory&&!painted, antialias: !painted, powerPreference: 'high-performance' })
  const gl = renderer.getContext()
  // The scene is multisampled once, on the colour and depth pass or on the canvas.
  const samples = painted ? Math.min(4, renderer.capabilities.maxSamples) : gl.getParameter(gl.SAMPLES)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.09
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(52, 1, .018, 950)
  const survey = new T.PerspectiveCamera(12, 1, 100, 10000)
  await stage('assets')
  const [water,bird,landscape] = await Promise.all([
    asset('the sky and water',makeWater(scene,jade)),asset('Pip',makeBird(scene)),loadGardenAssets(asset),
    newStory?null:asset('Mullai',loadMullaiPaint()),
  ])
  gardens = await makeGardens(scene,renderer,fullQuality,samples > 1,landscape,stage,newStory)
  await stage('arrival')
  water.connect(gardens.river)
  if (startSite === 'temple') await gardens.loadCourt()
  if (startSite === 'market') await gardens.loadMarket()
  if (startSite === 'palace') await gardens.loadPalace()
  if (startSite === 'pavilion') await gardens.loadPavilion()
  if(!newStory){
    journey = makeAdventure({renderer,scene,camera,gardens,bird},options,{
      reset,resume,resetInput,center:centerCamera,closeMap:()=>setOverview(false),
    })
    await journey.people.ready
    game = spawn()
    journey.checkpoint(game)
    if (approach && game) await gardens.loadCrossings(game)
    if (startSite === 'cloister') await Promise.all([gardens.loadCourt(),gardens.loadPrecinct(game)])
    if (startSite === 'village') await gardens.loadVillage(game)
  }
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

  if(newStory)bird.paint(readPalette())
  else palette(bird)
  const plainTrails = !painted && wingTrails(scene,bird.player,brushSheet())
  const paint = painted && makeGouache(renderer,scene,samples,bird.player)
  function draw(view,flight,world=scene){
    if(paint)return paint(view,flight,world)
    if(plainTrails && world===scene)plainTrails(flight)
    renderer.render(world,view)
  }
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
  await stage('effects')
  await stage('view')
  if(newStory){
    const {startNote}=await import('./note/runtime.mjs')
    draw.prepare=paint?.prepare
    note=await startNote({painted,draw,recall:paint?.recall,renderer,scene,camera,gardens,bird,water,pollen,canvas,options,orbit,
      controls,reset(){resetInput();centerCamera()}})
    document.body.classList.add('note-mode')
    document.body.append(stick)
    // Keep the loading surface through cast/elephant preparation. The
    // common loader retires it after the first frame, including on retry.
    return note.run()
  }
  const target = new T.Vector3(), right = new T.Vector3()
  flightCamera = makeFlightCamera(camera,journey.world,scene)
  let pullback=0
  const recording=options.has('take')
  function frame(now) {
    if(!recording)requestAnimationFrame(frame)
    // Moving the window to a different display need not resize the CSS box.
    if ((window.devicePixelRatio || 1) !== density) resize()
    const editing = menu.open && !$('plumage').hidden
    const paused = menu.open || overview || document.hidden
    // The first animation timestamp can precede the synchronous opening frame.
    const dt = paused ? 0 : T.MathUtils.clamp((now-(previous ?? now))/1000,0,.1)
    previous = now
    const aerial = overview && !editing
    const input=controls()
    if(touch && journey.story.steering)input.thrust=touch.lift
    const flight = journey.update(game,dt,input,aerial,editing,paused)
    const downstroke = bird.update(game,dt,editing,flight)
    flight.downstroke=downstroke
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
    const skim = jade && !editing ? 1-T.MathUtils.smoothstep(p.y,.12,1.4) : 0
    const distance = editing ? .199 * Math.max(1,.76/camera.aspect) :
      (.237 + fast*.024 + intro*.065 + skim*(.163 + .16*fast) + (flight.perched?.108:0)+pullback*1.12)*Math.max(1,.865/camera.aspect)
    const heading = editing ? game.heading - 2.08 : game.chase + orbit.yaw
    const dx = -Math.sin(heading), dz = Math.cos(heading)
    const rise = .252 - .34*game.pitch - .112*skim
    camera.position.set(p.x-dx*distance,p.y+distance*rise,p.z-dz*distance)
    target.set(p.x+dx*.1,p.y+distance*(.109-.202*skim)+.1*game.pitch,p.z+dz*.1)
    if (editing) {
      const stacked = canvas.clientWidth <= 690
      const offset = stacked ? 0 : Math.min(.46, 204/canvas.clientWidth) * camera.aspect
      camera.position.y = p.y + distance*.22
      target.set(p.x - dz*distance*offset, p.y-(stacked ? .22 : 0)*distance, p.z + dx*distance*offset)
    }
    camera.position.y += intro*distance*.094
    target.y += intro*distance*.094
    const chaseTilt = .55*T.MathUtils.smoothstep(p.y,1,38) - .315*intro + flight.tilt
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
    flightCamera.update(p,target,flight,journey.story.goal,orbit)
    camera.lookAt(target)
    if (!editing) camera.rotateZ(game.bank * .085)
    const view = aerial ? survey : camera
    bird.player.visible = !aerial
    journey.camera(view)
    water.update(view,game,downstroke)
    gardens.update(view,p,aerial,game.ticks/60,jade ? bird.player : null)
    if (aerial) {
      const marker = $('location')
      const point = target.set(p.x,0,p.z).project(survey)
      marker.style.left = (point.x+1)*50+'%'
      marker.style.top = (1-point.y)*50+'%'
      marker.firstElementChild.style.transform = 'rotate('+game.heading+'rad)'
    }
    const motion = aerial || editing ? Infinity : Math.hypot(game.speed,game.climb,game.yawSpeed)
    pollen(game.ticks/60,renderer.getPixelRatio(),motion)
    telemetry()
    draw(view,flight)
  }
  $('load').hidden = true
  hud.hidden = false
  if(recording){
    const {prepareTake}=await import('./story/take.mjs')
    await prepareTake({journey,frame,options,gardens,canvas})
  }else frame(performance.now())
}
