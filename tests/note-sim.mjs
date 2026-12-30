import {gunzipSync} from 'node:zlib'
import {unpackFrog} from '../web/wildlife/tree-frog.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DataTexture,GLTFLoader,Group,PerspectiveCamera} from '../web/vendor/three.js'
import {obstacles,relief} from '../web/gardens/ground.mjs'
import {court,lotusCourt,palaceHall,pavilionSite,bridges,west,north} from '../web/gardens/plan.mjs'
import lotus from '../web/gardens/lotus.mjs'
import flowering from '../web/gardens/flowering.mjs'
import cascades,{cascadeSurfaces} from '../web/gardens/cascades.mjs'
import {makeLandmarks} from '../web/story/landmarks.mjs'
import {makeSites} from '../web/story/sites.mjs'
import {makeCampaign,saveKey} from '../web/note/campaign.mjs'
import {performanceClock} from '../web/note/capture.mjs'
import {makePlaces} from '../web/note/places.mjs'
import {scenes} from '../web/note/scenes.mjs'
import {direction} from '../web/note/direction.mjs'

export function memory(initial){
  let value=JSON.stringify(initial)
  return {
    getItem(key){assert.equal(key,saveKey);return value},
    setItem(key,data){assert.equal(key,saveKey);value=data},
  }
}
export const read=name=>readFileSync(new URL('../'+name,import.meta.url))
unpackFrog(Uint8Array.from(gunzipSync(read('web/models/tree-frog.bin.gz'))).buffer)
export const actions=JSON.parse(read('tools/performances.json'))
export const journey={...actions,...JSON.parse(read('tools/playthrough.json'))}
export const quiet={...journey,...JSON.parse(read('tools/quiet-playthrough.json'))}
const gardens=relief(read('web/gardens/relief.bin'))
export const sites=makeSites(gardens.height)
const valley=new Group()
flowering(valley,null,gardens.height)
const pools=cascadeSurfaces(cascades(valley,null,gardens.height))
const branches=obstacles(valley)
const pond=new Group()
lotus(pond,null,gardens.height)
gardens.lotusPads=pond.userData.lotusPads
const landmarks=makeLandmarks({scene:valley,sites,gardens})

// Exercise the actual triangular collision surfaces in the long playthrough.
// The art department's atlases aren't needed for collision detection.
export async function stone(){
  const loader=new GLTFLoader()
  loader.register(()=>({name:'paint',async loadTexture(){return new DataTexture()}}))
  const group=new Group()
  const crossing=(name,[a,b,d,e])=>['garden-crossings/'+name,{x:west((a+d)/2),z:north((b+e)/2),y:0},Math.PI-Math.atan2(e-b,d-a)]
  const models=[
    ['lotus-court-close',{...lotusCourt,y:court}],
    ['royal-palace-close',palaceHall],
    ['queens-pavilion-close',{...pavilionSite,y:gardens.height(pavilionSite.x,pavilionSite.z)}],
    ['court-garden',{...lotusCourt,y:court}],
    crossing('east',bridges[1]),crossing('west',bridges[0]),
  ]
  for(const [file,origin,yaw=Math.PI] of models){
    const bytes=read('web/models/'+file+'.glb')
    const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
    scene.traverse(node=>{if(node.isMesh)node.userData.solid=file!=='court-garden'||/stems|limbs/.test(node.name)})
    scene.position.copy(origin)
    scene.rotation.y=yaw
    group.add(scene)
  }
  return Object.assign(obstacles(group),{group})
}

// Only the renderer, sound output and speaking rigs are stand-ins. The
// story, flight integrator, camera marks and input timing run normally.
export function play(storage,{solid,places=false,touch=false}={}){
  const blocked=(...a)=>branches(...a)||!!solid?.(...a)
  const camera=new PerspectiveCamera(55,16/9)
  const region={...gardens,blocked}
  const sets=places?makePlaces({scene:new Group(),gardens:region,camera,sites},()=>null):null
  const land={
    water:(x,z)=>Math.max(0,pools.water(x,z)),
    height:(x,z)=>Math.max(0,gardens.height(x,z),pools.water(x,z),pools.bank(x,z)),
    blocked:(...a)=>blocked(...a)||landmarks.blocked(...a),
  }
  return makeCampaign({
    scenes,storage,sites,gardens:region,outdoors:sets?.wrap(land)??land,camera,
    mount(c,inside){
      sets?.reset()
      sets?.chapter(c.id)
      if(sets&&!inside&&c.id!==15)c.visit=sets
      const cast={},sounds=[]
      c.touch=touch
      c.root=new Group()
      if(solid?.group&&c.id===13)solid.group.add(c.root)
      if(sets){c.quay=c.inlet=c.branch=true;c.bells=sets.bells}
      c.lakeChorus=sets?.chorus
      c.sound=(name,position,voice)=>c.cues.push({name,position,voice})
      c.actor=c.bird=(name,pos,yaw,pose,amount,blocking)=>{
        const actor=cast[name]??=new Group()
        actor.position.copy(pos)
        actor.rotation.y=yaw
        Object.assign(actor,{pose,amount,blocking,visible:true})
        return actor
      }
      return {cast,sounds,dispose(){c.root.removeFromParent()},update(){
        sounds.push(...c.cues.splice(0))
        const view=direction(c.line?.shot??c.shot,c)
        if(!view)return
        for(const p of [view.eye,view.target])assert.ok(Number.isFinite(p.x+p.y+p.z),'Invalid view in '+c.id)
        camera.position.copy(view.eye)
        camera.lookAt(view.target.x,view.target.y,view.target.z)
      }}
    }
  })
}

export function chapter(id,flags={},config={}){
  const storage=memory({id,flags,auto:config.auto??false})
  const game=play(storage,config)
  const {send,current:c,stage}=game
  const ui=game.tick(0,{})
  const tick=(dt=1/60,controls={})=>{
    const state=game.tick(dt,{...controls})
    // In a detour the main cast is paused. The audio graph still drains
    // cues from the active room every frame.
    if(c.visit?.inside)stage.sounds.push(...c.cues.splice(0))
    return state
  }
  function step(seconds,controls={},rate=60){
    for(let i=0;i<Math.round(seconds*rate)&&!game.transitioning;i++)tick(1/rate,controls)
    return ui
  }
  function until(condition,timeout=12,controls={}){
    for(let i=0;i<Math.ceil(timeout*60)&&!condition()&&!game.transitioning;i++)tick(1/60,controls)
    assert.ok(condition(),'Timed out in '+id+' at '+c.t.toFixed(2)+' s, '+[c.local.phase,c.line?.text,ui.main,ui.hint].filter(Boolean).join(' · '))
    return ui
  }
  function press(key){
    send(key)
    if(!game.transitioning)tick(0)
    return ui
  }
  function skip(){
    for(let i=0;i<20&&c.line;i++)send('skip')
    assert.equal(c.line,null,'Conversation did not end')
    if(!game.transitioning)tick(0)
    return ui
  }
  function run(events=actions[id],duration=100,fps=60){
    const advance=performanceClock(game,send)
    if(!ui.auto)send('auto')
    for(let i=0;i<=duration*fps&&!game.transitioning;i++)if(!advance(i?1/fps:0,events))break
    return ui
  }
  return {game,storage,send,c,s:c.local,g:c.g,ui,step,until,press,skip,run,tick,...stage}
}
