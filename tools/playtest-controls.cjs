// Run with serve.py. Use a disposable browser context for each save. Seed
// the starting perch, then exercise the real event listeners and HUD.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const port=process.argv[2]||8080
const base='http://127.0.0.1:'+port+'/campaign.html?mode=story&live&quality=balanced'

async function run(browser,id,touch,scenario){
  const viewport=touch?{width:390,height:844}:{width:1120,height:630}
  const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await page.addInitScript(id=>{
    const flags=id===22?{freeInlet:2}:{}
    localStorage.setItem('astra.third-note.v1',JSON.stringify({id,flags}))
  },id)
  await page.route('**/note/runtime.mjs',async route=>{
    const response=await route.fetch()
    const source=await response.text()
    const body=source.replace('frame(performance.now())',`
      const c=campaign.current
      window.probe={c,step(n){
        let s
        for(let i=0;i<n;i++)s=render(1/30,controls())
        const {g,local:l}=c
        return {text:s.line?.text,main:s.main,step:l.loop?.step,inside:c.visit?.inside,
          held:c.visit?.held,flags:c.flags,phase:l.phase,wing:l.wing,air:g.speed,
          turn:g.yawSpeed,lift:g.climb,fold:g.fold,creep:g.creep,reserve:g.reserve,
          touch:c.touch,paused:s.paused}
      }}
      render(0,{})
    `)
    assert.notEqual(body,source)
    await route.fulfill({response,body})
  })
  const tick=(n=1)=>page.evaluate(n=>probe.step(n),n)
  const button=key=>page.locator('#note-ui [data-action="'+key+'"]')
  const client=await page.context().newCDPSession(page)
  const fingers=(type,...points)=>client.send('Input.dispatchTouchEvent',{type,
    touchPoints:points.map(([x,y],id)=>({x,y,id}))})
  try{
    await page.goto(base)
    await page.waitForFunction(()=>window.probe&&document.querySelector('#load').hidden,null,{timeout:60000})
    assert.equal((await tick()).touch,touch)
    await scenario({page,tick,button,fingers,keys:page.keyboard})
    assert.deepEqual(errors,[])
  }finally{await page.close()}
}

async function fly({page,tick,button,keys}){
  await page.evaluate(()=>probe.c.spawn({x:41,y:16,z:49}))
  await keys.down('w')
  await keys.down('b')
  const sweep=await tick(18)
  assert.ok(sweep.air>7&&sweep.reserve<.85)
  assert.ok(await page.getByRole('progressbar',{name:'Wing power'}).isVisible())
  await keys.up('b')
  await keys.down('v')
  assert.ok((await tick(10)).fold>.95)
  await keys.up('v')
  await keys.down('s')
  const slow=await tick(17)
  assert.ok(slow.creep&&slow.fold<.1&&slow.air<1)
  await keys.press('Escape')
  assert.ok((await tick()).paused)
  await keys.up('w')
  await keys.up('s')
  await keys.press('Escape')
  const hover=await tick(36)
  assert.ok(!hover.paused&&!hover.creep&&hover.air<.1)
  assert.ok(await button('call').isVisible())
  console.log('Keyboard power stroke, tuck, creep, pause and release passed')
}

async function firstWing({button,tick,fingers}){
  await button('advance').tap()
  await tick(8)
  await button('answer').tap()
  await tick(8)
  await button('skip').tap()
  assert.equal((await tick(15)).main,'Let her help')
  await fingers('touchStart',[153,430])
  await fingers('touchMove',[153,347])
  const rising=await tick(10)
  assert.ok(rising.wing>.2&&rising.wing<.8)
  assert.equal((await tick(17)).text,'')
  await fingers('touchEnd')
  await button('skip').tap()
  assert.equal((await tick()).phase,'nurse')
  console.log('Touch peep, manual wing lift and release into the next shot passed')
}

async function touchFlight({page,tick,fingers,button}){
  await page.evaluate(()=>probe.c.spawn({x:41,y:16,z:49}))
  await tick()
  const origin=[151,459],steer=[215,359]
  await fingers('touchStart',origin)
  await fingers('touchMove',steer)
  const fast=await tick(18)
  assert.ok(fast.air>7&&fast.lift>1&&fast.turn>1)
  const {x,y,width,height}=await button('fold').boundingBox()
  await fingers('touchStart',steer,[x+width/2,y+height/2])
  assert.ok((await tick(10)).fold>.97)
  await fingers('touchEnd')
  await tick(11)
  await fingers('touchStart',origin,[261,450])
  await fingers('touchMove',[151,390],[261,450])
  const hover=await tick(23)
  assert.ok(hover.lift>1&&Math.abs(hover.air)<.1&&hover.fold<.01)
  await fingers('touchEnd')
  await page.evaluate(()=>{
    const {c}=probe
    c.spawn(c.local.spots.fork,c.local.spots.pool,true)
  })
  assert.equal((await tick(8)).main,'Thread the fork')
  await button('main').tap()
  assert.equal((await tick(12)).step,0)
  await fingers('touchStart',origin)
  for(const [dx,dy,stage] of [[-70,0,1],[0,70,2],[70,0,3],[0,-70,null]]){
    await fingers('touchMove',[origin[0]+dx,origin[1]+dy])
    let next
    for(let i=0;i<19;i++){
      next=await tick(3)
      if(stage===null?next.flags.freeInlet===3:next.step===stage)break
    }
    if(stage===null)assert.equal(next.flags.freeInlet,3)
    else assert.equal(next.step,stage)
  }
  await fingers('touchEnd')
  console.log('Touch boost, tuck, hover and a complete one-finger weave passed')
}

async function latch({page,tick,button,fingers}){
  await page.evaluate(()=>probe.c.spawn({x:-14.7,y:1.1,z:63.54}))
  assert.ok((await tick()).inside)
  await page.evaluate(()=>probe.c.spawn({x:.4,y:1.59,z:33.25}))
  assert.equal((await tick(21)).main,'Try the bolt')
  await button('main').tap()
  assert.equal((await tick(28)).main,'Lift')
  await fingers('touchStart',[143,411])
  await fingers('touchMove',[161,335])
  assert.ok((await tick(9)).held)
  assert.ok((await tick(13)).flags.sawBolt)
  await fingers('touchEnd')
  assert.ok(!(await tick(26)).held)
  console.log('A vertical touch on the brass bolt lifts it without releasing the catch')
}

// Take the actual pause-menu link from the lower channel, back through
// the arch and into the existing story save. No substitute frame clock.
async function explore(browser){
  const page=await browser.newPage({viewport:{width:980,height:620}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  try{
    await page.addInitScript(()=>{
      const seed=(key,value)=>{
        if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(value))
      }
      seed('astra.third-note.v1',{id:16,flags:{riverBasket:true}})
      seed('astra.garden.v1',{sun:'dusk',phase:0})
    })
    await page.goto(base)
    const chapter=page.locator('#note-ui .note-title strong')
    await chapter.waitFor()
    assert.equal(await chapter.textContent(),'Beneath the steps')
    await page.keyboard.press('Escape')
    await page.getByRole('button',{name:'Free Flight from here'}).click()
    await page.locator('#hud').waitFor()
    assert.match(new URL(page.url()).searchParams.get('start'),/^channel,/)
    await page.keyboard.press('t')
    assert.equal(await page.locator('#periods [aria-pressed=true]').getAttribute('value'),'morning')
    await page.keyboard.press('Escape')
    await page.locator('#menu').waitFor({state:'hidden'})
    await page.keyboard.down('s')
    await page.locator('#notice').filter({hasText:/^The water gate$/}).waitFor()
    await page.keyboard.up('s')
    await page.locator('#begin').click()
    await chapter.waitFor()
    assert.equal(await chapter.textContent(),'Beneath the steps')
    assert.equal(new URL(page.url()).searchParams.has('start'),false)
    const [sky,flags]=await page.evaluate(()=>[JSON.parse(localStorage.getItem('astra.garden.v1')).sun,
      JSON.parse(localStorage.getItem('astra.third-note.v1')).flags])
    assert.equal(sky,'dusk')
    assert.equal(flags.riverBasket,true)
    assert.deepEqual(errors,[])
    console.log('Free Flight inherits the shot, exits the arch and returns to the saved story')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
  try{
    await run(browser,22,false,fly)
    await run(browser,1,true,firstWing)
    await run(browser,22,true,touchFlight)
    await run(browser,7,true,latch)
    await explore(browser)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
