// Run from the project root with the local game open on port 8080.
// The two start shots are ordinary gameplay. Test cameras run only in this process.
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { lotusCourt, court } from '../../../web/gardens/plan.mjs'
const {chromium}=await import(process.env.PLAYWRIGHT || 'playwright-core')
const origin=process.env.GAME_URL || 'http://127.0.0.1:8080/'
const out=process.env.OUT || fileURLToPath(new URL('.',import.meta.url))
const preview=!!process.env.DRAFT
const errors=[]
const only=process.argv.slice(2)
const shoot=key=>!only.length || only.includes(key)
// Coordinates in metres east, up, south relative to the centre of Lotus Court.
const shots={
  reach:[[-15.25,.06,88.63-17.57591],[.6,15.1,10-17.57591],28,1800,1320],
  overhead:[[4,155,68],[0,8,9],36,1640,1320],
  corner:[[-33.9,12,4],[-44.1,2,-25],30,1560,930],
  porch:[[-44.12,1.59,-15.5],[-33,2.98,-21],27,1540,1010],
  east:[[43.54,1.76,16.3],[33,2.84,21.9],28,1540,1010],
  pool:[[-53.7,1.29,55],[-51.3,2.33,65.7],30,1536,990],
  seat:[[-51.3,1.4,61.5],[-51.3,1.7,65.7],28,1536,990],
  nw:[[-38.72,1.63,-21],[-33,2.3,-21],19,1380,920],
  sw:[[-38.72,1.63,21.9],[-33,2.3,21.9],19,1380,920],
  ne:[[38.72,1.63,-21],[33,2.3,-21],19,1380,920],
  se:[[38.72,1.63,21.9],[33,2.3,21.9],19,1380,920],
  lotus:[[-42.36,1.64,27.8],[-33,2.91,21.9],23,1380,920],
  vault:[[43,1.35,-26.3],[33,2.92,-21],26,1380,920],
  north:[[-5,42,-58],[0,0,-28],17,1490,920],
  walk:[[-46.94,1.231,12.14],[-49.598,1.771,20.55],25,1584,920],
  bend:[[-47.85,1.43,-29],[-45.74,1.91,-36.13],24,1584,920],
  threshold:[[-42,1.88,24.83],[-50.34,2.33,26.3],22,1560,940],
  south:[[-29.22,2.41,25.7],[-40.7,2.36,35.3],25,1460,932],
  approach:[[-70.24,4.72,26.73],[-33,3.11,24.70],43,1632,918],
  aisle:[[-47.47,1.71,-26.63],[-47.95,2.01,14.32],41,3104,1840],
  tiles:[[-39.8,24.74,18.6],[-43.2,1.37,-17.62],38,3120,1860],
  bridge:[[-58.6,2.59,26.19],[-35,2.817,25.14],28,1540,970],
}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
try{
  const page=await browser.newPage({viewport:{width:preview?960:1440,height:preview?600:900},deviceScaleFactor:1})
  page.setDefaultTimeout(65000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{
    if((m.type()==='error'||m.text().includes('skyline')) && !m.location().url.endsWith('/favicon.ico')){
      errors.push(m.text());console.log(m.text())
    }
  })
  page.on('response',res=>{if(res.status()>=400)console.warn(res.status(),res.url())})
  for(const [key,start] of [['launch','temple'],['entry','cloister']]){
    if(!shoot(key))continue
    await page.goto(origin+'?start='+start)
    await page.locator('#load').waitFor({state:'hidden'})
    await page.screenshot({path:join(out,key+'.png')})
    console.log(key)
    if(start==='cloister'){
      await page.keyboard.press('m')
      await page.waitForFunction(()=>document.querySelector('#location').style.left)
      await page.screenshot({path:join(out,'map.png')})
      await page.keyboard.press('m')
      await page.keyboard.down('w')
      await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>3)
      await page.keyboard.up('w')
      await page.keyboard.press('r')
      await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)===0)
      console.log('Takeoff, map and reset passed')
    }
  }
  if(Object.keys(shots).some(shoot)){
    await page.route('**/main.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('requestAnimationFrame(frame)','')
        .replace('frame(performance.now())','window.capture={scene,camera,game,renderer,canvas,bird,gardens,water};frame(performance.now())')
      await route.fulfill({response,body})
    })
    await page.goto(origin)
    await page.waitForFunction(()=>!!window.capture)
    await page.evaluate(async({site,court})=>{
      const {gardens,bird}=window.capture
      await gardens.loadCourt()
      bird.player.visible=false
      const p=(e,y,s)=>[site.x-e,court+y,site.z-s]
      for(let i=0;i<=360;i++){
        const t=i/360
        const paths=[
          p(0,3.04,24.88-30.1*t),p(-16.27+32.54*t,3.04,4.124),
          p(0,1,71.054-39.5*t),p(-15.25+t*39*15.85/78.63,.25,71.05-39*t),
          p(-54+14*t,1.57,25.8),
          p(-47.47,1.54,19.91-54.1*t),p(47.85,1.57,19.91-54.1*t),
          p(-51.3,1.91,62+6.1*t),p(-54.06+5.52*t,1.97,65.7),
        ]
        for(const xyz of paths){
          if(gardens.blocked(...xyz))throw Error('Blocked in the loaded game at '+xyz)
        }
      }
    },{site:lotusCourt,court})
    console.log('Temple axes, water view, bridge, east and west aisles and tank shelter passed')
    for(const [key,[eye,target,mm,w,h]] of Object.entries(shots)){
      if(!shoot(key))continue
      const png=await page.evaluate(async({eye,target,mm,w,h,lotusCourt,court,preview})=>{
        const {scene,camera,game,renderer,canvas,gardens,water}=window.capture
        const point=([e,y,s])=>[lotusCourt.x-e,court+y,lotusCourt.z-s]
        // The dimensions above are output pixels, independent of game pixel ratio.
        const k=(preview?Math.min(1,920/w):1)/renderer.getPixelRatio()
        renderer.setSize(Math.round(w*k),Math.round(h*k),false)
        camera.fov=Math.atan(18/mm*h/w)*360/Math.PI
        camera.aspect=w/h
        camera.updateProjectionMatrix()
        camera.position.set(...point(eye))
        camera.lookAt(...point(target))
        await gardens.loadPrecinct(camera.position)
        const seconds=game.ticks/60
        const river=gardens.update(camera,camera.position,false,seconds)
        water(camera,game,river,0)
        renderer.render(scene,camera)
        const gl=canvas.getContext('webgl2')
        if(gl.getError() || gl.isContextLost())throw Error('WebGL render error')
        return canvas.toDataURL('image/png').split(',')[1]
      },{eye,target,mm,w,h,lotusCourt,court,preview})
      writeFileSync(join(out,key+'.png'),Buffer.from(png,'base64'))
      console.log(key)
    }
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}
