// Use the actual game loop at fixed points on the playable flight paths.
// Each row specifies east, height over the paving, south, heading, pitch and orbit yaw.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { lotusCourt, court } from '../../../web/gardens/plan.mjs'
const {chromium}=await import(process.env.PLAYWRIGHT || 'playwright-core')
const origin=process.env.GAME_URL || 'http://127.0.0.1:8080/'
const out=process.env.OUT || fileURLToPath(new URL('./near',import.meta.url))
const errors=[],only=process.argv.slice(2)
const west=-Math.PI/2
const shots={
  clay:[-46.43,4.85,15.32,west,.86,.25],
  eave:[-45.98,4.65,15.54,0,.84,-.28],
  ridge:[-47.80,5.56,14.66,0,1,-.04],
  hip:[-46.95,5.39,-34.65,0,.63,-.25],
  feet:[-47.89,.55,15.47,.16,1.03,0],
  shaft:[-46.44,1.876,14.08,1.59,.09,.14],
  step:[-46.63,.85,14.14,1.42,.04,-.01],
  gate:[-49.34,2.46,21.51,west,.08,.03],
  wood:[-46.83,3.26,12.6,1.53,-.88,0],
  teak:[-47.41,3.75,12.55,0,-1,.44],
  lintel:[-45.7,3.17,14.93,0,-.5,.15],
  fresco:[-49.55,2.16,15.65,west,-.06,.12],
  seat:[-51.32,1.91,64.99,.08,.55,.11],
  copper:[-34.02,6.92,22.15,1.6,.61,.15],
  stair:[-36.51,1.0,22.1,1.56,.29,.23],
}
mkdirSync(out,{recursive:true})
const preview=!!process.env.DRAFT
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
try{
  const page=await browser.newPage({viewport:{width:preview?480:840,height:preview?300:525},deviceScaleFactor:1})
  page.setDefaultTimeout(50000)
  page.on('response',r=>{if(r.status()>=400)console.warn(r.status(),r.url())})
  page.on('requestfailed',r=>console.warn(r.url(),r.failure()))
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{
    if((m.type()==='error'||m.text().includes('skyline')) && !m.location().url.endsWith('/favicon.ico')){
      errors.push(m.text());console.log(m.text())
    }
  })
  const web=new URL('../../../web/',import.meta.url)
  if(process.env.STATIC)await page.route(origin+'**',route=>{
    const file=new URL('.'+new URL(route.request().url()).pathname,web)
    assert.ok(file.href.startsWith(web.href))
    if(file.href===web.href)return route.fulfill({path:fileURLToPath(new URL('index.html',web))})
    return route.fulfill({path:fileURLToPath(file)})
  })
  await page.route('**/main.js',async route=>{
    const main=process.env.STATIC ? readFileSync(new URL('main.js',web),'utf8') : await (await route.fetch()).text()
    const body=main.replace('requestAnimationFrame(frame)','')
      .replace('frame(performance.now())','window.fly={scene,camera,game,renderer,canvas,bird,gardens,orbit,frame,T};frame(0)')
    await route.fulfill({contentType:'text/javascript',body})
  })
  await page.goto(origin+'?start=cloister')
  await page.waitForFunction(()=>!!window.fly)
  for(const [key,pose] of Object.entries(shots)){
    if(only.length && !only.includes(key))continue
    const {data,blocked}=await page.evaluate(async({pose,lotusCourt,court})=>{
      const {game,canvas,gardens,frame,orbit}=window.fly
      const [e,h,s,heading,pitch,yaw]=pose
      Object.assign(game,{x:lotusCourt.x-e,y:court+h,z:lotusCourt.z-s,heading,chase:heading,ticks:127})
      Object.assign(orbit,{pitch,yaw})
      await gardens.loadPrecinct(game)
      frame(0)
      const blocked=gardens.blocked(game.x,game.y,game.z)
      const gl=canvas.getContext('webgl2')
      if(gl.getError() || gl.isContextLost())throw Error('WebGL render error')
      return {data:canvas.toDataURL().split(',')[1],blocked}
    },{pose,lotusCourt,court})
    writeFileSync(join(out,key+'.png'),Buffer.from(data,'base64'))
    console.log(key,blocked?'Blocked':'Clear')
    assert.ok(!blocked,key+' must be reachable')
  }
  if(only.includes('flight')){
    // Sample the same material points in successive real chase-camera frames.
    // Barycentric coordinates avoid guessing the elevation of a fluted pan.
    await page.evaluate(async({lotusCourt,court})=>{
      const {T,scene,game,gardens,orbit,frame}=window.fly
      Object.assign(game,{x:lotusCourt.x+46.19,y:court+4.86,z:lotusCourt.z-17.2,heading:0,chase:0})
      Object.assign(orbit,{pitch:1.09,yaw:-.18})
      await gardens.loadPrecinct(game)
      frame(0)
      const walk=scene.getObjectByProperty('name','Lotus Court · Walk -47.85,14.02')
      const {index,attributes:{position:p,_reed}}=walk.geometry
      if(!walk.material.fragmentShader.includes('linearPaint=courtSurface(') ||
         !walk.material.uniforms.courtPlate.value.generateMipmaps)throw Error('Missing surface paint')
      const anchors=[]
      const v=i=>new T.Vector3().fromBufferAttribute(p,i)
      for(let i=0;i<index.count;i+=3){
        const j=index.getX(i)
        if(Math.round(_reed.getZ(j)*32767/2000)!==4 || p.getZ(j)<0)continue
        const a=v(j),b=v(index.getX(i+1)),c=v(index.getX(i+2))
        for(let n=1;n<85;n++){
          const u=n/86
          const pt=a.clone().lerp(b,.53).lerp(c,u)
          const world=pt.applyMatrix4(walk.matrixWorld)
          if(Math.abs(world.x-game.x)<.49 && Math.abs(world.z-game.z-1)<2.5)
            anchors.push(world)
        }
      }
      if(anchors.length<100)throw Error('No exposed pan anchors')
      Object.assign(window.fly,{anchors,errors:[],start:game.z,last:new Map()})
    },{lotusCourt,court})
    await page.keyboard.down('w')
    for(let i=0;i<36;i++){
      const data=await page.evaluate(i=>{
        const {anchors,camera,canvas,frame,game,orbit,gardens,T,errors,last}=window.fly
        orbit.yaw=-.18+.36*i/35
        frame((i+1)*1000/60)
        if(gardens.blocked(game.x,game.y,game.z))throw Error('Roof collision')
        const gl=canvas.getContext('webgl2')
        const w=canvas.width,h=canvas.height
        const frameData=new Uint8Array(4*w*h)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,frameData)
        const pt=new T.Vector3()
        for(const q of anchors){
          pt.copy(q).project(camera)
          // Omit the bird, wings and the border of the screen.
          if(pt.z>1 || pt.z<0 || Math.abs(pt.x)>.95 || Math.abs(pt.y)>.94 ||
             (Math.abs(pt.x)<.38 && pt.y<.16)){
            last.delete(q)
            continue
          }
          const x=w*.5*(1+pt.x)-.5,y=h*.5*(1+pt.y)-.5
          const p=((x|0)+w*(y|0))*4,fx=x%1,fy=y%1
          function light(k){
            return .27*frameData[k]+.62*frameData[k+1]+.11*frameData[k+2]
          }
          const l=(1-fy)*((1-fx)*light(p)+fx*light(p+4))+
                   fy*((1-fx)*light(p+4*w)+fx*light(p+4*w+4))
          if(last.has(q))errors.push(Math.abs(l-last.get(q)))
          last.set(q,l)
        }
        return canvas.toDataURL().split(',')[1]
      },i)
      writeFileSync(join(out,'flight-'+String(i).padStart(2,'0')+'.png'),Buffer.from(data,'base64'))
    }
    await page.keyboard.up('w')
    const stats=await page.evaluate(()=>{
      const {errors,start,game,canvas}=window.fly
      errors.sort((a,b)=>a-b)
      const delta=q=>Number(errors[Math.floor(q*errors.length)].toFixed(2))
      return {pixels:[canvas.width,canvas.height],frames:36,rotationRadians:.36,
        metres:Number((game.z-start).toFixed(3)),pairedSamples:errors.length,
        absoluteLumaChangeOutOf255:{median:delta(.5),p95:delta(.95),p99:delta(.99)}}
    })
    assert.ok(stats.metres>1.5 && stats.pairedSamples>1000)
    writeFileSync(join(out,'flight.json'),JSON.stringify(stats,null,2)+'\n')
    console.log(stats)
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}
