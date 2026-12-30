// Exercise the existing local game, then inspect the market with fixed game cameras.
// No hooks or alternate shaders in the shipped game.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { quay } from '../../../web/gardens/market.mjs'
import { west, north } from '../../../web/gardens/plan.mjs'

const {chromium} = await import(process.env.PLAYWRIGHT || 'playwright-core')
const origin = process.env.GAME_URL || 'http://localhost:8080/'
const output = name=>fileURLToPath(new URL(name+'.png',import.meta.url))
const browser = await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try {
  const quick = process.argv.includes('--quality')
  const viewport = quick ? {width:1096,height:656} : {width:1376,height:808}
  const page = await browser.newPage({viewport,deviceScaleFactor:1})
  page.setDefaultTimeout(90000)
  const errors=[], requests=[]
  page.on('pageerror',error=>{errors.push(error.message);console.log(error.message)})
  page.on('console',entry=>{
    if ((entry.type()==='error' || entry.text().includes('skyline model')) && !entry.location().url.endsWith('/favicon.ico')) {
      errors.push(entry.text())
      console.log(entry.text())
    }
  })
  page.on('response',r=>{
    if(r.url().includes('/river-market') && r.url().endsWith('.glb') && r.ok())requests.push(r.url().split('/').pop())
  })
  if (!quick) {
    await page.goto(origin+'?start=market')
    await page.locator('#load').waitFor({state:'hidden'})
    assert.deepEqual(requests,['river-market.glb','river-market-close.glb'])
    await page.screenshot({path:output('start')})
    console.log('Live start',requests)
    await page.keyboard.press('m')
    await page.waitForFunction(()=>!!document.querySelector('#location').style.left)
    await page.screenshot({path:output('map')})
    await page.keyboard.press('m')
    await page.keyboard.down('w')
    await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>1)
    await page.keyboard.up('w')
    await page.keyboard.press('r')
    await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)===0)
    assert.equal(requests.length,2)
    console.log('Map, resume, flight and reset passed')
  }
  // Pause the frame loop only in this testing context to choose fixed cameras.
  await page.route('**/main.js',async route=>{
    const res=await route.fetch()
    const body=(await res.text()).replace('requestAnimationFrame(frame)','')
      .replace('frame(performance.now())','window.marketTest={frame,scene,renderer,game,bird,water,gardens,camera,canvas};frame(0)')
    await route.fulfill({response:res,body})
  })
  requests.length=0
  await page.goto(origin)
  await page.waitForFunction(()=>!!window.marketTest)
  assert.deepEqual(requests,['river-market.glb'])
  // On the approach, the six booths together span most of the flight view.
  // The old distance cutoff left only the quay at full detail in this shot.
  const approach=await page.evaluate(async quay=>{
    const {game,gardens,frame,scene}=window.marketTest
    Object.assign(game,{x:quay.x+12,z:quay.z-38,y:16.6,heading:0,chase:0})
    frame(0)
    await gardens.loadMarket()
    frame(0)
    const model=scene.getObjectByName('River Market · Egret Hall and landing')
    const map=model.children[0].material.uniforms.pigment.value
    return {
      detail:model.children.filter(mesh=>mesh.visible).map(mesh=>mesh.name.slice(0,2)),
      atlas:[map.image.width,map.image.height],mips:map.generateMipmaps,
    }
  },quay)
  assert.deepEqual(approach.atlas,[4096,4096])
  assert.ok(approach.mips)
  for(const id of ['02','04','08','09','10','11','12','13','14'])assert.ok(approach.detail.includes(id),id)
  await page.screenshot({path:output('approach')})
  console.log('River approach',approach)
  if (quick) {
    // Retreat into the celadon shop's 8 m transition band. A map visit
    // must leave the same details visible when normal flight resumes.
    const celadon=()=>page.evaluate(()=>{
      const {scene,frame}=window.marketTest
      frame(0)
      const model=scene.getObjectByName('River Market · Egret Hall and landing')
      return model.children.find(m=>m.name.startsWith('04')).visible
    })
    await page.evaluate(()=>{window.marketTest.game.z-=5})
    assert.ok(await celadon())
    await page.keyboard.press('m')
    assert.ok(!await celadon())
    await page.keyboard.press('m')
    assert.ok(await celadon())
    await page.evaluate(quay=>{
      const {game,frame}=window.marketTest
      Object.assign(game,{x:quay.x+24.8,y:2.7,z:quay.z+26.6,heading:Math.PI,chase:Math.PI})
      frame(0)
    },quay)
    await page.screenshot({path:output('egret')})
    assert.deepEqual(requests,['river-market.glb','river-market-close.glb'])
    console.log('Map return and hall passed')
  } else {
    await page.evaluate(async ({quay,entry})=>{
      const {game,gardens,frame}=window.marketTest
      Object.assign(game,{...entry,heading:Math.PI,chase:Math.PI})
      frame(0)
      await Promise.all([gardens.loadMarket(),gardens.loadVillage(game),gardens.loadCrossings(game)])
      frame(0)
      window.marketTest.point=([x,y,z])=>[quay.x-x,y,quay.z-z]
    },{quay,entry:{x:west(855.25),y:2.74,z:north(850)}})
    assert.deepEqual(requests,['river-market.glb','river-market-close.glb'])
    await page.screenshot({path:output('hall')})
    const shots={
      wharf:[[-33,25,8.73],[-13,-12,2.55],36],
      landing:[[-4.64,10.93,.64],[-1.1,4.9,1.23],26],
      passage:[[-24.83,-26.6,2.61],[-24,-8,2.26],24],
      eaves:[[-29,-12,2.68],[-21,-24,3.5],26],
      shore:[[35,23,12],[-4,-10,2.4],29],
      departure:[[-21.35,-10.31,3.22],[-24.66,3,1.56],26],
      district:[[10,64,52],[5,-14,1.2],24],
    }
    for(const [name,shot] of Object.entries(shots)){
      const png=await page.evaluate(([eye,aim,lens])=>{
        const {scene,camera,renderer,bird,gardens,water,canvas,point}=window.marketTest
        const vec=([x,z,h])=>camera.position.clone().set(...point([x,h,z]))
        camera.position.copy(vec(eye))
        camera.lookAt(vec(aim))
        camera.fov=Math.atan(18/lens/camera.aspect)*360/Math.PI
        camera.updateProjectionMatrix()
        bird.player.visible=false
        const river=gardens.update(camera,camera.position,false,0)
        water(camera,{...camera.position,ticks:0},river,0)
        renderer.render(scene,camera)
        const err=canvas.getContext('webgl2').getError()
        if(err)throw Error('WebGL '+err)
        return canvas.toDataURL().split(',')[1]
      },shot)
      writeFileSync(output(name),Buffer.from(png,'base64'))
      console.log(name)
    }
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
