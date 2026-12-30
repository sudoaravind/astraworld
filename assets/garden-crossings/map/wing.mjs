// Exercise the live game at the scale of the bird. Step the real chase
// camera through the deck orbit, then walk a lens along individual joints.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { chromium } from '../../sunbird/.work/node_modules/playwright-core/index.mjs'
import { bridges, scale, west, north } from '../../../web/gardens/plan.mjs'

const origin=process.env.GAME_URL || 'http://127.0.0.1:8080/'
const dir=process.env.SCRATCH?'../.work/':''
const name=process.argv[2] || 'west', i=['west','east','south'].indexOf(name)
const [a,b,c,d,rise]=bridges[i], L=scale*Math.hypot(c-a,d-b)
const x=west((a+c)/2), z=north((b+d)/2), yaw=Math.PI-Math.atan2(d-b,c-a)
const h=[5.5625,4.978125,4.425][i], bank=[1.1625,1.25625,1.225][i]
const top=u=>h-4*rise*(u/L)**2-(i===1?.15625*u/L:0)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:600,height:340},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if((m.type()==='error' && !m.location().url.endsWith('favicon.ico')) || /crossing skyline|base crossing paint/.test(m.text())){
      console.error(m.location().url,m.text().slice(0,800));errors.push(m.text().slice(0,800))
    }
  })
  await page.route('**/main.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('requestAnimationFrame(frame)','')
      .replace('frame(performance.now())','window.shot={frame,scene,renderer,camera,gardens,game,bird,water,canvas,orbit};frame(performance.now())')
    await route.fulfill({response,body})
  })
  await page.goto(origin+'?start=bridge-'+name,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.shot || document.querySelector('#load').textContent.startsWith('Could not load'))
  assert.deepEqual(errors,[])
  const mark=process.env.MARK || 'near'
  async function shot(key,eye,target,pitch){
    if(process.env.ONLY && !process.env.ONLY.split(',').includes(key))return
    const {picture,stats}=await page.evaluate(({name,eye,target,pitch,x,z,yaw})=>{
      const {frame,scene,renderer,camera,gardens,game,bird,water,canvas,orbit}=window.shot
      const point=([a,y,b])=>[x+a*Math.cos(yaw)+b*Math.sin(yaw),y,z-a*Math.sin(yaw)+b*Math.cos(yaw)]
      const [X,Y,Z]=point(eye)
      Object.assign(game,{x:X,y:Y,z:Z,heading:-Math.PI/2-yaw,chase:-Math.PI/2-yaw,pitch:0,bank:0})
      if(pitch!=null){
        if(gardens.blocked(X,Y,Z))throw Error('obstructed bird')
        orbit.pitch=pitch
        frame(performance.now())
      }else{
        camera.position.set(X,Y,Z)
        camera.lookAt(...point(target))
        bird.player.visible=false
        const river=gardens.update(camera,camera.position,false,0)
        water(camera,game,river,0)
        renderer.render(scene,camera)
      }
      const model=scene.getObjectByName(name+' crossing')
      const {pigment,crossingBrush}=model.children[0].material.uniforms
      const sheet=crossingBrush.value
      if(!sheet.generateMipmaps || sheet.anisotropy!==pigment.value.anisotropy)throw Error('Brush filtering')
      const stats={visible:model.visible,tex:pigment.value.image.width,brush:sheet.image.width,
        err:renderer.getContext().getError(),size:[canvas.width,canvas.height]}
      return {picture:canvas.toDataURL().split(',')[1],stats}
    },{name,eye,target,pitch,x,z,yaw})
    assert.deepEqual(errors,[])
    assert.ok(stats.visible && stats.tex===4096 && stats.brush===1024 && !stats.err)
    writeFileSync(new URL(dir+name+'-'+key+'-'+mark+'.png',import.meta.url),Buffer.from(picture,'base64'))
    console.log(name,key,stats)
  }
  for(const [key,u,pitch] of [['glide',2.745,.62],['wing',2.84,.86],['bank',2.917,1.01]]){
    await shot(key,[u,top(u)+.159,.36],null,pitch)
  }
  await shot('plank',[-.44,top(-.44)+.175,-.48],[-.385,top(-.385),-.495])
  await shot('rail',[3.16,top(3.16)+1.35,1.865],[3.53,top(3.53)+1.082,2.049])
  await shot('foot',[-L/2+.385,bank+.321,2.731],[-L/2+.734,bank+.086,2.34])
  await shot('soffit',[-2.64,top(-2.64)-1.016,.071],[-2.03,top(-2.03)-.586,-.137])
  await shot('joint',[-.24,h+.88,2.799],[0,h+.774,2.21])
  await shot('post',[-L*.1+.53,1.95,2.43],[-L*.1,1.94,1.97])
  // Slide along the grain by exactly 12 projected pixels. Check the same
  // physical patch after the move as well as the same screen coordinates.
  const motion=await page.evaluate(name=>{
    const {scene,camera,renderer,canvas,bird,gardens,game,water}=window.shot
    const model=scene.getObjectByName(name+' crossing')
    const deck=model.children.find(m=>m.name.includes('Deck_boards')).geometry
    const point=k=>model.localToWorld(camera.position.clone().fromBufferAttribute(deck.attributes.position,deck.index.getX(k)))
    let p,n,t
    for(let j=0;j<deck.index.count;j+=3){
      const a=point(j),b=point(j+1),c=point(j+2)
      if(a.y<model.position.y+3 || a.distanceTo(b)<4 || b.distanceTo(c)>.4)continue
      t=b.sub(a).normalize()
      n=t.clone().cross(c.clone().sub(a)).normalize()
      if(n.y<.999)continue
      p=a.lerp(c,.5).addScaledVector(t,.44)
      break
    }
    if(!p)throw Error('No crown plank')
    bird.player.visible=false
    camera.up.copy(n).cross(t)
    const W=144,H=84,shift=12,gl=renderer.getContext()
    return [.15,.45,1].map(metres=>{
      const step=2*metres*Math.tan(camera.fov*Math.PI/360)/canvas.height
      function slide(pixels){
        const target=p.clone().addScaledVector(t,pixels*step)
        camera.position.copy(target).addScaledVector(n,metres)
        camera.lookAt(target)
        const river=gardens.update(camera,camera.position,false,0)
        water(camera,game,river,0)
        renderer.render(scene,camera)
        const out=new Uint8Array(W*H*4)
        gl.readPixels((canvas.width-W)/2,(canvas.height-H)/2,W,H,gl.RGBA,gl.UNSIGNED_BYTE,out)
        return out
      }
      const a=slide(0),b=slide(shift)
      let surface=0,screen=0
      for(let j=0;j<H;j++)for(let i=0;i<W-shift;i++)for(let c=0;c<3;c++){
        const k=4*(j*W+i)+c
        surface+=Math.abs(a[k+4*shift]-b[k])
        screen+=Math.abs(a[k]-b[k])
      }
      const samples=3*(W-shift)*H
      return {metres,surface:surface/samples,screen:screen/samples}
    })
  },name)
  console.log('Mean channel change during 12 px glide',motion)
  for(const sample of motion)assert.ok(sample.surface<sample.screen*.2 && sample.surface<1)
  writeFileSync(new URL(dir+name+'-motion.json',import.meta.url),JSON.stringify(motion,null,2)+'\n')
  assert.deepEqual(errors,[])
} finally {await browser.close()}
