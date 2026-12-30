// Integration checks against the local WebGL game. No camera hooks in the runtime.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { west, north } from '../../../web/gardens/plan.mjs'
import { villageSites } from '../../../web/gardens/village.mjs'

const { chromium }=await import(process.env.PLAYWRIGHT || 'playwright-core')
const out=process.env.OUT || fileURLToPath(new URL('.',import.meta.url))
const origin=process.env.GAME_URL || 'http://localhost:8080/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1376,height:860},deviceScaleFactor:1})
  const errors=[], loads=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',e=>{
    if(e.type()==='error' || e.text().includes('skyline model')){
      if(e.location().url.endsWith('/favicon.ico'))return
      console.error(e.location().url,e.text())
      errors.push(e.text())
    }
  })
  page.on('response',r=>{if(r.url().includes('/south-village/') && r.ok())loads.push(r.url().split('/').pop())})
  const capture=key=>page.screenshot({path:join(out,key+'.png')})
  await page.goto(origin+'?start=village')
  await page.locator('#load').waitFor({state:'hidden',timeout:60000})
  await capture('start')
  console.log('Start',loads)
  await page.keyboard.press('m')
  await page.waitForFunction(()=>document.querySelector('#location').style.left)
  await capture('map')
  await page.keyboard.press('m')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>1)
  await page.keyboard.up('w')
  await page.keyboard.press('r')
  await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)===0)
  assert.equal(new Set(loads).size,loads.length)
  assert.ok(loads.includes('Lac.glb'))
  if(!process.env.START_ONLY){
    // Freeze only this test's frame loop for repeatable eye-level inspection.
    await page.route('**/main.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('requestAnimationFrame(frame)','')
        .replace('frame(performance.now())','window.view={frame,scene,renderer,game,bird,water,gardens,camera,canvas};frame(performance.now())')
      await route.fulfill({response,body})
    })
    loads.length=0
    await page.goto(origin)
    await page.waitForFunction(()=>!!window.view)
    assert.equal(loads.filter(n=>!n.includes('-far')).length,0)
    await page.evaluate(async sites=>{
      const {gardens,game,scene}=window.view
      const meshes=[]
      scene.traverse(m=>{if(m.name.startsWith('South village · ') && !m.name.includes('footings'))meshes.push(m)})
      if(meshes.length!==sites.length)throw Error('Unexpected house count '+meshes.length)
      await Promise.all(sites.map(([x,z])=>gardens.loadVillage({x,z,y:3})))
      await gardens.loadMarket()
      await gardens.loadCrossings({x:meshes[19].position.x,y:3,z:meshes[19].position.z})
      window.view.sites=meshes
      const m=meshes[7]
      const p=m.localToWorld(m.position.clone().set(-4.69,1.164,2.082))
      const heading=1.5*Math.PI-m.rotation.y
      Object.assign(game,{x:p.x,y:p.y,z:p.z,heading,chase:heading})
      window.view.frame(performance.now())
    },villageSites.map(([,u,v])=>[west(u),north(v)]))
    await capture('flight')
    assert.equal(new Set(loads).size,10)
    assert.equal(loads.length,10)
    const keys=[
      ['lane',7,[-6.9,3.2,11.6],[.7,2.03,0],36],
      ['veranda',7,[-5.04,1.164,2.082],[1,1.396,1.79],22],
      ['field',3,[-7.32,5.3,13.26],[0,2.2,0],38],
      ['court',1,[-.61,1.589,3.561],[.19,1.699,-.499],21],
      ['sheaves',11,[-6.895,1.251,-.164],[-1.82,1.629,.711],24],
      ['drying',9,[7.67,4.25,12.71],[0,2.14,0],39],
      ['bridge',-1,[west(790),12.7,north(723)],[west(745),2.9,north(846)],24],
      ['bank',-1,[west(641),4.2,north(714)],[west(617),2.38,north(766)],25],
      ['paddies',-1,[west(608),9.1,north(944)],[west(661),2.3,north(876)],29],
      ['village',-1,[west(536),22.8,north(938)],[west(708),3.5,north(831)],32],
      ['overlook',-1,[west(833),31,north(940)],[west(697),2,north(802)],28],
      ['south',-1,[west(770),68,north(1120)],[west(770),1,north(835)],26],
      ['roofs',-1,[west(690),33,north(990)],[west(711),3,north(840)],19],
      ['approach',-1,[west(795),15,north(707)],[west(775),2,north(845)],21],
      ['fork',-1,[west(794),5.9,north(842)],[west(712),2.9,north(830)],23],
      ['steps',-1,[west(734),5.6,north(910)],[west(668),3.5,north(879)],25],
      ['row',-1,[west(704),13.8,north(948)],[west(657),3.2,north(841)],31],
      ['fields',-1,[west(548),24,north(978)],[west(674),2,north(844)],24],
    ]
    for(const [key,id,eye,target,lens] of keys){
      const png=await page.evaluate(({id,eye,target,lens})=>{
        const {camera,bird,renderer,scene,canvas,water,gardens,sites}=window.view
        function point(v){
          const p=camera.position.clone().set(...v)
          return id<0?p:sites[id].localToWorld(p)
        }
        camera.position.copy(point(eye))
        camera.lookAt(point(target))
        camera.fov=Math.atan(18/lens/camera.aspect)*360/Math.PI
        camera.updateProjectionMatrix()
        bird.player.visible=false
        const river=gardens.update(camera,camera.position,false,0)
        water(camera,{...camera.position,ticks:0},river,0)
        renderer.render(scene,camera)
        const err=canvas.getContext('webgl2').getError()
        if(err)throw Error('WebGL '+err)
        return canvas.toDataURL().split(',')[1]
      },{id,eye,target,lens})
      writeFileSync(join(out,key+'.png'),Buffer.from(png,'base64'))
      console.log(key)
    }
  }
  assert.deepEqual(errors,[])
} finally { await browser.close() }
