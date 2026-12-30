// Run against serve.py. Exercise the complete journey on a fresh save in
// Chrome, including streamed geometry, cast, transitions, sound and the HUD.
// Only replace the frame scheduler. Use the same fixed input clock as a take.
// QUIET=1 takes the ferry and stays on the branch. To record motion with the
// HUD, supply FRAME_DIR, STRIDE=1, FPS=30 and optionally CLIPS=4,11,13,20.
// PLAYBACK=1 runs at wall speed with the normal video decoder and asset streaming.
const launchBrowser=require('./playtest-browser.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const path=require('node:path')
const routes={...require('./performances.json'),...require('./playthrough.json')}
const env=process.env
const quiet=env.QUIET==='1'
if(quiet)Object.assign(routes,require('./quiet-playthrough.json'))
const playback=env.PLAYBACK==='1'
const width=Number(env.WIDTH||(playback?1408:960))
const step=Number(env.STRIDE||6)
const end=Number(env.THROUGH||22)
const base='http://127.0.0.1:'+(process.argv[2]||8080)+'/campaign.html?mode=story'+(playback?'':'&live&quality=balanced')
const out=env.FRAME_DIR
const fps=Number(env.FPS||0)
const clips=env.CLIPS?.split(',').map(Number)
if(fps)assert.ok(out&&fps>0&&60%fps===0,'Supply FRAME_DIR and a frame rate that divides 60.')
function startFilm(dir,page){
  const child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe',
    '-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264',
    '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-pix_fmt','yuv420p','-preset','veryfast','-crf','15','-movflags','+faststart',
    path.join(dir,'flight.mp4')],{stdio:['pipe','ignore','inherit']})
  // Let a failed rehearsal close the pipe too, including before a
  // first frame was drawn. Otherwise ffmpeg waits forever for its input.
  const stop=()=>child.stdin.end()
  page.once('close',stop)
  child.once('close',()=>page.off('close',stop))
  const exit=once(child,'close')
  return {
    async push(buffer){if(!child.stdin.write(buffer))await once(child.stdin,'drain')},
    async finish(){
      child.stdin.end()
      assert.equal((await exit)[0],0,'Encoding '+dir)
    },
  }
}

// Keep the real frame cadence, media clock and loading costs. Only steering
// comes from the rehearsal. Show the slowest frame in each chapter so a
// hitch at the handoff to flight cannot disappear into an average.
async function watch(page,gardenTakeSeconds){
  assert.ok(!out&&!fps,'Use the stepped run for frame exports.')
  const result=await page.evaluate(({routes,end,gardenTakeSeconds})=>{
    const {campaign,render,present,journeyClock,send,renderer}=window.playthrough
    const clock=journeyClock(campaign,send)
    render(0,{})
    let last,scene,frames=[],elapsed=0,shown=0
    function finish(){
      if(!frames.length)return
      frames.sort((a,b)=>a.ms-b.ms)
      const slow=frames.at(-1)
      console.log('Playback '+scene+' · '+(frames.length/elapsed).toFixed(1)+' fps · 95th '+
        frames[Math.floor(frames.length*.95)].ms.toFixed(1)+' ms · longest '+slow.ms.toFixed(1)+' ms at '+slow.time.toFixed(2)+' s')
      frames=[]
      elapsed=0
    }
    return new Promise((resolve,reject)=>{
      function frame(now){
        try{
          const dt=last?Math.max(0,(now-last)/1000):0
          last=now
          const sample=clock(Math.min(dt,.1),routes)
          const c=campaign.current
          if(scene!==c.id){
            finish()
            if(c.id>end)return resolve({scene,shown})
            scene=c.id
          }
          present(sample.state,sample.controls,sample.elapsed)
          if(renderer.getContext().isContextLost()||campaign.stage.actors.failures?.length)
            throw Error('Rendering failed in chapter '+scene)
          if(document.querySelector('video.note-film:not([hidden])'))shown++
          if(dt>0){frames.push({time:c.time,ms:dt*1000});elapsed+=dt}
          if(c.time>125||campaign.paused)throw Error('Stopped in chapter '+scene)
          if(scene===22&&c.time>=gardenTakeSeconds-.04){
            finish()
            return resolve({scene,shown})
          }
          requestAnimationFrame(frame)
        }catch(error){reject(error)}
      }
      requestAnimationFrame(frame)
    })
  },{routes,end,gardenTakeSeconds})
  assert.equal(result.scene,end)
  assert.ok(result.shown>0,'Use a 16:9 window and a browser with H.264 playback.')
  console.log('Presented',result.shown,'frames with a decoded film')
}

async function check(browser){
  const page=await browser.newPage({viewport:{width,height:Number(env.HEIGHT||Math.round(width*9/16))},hasTouch:env.TOUCH==='1'})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  if(playback)page.on('console',m=>{if(m.text().startsWith('Playback '))console.log(m.text())})
  await page.route('**/note/runtime.mjs',async route=>{
    const response=await route.fetch()
    const source=await response.text()
    const body=source.replace('frame(performance.now())',`
      const {performanceClock,journeyClock}=await import('./capture.mjs')
      if(!${playback})await Promise.all([gardens.loadCourt(),gardens.loadPalace(),campaign.stage.actors.ready])
      window.playthrough={campaign,render,present,performanceClock,journeyClock,send,renderer,edits}
    `)
    assert.notEqual(body,source)
    await route.fulfill({response,body})
  })
  await page.goto(base)
  await page.waitForFunction(()=>window.playthrough,null,{timeout:60000})
  await page.keyboard.press('m')
  const totals={time:0,lines:0,free:0}
  const {gardenTakeSeconds}=await import('../web/note/capture.mjs')
  if(playback)await watch(page,gardenTakeSeconds)
  else for(let id=1;id<=end;id++){
    const dir=out&&(!clips||clips.includes(id))&&path.join(out,String(id))
    if(dir)fs.mkdirSync(dir,{recursive:true})
    const film=fps&&dir?startFilm(dir,page):null
    await page.evaluate(({events,id,stride,interval,rate,gardenTakeSeconds})=>{
      const {campaign,render,present,performanceClock,send,renderer,edits}=window.playthrough
      render(0,{})
      const c=campaign.current
      if(c.id!==id)throw Error('Unexpected chapter '+c.id)
      const clock=performanceClock(campaign,send)
      let n=0,next=0,previous,elapsed=0,lines=0,free=0
      const pos=q=>[q.x,q.y,q.z].map(v=>Number(v.toFixed(3)))
      window.advanceRoute=async()=>{
        let ui
        while(!campaign.transitioning&&n<60*(id===22?gardenTakeSeconds:125)){
          const frame=clock(n++?1/60:0,events)
          if(!frame)break
          ui=frame.state
          if(ui.line)lines+=frame.elapsed
          if(!ui.line&&!c.lock&&!c.coasting)free+=frame.elapsed
          elapsed+=frame.elapsed
          if(campaign.transitioning)break
          const change=previous!==c.line
          const capture=interval&&c.time>=next
          const record=rate&&(n-1)%(60/rate)===0
          if(!change&&!capture&&!record&&(n-1)%stride!==0)continue
          await campaign.stage.actors.ready
          if(c.visit?.inside)await c.visit.ready
          present(ui,frame.controls,elapsed)
          elapsed=0
          previous=c.line
          if(renderer.getContext().isContextLost())throw Error('Lost rendering context')
          if(campaign.stage.actors.failures?.length)throw Error(JSON.stringify(campaign.stage.actors.failures))
          const pip=pos(c.g),eye=pos(c.camera.position)
          if(![...pip,...eye].every(Number.isFinite))throw Error('Invalid frame '+c.time)
          if(capture||record){
            if(capture)next=c.time+interval
            return {capture,record,pip,eye,time:c.time,t:c.t,phase:c.local.phase,
              fov:c.camera.fov,reveal:+edits.reveal.toFixed(3),look:c.camera.quaternion.toArray().map(x=>+x.toFixed(5)),
              text:ui.line?.text??[ui.main,ui.alt,ui.hint].filter(Boolean).join(' · ')}
          }
          // Yield between batches for asset streaming and the audio graph.
          if(n%120===1)return {more:true}
        }
        return {done:true,transition:campaign.transitioning,seconds:c.time,t:c.t,lines,free,
          phase:c.local.phase,pip:pos(c.g),flags:c.flags,hint:ui?.hint}
      }
    },{id,gardenTakeSeconds,events:routes[id],stride:dir||!clips?step:Math.max(24,step),interval:dir?Number(env.SAMPLE||2):0,rate:film?fps:0})
    const images=[],motion=[]
    for(;;){
      const r=await page.evaluate(()=>window.advanceRoute())
      if(r.more)continue
      if(r.done){
        if(film){
          await film.finish()
          fs.writeFileSync(path.join(dir,'motion.json'),JSON.stringify({fps,motion}))
        }
        if(dir)fs.writeFileSync(path.join(dir,'marks.json'),JSON.stringify(images,null,2))
        console.log(id,r.seconds.toFixed(2)+'s',r.free.toFixed(2)+'s free',r.phase??'',r.pip.join(','))
        assert.equal(r.transition,id!==22,JSON.stringify(r))
        if(id===22){
          for(const flag of ['freeCare','freeRose','freeInlet'])assert.equal(r.flags[flag],3,flag)
          for(const flag of ['wildCarp','freeWater','freeDuck','freeParakeet','handPulled'])assert.equal(r.flags[flag],true,flag)
          if(quiet){
            for(const flag of ['freeQuiet','wildAskedWing'])assert.equal(r.flags[flag],true,flag)
            for(const flag of ['freeDuet','mangoJuice','sharedNectar','sawBolt','wildDuck','inletRace'])assert.ok(!r.flags[flag],flag)
            for(const flag of ['freeReunion','riverReunion'])assert.equal(r.flags[flag],'branch',flag)
          }else{
            for(const flag of ['wingSkims','quayChimes'])assert.equal(r.flags[flag],3,flag)
            for(const flag of ['mangoJuice','sawCage','sawBolt','wildDuck','pipBell','freeDuet'])assert.equal(r.flags[flag],true,flag)
          }
        }
        if(id<22){
          totals.time+=r.seconds
          totals.lines+=r.lines
          totals.free+=r.free
        }
        assert.deepEqual(errors,[])
        break
      }
      const jpg=await page.screenshot({type:'jpeg',quality:93})
      const {record,capture,...mark}=r
      if(record){
        await film.push(jpg)
        motion.push(mark)
      }
      if(capture){
        fs.writeFileSync(path.join(dir,images.length+'.jpg'),jpg)
        images.push({...mark,time:+r.time.toFixed(2)})
      }
    }
  }
  if(end===22){
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('astra.third-note.v1')))
    assert.equal(saved.id,22)
    assert.equal(Object.keys(saved.starts).length,22)
  }
  assert.deepEqual(errors,[])
  if(!playback)console.log('Campaign through chapter',end,totals)
}
;(async()=>{
  const browser=await launchBrowser()
  try{await check(browser)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
