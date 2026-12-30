// Local game integration checks. Use the project's headless capture setup.
// The matched cameras and manual stepping below are confined to the test page.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pavilionSite } from '../../../web/gardens/plan.mjs'
const {chromium} = await import(process.env.PLAYWRIGHT || '../../sunbird/.work/node_modules/playwright-core/index.mjs')
const out = process.env.OUT || fileURLToPath(new URL('.',import.meta.url))
const origin = process.env.GAME_URL || 'http://127.0.0.1:8080/'
const browser = await chromium.launch({channel:'chrome', headless:true, args:['--enable-unsafe-swiftshader']})
try {
  const page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
  page.setDefaultTimeout(120000)
  const errors = [], loads = []
  page.on('console',m=>{
    if(m.type()==='error' && !m.location().url.endsWith('/favicon.ico')) errors.push(m.text())
  })
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',r=>{if(r.url().includes('queens-pavilion') && r.ok()) loads.push(r.url().split('/').pop())})
  const shot = name=>page.screenshot({path:join(out,name+'.png')})
  await page.goto(origin+'?start=pavilion')
  await page.locator('#load').waitFor({state:'hidden'})
  await shot('approach')
  assert.deepEqual(loads,['queens-pavilion.glb','queens-pavilion-close.glb'])
  console.log('Direct start passed')
  await page.keyboard.press('m')
  await page.waitForFunction(()=>document.querySelector('#location').style.left)
  await shot('map')
  await page.keyboard.press('m')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>2)
  await page.keyboard.up('w')
  await page.keyboard.press('r')
  await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)===0)
  assert.equal(loads.length,2)
  console.log('Map, takeoff and reset passed')
  await page.route('**/main.js',async route=>{
    const response = await route.fetch()
    const source = await response.text()
    const body = source.replace('requestAnimationFrame(frame)','')
      .replace('frame(performance.now())','window.shot={frame,scene,camera,renderer,gardens,canvas,game,bird,water};frame(performance.now())')
    await route.fulfill({response,body})
  })
  await page.goto(origin)
  await page.waitForFunction(()=>!!window.shot)
  assert.equal(loads.filter(v=>v.includes('close')).length,1)
  const test = await page.evaluate(async site=>{
    const {frame,scene,game,camera,gardens} = window.shot
    const {pavilionStart} = await import('./gardens/pavilion.mjs')
    const base = gardens.height(site.x,site.z)
    const point = ([x,y,z])=>[site.x-x,base+y,site.z-z]
    window.shot.point=point
    Object.assign(game,pavilionStart,{chase:pavilionStart.heading})
    camera.position.set(game.x,game.y,game.z)
    gardens.update(camera,camera.position,false)
    await gardens.loadPavilion()
    const near=scene.getObjectByName('Queen’s Garden · pavilion')
    const far=scene.getObjectByName('Queen’s Garden · pavilion · skyline')
    frame(performance.now())
    if(!near.visible || far.visible) throw Error('Detail did not replace skyline')
    for(const [a,b] of [
      [[-10,.61,0],[10,.61,0]],[[0,1.52,9],[0,1.52,-9]],
      [[-2.12,3.3,8.8],[-2.12,3.3,-8.8]],[[-2.55,5.55,1.83],[2.55,5.55,1.83]],
      [[0,1.4,0],[10.1,1.4,3]],[[0,1.4,0],[-3.8,1.4,-10.2]],
      [[0,1.4,0],[-3,1.4,-9.4]],[[0,1.4,0],[-8,1.4,-9]]
    ]) for(let i=0;i<=800;i++){
      const p=point(a.map((v,j)=>v+(b[j]-v)*i/800))
      if(gardens.blocked(...p) || p[1]<gardens.height(p[0],p[2])+.095) throw Error('Blocked at '+p)
    }
    for(let i=0;i<192;i++)game.frame(1/60,{thrust:1,boost:true})
    frame(performance.now())
    return {position:near.position.toArray(),meshes:near.children.length,z:game.z}
  },pavilionSite)
  console.log('Stream and mapped paths',test)
  assert.equal(test.meshes,7)
  assert.equal(loads.filter(v=>v.includes('close')).length,2)
  await shot('inside')
  const exit=await page.evaluate(()=>{
    const {game,frame}=window.shot
    for(let i=0;i<85;i++) game.frame(1/60,{thrust:1,boost:true})
    frame(performance.now())
    return game.z
  })
  assert.ok(exit>pavilionSite.z+8,'Forward route stopped at '+exit)
  const views={
    island:[[-15,10.1,26],[0,3.27,0],39],
    pond:[[-12,1.6,30.8],[0,3.65,0],41],
    shade:[[-4.82,1.02,4.12],[1.07,2.84,.38],20],
    carving:[[-1.56,2.8,7.41],[-3.14,3.52,4.98],36]
  }
  for(const [name,view] of Object.entries(views)){
    const data=await page.evaluate(([eye,target,lens])=>{
      const {scene,camera,renderer,game,bird,water,gardens,canvas,point}=window.shot
      camera.position.set(...point(eye))
      camera.fov=Math.atan(18/lens/camera.aspect)*360/Math.PI
      camera.updateProjectionMatrix()
      camera.lookAt(...point(target))
      bird.player.visible=false
      const river=gardens.update(camera,camera.position,false,game.ticks/60)
      water(camera,game,river,0)
      renderer.render(scene,camera)
      const err=canvas.getContext('webgl2').getError()
      if(err)throw Error('WebGL error '+err)
      return canvas.toDataURL().split(',')[1]
    },view)
    writeFileSync(join(out,name+'.png'),Buffer.from(data,'base64'))
    console.log(name)
  }
  assert.deepEqual(errors,[])
} finally { await browser.close() }
