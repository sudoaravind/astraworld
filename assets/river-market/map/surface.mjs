// Test only. Stop the game clock to put the actual chase camera over known
// surfaces and keep the pose, projection and water identical across frames.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdirSync} from 'node:fs'
import {quay} from '../../../web/gardens/market.mjs'
const {chromium}=await import(process.env.PLAYWRIGHT||'playwright-core')
const browser=await chromium.launch({channel:'chrome',headless:true,timeout:20000,args:['--enable-unsafe-swiftshader']})
const old=process.argv.includes('--original')
const prefix=old?'before':'after'
const motion=process.argv.includes('--motion')
const out=new URL(motion?'../cache/skimming/':'./surface/',import.meta.url)
mkdirSync(out,{recursive:true})
try {
  const page=await browser.newPage({viewport:motion?{width:680,height:408}:{width:1000,height:600},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if (m.type()==='error'||/skyline model|original market paint/.test(m.text())){errors.push(m.text());console.error(m.text().slice(0,600))}})
  await page.route('**/main.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('requestAnimationFrame(frame)','')
      .replace('frame(performance.now())','window.marketTest={frame,scene,renderer,game,gardens,canvas,orbit,camera};frame(0)')
    await route.fulfill({response,body})
  })
  if(old) await page.route('**/gardens/market-surface.mjs',route=>route.fulfill({
    body:'export async function marketPlates(){} export function brushMarket(){}',contentType:'application/javascript',
  }))
  await page.goto((process.env.GAME_URL||'http://localhost:8080/')+'?start=market')
  await page.waitForFunction(()=>!!window.marketTest)
  const detail=await page.evaluate(()=>{
    const {scene}=window.marketTest
    const mesh=scene.getObjectByName('River Market · Egret Hall and landing').children[1]
    const {marketLight,marketStroke}=mesh.material.uniforms
    return !!(marketLight?.value.generateMipmaps && marketStroke?.value.generateMipmaps &&
      mesh.geometry.attributes.riverAxis && mesh.material.fragmentShader.includes('col=riverPigment(col)'))
  })
  assert.equal(detail,!old)
  const hall=(x,z,y,pitch,yaw=0)=>[-19.5+x*Math.cos(.07)+z*Math.sin(.07),-23.7-x*Math.sin(.07)+z*Math.cos(.07),y,pitch,yaw-.07]
  const shots={
    tile:hall(3.31,2.64,6.094,1.03),
    ridge:hall(-2.51,.91,7.21,1.12,.42),
    floor:hall(-5.18,2.26,1.79,1.21,.3),
    post:hall(-6.916,4.438,2.5,.07),
    board:[-24.21,1.01,1.564,1.07,.22],
    skim:[-24.5,.78,1.48,1.19,-.31],
    stair:[-.98,2.85,1.395,1.16,-.18],
    cloth:[-28.73,-9.1,4.269,1.04,.27],
    lane:[-24.44,-15.7,2.74,.02,Math.PI],
    light:hall(-.82,1.92,6.65,.9,-.26),
    pitch:hall(.29,2.44,6.912,.83,-.08),
  }
  if(motion){
    await page.evaluate(({start:[x,z,y,pitch,heading],quay})=>{
      const {game,orbit}=window.marketTest
      Object.assign(game,{x:quay.x-x,z:quay.z-z,y,heading,chase:heading})
      Object.assign(orbit,{pitch,yaw:0})
    },{quay,start:hall(-5.13,1.34,6.89,1.07,Math.PI/2)})
    await page.keyboard.down('w')
    for(let n=0;n<36;n++){
      const status=await page.evaluate(n=>{
        const {game,gardens,frame,orbit,renderer}=window.marketTest
        orbit.yaw=.65*Math.cos(n*.09)
        orbit.pitch=.98+.18*Math.sin(n*.16)
        frame(n*1000/24)
        return [gardens.blocked(game.x,game.y,game.z,.105),renderer.getContext().getError(),game.speed]
      },n)
      assert.equal(status[0],false)
      assert.equal(status[1],0)
      if(n>12)assert.ok(status[2]>3.9)
      await page.screenshot({path:fileURLToPath(new URL(String(n).padStart(2,'0')+'.png',out))})
    }
    await page.keyboard.up('w')
    console.log('36 orbiting flight frames passed')
  }else for(const [name,shot] of Object.entries(shots)){
    if(process.env.SHOTS&&!process.env.SHOTS.split(',').includes(name))continue
    const result=await page.evaluate(({shot:[x,z,y,pitch,heading],quay})=>{
      const {game,gardens,frame,orbit,camera,renderer}=window.marketTest
      Object.assign(game,{x:quay.x-x,z:quay.z-z,y,heading,chase:heading})
      Object.assign(orbit,{pitch,yaw:0})
      frame(0)
      return [gardens.blocked(game.x,y,game.z,.105),camera.position.distanceTo(game).toFixed(3),renderer.getContext().getError()]
    },{shot,quay})
    console.log(name,result)
    assert.equal(result[0],false)
    assert.equal(result[2],0)
    await page.screenshot({path:fileURLToPath(new URL(prefix+'-'+name+'.png',out))})
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}
