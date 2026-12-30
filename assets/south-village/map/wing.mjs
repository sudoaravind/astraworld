// Fixed poses in the actual game. Only the test page's frame loop is paused.
import assert from 'node:assert/strict'
import { writeFileSync,mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
const {chromium}=await import(process.env.PLAYWRIGHT || 'playwright-core')
const out=process.env.OUT || fileURLToPath(new URL('.',import.meta.url))
const prefix=process.env.PREFIX || 'wing-'
const origin=process.env.GAME_URL || 'http://localhost:8080/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
mkdirSync(out,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:576,height:360},deviceScaleFactor:1})
  const errors=[]
  if(process.env.LOCAL_MODELS)await page.route('**/models/**/*.glb',route=>{
    const file=new URL(route.request().url()).pathname
    return route.fulfill({path:fileURLToPath(new URL('../../../web'+file,import.meta.url))})
  })
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',e=>{
    if((e.type()==='error' || /skyline model|Village brush|GL_INVALID/.test(e.text())) && !e.location().url.endsWith('/favicon.ico')){
      console.error(e.location().url,e.text())
      errors.push(e.text())
    }
  })
  await page.route('**/main.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('requestAnimationFrame(frame)','')
      .replace('game.frame(dt, controls())','game.frame(dt, window.stick || controls())')
      .replace('frame(performance.now())','window.view={frame,scene,renderer,game,bird,water,gardens,camera,canvas,orbit};frame(performance.now())')
    await route.fulfill({response,body})
  })
  if(process.env.BEFORE){
    for(const file of ['gardens/village.mjs','models/south-village/*.glb']){
      await page.route('**/'+file,route=>route.fulfill({
        contentType:file.endsWith('.mjs')?'text/javascript':'model/gltf-binary',
        path:join(process.env.BEFORE,route.request().url().split('/').at(-1))}))
    }
  }
  await page.goto(origin+'?start=village')
  await page.waitForFunction(()=>window.view||document.querySelector('#load').innerText.includes('Could not load'),null,{timeout:60000})
  assert.deepEqual(errors,[])
  await page.evaluate(async ()=>{
    const homes=[]
    window.view.scene.traverse(m=>{if(m.name.startsWith('South village · ')&&!m.name.includes('footings'))homes.push(m)})
    window.view.homes=homes
    await Promise.all(homes.map(m=>window.view.gardens.loadVillage(m.position)))
  })
  const poses=[
    ['flight',7,[.1,4.464,.22],null],
    ['roof',7,[.1,4.407,.34],[.12,4.226,.25]],
    ['ridge',7,[.32,5.495,-.53],[-.27,5.233,-1.04]],
    ['post',7,[2.27,1.22,3.113],[2.25,1.265,2.674]],
    ['floor',7,[-1.82,.705,2.508],[-1.95,.43,2.22]],
    ['chalk',7,[-.353,.642,2.448],[-.301,.43,2.313]],
    ['pull',7,[.12,1.57,1.45],[.137,1.51,1.015]],
    ['plaster',7,[-1.983,1.94,1.216],[-1.903,1.945,.945]],
    ['straw',8,[.18,3.969,1.926],[.35,3.699,1.725]],
    ['grain',11,[-1.412,1.235,2.47],[-2,.89,1.77]],
  ]
  const report={}
  for(const [key,id,eye,target] of poses){
    if(process.env.ONLY && !process.env.ONLY.split(',').includes(key))continue
    const result=await page.evaluate(({id,eye,target})=>{
      const {scene,renderer,game,bird,water,gardens,camera,canvas,homes,orbit,frame}=window.view
      const house=homes[id]
      const point=xyz=>house.localToWorld(camera.position.clone().set(...xyz))
      if(target){
        camera.position.copy(point(eye))
        camera.lookAt(point(target))
        bird.player.visible=false
        const river=gardens.update(camera,camera.position,false,0)
        water(camera,{...camera.position,ticks:0},river,0)
        renderer.render(scene,camera)
      }else{
        const p=point(eye)
        const heading=Math.PI-house.rotation.y
        Object.assign(game,{x:p.x,y:p.y,z:p.z,heading,chase:heading,pitch:0})
        Object.assign(orbit,{pitch:.45,yaw:.3})
        frame(performance.now())
      }
      const brush=house.material.uniforms.villagePaint?.value
      const data={size:[canvas.width,canvas.height],webgl:renderer.getContext().getError(),house:house.name,
        eye:house.worldToLocal(camera.position.clone()).toArray(),target,fov:camera.fov,
        brush:brush && [brush.image.width,brush.anisotropy,brush.generateMipmaps],
        texture:house.material.uniforms.pigment.value.image.width}
      return {data,png:canvas.toDataURL().split(',')[1]}
    },{id,eye,target})
    report[key]=result.data
    console.log(key,result.data.size,result.data.texture)
    assert.equal(result.data.webgl,0)
    assert.ok(result.data.texture>1024)
    if(!process.env.BEFORE)assert.ok(result.data.brush?.[0]===1536 && result.data.brush[2])
    writeFileSync(join(out,prefix+key+'.png'),Buffer.from(result.png,'base64'))
  }
  if(process.env.MOTION){
    const frames=fileURLToPath(new URL('../.work/glide/',import.meta.url))
    mkdirSync(frames,{recursive:true})
    await page.setViewportSize({width:480,height:300})
    await page.waitForFunction(()=>window.view.canvas.width===960)
    // Track a 12 by 8 cm patch of the roof in local metres. Sample the
    // same 1,271 points in each moving frame, independent of screen pixels.
    report.orbit=await page.evaluate(()=>{
      const {scene,renderer,bird,water,gardens,camera,canvas,homes}=window.view
      const m=homes[7], gl=renderer.getContext(), {width:w,height:h}=canvas
      const slope=1.737/2.345, k=1/Math.hypot(1,slope)
      const point=(x,y,z)=>m.localToWorld(camera.position.clone().set(x,y,z))
      const target=point(.125,3.428+1.07*slope,.26)
      const rgba=new Uint8Array(4*w*h)
      const errors=[]
      let last
      bird.player.visible=false
      for(let i=0;i<=16;i++){
        const a=(i-8)*.058
        camera.position.copy(point(.125+.24*Math.sin(a),target.y-m.position.y+.24*k*Math.cos(a),.26+.24*k*slope*Math.cos(a)))
        camera.lookAt(target)
        const river=gardens.update(camera,camera.position,false,0)
        water(camera,{...camera.position,ticks:0},river,0)
        renderer.render(scene,camera)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
        const rgb=[]
        for(let y=-15;y<=15;y++)for(let x=-20;x<=20;x++){
          const pos=point(.125+.003*x,target.y-m.position.y-.00265*k*y*slope,.26+.00265*k*y).project(camera)
          const u=(pos.x+1)*.5*w-.5,v=(pos.y+1)*.5*h-.5
          const r=Math.floor(u),s=Math.floor(v),dx=u-r,dy=v-s
          if(r<0||s<0||r>w-2||s>h-2)throw Error('Surface sample out of frame')
          for(let c=0;c<3;c++){
            const j=(s*w+r)*4+c
            const at=j=>rgba[j]*(1-dx)+rgba[j+4]*dx
            const value=at(j)*(1-dy)+at(j+w*4)*dy
            if(last)errors.push(Math.abs(value-last[rgb.length]))
            rgb.push(value)
          }
        }
        last=rgb
      }
      errors.sort((a,b)=>a-b)
      return {frames:17,radiusMetres:.24,points:last.length/3,meanChange:errors.reduce((a,b)=>a+b,0)/errors.length,
        p99Change:errors[Math.floor(.99*errors.length)],webgl:gl.getError()}
    })
    console.log('orbit',report.orbit)
    assert.ok(report.orbit.p99Change<5 && report.orbit.webgl===0)
    // A real three-second glide, varying the orbit while the game handles
    // acceleration, camera clearance, collisions, wingbeats and reflections.
    const path=[]
    for(let i=0;i<90;i++){
      const frame=await page.evaluate(i=>{
        const {renderer,game,bird,frame,camera,canvas,orbit,homes}=window.view
        const m=homes[7]
        if(!i){
          const p=m.localToWorld(camera.position.clone().set(-.84,4.464,.22))
          const heading=Math.PI*.5-m.rotation.y
          Object.assign(game,{x:p.x,y:p.y,z:p.z,heading,chase:heading,speed:0,pitch:0,ticks:0})
        }
        const turn=Math.cos(i*Math.PI/89)
        window.stick={thrust:.081}
        Object.assign(orbit,{pitch:.5+.07*turn,yaw:.88+.62*turn})
        frame(1000*i/30)
        const p=m.worldToLocal(bird.player.position.clone())
        return {png:canvas.toDataURL().split(',')[1],p:p.toArray(),webgl:renderer.getContext().getError()}
      },i)
      assert.equal(frame.webgl,0)
      path.push(frame.p)
      writeFileSync(join(frames,i+'.png'),Buffer.from(frame.png,'base64'))
    }
    const heights=path.map(([,y,z])=>(y-3.428-(1.33-z)*1.737/2.345)/Math.hypot(1,1.737/2.345))
    report.gliding={frames:path.length,travel:Math.abs(path.at(-1)[0]-path[0][0]),clearance:[Math.min(...heights),Math.max(...heights)]}
    console.log('glide',report.gliding)
    assert.ok(report.gliding.travel>.9 && Math.min(...heights)>.12)
    execFileSync('ffmpeg',['-v','error','-y','-framerate','30','-i',join(frames,'%d.png'),'-frames:v','90',
      '-an','-c:v','libx264','-threads','2','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',join(out,prefix+'glide.mp4')])
  }
  assert.deepEqual(errors,[])
  writeFileSync(join(out,prefix+'poses.json'),JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}
