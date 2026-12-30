// Run with serve.py and the Playwright installation under tools.
const assert=require('node:assert/strict')
const launch=require('./playtest-browser.cjs')
const base='http://127.0.0.1:'+(process.argv[2]||8080)+'/'
const portrait={width:390,height:844},landscape={width:844,height:390}
async function run(browser){
  const page=await browser.newPage({viewport:portrait,deviceScaleFactor:3,isMobile:true,hasTouch:true})
  const errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
  page.on('request',request=>requests.push(new URL(request.url()).pathname))
  const load=page.locator('#load-graphics select')
  const pause=page.locator('dialog:visible .graphics select')
  const apply=page.getByRole('button',{name:'Apply & reload'})
  async function ready(){
    await page.locator('#load').waitFor({state:'hidden',timeout:60000})
    assert.deepEqual(errors,[])
  }
  async function open(path){
    requests.length=0
    await page.goto(base+path,{waitUntil:'domcontentloaded'})
    await ready()
  }
  const size=()=>page.locator('canvas').first().evaluate(c=>({width:c.width,height:c.height}))
  function lightAssets(){
    assert.ok(requests.includes('/low/models/sunbird.glb.gz'))
    assert.ok(requests.includes('/low/paint/estuary.webp'))
    assert.deepEqual(requests.filter(s=>s.startsWith('/films/') || /^\/models\/.*\.glb$/.test(s) && !s.startsWith('/models/sets/')),[])
  }
  await open('?start=temple&water=jade')
  assert.equal(await load.inputValue(),'auto')
  assert.equal(await load.locator('option:checked').innerText(),'Auto · Low')
  assert.deepEqual(await size(),portrait)
  assert.equal(await page.locator('canvas').first().evaluate(c=>c.getContext('webgl2').getContextAttributes().antialias),false)
  await page.locator('#map').tap()
  await page.setViewportSize(landscape)
  await page.waitForFunction(()=>document.querySelector('canvas').width===844)
  assert.deepEqual(await size(),landscape)
  await page.locator('#map').tap()
  lightAssets()
  await page.locator('#pause').tap()
  await pause.selectOption('balanced')
  await Promise.all([page.waitForEvent('domcontentloaded'),apply.tap()])
  await ready()
  assert.equal(await load.inputValue(),'balanced')
  assert.equal(await page.evaluate(()=>localStorage.getItem('pip-graphics')),'balanced')
  assert.ok((await size()).width>landscape.width)
  assert.equal(new URL(page.url()).searchParams.get('start'),'temple')
  console.log('Phone Auto, map, rotation, level change and saved preference passed')

  // Hold the large module back to exercise the selector before WebGL starts.
  await page.route('**/main.js',()=>{},{times:1})
  await page.goto(base+'?quality=high&start=bridge#pool',{waitUntil:'commit'})
  await load.waitFor()
  assert.equal(await load.inputValue(),'high')
  await Promise.all([page.waitForEvent('framenavigated'),load.selectOption('low')])
  await ready()
  assert.equal(new URL(page.url()).search,'?start=bridge')
  assert.equal(new URL(page.url()).hash,'#pool')
  assert.equal(await load.inputValue(),'low')
  console.log('Loading-screen override and start link passed')

  for(const mode of ['story','flood']){
    await open('campaign.html?mode='+mode)
    if(mode==='flood')await page.locator('#skip').tap()
    await page.keyboard.press('Escape')
    await pause.waitFor()
    assert.equal(await pause.inputValue(),'low')
    await pause.selectOption('high')
    assert.ok(await apply.isVisible())
    await pause.selectOption('low')
    assert.ok(await apply.isHidden())
    if(mode==='story'){
      const interrupted=await page.evaluate(()=>{
        const extension=document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context')
        extension?.loseContext()
        return !!extension
      })
      if(interrupted){
        await page.getByRole('button',{name:'Reload game'}).waitFor()
        assert.ok(await pause.isVisible())
      }
    }
    lightAssets()
  }
  console.log('Both story menus, compact models and live scenes passed')

  await open('?start=mullai')
  await page.locator('#pause').tap()
  const walk=page.locator('#hud .graphics select')
  assert.ok(await walk.isVisible())
  assert.equal(await walk.inputValue(),'low')
  await walk.selectOption('high')
  assert.ok(await apply.isVisible())
  await page.locator('#pause').tap()
  assert.ok(await walk.isHidden())
  await page.locator('#pause').tap()
  assert.equal(await walk.inputValue(),'low')
  assert.ok(await apply.isHidden())
  console.log('Walk pause and resume passed')

  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('Storage denied')}}))
  await open('?quality=low&start=bridge')
  await page.locator('#pause').tap()
  await pause.selectOption('auto')
  await Promise.all([page.waitForEvent('domcontentloaded'),apply.tap()])
  await ready()
  assert.equal(new URL(page.url()).searchParams.get('quality'),'auto')
  assert.equal(await load.inputValue(),'auto')
  assert.deepEqual(await size(),landscape)
  console.log('URL fallback with storage disabled passed')
}

;(async()=>{
  const browser=await launch()
  try{await run(browser)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
