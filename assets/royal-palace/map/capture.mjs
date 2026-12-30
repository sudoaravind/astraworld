// Local WebGL integration check. No test controls are installed in the game.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { palaceHall } from '../../../web/gardens/plan.mjs'
const {chromium}=await import(process.env.PLAYWRIGHT || 'playwright-core')
const origin=process.env.GAME_URL || 'http://localhost:8080/'
const file=name=>fileURLToPath(new URL(name,import.meta.url))
const {routes}=JSON.parse(readFileSync(file('../export/Palace-inspection.json')))
const surface=process.argv.includes('--surface')
const detailOnly=surface || process.argv.includes('--detail')
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader']})
try {
  const viewport=process.argv.includes('--pass')?{width:512,height:304}:
    surface?{width:800,height:476}:detailOnly?{width:896,height:504}:{width:1400,height:860}
  const page=await browser.newPage({viewport,deviceScaleFactor:1})
  page.setDefaultTimeout(30000)
  const errors=[],loaded=[]
  page.on('pageerror',e=>{
    if(!errors.includes(e.message)){console.log('page',e.message);errors.push(e.message)}
  })
  page.on('console',m=>{
    if((m.type()==='error' || m.text().includes('skyline model')) && !m.location().url.endsWith('favicon.ico')){
      errors.push(m.text());console.log('console',m.location().url,m.text().slice(0,512))
    }
  })
  page.on('requestfailed',req=>console.log('request failed',req.url(),req.failure()?.errorText))
  page.on('response',r=>{if(r.url().includes('royal-palace') && r.ok())loaded.push(new URL(r.url()).pathname)})
  if(!detailOnly){
    await page.goto(origin+'?start=palace')
    await page.locator('#load').waitFor({state:'hidden'})
    assert.deepEqual(errors,[])
    assert.deepEqual(loaded,['/models/royal-palace.glb','/models/royal-palace-close.glb'])
    const arrival=await page.screenshot()
    await page.keyboard.press('m')
    await page.waitForFunction(()=>document.querySelector('#location').style.left)
    const overhead=await page.screenshot()
    await page.keyboard.press('m')
    await page.keyboard.down('w')
    await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>2)
    await page.keyboard.up('w')
    await page.keyboard.press('r')
    await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)===0)
    assert.deepEqual(errors,[])
    writeFileSync(file('approach.png'),arrival)
    writeFileSync(file('overhead.png'),overhead)
    console.log('Palace start, load, map, flight and reset passed.')
    loaded.length=0
  }
  // On an ordinary launch, step the simulation in this test context.
  // Route interception disables caching. Keep requests within the
  // small connection backlog of the project's shared Python local server.
  let active=0
  const waiting=[]
  await page.route('**/*', async route=>{
    if(active>=3)await new Promise(resolve=>waiting.push(resolve))
    active++
    try {
      const response=await route.fetch({maxRetries:2})
      if(!route.request().url().endsWith('/main.js'))return await route.fulfill({response})
      const body=(await response.text()).replace('requestAnimationFrame(frame)','')
        .replace('frame(performance.now())','window.check={frame,game,scene,gardens,camera,renderer,bird,water,canvas};frame(performance.now())')
      await route.fulfill({response,body})
    } finally {
      active--
      waiting.shift()?.()
    }
  })
  await page.goto(origin)
  await page.waitForFunction(()=>!!window.check)
  assert.deepEqual(loaded,['/models/royal-palace.glb'])
  if(surface){
    const {checkSurface}=await import('./surface.mjs')
    await checkSurface(page)
  }else if(detailOnly)await checkDetail(page)
  else await checkFlight(page)
  assert.deepEqual(loaded,['/models/royal-palace.glb','/models/royal-palace-close.glb'])
  assert.deepEqual(errors,[])
} finally {await browser.close()}

async function checkFlight(page){
  console.log(await page.evaluate(async ({hall,routes})=>{
    const {camera,gardens,game,scene}=window.check
    const point=([east,north,h])=>[hall.x-east,hall.y+h,hall.z+north]
    window.check.point=point
    camera.position.set(...point([0,-41,1.94]))
    gardens.update(camera,camera.position,false)
    await gardens.loadPalace()
    const near=scene.getObjectByName('Royal Palace · three courts'),far=scene.getObjectByName('Royal Palace · skyline')
    for(const map of [false,true,false]){
      gardens.update(camera,camera.position,map)
      if(near.visible===map || far.visible!==map)throw Error('Incorrect detail selection')
    }
    const failures=[]
    let tested=0
    for(const [label,route] of Object.entries(routes)){
      const path=route.points_XYZ_blender
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i]
        const n=Math.ceil(Math.hypot(...a.map((v,j)=>b[j]-v))/.04)
        for(let k=0;k<=n;k++){
          const pt=point(a.map((v,j)=>v+(b[j]-v)*k/n))
          tested++
          if(gardens.blocked(...pt) || gardens.height(pt[0],pt[2])+.095>pt[1]){
            failures.push([label,pt]);break
          }
        }
      }
    }
    if(failures.length)throw Error(JSON.stringify(failures))
    Object.assign(game,{x:hall.x,y:hall.y+1.94,z:hall.z-39.9,heading:0,chase:0})
    for(let i=0;i<425;i++)game.frame(1/60,{thrust:1,boost:true})
    if(game.z<hall.z+24)throw Error('Flight stopped at '+game.z)
    return {samples:tested,routes:Object.keys(routes).length,flightMetres:game.z-hall.z+39.9}
  },{hall:palaceHall,routes}))
  for(const [name,eye,target,lens] of [
    ['river',[34,-35.61,7.39],[17,-12,6.65],31],
    ['steps',[-10.87,-30.76,4.114],[.6,-13.4,3.014],31],
    ['gateway',[.43,-16.75,1.015],[.238,-3.72,3.39],23],
    ['audience',[3.1,-1.73,1.68],[-9.5,.1,3.44],23],
    ['inner',[8.4,11.6,2.106],[5.12,35.7,.21],21],
    ['courts',[31,-109,113],[0,19,0],27],
  ]){
    const data=await page.evaluate(({eye,target,lens})=>{
      const {scene,game,renderer,gardens,bird,water,canvas,point,camera}=window.check
      bird.player.visible=false
      camera.position.set(...point(eye))
      camera.lookAt(...point(target))
      camera.fov=Math.atan(18/lens/camera.aspect)*360/Math.PI
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      water.update(camera,game,0)
      gardens.update(camera,camera.position,false,game.ticks/60)
      renderer.render(scene,camera)
      const error=canvas.getContext('webgl2').getError()
      if(error)throw Error('WebGL error '+error)
      return canvas.toDataURL('image/png').split(',')[1]
    },{eye,target,lens})
    writeFileSync(file(name+'.png'),Buffer.from(data,'base64'))
    console.log(name)
  }
}

// Hold time and camera fixed on the island. The first frame uses the
// skyline while the detailed palace is in flight, as it used to at 68 m.
async function checkDetail(page){
  const {skyline,flight,stats}=await page.evaluate(async hall=>{
    const {camera,renderer,gardens,scene,game,bird,water,canvas}=window.check
    bird.player.visible=false
    camera.position.set(hall.x+19,31,hall.z-89)
    camera.lookAt(hall.x,4.2,hall.z-11)
    camera.updateProjectionMatrix()
    const far=scene.getObjectByName('Royal Palace · skyline')
    function draw(){
      camera.updateMatrixWorld()
      water.update(camera,game,0)
      gardens.update(camera,camera.position,false,game.ticks/60)
      renderer.render(scene,camera)
      const error=renderer.getContext().getError()
      if(error)throw Error('WebGL error '+error)
      return canvas.toDataURL('image/png').split(',')[1]
    }
    const skyline=draw()
    if(!far.visible)throw Error('Expected the distant palace before streaming')
    await gardens.loadPalace()
    const flight=draw()
    const close=scene.getObjectByName('Royal Palace · three courts')
    if(!close?.visible || far.visible)throw Error('Missing detailed palace on the island approach')
    const atlas=group=>group.children[0].material.uniforms.pigment.value
    const map=atlas(close)
    return {skyline,flight,stats:{
      canvas:[canvas.width,canvas.height],skyline:atlas(far).image.width,
      flight:[map.image.width,map.image.height],batches:close.children.length,
      anisotropy:map.anisotropy,mipmaps:map.generateMipmaps,limit:renderer.capabilities.maxTextureSize
    }}
  },palaceHall)
  console.log(stats)
  assert.equal(stats.skyline,2048)
  assert.deepEqual(stats.flight,[8192,8192])
  assert.equal(stats.batches,39)
  assert.ok(stats.mipmaps && stats.limit>=8192)
  assert.notEqual(skyline,flight)
  writeFileSync(file('island-skyline.png'),Buffer.from(skyline,'base64'))
  writeFileSync(file('island-flight.png'),Buffer.from(flight,'base64'))
}
