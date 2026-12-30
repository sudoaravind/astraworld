// Inspect an approach where the previous midpoint cutoff showed only the
// skyline. Use the live game, changing the clock only in the test page.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { chromium } from '../../sunbird/.work/node_modules/playwright-core/index.mjs'
import { west, north, bridges } from '../../../web/gardens/plan.mjs'

const origin=process.env.GAME_URL || 'http://127.0.0.1:8080/'
const [a,b,c,d]=bridges[0]
const x=west((a+c)/2),z=north((b+d)/2)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:800,height:450},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if((m.type()==='error' && !m.location().url.endsWith('favicon.ico')) || m.text().includes('crossing skyline'))errors.push(m.text())
  })
  await page.route('**/main.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('requestAnimationFrame(frame)','')
      .replace('frame(performance.now())','window.shot={scene,renderer,camera,gardens,game,bird,water,canvas};frame(performance.now())')
    await route.fulfill({response,body})
  })
  await page.goto(origin+'?start=bridge',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.shot || document.querySelector('#load').textContent.startsWith('Could not load'))
  assert.deepEqual(errors,[])
  const {stats,picture}=await page.evaluate(({x,z})=>{
    const {scene,renderer,camera,gardens,game,bird,water,canvas}=window.shot
    // Sight line from upstream, 60 m from the centre and 58 m from the span line.
    camera.position.set(x+19.5,9,z-56.5)
    camera.lookAt(x,2.7,z)
    bird.player.visible=false
    const layers=()=>scene.getObjectByName('Chola Water Gardens').children.filter(o=>o.name.startsWith('west crossing') && o.visible)
    const draw=()=>{
      const river=gardens.update(camera,camera.position,false,0)
      water(camera,game,river,0)
      renderer.render(scene,camera)
    }
    draw()
    const [model]=layers()
    const map=model.children[0].material.uniforms.pigment.value
    const gl=renderer.getContext()
    const stats={
      visible:layers().length,model:model.name,
      triangles:model.children.reduce((n,m)=>n+m.geometry.index.count/3,0),
      atlas:map.image.width,anisotropy:map.anisotropy,hardware:renderer.capabilities.getMaxAnisotropy(),
      mipmaps:map.generateMipmaps,filter:map.minFilter,
      drawingBuffer:[canvas.width,canvas.height],glError:gl.getError(),
    }
    return {stats,picture:canvas.toDataURL().split(',')[1]}
  },{x,z})
  console.log(stats)
  assert.deepEqual(errors,[])
  assert.equal(stats.glError,0)
  assert.equal(stats.visible,1)
  assert.equal(stats.model,'west crossing')
  assert.equal(stats.atlas,4096)
  assert.equal(stats.anisotropy,stats.hardware)
  assert.ok(stats.mipmaps)
  writeFileSync(new URL('reach-flight.png',import.meta.url),Buffer.from(picture,'base64'))
} finally {await browser.close()}
