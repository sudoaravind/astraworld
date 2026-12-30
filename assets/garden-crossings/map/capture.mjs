// Test the running game in a single private, headless window. Only this page's
// copy of main.js has its animation clock replaced with a manual step.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from '../../sunbird/.work/node_modules/playwright-core/index.mjs'
import { relief } from '../../../web/gardens/ground.mjs'
import { bridges, west, north, scale } from '../../../web/gardens/plan.mjs'

const field=relief(readFileSync(new URL('../../../web/gardens/relief.bin',import.meta.url)))
const bank=(u,v)=>field.height(west(u),north(v))
const origin=process.env.GAME_URL || 'http://127.0.0.1:8080/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const issues=[]
try {
  const page=await browser.newPage({viewport:{width:1440,height:816},deviceScaleFactor:1})
  page.on('pageerror',e=>{issues.push(e.message);console.error(e.message)})
  page.on('console',e=>{
    if(e.type()==='error' && !e.location().url.endsWith('favicon.ico') || e.text().includes('crossing skyline')){
      issues.push(e.text());console.error(e.location().url,e.text())
    }
  })
  await page.route('**/main.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('requestAnimationFrame(frame)','')
       .replace('frame(performance.now())','window.shot={frame,renderer,canvas,game,scene,camera,bird,gardens,water}; frame(performance.now())')
    await route.fulfill({response,body})
  })
  const snap=async name=>{
    await page.screenshot({path:new URL(name+'.png',import.meta.url).pathname})
  }
  const live=()=>page.evaluate(()=>{window.shot.frame(performance.now())})
  for(const [i,[u,v,a,b]] of bridges.entries()){
    const name=['west','east','south'][i]
    const start=['bridge','bridge-east','bridge-south'][i]
    const x=west((u+a)/2),z=north((v+b)/2),yaw=Math.PI-Math.atan2(b-v,a-u)
    const L=scale*Math.hypot(a-u,b-v)
    await page.goto(origin+'?start='+start,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>document.querySelector('#load').hidden ||
      document.querySelector('#load').textContent.startsWith('Could not load'),null,{timeout:45000})
    assert.deepEqual(issues,[])
    assert.ok(await page.evaluate(()=>!!window.shot))
    await snap(name+'-start')
    await page.keyboard.press('m')
    await live()
    assert.equal(await page.evaluate(()=>window.shot.scene.getObjectByName('Chola Water Gardens').children
      .filter(o=>o.visible && o.name.endsWith('crossing · skyline')).length),3)
    if(!i)await snap('overview')
    await page.keyboard.press('m')
    await live()
    const flight=await page.evaluate(async({name,x,z,L,rise,A,B})=>{
      const {game,scene,gardens,frame}=window.shot
      const near=scene.getObjectByName(name+' crossing')
      if(!near?.visible || near.children.length!==14)throw Error('Close model missing')
      if(scene.getObjectByName('Arched timber crossings'))throw Error('Placeholder still present')
      const entry={x:game.x,z:game.z}
      const p=near.position.clone()
      if(name==='east')await gardens.loadPrecinct(near.localToWorld(p.set(L/2,2,0)))
      if(name==='south')await gardens.loadVillage(near.localToWorld(p.set(L/2,2,0)))
      function check(a,y,b){
        near.localToWorld(p.set(a,y,b))
        if(gardens.blocked(p.x,p.y,p.z)||gardens.height(p.x,p.z)+.095>p.y)
          throw Error(name+' flight blocked at '+p.toArray())
      }
      for(let k=0;k<=480;k++){
        const t=k/480
        for(const offset of [0,-.2,.2])check(L*offset,.34,t*16-8)
        for(const side of [0,-.9,.9])
          check(L*(t-.5),A+(B-A)*t+4*rise*t*(1-t)+.625,side)
      }
      if(name==='east')for(let k=0;k<=100;k++)check(L/2+k*.1,2.1,0)
      const d=(game.x-x)*Math.sin(game.heading)-(game.z-z)*Math.cos(game.heading)
      const progress=()=>(game.z-z)*Math.cos(game.heading)-(game.x-x)*Math.sin(game.heading)
      for(let t=0;t<370 && progress()<-5;t++)game.frame(1/60,{thrust:1,boost:true})
      frame(performance.now())
      const under=progress()
      for(let t=0;t<110 && progress()<6;t++)game.frame(1/60,{thrust:1,boost:true})
      return {entry,d,under,exit:progress(),y:game.y}
    },{name,x,z,L,rise:bridges[i][4],A:bank(u,v),B:bank(a,b)})
    console.log(name,flight)
    assert.ok(flight.under>=-5 && flight.exit>=6 && Math.abs(flight.y-1.12)<.01)
    await snap(name+'-approach')
    // Test cameras use the crossing's local glTF axes and the production
    // shaders. The flight shots above use the normal chase camera and HUD.
    const h=bridges[i][4]+.1+.5*(bank(u,v)+bank(a,b))
    const shots={
      span:i===2?[[L*.32,7.25,L*.73],[L*.068,2.74,0],45]:[[L*-.21,8.9,L*.82],[-L*.033,2.88,0],42],
      joint:[[-1.51,h+1.37,4.81],[.02,h+.94,2.11],39],
      end:i===1?[[L*.552,4.3,L*.156],[L*.437,1.68,0],38]:[[L*.62,4.7,-L*.185],[L*.416,1.69,0],29],
      under:[[-.93,.38,8.2],[.48,1.81,0],48],
      landing:[[-L*.61,4.7,L*.19],[-L*.414,1.69,0],29],
    }
    for(const [key,[eye,target,fov]] of Object.entries(shots)){
      const data=await page.evaluate(async({eye,target,fov,yaw,x,z})=>{
        const {scene,renderer,canvas,camera,gardens,game,water,bird}=window.shot
        const pt=([a,y,b])=>[x+a*Math.cos(yaw)+b*Math.sin(yaw),y,z-a*Math.sin(yaw)+b*Math.cos(yaw)]
        camera.position.set(...pt(eye))
        camera.fov=fov
        camera.updateProjectionMatrix()
        camera.lookAt(...pt(target))
        bird.player.visible=false
        Object.assign(game,{x:camera.position.x,y:camera.position.y,z:camera.position.z})
        await gardens.loadCrossings(game)
        const river=gardens.update(camera,camera.position,false,game.ticks/60)
        water(camera,game,river,0)
        renderer.render(scene,camera)
        const err=canvas.getContext('webgl2').getError()
        if(err)throw Error('WebGL '+err)
        return canvas.toDataURL('image/png').split(',')[1]
      },{eye,target,fov,x,z,yaw})
      writeFileSync(new URL(name+'-'+key+'.png',import.meta.url),Buffer.from(data,'base64'))
    }
    console.log(name,'clear')
  }
  assert.deepEqual(issues,[])
} finally { await browser.close() }
