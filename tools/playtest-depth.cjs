// Run against serve.py. Hold time fixed and move only the eye by half a
// millimetre. At landscape distances this moves edges a fraction of a pixel.
// Competing surfaces used to exchange entire patches of colour on each step.
const assert=require('node:assert/strict')
const launch=require('./playtest-browser.cjs')
const base='http://127.0.0.1:'+(process.argv[2]||8080)+'/?mode=free&quality=balanced'

async function check(browser){
  const page=await browser.newPage({viewport:{width:1024,height:576}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/main.js',async route=>{
    const response=await route.fetch()
    const source=await response.text()
    const body=source.replace('frame(performance.now())',`
      drawFrame(performance.now())
      bird.player.visible=false
      await gardens.prepareView(game)
      const start=camera.position.clone(), forward=camera.getWorldDirection(new T.Vector3())
      window.expose=offset=>{
        camera.position.copy(start).addScaledVector(forward,offset)
        camera.updateMatrixWorld()
        water.update(camera,game,0)
        gardens.update(camera,game,false,0)
        draw(camera,{game,time:0,trails:false})
        return gl
      }
    `)
    assert.notEqual(body,source)
    await route.fulfill({response,body})
  })

  for(const mode of ['paint','plain','fallback']){
    if(mode==='fallback')await page.addInitScript(()=>{
      const get=WebGL2RenderingContext.prototype.getExtension
      WebGL2RenderingContext.prototype.getExtension=function(name){
        return name==='EXT_clip_control'?null:get.call(this,name)
      }
    })
    for(const start of ['default','temple']){
      await page.goto(base+'&start='+start+(mode==='plain'?'&paint=off':''))
      await page.waitForFunction(()=>window.expose,null,{timeout:45000})
      const changes=await page.evaluate(start=>{
        // Sample the skyline and both banks of the temple tank. Exclude
        // foreground water, which bends the reflected image even at rest.
        const gl=window.expose(0)
        const width=gl.drawingBufferWidth, height=gl.drawingBufferHeight
        const [top,bottom]=start==='temple'?[225,400]:[160,316]
        const pixels=new Uint8Array(width*(bottom-top)*4)
        const result=[]
        let last
        for(let i=0;i<6;i++){
          window.expose(i*.0005)
          gl.readPixels(0,height-bottom,width,bottom-top,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
          if(gl.getError()!==gl.NO_ERROR || !pixels.some((v,k)=>k%4===1&&v>100))throw Error('Missing landscape')
          if(last){
            let count=0,total=0
            for(let k=0;k<pixels.length;k+=4){
              const x=(k/4)%width
              if(start==='temple' && x>=410 && x<=665)continue
              total++
              if(Math.abs(pixels[k]-last[k])>16 || Math.abs(pixels[k+1]-last[k+1])>16 ||
                 Math.abs(pixels[k+2]-last[k+2])>16)count++
            }
            result.push(count/total)
          }
          last=pixels.slice()
        }
        return result
      },start)
      assert.deepEqual(errors,[])
      const average=changes.reduce((a,b)=>a+b)/changes.length
      console.log(mode,start,(100*average).toFixed(3)+'% of pixels changed by more than 16/255')
      // Allow ordinary subpixel coverage changes even on the unpainted
      // canvas. Both affected regions originally flashed across ~1% per step.
      assert.ok(average<.004,JSON.stringify(changes))
    }
  }
}

;(async()=>{
  const browser=await launch()
  try{await check(browser)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
