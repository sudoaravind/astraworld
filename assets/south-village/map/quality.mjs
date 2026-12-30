// Compare the two real village levels inside one test-only, paused game.
// The old 39 m exit distance is exceeded by every house in the paired view.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { villageSites } from '../../../web/gardens/village.mjs'
import { west,north } from '../../../web/gardens/plan.mjs'
const { chromium }=await import(process.env.PLAYWRIGHT || 'playwright-core')
const root=new URL('.',import.meta.url)
const origin=process.env.GAME_URL || 'http://localhost:8080/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:864,height:540},deviceScaleFactor:1})
  const errors=[], requests=[]
  if(process.env.LOCAL_MODELS)await page.route('**/models/**/*.glb',route=>{
    const file=new URL(route.request().url()).pathname
    return route.fulfill({path:fileURLToPath(new URL('../../../web'+file,import.meta.url))})
  })
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{
    if((e.type()==='error' || e.text().includes('skyline model')) && !e.location().url.endsWith('/favicon.ico'))errors.push(e.text())
  })
  page.on('response',r=>{if((r.url().includes('/models/south-village/') || r.url().endsWith('/village-grain.png')) && r.ok())requests.push(r.url().split('/').pop())})
  await page.route('**/main.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('requestAnimationFrame(frame)','')
      .replace('frame(performance.now())','window.view={frame,scene,renderer,game,bird,water,gardens,camera,canvas};frame(performance.now())')
    await route.fulfill({response,body})
  })
  await page.route('**/gardens/village.mjs',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('function update(p,aerial){','function update(p,aerial){if(window.skyline)aerial=true;')
    await route.fulfill({response,body})
  })
  await page.goto(origin+'?start=village')
  await page.waitForFunction(()=>window.view || document.querySelector('#load').innerText.includes('Could not load'),null,{timeout:60000})
  assert.deepEqual(errors,[])
  const eye=[west(645),14,north(1044)], target=[west(653),3,north(889)]
  const distances=villageSites.map(([,u,v])=>Math.hypot(eye[0]-west(u),eye[1]-3.7,eye[2]-north(v)))
  assert.ok(Math.min(...distances)>39)
  const stats={}
  for(const label of ['skyline','rice-lane','threshold']){
    if(label==='threshold'){
      // Match the Blender proof's exact raster, aspect and lens.
      await page.setViewportSize({width:795,height:498})
      await page.waitForFunction(()=>window.view.canvas.width===1590 && window.view.canvas.height===996)
    }
    const result=await page.evaluate(({label,eye,target})=>{
      const {scene,renderer,game,bird,water,gardens,camera,canvas}=window.view
      const homes=[]
      scene.traverse(m=>{if(m.name.startsWith('South village · ') && !m.name.includes('footings'))homes.push(m)})
      window.skyline=label==='skyline'
      bird.player.visible=false
      if(label==='threshold'){
        const point=(x,y,z)=>homes[7].localToWorld(camera.position.clone().set(x,y,z))
        camera.position.copy(point(-.836,1.47,3.781))
        camera.lookAt(point(.716,1.35,.92))
        camera.fov=Math.atan(18/31/camera.aspect)*360/Math.PI
        camera.updateProjectionMatrix()
      }else{
        camera.position.set(...eye)
        camera.lookAt(...target)
      }
      const p=camera.position
      const river=gardens.update(camera,p,false,0)
      water(camera,{...p,ticks:0},river,0)
      renderer.render(scene,camera)
      const textures=homes.map(m=>m.material.uniforms.pigment.value)
      const widths=textures.map(t=>t.image.width)
      const data={size:[canvas.width,canvas.height],webgl:renderer.getContext().getError(),
        atlas:[...new Set(widths)].sort(),mipmaps:textures.every(t=>t.generateMipmaps),
        focus:widths[label==='threshold'?7:11],
        anisotropy:[...new Set(textures.map(t=>t.anisotropy))],full:widths.filter(w=>w>1024).length,
        houses:homes.length,triangles:homes.reduce((sum,m)=>sum+m.geometry.index.count/3,0)}
      return {data,png:canvas.toDataURL().split(',')[1]}
    },{label,eye,target})
    stats[label]=result.data
    console.log(label,JSON.stringify(result.data))
    assert.equal(result.data.houses,22)
    assert.equal(result.data.webgl,0)
    assert.ok(result.data.mipmaps)
    writeFileSync(new URL(label+'.png',root),Buffer.from(result.png,'base64'))
  }
  assert.equal(stats.skyline.full,0)
  assert.ok(stats['rice-lane'].full>=8)
  assert.equal(stats['rice-lane'].focus,3072)
  assert.equal(stats.threshold.focus,3072)
  assert.equal(requests.length,11)
  assert.equal(new Set(requests).size,11)
  assert.deepEqual(errors,[])
  writeFileSync(new URL('quality.json',root),JSON.stringify({eye,target,minimumDistance:Math.min(...distances),...stats},null,2)+'\n')
}finally{await browser.close()}
