// Replay both routes once per input type. Check the resulting choices in
// the shipped stylesheet without rendering the valley for each screen size.
import assert from 'node:assert/strict'
import launchBrowser from './playtest-browser.cjs'
import {play,memory,stone,journey,quiet} from '../tests/note-sim.mjs'
import {journeyClock} from '../web/note/capture.mjs'

const origin='http://127.0.0.1:'+(process.argv[2]||8080)
const sizes=[[320,568],[360,708],[390,844],[421,862],[550,320],[568,320],[640,360],
  [701,392],[768,1024],[844,390],[992,528],[1194,834],[1366,768],[1440,900]]
const solid=await stone()
function collect(touch){
  const states=new Set()
  for(const route of [journey,quiet]){
    const sim=play(memory({id:1,flags:{}}),{solid,places:true,touch})
    const advance=journeyClock(sim,sim.send)
    for(let tick=0;tick<960*60;tick++){
      const {state:s}=advance(tick?1/60:0,route)
      const c=sim.current
      // Keep every distinct label, collapse changing numbers and clocks.
      const {titles,age,elapsed,progress,unlocked,line,energy,...data}=s
      for(const key of ['watch','hint','toast'])if(data[key])data[key]=data[key].replace(/\d/g,'9')
      states.add(JSON.stringify({...data,elapsed:1,progress:progress==null?null:.43,
        energy:energy<.965?.09:1,cinematic:c.cinematic,racing:!!c.race,
        line:line&&{speaker:line.speaker,text:line.text,answer:line.answer,seconds:4}}))
      if(c.id===22&&c.t>=81)break
    }
    assert.equal(sim.current.id,22)
  }
  return [...states].map(s=>JSON.parse(s))
}

async function check(browser,touch){
  const page=await browser.newPage({hasTouch:touch,isMobile:touch})
  await page.route('**/loading.mjs',route=>route.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(origin+'/campaign.html?mode=story')
  const states=collect(touch)
  await page.evaluate(async states=>{
    document.getElementById('load').hidden=true
    document.body.classList.add('note-mode')
    const ui=(await import('./note/ui.mjs')).makeUI(()=>{})
    const root=document.getElementById('note-ui')
    const selector='button,.note-title,.note-toast,.note-keys,.note-task,.note-line [role=status]'
    window.layoutCheck=()=>{
      for(const s of states){
        ui.render(s,undefined,null,s.cinematic)
        root.classList.toggle('racing',s.racing)
        root.classList.remove('watching')
        const seen=[]
        for(const el of root.querySelectorAll(selector)){
          const {width,height,left,top,right,bottom}=el.getBoundingClientRect()
          if(!width||!height||getComputedStyle(el).visibility==='hidden')continue
          if(s.line&&el.matches('.note-title'))continue
          const name=el.dataset.action||el.className||'caption'
          if(left<-.1||top<-.1||right>innerWidth+.1||bottom>innerHeight+.1||
            el.matches('button')&&el.scrollWidth>el.clientWidth+1)return {overflow:name,s}
          for(const box of seen){
            if(left<box.right-.1&&box.left<right-.1&&top<box.bottom-.1&&box.top<bottom-.1)
              return {overlap:[name,box.name],s}
          }
          seen.push({left,top,right,bottom,name})
        }
      }
    }
  },states)
  const list=sizes.filter(([width])=>touch||width>=360)
  for(const [width,height] of list){
    await page.setViewportSize({width,height})
    const issue=await page.evaluate(()=>window.layoutCheck())
    assert.ok(!issue,JSON.stringify({width,height,touch,issue}))
  }
  console.log(states.length,'story states fit on',list.length,touch?'touch':'pointer','viewports')
  await page.close()
}

const browser=await launchBrowser()
try{
  for(const touch of [true,false])await check(browser,touch)
}finally{await browser.close()}
