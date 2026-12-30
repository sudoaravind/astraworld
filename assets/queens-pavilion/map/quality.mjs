// Capture the actual game framebuffer. Only the test page has a manual clock.
// A local baseline directory can substitute an earlier pair of GLBs and module.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pavilionSite } from '../../../web/gardens/plan.mjs'
const {chromium} = await import(process.env.PLAYWRIGHT || '../../sunbird/.work/node_modules/playwright-core/index.mjs')
const origin = process.env.GAME_URL || 'http://127.0.0.1:8080/'
const baseline = process.env.BASELINE
const out = process.env.OUT || fileURLToPath(new URL('../work/quality/',import.meta.url))
const balanced = !!process.env.BALANCED
const frames = Number(process.env.FRAMES || 0)
assert.ok(!frames || (frames>=4 && !(frames%2)))
mkdirSync(out,{recursive:true})
function save(name,data) {
  writeFileSync(resolve(out,name+'.png'),Buffer.from(data,'base64'))
}
const browser = await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try {
  const page = await browser.newPage({viewport:{width:608,height:372},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message); console.error(e.message)})
  page.on('requestfailed',r=>console.error(r.failure().errorText,r.url()))
  page.on('console',m=>{
    if (m.type()==='error' && !m.location().url.endsWith('/favicon.ico')) {errors.push(m.text()); console.error(m.text())}
  })
  await page.route('**/main.js',async route=>{
    const response = await route.fetch()
    const body = (await response.text()).replace('requestAnimationFrame(frame)','')
      .replace('frame(performance.now())','window.probe={scene,bird,camera,water,renderer,game,orbit,gardens,canvas,frame};frame(0)')
    await route.fulfill({response,body})
  })
  if (baseline) {
    for (const [path,name] of [['gardens/pavilion.mjs','pavilion.mjs'],['models/queens-pavilion.glb','Reedwater-skyline.glb'],['models/queens-pavilion-close.glb','Reedwater.glb']]) {
      await page.route('**/'+path,r=>r.fulfill({path:resolve(baseline,name),contentType:name.endsWith('glb')?'model/gltf-binary':'text/javascript'}))
    }
  }
  await page.goto(origin+'?start=pavilion'+(balanced?'&quality=balanced':''))
  await page.waitForFunction(()=>window.probe || document.querySelector('#load')?.textContent.startsWith('Could not load'),null,{timeout:60000})
  assert.deepEqual(errors,[])
  const report = await page.evaluate(site=>{
    const {scene,camera,water,game,bird,renderer,canvas,orbit,gardens,frame}=window.probe
    const close=scene.getObjectByName('Queen’s Garden · pavilion')
    const far=scene.getObjectByName('Queen’s Garden · pavilion · skyline')
    const base=gardens.height(site.x,site.z)
    const pos=([east,up,south])=>[site.x-east,up+base,site.z-south]
    const gl=renderer.getContext()
    const read=()=>{
      const code=gl.getError()
      if (code) throw Error('WebGL error '+code)
      return canvas.toDataURL().split(',')[1]
    }
    window.probe.view=(eye,target)=>{
      bird.player.visible=false
      camera.position.set(...pos(eye))
      camera.lookAt(...pos(target))
      const river=gardens.update(camera,camera.position,false,0)
      water(camera,game,river,0)
      renderer.render(scene,camera)
      return read()
    }
    window.probe.fly=([east,height,south],heading,tilt,time)=>{
      const [x,y,z]=pos([east,height,south])
      if (gardens.blocked(x,y,z)) throw Error('Flight obstructed at '+[x,y,z])
      Object.assign(game,{x,y,z,heading,chase:heading})
      orbit.pitch=tilt
      frame(time)
      return read()
    }
    const material=close.children[0].material, atlas=material.uniforms.pigment.value
    const ext=gl.getExtension('EXT_texture_filter_anisotropic')
    const max=ext ? gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1
    const levels=[]
    for (const distance of [87,72,42,52,59,81,84,28]) {
      camera.position.set(...pos([0,0,distance]))
      gardens.update(camera,camera.position,false,0)
      if (close.visible===far.visible) throw Error('Expected exactly one pavilion')
      levels.push(close.visible)
    }
    return {levels,texture:[atlas.image.width,atlas.image.height],mips:atlas.generateMipmaps,
      anisotropy:atlas.anisotropy,max,space:atlas.colorSpace,
      finish:material.fragmentShader.includes('pavilionPaint(pigment,strokes'),
      draws:[close.children.length,far.children.length],bound:[canvas.width,canvas.height]}
  },pavilionSite)
  console.log(report)
  assert.deepEqual(report.levels,baseline||balanced ? [false,false,true,true,false,false,false,true] : [false,true,true,true,true,true,false,true])
  assert.deepEqual(report.texture,[4096,4096])
  assert.deepEqual(report.draws,[7,1])
  assert.ok(report.mips && report.space==='srgb')
  if (!balanced) assert.equal(report.anisotropy,report.max)
  if (!baseline) assert.ok(report.finish)
  const views = {
    clay:[[-3.23,6.03,5.48],[-3.12,5.31,4.98]],
    hip:[[-4.76,6.57,4.8],[-4.63,5.95,4.01]],
    deck:[[-3.56,.766,6.86],[-3.5,.273,6.23]],
    post:[[-3.45,2.1,5.55],[-3.14,2.31,4.98]],
    rail:[[-2.42,3.56,5.59],[-2.72,3.68,5.06]],
    tile:[[-3.17,5.659,5.06],[-3.15,5.2,4.92]],
    tread:[[-2.11,.32,7.58],[-2.12,.15,7.21]],
    pave:[[-3.65,.46,6.49],[-3.67,.27,6.28]],
  }
  if (!balanced) for (const [key,view] of Object.entries(views)) {
    save(key,await page.evaluate(args=>window.probe.view(...args),view))
  }
  // Move by exactly 32 framebuffer pixels on a level flagstone 15 cm below
  // the lens. At the same surface points the paint should travel with the stone.
  const drift = await page.evaluate(()=>{
    const {camera,renderer,view}=window.probe
    const gl=renderer.getContext(), shift=32
    const width=gl.drawingBufferWidth, height=gl.drawingBufferHeight
    const metres=2*.15*Math.tan(camera.fov*Math.PI/360)*shift/height
    camera.up.set(0,0,1)
    function read(x) {
      view([x,.4225,6.23],[x,.2725,6.23])
      const data=new Uint8Array(4*width*height)
      gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data)
      return data
    }
    const a=read(-3.56),b=read(-3.56+metres)
    camera.up.set(0,1,0)
    let aligned=0,unshifted=0,n=0
    for (let y=16;y<height-16;y++) for (let x=16;x<width-shift-16;x++) {
      for (let c=0;c<3;c++) {
        const i=4*(width*y+x)+c
        aligned+=Math.abs(a[i+4*shift]-b[i])
        unshifted+=Math.abs(a[i]-b[i])
        n++
      }
    }
    return {aligned:aligned/n,unshifted:unshifted/n}
  })
  console.log('15 cm deck tracking, mean channel difference',drift)
  assert.ok(drift.aligned<.5 && drift.aligned<drift.unshifted*.25)
  const fly = (...args)=>page.evaluate(p=>window.probe.fly(...p),args)
  save('sunbird',await fly([-2.32,6.43,3.47],Math.PI/2,.91,0))
  save('low',await fly([-3.59,.473,6.23],.79,.78,0))
  for (let i=0;i<frames;i++) {
    // An eastward orbit just over the tile laps and an oblique pass across the deck.
    const roof=i<frames/2
    const t=(i%(frames/2))/(frames/2-1)
    const eye=roof ? [-3.33+2.13*t,6.43,3.47] : [-4.2+1.79*t,.473,6.5-.24*t]
    save('pass-'+String(i).padStart(3,'0'),await fly(eye,Math.PI/2+.46*(t-.5),.80+.16*Math.sin(Math.PI*t),i*1000/24))
  }
  assert.deepEqual(errors,[])
  console.log('WebGL, flight, material and streaming checks passed',out)
} finally {
  await browser.close()
}
