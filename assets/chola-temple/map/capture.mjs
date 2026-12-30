// Reproduce the game captures against the running map. No camera hooks ship in web/.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { lotusCourt, court } from '../../../web/gardens/plan.mjs'

const {chromium} = await import(process.env.PLAYWRIGHT || 'playwright-core')
const out = process.env.OUT || fileURLToPath(new URL('.',import.meta.url))
const origin = process.env.GAME_URL || 'http://localhost:8080/'
const scale = Number(process.env.SCALE || 1)
const shots = {
  // Eye and target measured from the sanctuary, lens in mm, render dimensions.
  reach:[[-15.25,.06,88.63],[.6,15.1,10],28,1800,1320],
  pond:[[10,.08,88],[-4,17,15],32,1730,1410],
  mural:[[.33,4.04,19.04],[1.5,3.953,20.04],32,1640,1330],
  hall:[[.54,3.04,16.12],[-.59,5.22,30],17,1440,930],
  nandi:[[-5.31,3.16,41.37],[.12,2.434,45.71],40,1440,1090],
  cornice:[[-14,24.8,18.2],[-3,24.1,7.7],51,1710,1140],
}
const browser = await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try {
  const page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{
    const url=e.location().url
    if(e.type()==='error' && !url.endsWith('/favicon.ico'))errors.push([url,e.text()])
  })
  let loads = 0
  page.on('response',r=>{if(r.url().endsWith('/lotus-court-close.glb') && r.ok())loads++})

  // First take two unmodified gameplay screenshots, including the game's HUD.
  await page.goto(origin+'?start=temple')
  await page.locator('#load').waitFor({state:'hidden'})
  assert.equal(loads,1)
  const screenshot = name=>page.screenshot({path:join(out,name+'.png')})
  await screenshot('launch')
  await page.keyboard.press('m')
  await page.waitForFunction(()=>document.querySelector('#location').style.left)
  await screenshot('map')
  await page.keyboard.press('m')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>2)
  await page.keyboard.up('w')
  await page.keyboard.press('r')
  await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)===0)
  console.log('Temple start, map, takeoff and reset passed')

  // For the matched cameras only, step frames manually and make the game
  // objects accessible to this test page. Use the regular start this time.
  await page.route('**/main.js',async route=>{
    const response = await route.fetch()
    const source = await response.text()
    const body = source.replace('requestAnimationFrame(frame)','')
      .replace('frame(performance.now())','window.shot={frame,scene,renderer,game,bird,water,gardens,camera,canvas};frame(performance.now())')
    await route.fulfill({response,body})
  })
  await page.goto(origin)
  await page.waitForFunction(()=>!!window.shot)
  assert.equal(loads,1,'the normal start should only load the skyline')
  await page.evaluate(async ({site,y})=>{
    const {gardens,game,camera,frame}=window.shot
    const center = site.z+17.57591
    const point = ([x,h,z])=>[site.x-x,y+h,center-z]
    window.shot.point = point
    camera.position.set(...point([-15.25,.06,88.63]))
    gardens.update(camera,camera.position,false)
    await gardens.loadCourt()
    // Include the actual surrounding district, planting and cloisters.
    for(let i=0;i<=300;i++){
      const t=i/300
      for(const p of [[0,3.04,42.46-30.1*t],[-16.27+32.54*t,3.04,21.7],[0,1,88.63-39.5*t]]){
        if(gardens.blocked(...point(p))) throw Error('Blocked route at '+p)
      }
      const launch=[-15.25+39*t*15.85/78.63,.25,88.62591-39*t]
      if(gardens.blocked(...point(launch)))throw Error('Blocked over the tank steps at '+launch)
    }
    const [x,h,z]=point([0,3.04,16.12])
    Object.assign(game,{x,y:h,z,heading:Math.PI,chase:Math.PI})
    frame(performance.now())
  },{site:lotusCourt,y:court})
  assert.equal(loads,2)
  await screenshot('flight')
  console.log('Ordinary map start, streaming, tank entrance and both hall axes passed')
  for (const [name,data] of Object.entries(shots)) {
    const png = await page.evaluate(({data,scale})=>{
      const {scene,camera,bird,game,gardens,water,renderer,canvas,point}=window.shot
      const [eye,target,mm,w,h]=data
      // Here w and h are already the physical pixel dimensions of the Blender frame.
      renderer.setDrawingBufferSize(Math.round(w*scale),Math.round(h*scale),1)
      camera.fov=Math.atan(18/mm*h/w)*360/Math.PI
      camera.aspect=w/h
      camera.updateProjectionMatrix()
      camera.position.set(...point(eye))
      camera.lookAt(...point(target))
      bird.player.visible=false
      const seconds=game.ticks/60
      const river=gardens.update(camera,camera.position,false,seconds)
      water(camera,game,river,0)
      renderer.render(scene,camera)
      const error=canvas.getContext('webgl2').getError()
      if(error)throw Error('WebGL error '+error)
      return canvas.toDataURL('image/png').split(',')[1]
    },{data,scale})
    writeFileSync(join(out,name+'.png'),Buffer.from(png,'base64'))
    console.log(name)
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}
