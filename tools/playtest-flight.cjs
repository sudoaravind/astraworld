// Run against a local serve.py instance. Needs Playwright with Chromium.
// Set FRAMES to an empty directory to capture the same run as numbered JPEGs.
const {chromium}=require(process.env.PLAYWRIGHT || 'playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const port=Number(process.argv[2] || 18473)
const frames=process.env.FRAMES
const touch=process.argv.includes('--touch')
let count=0

async function run(browser){
  const errors=[]
  const page=await browser.newPage(touch
    ? {viewport:{width:844,height:390},isMobile:true,hasTouch:true}
    : {viewport:{width:1152,height:648}})
  page.on('pageerror',e=>errors.push(e.toString()))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  // Control only the display clock. Serve the normal files, send inputs
  // to the actual window and observe the same instruments the player sees.
  await page.addInitScript(()=>{
    let next, now
    window.requestAnimationFrame=callback=>{next=callback; return 1}
    window.advance=()=>{
      now??=performance.now()
      next(now+=1000/30)
    }
  })
  const down=key=>page.keyboard.down(key)
  const up=key=>page.keyboard.up(key)
  const tap=key=>page.keyboard.press(key)
  async function fly(n,label){
    for(let i=0;i<n;i++){
      await page.evaluate(()=>window.advance())
      if(frames)await page.screenshot({path:path.join(frames,String(count++).padStart(5,'0')+'.jpg'),quality:92})
    }
    const state=await page.evaluate(()=>{
      const el=id=>document.getElementById(id)
      return {alt:+el('alt').textContent,speed:+el('speed').textContent,air:el('air').textContent,
        perched:el('land').getAttribute('aria-pressed')==='true'}
    })
    if(label)console.log(label,JSON.stringify(state))
    return state
  }
  async function start(name){
    await page.goto('http://127.0.0.1:'+port+'/?quality=balanced&mode=free'+(name?'&start='+name:''))
    await page.waitForFunction(()=>!document.getElementById('hud').hidden,null,{polling:100})
    // Anchor the clock before input, even when asset startup is slow.
    await page.evaluate(()=>window.advance())
  }

  if(touch){
    const cdp=await page.context().newCDPSession(page)
    const send=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
    const at=(x,y,id=0)=>({x,y,id})
    const steer=at(139,195)
    const release=()=>send('touchEnd',at(0,0,1))
    async function button(selector){
      const box=await page.locator(selector).boundingBox()
      return at(box.x+box.width/2,box.y+box.height/2,1)
    }
    await start('split')
    const fold=await button('[data-code=KeyV]')
    const flap=await button('[data-code=KeyB]')
    const brake=await button('[data-code=KeyS]')
    await send('touchStart',steer)
    await fly(40)
    await send('touchStart',steer,fold)
    assert.equal((await fly(11,'Two fingers')).air,'Wings tucked')
    await release()
    assert.ok((await fly(18,'Release fold')).speed>5)
    await send('touchStart',steer,flap)
    assert.ok((await fly(20,'Flap')).speed>9)
    await release()
    await send('touchStart',steer,brake)
    assert.ok((await fly(12,'Approach')).speed<1)
    await send('touchEnd')
    await start('branch')
    await send('touchStart',steer)
    await fly(17)
    await send('touchStart',steer,brake)
    for(let i=0;i<20;i++)if((await fly(1)).air==='Perch now')break
    await send('touchEnd')
    const perch=await button('#land')
    await page.touchscreen.tap(perch.x,perch.y)
    assert.equal((await fly(30,'Touch landing')).perched,true)
    await page.setViewportSize({width:390,height:844})
    await start('split')
    await send('touchStart',at(95,410))
    await send('touchMove',at(145,341))
    const up=await fly(21,'Portrait climb and bank')
    assert.ok(up.alt>2.5)
    await send('touchMove',at(45,480))
    await page.waitForFunction(()=>new DOMMatrix(getComputedStyle(document.querySelector('#stick i')).transform).m42>25,null,{polling:40,timeout:1500})
    assert.ok((await fly(21,'Portrait dive')).alt<up.alt)
    await send('touchEnd')
    assert.deepEqual(errors,[])
    console.log('No browser or console errors')
    return
  }

  await start()
  await down('w'); await down('Shift')
  let s=await fly(62,'First dive')
  assert.ok(s.speed>12 && s.air==='Skimming')
  await up('Shift')
  await fly(12)
  await down('Space')
  s=await fly(26,'Pull-up')
  assert.ok(s.alt>4 && s.air==='Pull-up')
  await up('Space');await down('a');await fly(26,'Bank')
  await up('a');await up('w');await down('s')
  assert.ok((await fly(12,'Flare')).speed<.2)
  await up('s')

  await start('split')
  await down('w');await fly(40);await down('v')
  assert.equal((await fly(11,'Split')).air,'Wings tucked')
  await up('v')
  assert.ok((await fly(34,'Exit')).speed>5)
  await up('w')
  await start('thermal')
  await down('w');s=await fly(90,'Lift')
  await up('w');await down('d')
  assert.ok((await fly(111,'Turn alone')).alt>s.alt+6)
  await up('d')
  await start('monsoon')
  await down('b')
  assert.match((await fly(33,'Wind')).air,/Wind/)
  await up('b')
  await start('falls')
  await down('w')
  assert.match((await fly(28,'Spray')).air,/spray/)
  await up('w')

  for(const name of ['ducks','branch','ferry']){
    await start(name)
    await down('w');await fly(name==='branch'?17:14);await down('s')
    for(let i=0;i<25;i++)if((await fly(1)).air==='Perch now')break
    await tap('l');await up('s');await up('w')
    assert.equal((await fly(37,name)).perched,true)
    await tap('l')
    assert.equal((await fly(10)).perched,false)
  }
  await start('split')
  await down('w')
  assert.equal((await fly(58,'Open wings')).speed,0)
  await up('w')
  assert.deepEqual(errors,[])
  console.log('No browser or console errors')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
    args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:[]})
  try {await run(browser)} finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
