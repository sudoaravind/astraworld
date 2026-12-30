// Start serve.py first. Test real media and input, including the fallbacks
// used when an artist is still recording or a take arrives over a slow link.
const launchBrowser=require('./playtest-browser.cjs')
const assert=require('node:assert/strict')
const path=require('node:path')
const base='http://127.0.0.1:'+(process.argv[2]||8080)+'/campaign.html?mode=story&quality=balanced&rehearse='

// Read the composited pixels, including the dark veil on a long change of
// place. Two advances in quick succession must start on the same picture.
async function checkDissolves(page){
  const cuts=await page.evaluate(async()=>{
    const {makeEdits}=await import('./note/direction.mjs')
    const {PerspectiveCamera,Vector3}=await import('./vendor/three.js')
    return [1,20].map(distance=>{
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=4
      const paint=canvas.getContext('2d')
      const camera=new PerspectiveCamera()
      const edits=makeEdits(canvas,null,true)
      const scene={id:1,root:{}},view={target:new Vector3()}
      const pixel=()=>Array.from(edits.negative().getContext('2d').getImageData(1,1,1,1).data)
      function take(x,colour){
        scene.line={sequence:'test'}
        camera.position.set(x,0,1)
        edits.before(scene,camera,view,false,0)
        paint.fillStyle=colour
        paint.fillRect(0,0,4,4)
      }
      take(0,'red')
      take(distance,'blue')
      edits.before(scene,camera,view,false,distance===1?.077:.264)
      const shown=pixel()
      take(-1,'lime')
      return [shown,pixel()]
    })
  })
  for(const [shown,held] of cuts){
    assert.ok(shown[0]>0&&shown[2]>0,'expected a partial dissolve')
    assert.ok(held.every((v,i)=>Math.abs(v-shown[i])<=2),JSON.stringify({shown,held}))
  }
  console.log('Interrupted camera cuts and changes of place preserve the visible frame')
}

async function check(browser){
  const page=await browser.newPage({viewport:{width:1056,height:594}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',res=>{if(res.status()>=400)errors.push(res.url())})
  const open=id=>page.goto(base+id)
  const title=page.locator('.intertitle .note-line p')
  const video=page.locator('video.note-film')
  const time=()=>video.evaluate(v=>v.currentTime)
  const playing=(after=.16)=>page.waitForFunction(after=>{
    const v=document.querySelector('video:not([hidden])')
    return v?.currentTime>after&&!v.paused&&!v.seeking&&getComputedStyle(v).opacity==='1'
  },after)
  const key=v=>page.keyboard.press(v)
  const button=label=>page.getByRole('button',{name:label,exact:true})
  let holdDownload
  await page.route('**/films/**',async route=>{
    const file=new URL(route.request().url()).pathname.split('/films/').at(-1)
    if(holdDownload&&file.endsWith('.mp4'))await holdDownload
    if(process.env.MASTERS)return route.fulfill({path:path.join(process.env.MASTERS,file)})
    return route.continue()
  })
  await open(2)
  await title.waitFor()
  assert.equal(await title.textContent(),'Three years later')
  // The first shot can stay live if the decoder is cold. Set the hold
  // while the title is present, then check pause on the first moving shot.
  await key('p')
  await page.waitForFunction(()=>{
    const v=document.querySelector('video')
    return v?.paused&&v.currentTime>3.7&&!v.seeking
  })
  assert.ok(await title.isVisible())
  await key('Enter')
  await playing(4.01)
  assert.ok(!(await title.isVisible()))
  await key('Escape')
  await page.waitForFunction(()=>document.querySelector('video')?.paused)
  const paused=await time()
  await page.waitForTimeout(240)
  assert.ok(Math.abs(await time()-paused)<.055)
  await key('Escape')
  await page.locator('#note-ui dialog').waitFor({state:'hidden'})
  await playing(paused+.044)
  await key('k')
  await video.waitFor({state:'detached'})
  console.log('Pause, manual hold, seek and skip passed')

  await open(2)
  await playing()
  // Visibility events can be the last task before a mobile tab freezes.
  // Verify pause in the event, without giving requestAnimationFrame a turn.
  assert.ok(await page.evaluate(()=>{
    const film=document.querySelector('video.note-film')
    const moving=!film.paused
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
    const paused=film.paused
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
    return moving&&paused
  }))
  await button('Resume').click()
  await playing(.3)
  console.log('Switching away stops the decoder and resumes on request')

  // Releasing the GPU must also hold sound, captions and the decoder.
  // Some WebKit builds omit the extension for simulating this event.
  const interrupt=await page.evaluate(()=>{
    const canvas=document.querySelector('canvas')
    const extension=canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
    if(!extension)return false
    window.restoreDevice=()=>extension.restoreContext()
    extension.loseContext()
    return true
  })
  if(interrupt){
    await button('Reload game').waitFor()
    // With a cold decoder, the first visible film frame can be the
    // reverse after the live title. Hold whichever shot was showing.
    const held=await time()
    const words=page.locator('.note-line p')
    const caption=await words.textContent()
    await key('Escape')
    assert.ok(await button('Resume').isHidden())
    assert.ok(await video.evaluate(v=>v.paused))
    await page.evaluate(()=>window.restoreDevice())
    await button('Resume').waitFor()
    assert.ok(Math.abs(await time()-held)<.055)
    assert.equal(await words.textContent(),caption)
    await button('Resume').click()
    await playing(held+.046)
    console.log('Graphics reset holds the current shot and resumes on request')
  }

  // Hold the file until the middle of an existing shot. It must only
  // enter on an edit. A missing file can never be a progression gate.
  let release
  holdDownload=new Promise(done=>{release=done})
  await open(2)
  await title.waitFor()
  await page.waitForFunction(()=>document.querySelector('#note-ui')?.style.getPropertyValue('--title-ink')==='1')
  release()
  holdDownload=null
  await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
  assert.ok(await video.isHidden())
  await key('Enter')
  await playing(4)
  await page.setViewportSize({width:390,height:844})
  await video.waitFor({state:'detached'})
  await page.setViewportSize({width:1056,height:594})
  await open('2&live')
  await title.waitFor()
  assert.equal(await video.count(),0)
  console.log('Delayed download, portrait and live rehearsal passed')
  await checkDissolves(page)

  await open(1)
  await page.locator('[data-action="answer"]').waitFor()
  await playing()
  await key('x')
  await page.getByText('Oh, no.',{exact:true}).waitFor()
  await playing()
  await key('k')
  await button('Let her help').waitFor()
  assert.deepEqual(errors,[])
  console.log('Answer during a shot and return to wing control passed')
  if(process.env.OPENING)return
  await open(5)
  await title.waitFor()
  await key('k')
  // Third actions become available on the first flight tick after a skip.
  await button('Skip the flight').waitFor()
  await key('3')
  await button('Hop to the sill').click()
  await playing()
  const earlier=await video.getAttribute('src')
  await key('k')
  await button('Keep quiet').click()
  await page.getByText('Remember what I paid you for him?',{exact:true}).waitFor()
  await playing()
  assert.notEqual(await video.getAttribute('src'),earlier)
  assert.deepEqual(errors,[])
  console.log('The sill and the quiet answer use their own footage')

  // The nearby palace is optional detail during the rescue. A slow atlas
  // must never keep the loading screen over Pip's first invitation.
  let resume,started=false
  const pending=new Promise(done=>{resume=done})
  await page.route('**/models/royal-palace-close.glb',async route=>{
    started=true
    await pending
    await route.continue()
  },{times:1})
  try{
    await open('1&live')
    await page.locator('[data-action="answer"]').waitFor()
    assert.ok(started)
    assert.ok(await page.locator('#load').isHidden())
  }finally{resume()}
  await key('x')
  await page.getByText('Oh, no.',{exact:true}).waitFor()
  assert.deepEqual(errors,[])
  console.log('Delayed palace geometry does not hold the opening')
}
;(async()=>{
  const browser=await launchBrowser()
  try{await check(browser)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
