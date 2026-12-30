// Start serve.py first. This covers the actual media element and keyboard
// events, including the fallback that lets artists preview a new performance.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base='http://127.0.0.1:'+(process.argv[2]||8080)+'/campaign.html?mode=story&rehearse=2&quality=balanced'
async function check(browser){
  const page=await browser.newPage({viewport:{width:1056,height:594}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',res=>{if(res.status()>=400)errors.push(res.url())})
  await page.goto(base)
  const title=page.locator('.intertitle .note-line p')
  await title.waitFor()
  assert.equal(await title.textContent(),'Three years later')
  const video=page.locator('video.note-film')
  const time=()=>video.evaluate(v=>v.currentTime)
  await page.waitForFunction(()=>document.querySelector('video:not([hidden])')?.currentTime>.15)
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>document.querySelector('video')?.paused)
  const paused=await time()
  await page.waitForTimeout(240)
  assert.ok(Math.abs(await time()-paused)<.055)
  await page.keyboard.press('Escape')
  await page.locator('#note-ui dialog').waitFor({state:'hidden'})
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>document.querySelector('video:not([hidden])')?.currentTime>3.7)
  assert.ok(!(await title.isVisible()))
  await page.keyboard.press('k')
  await video.waitFor({state:'detached'})
  await page.goto(base+'&live')
  await title.waitFor()
  assert.equal(await video.count(),0)
  await page.goto(base.replace('rehearse=2','rehearse=1'))
  await page.locator('#note-ui').waitFor()
  await page.keyboard.press('Enter')
  await page.locator('[data-action="answer"]').waitFor()
  await page.keyboard.press('x')
  await page.getByText(/Oh, that wing/).waitFor()
  // The default performance chooses the eaves and speaks up. Verify that
  // two other decisions select their own takes in the real player.
  await page.goto(base.replace('rehearse=2','rehearse=5'))
  const playing=async()=>{
    await page.waitForFunction(()=>document.querySelector('video:not([hidden])')?.currentTime>.15)
  }
  await playing()
  await page.keyboard.press('k')
  await page.getByText('Stay in the window').click()
  await playing()
  const earlier=await video.getAttribute('src')
  await page.keyboard.press('k')
  await page.getByText('Stay quiet').click()
  await page.getByText(/My scout followed her here/).waitFor()
  await playing()
  assert.notEqual(await video.getAttribute('src'),earlier)
  assert.deepEqual(errors,[])
  console.log('MP4 playback, pause, advance, skip, live rehearsal, early response and alternate choices passed')
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
  try{await check(browser)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
