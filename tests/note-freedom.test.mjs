import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group,PerspectiveCamera} from '../web/vendor/three.js'
import {obstacles,relief} from '../web/gardens/ground.mjs'
import {cascadeSurfaces} from '../web/gardens/cascades.mjs'
import {groves} from '../web/gardens/groves.mjs'
import {makeLandmarks} from '../web/story/landmarks.mjs'
import {makeSites} from '../web/story/sites.mjs'
import {aim} from '../web/story/flight.mjs'
import {lastScene,makeCampaign} from '../web/note/campaign.mjs'
import {scenes} from '../web/note/freedom.mjs'

const {height}=relief(readFileSync(new URL('../web/gardens/relief.bin',import.meta.url)))
const sites=makeSites(height), scene=new Group()
const {water,bank}=cascadeSurfaces(groves(scene,null,height))
const gardens={height,blocked:obstacles(scene)}
const cottage=makeLandmarks({scene,sites,gardens})
const outdoors={
  height:(x,z)=>Math.max(height(x,z),water(x,z),bank(x,z)),water,
  blocked:(...args)=>gardens.blocked(...args)||cottage.blocked(...args),
}

function play(id,flags={}){
  const cast={},sounds=[]
  let save=JSON.stringify({id,flags,auto:false})
  const story=makeCampaign({
    sites,outdoors,gardens,camera:new PerspectiveCamera(55,1.6,.015,500),
    scenes:Object.fromEntries(Array.from({length:lastScene},(_,i)=>[i+1,scenes[i+1]??{title:'Elsewhere'}])),
    storage:{getItem:()=>save,setItem:(name,text)=>{save=text}},
    mount(c){
      c.root=new Group()
      c.sound=(name,point)=>{sounds.push(name);c.cues.push({name,point})}
      c.actor=c.bird=(name,p,heading,pose)=>cast[name]={...p,heading,pose,visible:true}
      return {update(){},dispose(){}}
    },
  })
  const run=(seconds=1/30,input={})=>{
    let state
    for(let i=0;i<Math.round(30*seconds);i++){
      state=story.tick(1/30,{...input})
      story.current.cues.length=0
    }
    return state
  }
  function fly(p){
    const {g,distance}=story.current
    for(let i=0;i<400;i++){
      const a=aim(g,p)-g.heading, yaw=Math.atan2(Math.sin(a),Math.cos(a))
      const d=Math.hypot(g.x-p.x,g.z-p.z)
      if(distance(p)<.36&&Math.abs(g.speed)<.65)return
      run(1/30,{thrust:Math.abs(yaw)<.66?Math.min(1,Math.max(0,.58*(d-.15*g.speed))):0,
        lift:1.17*(p.y-g.y),turn:d>.14?yaw*1.8:0})
    }
    assert.fail('Unable to reach '+JSON.stringify(p)+' from '+JSON.stringify(story.current.g))
  }
  run()
  return {story,send:story.send,run,fly,cast,sounds,saved:()=>JSON.parse(save)}
}

test('Pip can fly straight home, leave the branch and return before deciding to sing',()=>{
  const {story,send,run,cast,sounds,saved}=play(21)
  const c=story.current
  send('skip')
  const {branch}=c.local.spots
  run(12.94,{thrust:1,boost:true})
  assert.ok(c.distance(branch)<5)
  assert.equal(run().main,'Land behind him')
  send('land')
  run(2)
  assert.equal(c.perched,true)
  assert.equal(cast.Royal.pose,false)
  assert.equal(run(4).main,'Whistle two notes')
  assert.equal(story.current.id,21)
  run(.32,{lift:1})
  assert.equal(c.perched,false)
  assert.equal(c.shot,null)
  send('main')
  run(1.3)
  send('call')
  run(.7)
  send('call')
  run()
  assert.equal(sounds.at(-1),'pair')
  send('pause')
  run(2)
  assert.equal(sounds.at(-1),'pair')
  send('resume')
  run(1.1)
  assert.equal(sounds.at(-1),'last')
  assert.equal(cast.Gardener.pose,'whistle')
  assert.equal(cast.Royal.pose,false)
  send('call')
  run(4)
  send('call')
  assert.equal(cast.Royal.pose,true)
  assert.equal(cast.Royal.x,branch.x-.205)
  assert.equal(run().main,'Fly on together')
  assert.deepEqual(sounds.filter(s=>s==='pair'||s==='last'||s==='call'),['pair','last'])
  assert.ok(saved().flags.freeDuet)
  send('main')
  assert.equal(run().id,22)
  assert.equal(story.current.perched,true)
  assert.equal(cast.Royal.pose,true)
})

test('the full end titles give way to active flight with the freed bird',()=>{
  const {story,send,run,cast}=play(21)
  send('skip')
  run(13,{thrust:1,boost:true})
  send('main')
  run(2)
  send('main')
  run(23)
  assert.equal(story.current.id,22)
  run(6,{thrust:1,boost:true,lift:1})
  assert.ok(story.current.distance(sites.basket)>30)
  assert.ok(story.current.distance(cast.Royal)<1.1)
  assert.equal(cast.Royal.pose,false)
})

for(const riverReunion of ['branch','window'])for(const stay of [true,false]){
  const other=riverReunion==='branch'?'window':'branch'
  const where=stay?riverReunion:other
  test(`Pip remembers the ${riverReunion} and can choose to sing from the ${where}`,()=>{
    const {story,send,run,cast,sounds,saved}=play(21,{riverReunion})
    const c=story.current, {spots}=c.local
    send('skip')
    run(12.94,{thrust:1,boost:true})
    send('main')
    run(1.3)
    assert.ok(c.perched && c.distance(spots[riverReunion])<.01)
    assert.equal(c.line.speaker,'Pip')
    assert.match(c.line.text,riverReunion==='branch'?/hear me from here/:/see the river/)
    send('advance')
    assert.equal(run(4).alt,riverReunion==='branch'?'Move closer':'Fly to the branch')
    if(!stay){
      send('alt')
      send('main')
      run(1.3)
      assert.equal(c.line,null)
    }
    assert.equal(run(2).main,'Whistle two notes')
    assert.ok(c.perched && c.distance(spots[where])<.01)
    assert.equal(cast.Gardener.pose,'idle')
    assert.ok(!sounds.includes('pair') && !sounds.includes('last'))
    send('main')
    send('alt')
    run(1.6)
    assert.equal(sounds.at(-1),'pair')
    run(.15)
    assert.equal(cast.Gardener.pose,'whistle')
    assert.equal(sounds.at(-1),'last')
    run(4)
    assert.deepEqual(sounds.filter(s=>s==='pair'||s==='last'),['pair','last'])
    assert.equal(saved().flags.riverReunion,riverReunion)
    assert.equal(saved().flags.freeReunion,where)
    assert.equal(run().main,'Fly on together')
    send('main')
    assert.equal(run().id,22)
    assert.equal(cast.Gardener.pose,where==='branch'?'idle':'reach')
    send('main')
    send('advance')
    assert.match(story.current.line.text,where==='branch'?/little room/:/borrow it/)
  })
}

test('gather materials, loop and line both nests, tug by diving, leave and resume',()=>{
  const {story,send,run,fly,saved}=play(22)
  const {straw,down,branch,fork}=story.current.local.spots
  assert.equal(run().alt,'Build a nest')
  send('alt')
  for(const [tree,key] of [[branch,'freeRose'],[fork,'freeInlet']]){
    fly(straw)
    assert.equal(run().main,'Pluck straw')
    send('main')
    assert.equal(saved().flags.freeCarry,'straw')
    fly(tree)
    assert.equal(run().main,'Loop the straw')
    send('main')
    assert.equal(saved().flags[key],1)
    fly(down)
    assert.equal(run().main,'Gather down')
    send('main')
    send('restart')
    assert.equal(story.current.flags.freeCarry,'down')
    if(tree===fork)fly(fork)
    assert.equal(run().main,'Line the nest')
    send('main')
    assert.equal(saved().flags[key],2)
    send('main')
    run(.7,{lift:1})
    assert.equal(story.current.flags[key],2)
    send('main')
    run(.85,{lift:-1})
    assert.equal(saved().flags[key],3)
    assert.ok(story.current.perched)
    send('skip')
  }
  send('restart')
  run()
  for(const name of ['Rose','Inlet']){
    for(const part of ['straw sling','soft lining','roof and woven coat']){
      assert.ok(story.current.root.getObjectByName(name+' · '+part).visible)
    }
  }
})

test('the swallow drinks in peace, tries her wings, then joins Pip on future visits',()=>{
  const {story,run,send,fly,saved}=play(22)
  const {pool,mat}=story.current.local.spots
  send('main')
  assert.equal(story.current.line.speaker,'Pip')
  send('skip')
  fly(pool)
  assert.equal(run().main,'Scoop water')
  send('main')
  fly(mat)
  assert.equal(run().main,'Fill her bowl')
  send('main')
  run(1)
  assert.equal(saved().flags.freeCare,1)
  run(.3,{lift:1})
  run(3)
  assert.equal(story.current.flags.freeCare,1)
  send('land')
  assert.equal(run(3).main,'Lead her out')
  send('main')
  run(1.1,{thrust:1})
  assert.equal(story.current.flags.freeCare,2)
  const swallow=story.current.root.getObjectByName('Swallow')
  assert.ok(story.current.distance(swallow.position)<1.5)
  assert.ok(swallow.position.distanceTo(mat)>3)
  run(.9,{thrust:1})
  assert.equal(saved().flags.freeCare,3)
  send('restart')
  fly(mat)
  assert.equal(run().main,'Fly with her')
  send('main')
  run(1,{thrust:1,lift:1})
  const c=story.current
  assert.ok(c.distance(c.root.getObjectByName('Swallow').position)<1.5)
  assert.ok(c.root.getObjectByName('Sanctuary · a rose left behind').visible)
})

test('duckling play ends on request or as soon as Pip returns to the bank',()=>{
  const {story,run,send,fly}=play(22)
  const c=story.current,{pool,branch}=c.local.spots
  c.spawn(pool,branch)
  send('call')
  assert.equal(run().alt,'Stop playing')
  send('alt')
  assert.equal(run().main,'Scoop water')
  send('call')
  assert.equal(run().alt,'Stop playing')
  fly(branch)
  assert.equal(run().main,'Visit the sanctuary')
  assert.equal(run().alt,'Build a nest')
  assert.equal(c.flags.freeDuck,undefined)
})

test('a duckling learns to trail Pip only while skimming, and remembers her',()=>{
  const {story,run,send,saved}=play(22,{freeCare:3})
  const c=story.current,{pool}=c.local.spots
  c.spawn(pool,{...pool,z:pool.z+10})
  send('call')
  run(2)
  assert.equal(c.flags.freeDuck,undefined)
  run(2,{thrust:1})
  assert.equal(saved().flags.freeDuck,true)
  send('restart')
  story.current.spawn(pool,sites.basket)
  assert.equal(run().main,'Splash again')
})

test('the old parakeet and four distant landmarks have replayable postgame stories',()=>{
  const {story,send,run,saved}=play(22)
  const c=story.current
  for(const [p,key] of [[sites.basket,'freeParakeet'],[sites.falls,'freeFalls'],[sites.lake,'freeLake'],
    [sites.palace,'freePalace'],[{x:-174.1,z:.48,y:4.47},'freeNandhi']]){
    c.spawn(p,sites.safe)
    run()
    send('main')
    assert.ok(c.line)
    assert.equal(saved().flags[key],true)
    send('skip')
    assert.equal(c.lock,false)
  }
  assert.equal(c.perched,true)
  assert.equal(c.id,22)
})
