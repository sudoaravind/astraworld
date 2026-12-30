import {saveKey as noteKey} from '../note/campaign.mjs'
import {Vector3} from '../vendor/three.js'
import {chapters, chapter, end, showLaneHint} from './journey.mjs'
import {distance} from './flight.mjs'
import {flightCue} from './navigation.mjs'

const $=id=>document.getElementById(id)
const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}
const clamp=(n,low,high)=>Math.min(high,Math.max(low,n))
const places={
  falls:'Waterfall',palace:'Royal Palace',lake:'Lotus Lake',banyan:'Banyan Grove',
  basket:'Mullai’s cottage',lotus:'Queen’s Garden',temple:'Lotus Court',
  field:'Rice fields',cloth:'Village',market:'River market'
}
const chapterNames=['I','II','III','IV','V']
const destinations={
  twig:'the twig',nest:'the nest',falls:'the waterfall',grass:'the grass',
  palace:'the palace',dev:'Dev',steps:'the river steps',ravi:'Ravi',field:'the rice fields',
  ridge:'the ridge',ferry:'Tara',jetty:'the jetty',cloth:'the red cloth',launch:'Kayal',
  gate:'the gate',berm:'the riverbank',safe:'the cottage roof',sapling:'the young tree'
}

export function storyPrompt(story,{goal,near,gliding,waypoint,memory}) {
  if(memory)return {action:'main',label:'Remember the basket'}
  if(!goal)return null
  if(gliding)return {action:'glide',label:'Fly manually'}
  const beat=story.goal
  if(near && !waypoint && (beat.action==='land'||beat.action==='call')){
    if(story.step===21 && story.bank==='decide')
      return {action:'open',label:beat.label,alternative:'Brace to save the tree'}
    return {action:'main',label:beat.label}
  }
  if(waypoint)return {action:'glide',label:'Fly to '+places[waypoint]}
  if(story.step===6)return {action:'glide',label:'Fly to the lotuses',alternative:'Go straight to the palace'}
  if(story.step===12)return {action:'glide',label:'Fly to Ravi',alternative:'Let Dev ring the bell'}
  if(story.step===18)return {action:'glide',label:'Follow the red cloth',alternative:'Call back to Kayal'}
  if(beat.action==='circle')return {action:'glide',label:story.assist?'Circle the roof':'Line up at the roof'}
  if(beat.site==='lake')return {action:'glide',label:story.assist?'Skim the lake':'Line up at the reeds'}
  return {action:'glide',label:'Fly to '+destinations[beat.site]}
}

// The nearest clear space is either at the projection or along a control's edge.
function place(x,y,w,h,used) {
  const gap=5
  const right=innerWidth-w-gap, bottom=innerHeight-h-gap
  const left=clamp(x-w/2,gap,right), top=clamp(y-h/2,gap,bottom)
  const clear=(a,b)=>used.every(r=>a+w+gap<=r.left || a>=r.right+gap ||
    b+h+gap<=r.top || b>=r.bottom+gap)
  const box=new DOMRect(left,top,w,h)
  if(clear(left,top))return box
  const xs=[left], ys=[top]
  for(const r of used){
    xs.push(r.left-w-gap,r.right+gap)
    ys.push(r.top-h-gap,r.bottom+gap)
  }
  let best=Infinity
  for(const a of xs)for(const b of ys){
    if(a<gap||a>right||b<gap||b>bottom)continue
    const d=(left-a)**2+(top-b)**2
    if(d<best && clear(a,b)){
      box.x=a;box.y=b;best=d
    }
  }
  return box
}

export function makeHud({sites},story,{action,choose,watch,point}) {
  let startedNote=false
  try{startedNote=!!localStorage.getItem(noteKey)}catch{}
  const hud=$('hud'), mission=$('mission'), marker=$('destination'), cover=$('cinematic')
  const v=new Vector3(), pointer=marker.querySelector('.pointer')
  const anchors=[]
  const prompt=$('prompt'), act=$('act'), salvage=$('salvage')
  const lanes=document.createElement('section')
  lanes.id='lanes'
  lanes.setAttribute('role','status')
  cover.append(lanes)
  const whistle=document.createElement('button')
  whistle.id='riverCall'
  whistle.innerHTML='Whistle across the river <kbd>X</kbd>'
  whistle.setAttribute('aria-keyshortcuts','X')
  const quiet=document.createElement('button')
  quiet.id='riverQuiet'
  quiet.innerHTML='Stay silent <kbd>S</kbd>'
  quiet.setAttribute('aria-keyshortcuts','S')
  cover.append(whistle,quiet)
  binding(quiet,()=>action('silent'))
  binding(whistle,()=>action('call'))
  let timeout, promptAction, alternativeAction
  function binding(btn,fn){
    btn.onclick=()=>{fn();btn.blur()}
  }
  function tell(message,duration=3.5) {
    clearTimeout(timeout)
    write($('notice'),message)
    if(message)timeout=setTimeout(()=>write($('notice'),''),duration*1000)
  }
  for(const [key,cmd] of Object.entries({begin:'story',call:'call',land:'land',skip:'skip'})){
    binding($(key),()=>action(cmd))
  }
  binding($('note-mode'),()=>choose('note'))
  binding(act,()=>action(promptAction))
  binding(salvage,()=>action(alternativeAction))
  act.onkeydown=e=>{if(e.repeat && e.key==='Enter')e.preventDefault()}
  function menu() {
    const started=story.checkpoint>=0 && story.checkpoint<end
    $('free-mode').hidden=story.mode==='free'
    $('story-mode').hidden=story.mode==='story'
    $('after-mode').hidden=!story.finished||story.mode==='after'
    $('sun').hidden=story.mode!=='free'
    write($('story-mode'),started?'Continue the flood story':story.finished?'Replay the flood story':'The Garden That Let the River Through')
    write($('assist'),story.assist?'Flight guide · Full':'Flight guide · Navigation')
    $('assist').setAttribute('aria-pressed',String(!!story.assist))
    write($('assist-info'),story.assist
      ? 'Pip flies and weaves for you. Switch to Navigation to do the tricky parts yourself.'
      : 'You skim the lake, circle the roof and weave the nest. Switch to Full for help.')
    write($('sound'),story.muted?'Sound off':'Sound on')
    write($('sun'),'Light  ·  '+({day:'Day',dusk:'Dusk',night:'Night',dawn:'Dawn'})[story.sun])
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
  for(const name of ['story','free','after','sun','sound','assist']){
    const b=$(['story','free','after'].includes(name)?name+'-mode':name)
    binding(b,()=>{choose(name);menu()})
  }
  for(const [site,name] of Object.entries({...places,goal:'Story'})){
    const b=document.createElement('button')
    b.textContent=name
    b.title='Glide to '+name
    binding(b,()=>point(site==='goal'?story.goal.site:site))
    if(site==='goal')b.className='active'
    anchors.unshift({b,site})
    $('places').append(b)
  }
  // Telemetry and hints can change size. Avoid measuring the DOM on every flight frame.
  const controls=[...hud.querySelectorAll('header,nav,#bearing,#mission,#verbs,#prompt,#notice,.instruments,#help')]
  let obstacles, markerWidth, markerHeight, mapped=false
  const layout=new ResizeObserver(()=>{obstacles=null;mapped=false})
  for(const node of [hud,marker,...controls])layout.observe(node)
  function map(view,game) {
    // The survey camera and Pip stay still until the map closes or resizes.
    if(mapped)return
    mapped=true
    const used=[...hud.querySelectorAll('header,nav,#garden-petals:not([hidden])')].map(node=>node.getBoundingClientRect())
    v.set(game.x,0,game.z).project(view)
    used.push(new DOMRect((1+v.x)*innerWidth*.5-15,(1-v.y)*innerHeight*.5-15,30,30))
    for(const {b,site} of anchors){
      const k=site==='goal'?story.goal?.site:site
      b.hidden=!k || (site!=='goal' && k===story.goal?.site)
      if(b.hidden)continue
      v.copy(sites[k]).project(view)
      const box=place((1+v.x)*innerWidth*.5,(1-v.y)*innerHeight*.5,b.offsetWidth,b.offsetHeight,used)
      b.style.left=box.x+'px';b.style.top=box.y+'px'
      used.push(box)
    }
  }
  function target(f,p,direction) {
    v.copy(p).applyMatrix4(f.view.matrixWorldInverse)
    const depth=-v.z
    v.applyMatrix4(f.view.projectionMatrix)
    let x=v.x,y=-v.y
    const out=depth<f.view.near||depth>f.view.far||Math.abs(x)>.86||Math.abs(y)>.62
    if(out){
      if(depth<=0 || !Number.isFinite(x+y)){
        // Behind the camera, perspective would flip the side of the arrow.
        v.copy(p).applyMatrix4(f.view.matrixWorldInverse)
        x=v.x;y=v.z
      }
      const r=Math.max(Math.abs(x)/.84,Math.abs(y)/.61,.0001)
      x/=r;y/=r
    }
    write(marker.lastElementChild,(direction?direction+' · ':'')+Math.ceil(distance(f.game,p))+' m')
    if(!obstacles){
      obstacles=controls.map(node=>node.getBoundingClientRect()).filter(r=>r.width && r.height)
      markerWidth=marker.offsetWidth
      markerHeight=marker.offsetHeight
    }
    // Anchor the gold ring at the target, with room for the distance below it.
    const cx=(1+x)*innerWidth*.5, cy=(1+y)*innerHeight*.5
    const box=place(cx,cy+markerHeight/2-24,markerWidth,markerHeight,obstacles)
    marker.style.left=box.x+'px'
    marker.style.top=box.y+'px'
    const dx=cx-box.x-markerWidth/2, dy=cy-box.y-24
    pointer.style.visibility=out||Math.abs(dx)+Math.abs(dy)>1?'visible':'hidden'
    pointer.style.transform='rotate('+(out?Math.atan2(x*innerWidth,-y*innerHeight):Math.atan2(dx,-dy))+'rad)'
  }
  function update(f,state) {
    const {goal,near,gliding,waypoint,landing,memory}=state
    const {cinematic:cut}=f
    cover.hidden=!cut
    lanes.hidden=!story.steering || !!cut?.cleared
    quiet.hidden=whistle.hidden=!cut?.waiting
    if(cut?.escort)write(lanes,matchMedia('(pointer:coarse)').matches?'Drag to lead Ravi to the children':'Lead Ravi to the children  ·  WASD or arrows')
    else if(!lanes.hidden)write(lanes,cut.probe>0?'Tara backs away from the fence.':
      showLaneHint(cut)?'Lead Tara to the gold ring':
      matchMedia('(pointer:coarse)').matches?'Drag to fly past the fence to the neighbours':'Fly past the fence to the neighbours  ·  WASD or arrows')
    if(cut){
      const title=cut.id==='ending'?'The Garden That Let the River Through':cut.title
      const active=cut.id==='ending'?cut.t>=12.5 : cut.id==='opening'&&cut.t<2.55
      cover.firstElementChild.hidden=!active || f.dialogue!=null
      write(cover.querySelector('small'),cut.id==='ending'?'Pip':'The Garden That Let the River Through')
      write(cover.querySelector('strong'),title)
      return
    }
    if(f.aerial){map(f.view,f.game);return}
    mapped=false
    if(f.editing)return
    const b=story.goal, cue=storyPrompt(story,state)
    hud.classList.toggle('following',!!goal || memory)
    hud.classList.toggle('weaving',!!f.activity)
    hud.classList.toggle('guiding',!!gliding)
    $('begin').hidden=!!goal||f.mode!=='free'||memory||!!f.activity
    $('verbs').hidden=!!f.activity||!!goal
    write($('begin').querySelector('span'),startedNote?'Continue story':'Begin story')
    write($('land').querySelector('span'),f.perched?'Take off':'Perch')
    $('land').setAttribute('aria-pressed',String(f.perched))
    mission.hidden=!goal||!!f.activity||memory
    const listening=f.question!=null && f.question<.62
    const deciding=cue?.action==='open'
    const circle=!waypoint && b?.action==='circle'
    const lake=!waypoint && b?.site==='lake'
    marker.hidden=mission.hidden||cue?.action!=='glide'||landing
    if(!mission.hidden){
      const c=chapter(f.step)
      const heading=c<5 ? chapterNames[c]+'  ·  '+chapters[c] : chapters[c]
      write(mission.children[0],gliding?'Guided flight':heading)
      write($('objective'),waypoint?places[waypoint]:b.objective)
      const cargo=f.carry==='twig'?'Red-leafed twig':f.carry==='grass'?'Long grass':''
      const cost='Open now and the tree falls, but Ravi gets home. Bracing breaks the oar and leaves Ravi across the river.'
      const hint=!waypoint && (deciding ? cost : f.challengeHint)
      write($('hint'),hint || (waypoint?'':cargo))
      write($('progress'),circle && (near || story.lap)?'Circle '+Math.floor(100*story.lap)+'%':'')
      $('lap').style.strokeDasharray=(circle?story.lap:0)+' 1'
    }
    prompt.hidden=!cue||landing||listening||!!f.activity
    if(!prompt.hidden){
      promptAction=cue.action
      write(act.firstElementChild,cue.label)
      write(act.lastElementChild,deciding?'1':'Enter')
      act.setAttribute('aria-keyshortcuts',deciding?'1':'Enter Space')
      salvage.hidden=!cue.alternative
      if(cue.alternative){
        const call=story.step===18
        alternativeAction=call?'call':'salvage'
        write(salvage.firstElementChild,cue.alternative)
        write(salvage.lastElementChild,call?'X':'2')
        salvage.setAttribute('aria-keyshortcuts',call?'X':'2')
      }
    }
    if(!marker.hidden){
      const steering=gliding || waypoint || circle && near || lake && story.skim>0
      target(f,goal,steering?'':flightCue(f.game,goal,b))
    }
  }
  return {update,tell,menu}
}
