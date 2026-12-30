// These are the game's meshes, material, river reflection and flight camera.
// Local east, north and height above the palace datum are in metres.
import {mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {palaceHall} from '../../../web/gardens/plan.mjs'
export async function checkSurface(page){
  await page.evaluate(async hall=>{
    const {game,gardens,bird,camera,renderer,canvas,scene,water}=window.check
    await gardens.loadPalace()
    const near=scene.getObjectByName('Royal Palace · three courts')
    const paint=near.children[0].material
    const grain=paint.uniforms.palaceGrain?.value
    if(!grain?.generateMipmaps || grain.image.width!==1536 ||
       !paint.fragmentShader.includes('palaceSurface(tint*paint.rgb,dist)'))
      throw Error('Missing close paint')
    const point=([x,y,z])=>[hall.x-x,hall.y+z,hall.z+y]
    window.check.surface=({eye,target,name})=>{
      camera.position.set(...point(eye))
      camera.clearViewOffset()
      camera.aspect=canvas.width/canvas.height
      camera.fov=52
      const portrait=name==='walk'
      bird.player.visible=portrait
      if(portrait){
        // Reproduce the crop using the two corner finials of the west pool
        // and the inclinations of the three roof planes as control points.
        const yaw=.23955, pitch=.48328
        const direction=camera.position.clone().set(-Math.sin(yaw),-Math.tan(pitch),Math.cos(yaw))
        camera.lookAt(camera.position.clone().add(direction))
        camera.setViewOffset(3350,1833,1675-1088,916.5-675,2000,1190)
        const perch=camera.position.clone().addScaledVector(direction.setY(-Math.tan(pitch+.065)).normalize(),.245)
        Object.assign(game,perch,{heading:yaw,chase:yaw})
        bird.update(game,.016,false)
      }else camera.lookAt(...point(target))
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      water.update(camera,game,0)
      gardens.update(camera,portrait?bird.player.position:camera.position,false,game.ticks/60)
      renderer.render(scene,camera)
      const gl=renderer.getContext()
      if(gl.getError() || gl.isContextLost())throw Error('WebGL failed on '+name)
      if(!near.visible)throw Error('Wrong palace level')
      if(name==='orbit'){
        const pixels=new Uint8Array(16)
        gl.readPixels(canvas.width/2-1,canvas.height/2-1,2,2,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        return [0,1,2].map(c=>(pixels[c]+pixels[c+4]+pixels[c+8]+pixels[c+12])/4)
      }
      return canvas.toDataURL('image/png').split(',')[1]
    }
  },palaceHall)
  if(process.argv.includes('--pass'))return roofPass(page)
  const prefix=process.env.SERIES || 'surface-'
  const only=process.env.SHOTS?.split(',')
  const views=[
    ['walk',[-58.644,-13.427,9.576]],
    ['tile',[-57.12,-6.06,5.54],[-57.01,-5.53,5.29]],
    ['lip',[-57.32,-6.04,5.208],[-57.18,-5.86,5.121]],
    ['ridge',[-56.8,-3.74,6.924],[-56.45,-3.2,6.825]],
    ['paving',[-55.08,8.72,.51],[-54.7,9.42,.03]],
    ['wood',[1.52,-6.65,3.06],[2.15,-6.39,2.96]],
    ['sill',[.3,-6.56,1.28],[.5,-5.98,1.04]],
    ['steps',[-53.56,10.15,.46],[-53.33,10.77,-.17]],
    ['hall',[12.92,-7,7.83],[13.39,-5.99,7.22]],
    ['side',[-26.19,20.77,6.12],[-25.71,21.03,5.66]],
  ]
  for(const [name,eye,target] of views){
    if(only && !only.includes(name))continue
    const data=await page.evaluate(p=>window.check.surface(p),{eye,target,name})
    writeFileSync(new URL(prefix+name+'.png',import.meta.url),Buffer.from(data,'base64'))
    console.log(name)
  }
}

async function roofPass(page){
  const dir=new URL('../cache/roof/',import.meta.url)
  mkdirSync(dir,{recursive:true})
  const sample=p=>page.evaluate(v=>window.check.surface(v),p)
  // Look back at one point on the middle pitch from nine angles. Large
  // changes in the centre pixel would indicate that the paint is swimming.
  const t=(-5.47+7.005)/3.845
  const target=[-57.06,-5.47,4.63+2.06092*(.72*t+.28*(1.01*t-.31*.7))]
  const samples=[]
  for(let i=-4;i<=4;i++){
    const yaw=i*.21
    samples.push(await sample({name:'orbit',target,
      eye:[target[0]+.29*Math.sin(yaw),target[1]-.29*Math.cos(yaw),target[2]+.39]}))
  }
  const drift=[0,1,2].map(c=>{
    const values=samples.map(rgb=>rgb[c])
    return Math.max(...values)-Math.min(...values)
  })
  console.log('Centre RGB range on orbit',drift)
  assert.ok(Math.max(...drift)<5)
  // Cross both pitch changes, dipping just over the clay at mid-flight.
  const height=y=>{
    const v=(y+7.005)/3.845
    return 4.63+2.06092*(.72*v+.28*v*v)
  }
  for(let i=0;i<96;i++){
    const u=i/95,arc=Math.sin(u*Math.PI)
    const x=-58.32+2.13*u,y=-7.02+2.96*u,h=1.05-.852*arc
    const eye=[x,y,height(y)+h]
    const look=[x+(.61-u)*h*1.7,y+.865*h,height(y+.865*h)]
    const data=await sample({eye,target:look,name:'flight'})
    writeFileSync(new URL(String(i).padStart(3,'0')+'.png',dir),Buffer.from(data,'base64'))
  }
  execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','24','-i','%03d.png',
    '-frames:v','96','-an','-c:v','libx264','-threads','2','-crf','14','-pix_fmt','yuv420p',
    '-movflags','+faststart','../../map/roof-pass.mp4'],{cwd:dir})
}
