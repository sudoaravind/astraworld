import {Vector3} from '../vendor/three.js'
import {chapters, chapter, end} from './journey.mjs'
import {mistLevels, periodSeconds, periods, times} from './daylight.mjs'
import {distance, aim} from './flight.mjs'

const $=id=>document.getElementById(id)
const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}
const clamp=(n,low,high)=>Math.min(high,Math.max(low,n))
const places={
  falls:'Waterfall',palace:'Royal Palace',lake:'Lotus Lake',banyan:'Banyan Grove',
  basket:'Mullai’s cottage',lotus:'Queen’s Garden',temple:'Lotus Court',
  field:'Rice fields',cloth:'Village',market:'River market'
}
const chapterNames=['I','II','III','IV','V']
export function makeHud({sites},story,{action,choose,watch,point,sun}) {
  const hud=$('hud'), mission=$('mission'), marker=$('destination'), cover=$('cinematic')
  const v=new Vector3(), pointer=marker.querySelector('.pointer')
  const anchors=[]
  let timeout
  function binding(btn,fn){
    btn.onclick=()=>{fn();btn.blur()}
  }
  function tell(message,duration=3.5) {
    clearTimeout(timeout)
    write($('notice'),message)
    if(message)timeout=setTimeout(()=>write($('notice'),''),duration*1000)
  }
  for(const [key,cmd] of Object.entries({begin:'story',call:'call',land:'land',act:'main',skip:'skip'})){
    binding($(key),()=>action(cmd))
  }
  function choice(group,key,value,label){
    const button=document.createElement('button')
    button.value=value
    button.textContent=label
    button.onclick=()=>{choose(key,value);showSky()}
    $(group).append(button)
    return button
  }
  for(const time of times){
    const {name,top,rim}=periods[time]
    const button=choice('periods','sun',time,name)
    const sky=document.createElement('i')
    sky.style.setProperty('--top',top)
    sky.style.setProperty('--rim',rim)
    button.prepend(sky)
  }
  for(const [value,label] of Object.entries(mistLevels))choice('mist','mist',value,label)
  $('cycle-label').lastElementChild.textContent=times.length*periodSeconds/60+' min'
  $('cycle').onchange=()=>choose('cycle',$('cycle').checked)
  function showSky(){
    write($('sun').lastElementChild,periods[sun()].name)
    for(const b of $('periods').children)b.setAttribute('aria-pressed',b.value===sun())
    for(const b of $('mist').children)b.setAttribute('aria-pressed',b.value===story.mist)
    $('cycle').checked=story.cycle
  }
  let begin='Begin story'
  try { if(JSON.parse(localStorage.getItem('astra.third-note.v1'))?.id>1)begin='Continue story' } catch {}
  function menu() {
    const started=story.checkpoint>=0 && story.checkpoint<end
    $('free-mode').hidden=story.mode==='free'
    $('story-mode').hidden=story.mode==='story'
    $('after-mode').hidden=!story.finished||story.mode==='after'
    $('sun').hidden=story.mode!=='free'
    write($('story-mode'),begin)
    write($('sound'),story.muted?'Sound off':'Sound on')
    showSky()
    const list=$('memories').querySelector('div')
    list.replaceChildren()
    $('replays').hidden=story.unlocked.length===0
    for(const scene of story.unlocked){
      const b=document.createElement('button')
      b.textContent=scene.title
      binding(b,()=>watch(scene.id))
      list.append(b)
    }
  }
  for(const name of ['story','free','after','sound']){
    const b=$(name==='sound'?name:name+'-mode')
    binding(b,()=>{choose(name);menu()})
  }
  for(const [site,name] of Object.entries({...places,goal:'Story'})){
    const b=document.createElement('button')
    b.textContent=name
    b.title='Glide to '+name
    binding(b,()=>point(site==='goal'?story.goal.site:site))
    if(site==='goal')b.className='active'
    anchors.push({b,site})
    $('places').append(b)
  }
  let layout
  function map(view,game) {
    if(hud.hidden)return
    // The survey camera and the flight are stationary while the map is up.
    const key=[innerWidth,innerHeight,game.x,game.z,story.step].join('/')
    if(layout===key)return
    layout=key
    v.set(game.x,0,game.z).project(view)
    const used=[{x:(1+v.x)*innerWidth*.5,y:(1-v.y)*innerHeight*.5,w:36,h:36}]
    const header=Math.max(...Array.from(hud.querySelectorAll('header,nav,#atlas'),e=>e.getBoundingClientRect().bottom))
    const footer=$('mapGuide').getBoundingClientRect().top||innerHeight
    const labels=[]
    for(const {b,site} of anchors){
      const k=site==='goal'?story.goal?.site:site
      b.hidden=!k || (site!=='goal' && k===story.goal?.site)
      if(!b.hidden){
        if(site==='goal')labels.unshift({b,k})
        else labels.push({b,k})
      }
    }
    // Read all button sizes before moving any. Portrait labels can wrap.
    for(const l of labels){l.w=l.b.offsetWidth;l.h=l.b.offsetHeight}
    for(const {b,k,w,h} of labels){
      v.copy(sites[k]).project(view)
      const left=w/2+6, right=innerWidth-left, top=header+h/2+6, bottom=footer-h/2-6
      const tx=clamp((1+v.x)*innerWidth*.5,left,right)
      const ty=clamp((1-v.y)*innerHeight*.5,top,bottom)
      // Try the projected landmark first, then the edges of the nearest
      // labels on both axes, leaving space for the flight marker.
      let x=tx,y=ty,best=Infinity
      const xs=[tx],ys=[ty]
      for(const p of used){
        const dx=(p.w+w)/2+6,dy=(p.h+h)/2+6
        xs.push(p.x-dx,p.x+dx)
        ys.push(p.y-dy,p.y+dy)
      }
      for(const u of xs)for(const t of ys){
        if(u<left || u>right || t<top || t>bottom)continue
        const cost=(u-tx)**2+(t-ty)**2
        if(cost>=best || used.some(p=>Math.abs(p.x-u)<(p.w+w)/2+5 && Math.abs(p.y-t)<(p.h+h)/2+5))continue
        x=u;y=t;best=cost
      }
      b.style.left=x+'px';b.style.top=y+'px'
      used.push({x,y,w,h})
    }
  }
  function target(f,p) {
    v.copy(p).applyMatrix4(f.view.matrixWorldInverse)
    const depth=-v.z
    v.applyMatrix4(f.view.projectionMatrix)
    let x=v.x,y=-v.y
    const out=depth<f.view.near||depth>f.view.far||Math.abs(x)>.86||Math.abs(y)>.62
    if(out){
      if(depth<=0 || !Number.isFinite(x+y)){
        const a=aim(f.game,p)-f.game.chase
        x=Math.sin(a);y=-Math.cos(a)
      }
      const r=Math.max(Math.abs(x)/.84,Math.abs(y)/.61,.0001)
      x/=r;y/=r
    }
    pointer.style.visibility=out?'visible':'hidden'
    pointer.style.transform='rotate('+Math.atan2(x*innerWidth,-y*innerHeight)+'rad)'
    marker.style.left=(1+x)*50+'%'
    marker.style.top=(1+y)*50+'%'
    const height=p.y-f.game.y
    write(marker.lastElementChild,Math.ceil(distance(f.game,p))+' m'+(Math.abs(height)>3?height>0?'  ↑':'  ↓':''))
    $('lap').style.strokeDasharray=story.lap+' 1'
  }
  function update(f,{goal,near,gliding,waypoint,landing,memory}) {
    const {cinematic:cut}=f
    $('sky').hidden=f.mode!=='free'
    cover.hidden=!cut
    if(cut){
      const title=cut.id==='ending'?'The Garden That Let the River Through':cut.title
      const active=cut.id==='ending'?cut.t>=4.5 : cut.id==='opening'&&cut.t<2.55
      cover.firstElementChild.hidden=!active
      write(cover.querySelector('small'),cut.id==='ending'?'Pip':'The Garden That Let the River Through')
      write(cover.querySelector('strong'),title)
      return
    }
    if(f.aerial){map(f.view,f.game);return}
    layout=null
    if(f.editing)return
    const b=story.goal
    hud.classList.toggle('following',!!goal || memory)
    $('begin').hidden=!!goal||f.mode!=='free'||memory
    write($('begin').lastElementChild,begin)
    write($('land').querySelector('span'),f.perched?'Take off':'Perch')
    $('land').setAttribute('aria-pressed',String(f.perched))
    mission.hidden=!goal
    const task=near && (b?.action==='call'||b?.action==='land')
    const ready=task&&!gliding
    marker.hidden=!goal||!!ready||landing
    if(goal){
      const c=chapter(f.step)
      const heading=c<5 ? chapterNames[c]+'  ·  '+chapters[c] : chapters[c]
      write(mission.children[0],waypoint?'Guided flight':heading)
      write(mission.children[1],waypoint?places[waypoint]:b.objective)
      const cargo=f.carry==='twig'?'Red-leafed twig':f.carry==='grass'?'Long grass':''
      let hint=cargo
      if(!waypoint && b.action==='circle')hint='Circle above the roof  ·  '+Math.round(100*story.lap)+'%'
      else if(gliding)hint='Steer to take over'
      write(mission.children[2],hint)
      if(!marker.hidden)target(f,goal)
    }
    $('prompt').hidden=(!goal&&!memory)||landing
    if(!$('prompt').hidden){
      const text=memory?'Remember the basket':ready?b.label:gliding?'Release guide':b?.action==='circle'?'Guide the circle':'Glide there'
      write($('act').firstElementChild,text)
      write($('act').lastElementChild,ready||memory?'Enter':'G')
    }
  }
  return {update,tell,menu}
}
