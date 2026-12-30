import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera, Scene, Vector3 } from '../web/vendor/three.js'
import { relief } from '../web/gardens/ground.mjs'
import { makeSites } from '../web/story/sites.mjs'
import { Journey, beats, carry, chapter, end, saveKey, storm } from '../web/story/journey.mjs'
import { guidedFlight, rest } from '../web/story/flight.mjs'
import { makeBoat } from '../web/story/boat.mjs'
import { makePeople } from '../web/story/people.mjs'
import { makeFlood } from '../web/story/flood.mjs'
import { makeLandmarks } from '../web/story/landmarks.mjs'

const gardens = relief(readFileSync(new URL('../web/gardens/relief.bin',import.meta.url)))
const sites = makeSites(gardens.height)
function storage(initial) {
  const data = new Map([[saveKey,initial]])
  return {getItem: key => data.get(key), setItem: (key,value) => data.set(key,value)}
}

test('each flight reaches a playable objective and saves the resulting world', () => {
  const ctx = {scene:new Scene(),camera:new PerspectiveCamera(),sites,gardens}
  const flood = makeFlood(ctx)
  const landmarks = makeLandmarks(ctx)
  const world = {
    height: (x,z) => Math.max(gardens.height(x,z),flood.water(x,z)),
    blocked: landmarks.blocked,
  }
  const save = storage()
  const story = new Journey(save)
  const pip = {...sites.start, heading:0}
  rest(pip,pip)
  assert.equal(story.step,-1)
  assert.equal(story.select('after'),false)
  assert.equal(story.act('land',sites.twig,sites),false)
  story.select('story')
  const films = []
  const cargo = []
  const chapters = new Set()
  for(let i=0; i<26; i++) {
    if(story.cinematic) {
      films.push(story.cinematic.id)
      assert.equal(story.act(story.goal.action,sites[story.goal.site],sites),false)
      story.skip()
    }
    story.tick(86400)
    assert.equal(story.step,i,'sightseeing must never advance the flood')
    const {site,action} = story.goal
    const target = sites[site]
    chapters.add(chapter(story.step))
    if(carry(i))cargo.push([i,carry(i)])
    assert.equal(story.act(action,{...target,y:target.y+10},sites),false)
    assert.equal(story.act(action==='call'?'land':'call',target,sites),false)
    flood.update({step:i,age:999,storm:storm(i),time:i})
    const guide = guidedFlight(pip,target,world,action,site)
    for(let frame=0;frame<1200;frame++) {
      const arrived = guide(pip,.04)
      if(action==='circle'||site==='lake') {
        if(site==='lake')assert.ok(pip.y<2,'the guide must stay below 2 m from the reeds')
        if(story.act(action,pip,sites,.04))break
        assert.ok(!arrived,'guide stopped before '+site+' was complete')
      } else if(arrived) {
        assert.equal(story.act(action,pip,sites),true,site)
        if(action==='land')rest(pip,target)
        break
      }
    }
    if(i===21){
      assert.equal(story.step,21)
      films.push(story.cinematic.id)
      story.skip()
      assert.equal(story.goal.label,'Open the gate now')
      assert.ok(story.act('call',pip,sites))
      assert.equal(story.salvaged,false)
    }
    assert.equal(story.step,i+1,site)
    assert.equal(new Journey(save).step,i+1)
  }
  films.push(story.cinematic.id)
  assert.deepEqual(films,['opening','reply','torrent','duet','valley','bell','workers','channel','rescue','launch','bank','gate','crossing','fall','ending'])
  assert.deepEqual([...chapters],[0,1,2,3,4,5])
  assert.deepEqual(cargo,[[1,'twig'],[5,'grass'],[23,'twig'],[24,'twig']])
  assert.equal(story.mode,'after')
  assert.equal(story.finished,true)
  assert.equal(story.goal,undefined)
  story.select('free')
  const spring = new Journey(save)
  assert.equal(spring.step,-1)
  assert.equal(spring.checkpoint,end)
  assert.equal(spring.watch('gate'),true)
  assert.equal(spring.step,22)
  spring.skip()
  assert.equal(spring.step,-1)
  spring.select('after')
  assert.equal(new Journey(save).step,end)
})

test('roof rescues count a circuit in either direction and forgive brief departures', () => {
  for (const direction of [-1,1]) {
    const story = new Journey(storage(JSON.stringify({mode:'story',checkpoint:16})))
    const roof = sites.roof
    const fly = a => story.act('circle',{x:roof.x+6*Math.sin(a),z:roof.z+6*Math.cos(a),y:roof.y+1},sites,.1)
    for(let i=0;i<=20;i++)assert.equal(fly(i%2*.9),false)
    assert.equal(fly(3.1),false)
    assert.equal(story.lap,0)
    fly(3.1+.5*direction)
    const before=story.lap
    assert.ok(before>0)
    assert.equal(story.act('circle',sites.ferry,sites,.1),false)
    assert.ok(story.lap>0 && story.lap<before)
    for(let i=0;i<=12;i++)fly(i*.5*direction)
    assert.equal(story.goal.site,'jetty')
  }
})

test('the basket memory and scene replays preserve a partially completed story', () => {
  const save = storage()
  const story = new Journey(save)
  story.select('story')
  story.skip()
  story.act('land',sites.twig,sites)
  story.select('free')
  assert.equal(story.watch('ending'),false)
  story.remember()
  assert.equal(story.cinematic.id,'memory')
  story.skip()
  const loaded = new Journey(save)
  assert.ok(loaded.watch('memory'))
  loaded.skip()
  loaded.select('story')
  assert.equal(loaded.goal.site,'nest')
  assert.equal(carry(loaded.step),'twig')
})

test('invalid or unavailable storage leaves the valley playable', () => {
  for (const input of ['{','null','{"mode":"story","checkpoint":27}','{"mode":"after","finished":false}']) {
    assert.equal(new Journey(storage(input)).mode,'free')
  }
  const story = new Journey({getItem(){throw Error()},setItem(){throw Error()}})
  story.select('story')
  story.skip()
  assert.ok(story.volatile)
  assert.ok(story.act('land',sites[beats[0].site],sites))
})

test('new players get guidance and existing flight preferences survive mode changes', () => {
  assert.equal(new Journey(storage()).assist,true)
  for(const old of ['{}','{"assist":"true"}'])assert.equal(new Journey(storage(old)).assist,false)
  const save=storage()
  const story=new Journey(save)
  story.assist=true
  story.select('story')
  story.skip()
  story.act('land',sites.twig,sites)
  story.select('free')
  const loaded=new Journey(save)
  assert.equal(loaded.assist,true)
  assert.equal(loaded.checkpoint,1)
  loaded.assist=false
  loaded.save()
  assert.equal(new Journey(save).assist,false)
})

test('the inlet fills the garden and briefly reduces the crest by the ferry', () => {
  const flood = makeFlood({scene:new Scene(),sites,gardens})
  const sample = (step,age=999) => {
    flood.update({step,age,time:30,storm:storm(step)})
    return Object.fromEntries(Object.entries(sites).map(([key,p])=>[key,flood.water(p.x,p.z)]))
  }
  assert.equal(sample(-1).steps,0)
  assert.ok(sample(9).steps>0)
  const fields = sample(12)
  assert.ok(fields.field>1)
  assert.equal(fields.ridge,0)
  const before = sample(22,3)
  assert.equal(before.nest,0)
  assert.ok(before.ferry>1)
  const after = sample(22,10)
  assert.ok(after.nest>gardens.height(sites.nest.x,sites.nest.z))
  assert.ok(after.ferry<before.ferry && after.ferry>1)
  assert.equal(sample(end).nest,0)
  assert.equal(sample(-1).ferry,0)
})

test('Tara delivers the first pair before collecting Kayal and Ilango', () => {
  const ctx = {scene:new Scene(),camera:new PerspectiveCamera(),sites,gardens}
  const flood = makeFlood(ctx)
  const boat = makeBoat(ctx)
  const people = makePeople(ctx)
  const seat = new Vector3()
  function passengers(step,age) {
    const f = {step,age,time:age,storm:storm(step),game:sites.ferry,boat,water:flood.water,dt:.04,callAge:999}
    flood.update(f)
    boat.update(f)
    people.update(f)
    return ['Tara','Balu','Asha','Kayal','Ilango'].filter((name,i)=>{
      boat.seats[i].getWorldPosition(seat)
      return people.actors[name].position.distanceTo(seat)<.01
    })
  }
  assert.deepEqual(passengers(18,2),['Tara','Balu','Asha'])
  assert.deepEqual(passengers(18,4.25),['Tara'])
  assert.deepEqual(passengers(19,10),['Tara'])
  assert.deepEqual(passengers(20,1),['Tara','Kayal','Ilango'])
  assert.deepEqual(passengers(23,1),['Tara'])
})

test('map glides turn to face the market and court from either approach',()=>{
  const world={height:gardens.height,blocked:()=>false}
  for(const site of ['market','temple']){
    const target=sites[site]
    for(const side of [-1,1]){
      const pip={...target,z:target.z+side*50,heading:0}
      rest(pip,pip)
      const glide=guidedFlight(pip,target,world,'visit',site)
      let arrived=false
      for(let frame=0;frame<600&&!arrived;frame++)arrived=glide(pip,1/60)
      assert.ok(arrived)
      assert.ok(Math.cos(pip.chase)>.99)
      assert.equal(pip.z,target.z)
    }
  }
})

test('the ferry follows the first roof signal and reaches the pickup channel without jumping',()=>{
  const ctx={scene:new Scene(),camera:new PerspectiveCamera(),sites,gardens}
  const boat=makeBoat(ctx)
  const position=(step,rescueProgress,age)=>{
    boat.update({step,rescueProgress,age,time:age,storm:1,game:sites.roof,water:()=>2,dt:1/60})
    return boat.root.position.clone()
  }
  const start=position(16,0,0)
  const middle=position(16,.5,4)
  const last=position(16,1,8)
  assert.ok(start.distanceTo(middle)>10)
  assert.ok(middle.distanceTo(last)>10)
  assert.ok(last.distanceTo(position(17,0,0))<.12)
  assert.ok(position(18,0,30).distanceTo(position(18,1,30))>5)
  assert.ok(position(18,1,30).distanceTo(position(19,0,0))<.12)
})

test('Mullai waits for an answer and the optional detour survives reloads',()=>{
  const save=storage(JSON.stringify({mode:'story',checkpoint:21}))
  let story=new Journey(save)
  assert.equal(story.saveBinding(),false)
  assert.ok(story.act('call',sites.berm,sites))
  assert.equal(story.cinematic.id,'bank')
  assert.equal(story.saveBinding(),false)
  story.skip()
  story.tick(3600)
  assert.equal(story.step,21)
  story=new Journey(save)
  assert.ok(story.saveBinding())
  assert.equal(story.saveBinding(),false)
  story=new Journey(save)
  assert.equal(story.goal.action,'land')
  assert.equal(story.act('call',sites.berm,sites),false)
  assert.ok(story.act('land',sites.nest,sites))
  story=new Journey(save)
  assert.equal(story.goal.site,'nest')
  assert.ok(story.act('call',sites.nest,sites))
  assert.equal(story.cinematic.id,'gate')
  assert.equal(new Journey(save).salvaged,true)
  story.skip()
  story.act('land',sites.nest,sites)
  story.act('land',sites.safe,sites)
  story.skip()
  story.act('land',sites.sapling,sites)
  story.act('call',sites.sapling,sites)
  assert.equal(story.finished,true)
  assert.ok(new Journey(save).salvaged)
  story.select('story')
  assert.equal(story.salvaged,false)
})

test('the brace replay belongs to the route that used the oar and the leaf survives a reload',()=>{
  const save=storage(JSON.stringify({mode:'story',checkpoint:21,bank:'decide'}))
  const story=new Journey(save)
  assert.equal(story.watch('brace'),false)
  assert.ok(story.saveBinding())
  assert.equal(story.cinematic.id,'brace')
  assert.equal(story.act('land',sites.nest,sites),false)
  story.skip()
  assert.ok(new Journey(save).watch('brace'))
  story.act('land',sites.nest,sites)
  story.act('call',sites.nest,sites)
  story.skip()
  story.act('land',sites.nest,sites)
  story.act('land',sites.safe,sites)
  story.skip()
  story.leafUnder=true
  story.act('land',sites.sapling,sites)
  const restored=new Journey(save)
  assert.equal(restored.leafUnder,true)
  restored.act('call',sites.sapling,sites)
  restored.skip()
  restored.select('story')
  assert.equal(restored.leafUnder,false)
  assert.equal(restored.watch('brace'),false)
})

test('the saved oar keeps the ferry running while a broken one becomes a sapling stake',()=>{
  const ctx={scene:new Scene(),camera:new PerspectiveCamera(),sites,gardens}
  const boat=makeBoat(ctx)
  const stake=ctx.scene.getObjectByName('Tara · the sapling stake')
  const position=(salvaged,time)=>{
    boat.update({step:26,time,age:999,storm:0,game:sites.ferry,water:()=>0,dt:.04,salvaged})
    assert.equal(stake.visible,salvaged)
    return boat.root.position.clone()
  }
  assert.ok(position(false,1).distanceTo(position(false,9))>2)
  assert.ok(position(true,1).distanceTo(position(true,9))<.1)
})

test('bracing slows the flood front even when replaying the same instant',()=>{
  const flood=makeFlood({scene:new Scene(),sites,gardens})
  const level=salvaged=>{
    flood.update({step:22,time:30,age:6,storm:1,salvaged})
    return flood.water(sites.nest.x,sites.nest.z)
  }
  const immediate=level(false)
  assert.ok(immediate>level(true))
  assert.equal(level(false),immediate)
})

test('a new run preserves the last completed valley, including its leaf, until the next ending',()=>{
  const save=storage(JSON.stringify({mode:'story',checkpoint:25,salvaged:true,leafUnder:true}))
  const story=new Journey(save)
  story.act('call',sites.sapling,sites)
  story.skip()
  story.select('story')
  assert.equal(story.salvaged,false)
  assert.equal(story.leafUnder,false)
  story.select('after')
  const restored=new Journey(save)
  assert.equal(restored.step,end)
  assert.deepEqual(restored.outcome,{salvaged:true,leafUnder:true,lotus:false,relay:false})
  assert.ok(restored.watch('brace'))
  restored.skip()
  restored.select('story')
  assert.equal(restored.step,0)
  restored.checkpoint=25
  restored.act('call',sites.sapling,sites)
  assert.deepEqual(new Journey(save).outcome,{salvaged:false,leafUnder:false,lotus:false,relay:false})
})

test('the broken blade separates from the shaft only in the braced crossing',()=>{
  const ctx={scene:new Scene(),camera:new PerspectiveCamera(),sites,gardens}
  const boat=makeBoat(ctx)
  const part=name=>boat.root.getObjectByName('Tara · '+name)
  for(const [age,salvaged,broken] of [[7,true,false],[9,true,true],[9,false,false]]){
    boat.update({step:22,age,salvaged,time:age,storm:1,game:sites.ferry,water:()=>2,dt:.04})
    assert.equal(part('steering oar').visible,!broken)
    assert.equal(part('broken handle').visible,broken)
    assert.equal(part('broken blade').visible,broken)
    if(broken)assert.ok(part('broken blade').position.distanceTo(part('broken handle').position)>1)
  }
})

test('Ravi travels to his children in the last boat and stays across the river if braced',()=>{
  const ctx={scene:new Scene(),camera:new PerspectiveCamera(),sites,gardens}
  const boat=makeBoat(ctx),people=makePeople(ctx)
  const {Ravi,Kayal,Ilango}=people.actors
  const update=(step,id,t,salvaged=false)=>{
    const f={step,cinematic:{id,t},salvaged,time:t,age:t,storm:storm(step),game:sites.safe,boat,water:()=>1.3,dt:.05,callAge:999}
    boat.update(f)
    people.update(f)
  }
  for(const braced of [true,false]){
    update(22,'gate',13,braced)
    for(const child of [Kayal,Ilango])assert.equal(child.position.y,1.63)
  }
  update(23,'crossing',1)
  assert.ok(Ravi.position.distanceTo(boat.seats[3].getWorldPosition(new Vector3()))<.01)
  update(23,'crossing',7.5)
  assert.ok(Ravi.position.distanceTo(Kayal.position)<1.5)
  update(23,null,20,false)
  assert.ok(Ravi.position.distanceTo(Kayal.position)<1.5)
  update(24,'fall',5,false)
  assert.ok(Ravi.position.distanceTo(Kayal.position)<2)
  update(26,'ending',5,true)
  assert.ok(Ravi.position.distanceTo(Kayal.position)>30)
  update(26,'ending',5,false)
  assert.ok(Ravi.position.distanceTo(Ilango.position)<2)
})

test('the lake trip earns matching flowers and taking the high road bypasses the skim',()=>{
  const save=storage(JSON.stringify({mode:'story',checkpoint:6}))
  const shortcut=new Journey(save)
  assert.ok(shortcut.takeHighRoad())
  assert.equal(shortcut.goal.site,'palace')
  assert.equal(shortcut.takeHighRoad(),false)
  assert.equal(new Journey(save).lotus,false)
  const lake=new Journey(storage(JSON.stringify({mode:'story',checkpoint:7})))
  for(let i=15;i>=0 && lake.step===7;i--){
    lake.act('fly',{...sites.lake,x:sites.lake.x+i},sites,.1)
  }
  assert.equal(lake.goal.site,'palace')
  assert.equal(new Journey(lake.storage).lotus,true)
  lake.checkpoint=25
  lake.act('call',sites.sapling,sites)
  lake.select('story')
  assert.equal(lake.lotus,false)
  lake.select('after')
  assert.equal(new Journey(lake.storage).outcome.lotus,true)
})

test('Dev can warn the crew instead of Pip and Kayal keeps the second flower until Ravi comes home',()=>{
  const save=storage(JSON.stringify({mode:'story',checkpoint:12,lotus:true}))
  const story=new Journey(save)
  assert.ok(story.relayWarning())
  assert.equal(story.cinematic.id,'workers')
  assert.equal(story.relayWarning(),false)
  const restored=new Journey(save)
  assert.equal(restored.goal.site,'ferry')
  assert.ok(restored.relay && restored.lotus)
  const ctx={scene:new Scene(),camera:new PerspectiveCamera(),sites,gardens}
  const boat=makeBoat(ctx),people=makePeople(ctx)
  const count=name=>{
    let n=0
    people.actors[name].traverse(m=>{if(m.name==='Lotus from Pip' && m.visible)n++})
    return n
  }
  for(const relay of [false,true])for(const salvaged of [false,true]){
    const f={step:26,age:999,time:30,storm:0,game:sites.sapling,boat,water:()=>0,dt:.04,callAge:999,lotus:true,relay,salvaged}
    boat.update(f)
    people.update(f)
    assert.equal(count('Kayal'),relay && salvaged?2:1)
    assert.equal(count('Ravi'),relay && salvaged?0:1)
  }
})

test('recognising the whistle bypasses the cloth but still leaves the third note to Pip',()=>{
  const save=storage(JSON.stringify({mode:'story',checkpoint:18}))
  const story=new Journey(save)
  assert.ok(story.answerFromWater())
  assert.equal(story.callAge,0)
  assert.equal(story.answerFromWater(),false)
  const restored=new Journey(save)
  assert.equal(restored.goal.site,'launch')
  assert.equal(restored.act('call',sites.landing,sites),false)
  assert.ok(restored.act('call',sites.launch,sites))
  assert.equal(restored.cinematic.id,'launch')
})

test('the channel waits for the clear lane and Full Guide steers it',()=>{
  const story=new Journey(storage(JSON.stringify({mode:'story',checkpoint:16})))
  story.next()
  assert.equal(new Journey(story.storage).cinematic.id,'channel')
  story.tick(300)
  assert.equal(story.cinematic.t,0)
  assert.equal(story.steerFerry('left'),false)
  assert.ok(story.cinematic.blocked)
  story.tick(1.4)
  assert.equal(story.steerFerry('right'),false)
  assert.equal(story.cinematic.probe,1.4)
  story.tick(1.4)
  assert.ok(story.steerFerry('right'))
  assert.equal(new Journey(story.storage).cinematic,null)
  story.tick(1)
  assert.equal(story.age,1)
  assert.equal(story.cinematic.t,1)
  story.skip()
  assert.ok(story.watch('channel'))
  story.assist=true
  story.tick(1)
  assert.ok(story.cinematic.cleared)
})

test('Tara approaches the blocked lane and backs out to the original turning point',()=>{
  const boat=makeBoat({scene:new Scene(),camera:new PerspectiveCamera(),sites,gardens})
  const position=probe=>{
    const cinematic={id:'channel',t:0,probe}
    boat.update({step:17,cinematic,time:0,age:0,storm:1,game:sites.roof,water:()=>2,dt:1/60})
    return boat.root.position.clone()
  }
  const start=position(0)
  assert.ok(start.distanceTo(position(2.8))<.01)
  assert.ok(start.distanceTo(position(1.4))>4)
  assert.ok(position(2.1).distanceTo(position(.7))<.01)
  assert.ok(start.distanceTo(position(.01))<.01)
})

test('Pip can scout around the rails by flying to open water',()=>{
  const story=new Journey(storage(JSON.stringify({mode:'story',checkpoint:16})))
  story.next()
  const p={}
  function fly(turn,thrust,frames){
    for(let i=0;i<frames;i++){
      story.scout(p,sites.landing,{turn,thrust},.05)
      story.tick(.05)
    }
  }
  fly(0,1,20)
  assert.ok(story.cinematic.blocked)
  assert.ok(p.z>=sites.landing.z-3.4)
  fly(1,0,31)
  fly(0,1,6)
  assert.ok(!story.cinematic.cleared)
  fly(0,0,24)
  assert.ok(story.cinematic.cleared)
  assert.equal(story.lanePending,false)
  assert.ok(story.callAge<1)
  story.skip()
  assert.equal(story.act('fly',p,sites),false)
  assert.equal(story.act('fly',sites.jetty,sites),true)
  assert.equal(story.cinematic.id,'rescue')
})

test('the far bank leaves a space for a whistle but silence also finishes the story',()=>{
  for(const salvaged of [true,false]){
    const story=new Journey(storage(JSON.stringify({mode:'after',checkpoint:26,finished:true,salvaged})))
    assert.ok(story.watch('ending'))
    story.tick(6.7)
    story.tick(.1)
    assert.equal(!!story.cinematic.waiting,salvaged)
    story.tick(8)
    assert.ok(!story.cinematic.waiting)
    assert.equal(!!story.cinematic.silent,salvaged)
    assert.ok(story.cinematic.t>10)
  }
})

test('the return flight leads the loaded boat from the pickup to the disembarkation shot',()=>{
  const boat=makeBoat({scene:new Scene(),camera:new PerspectiveCamera(),sites,gardens})
  function position(step,jettyProgress,age){
    boat.update({step,jettyProgress,age,time:age,storm:1,game:sites.jetty,water:()=>2,dt:.05})
    return boat.root.position.clone()
  }
  const start=position(17,0,5),middle=position(17,.5,6),end=position(17,1,7)
  assert.ok(start.distanceTo(middle)>3)
  assert.ok(middle.distanceTo(end)>3)
  assert.ok(end.distanceTo(position(18,0,0))<.1)
  const docked=position(18,0,2.32)
  assert.ok(docked.distanceTo(position(18,0,5.5))<.1)
})

test('the last crossing waits for Pip, retains headway and requires reaching the children',()=>{
  const story=new Journey(storage(JSON.stringify({mode:'story',checkpoint:22})))
  story.next()
  const p={}
  function fly(turn,thrust,frames){
    for(let i=0;i<frames;i++){
      story.leadHome(p,sites.ferry,{turn,thrust},.05)
      story.tick(.05)
    }
  }
  story.tick(1.6)
  fly(0,0,60)
  assert.equal(story.cinematic.t,1.6)
  fly(0,1,60)
  const progress=story.cinematic.t
  assert.ok(progress>3)
  assert.ok(story.steering)
  fly(-1,0,10)
  assert.equal(story.cinematic.t,progress)
  fly(1,0,20)
  assert.ok(story.cinematic.arrived)
  assert.ok(!story.steering)
})

test('the final call and silence can each be chosen and cannot override one another',()=>{
  for(const silent of [true,false]){
    const story=new Journey(storage(JSON.stringify({mode:'after',checkpoint:26,finished:true,salvaged:true})))
    story.watch('ending')
    story.tick(6.7)
    story.tick(4)
    assert.ok(story.cinematic.waiting)
    story.answerFather(silent)
    story.answerFather(!silent)
    assert.equal(story.cinematic.silent,silent)
    assert.equal(story.callAge===0,!silent)
    story.tick(.1)
    assert.ok(!story.cinematic.waiting)
  }
})

test('the story pauses between the tree and the offering, but the replay is continuous',()=>{
  for(const salvaged of [false,true]){
    const story=new Journey(storage(JSON.stringify({mode:'story',checkpoint:23,salvaged})))
    story.next()
    const roof=story.cinematic
    assert.equal(roof.id,'fall')
    assert.equal(story.receiveBinding(),false)
    story.skip()
    story.tick(300)
    assert.equal(story.step,24)
    assert.equal(story.cinematic,null)
    assert.ok(story.receiveBinding())
    const offering=story.cinematic
    assert.ok(offering.t>roof.duration)
    assert.equal(story.receiveBinding(),false)
    story.skip()
    assert.ok(story.watch('fall'))
    assert.equal(story.cinematic.t,0)
    assert.ok(story.cinematic.duration>=offering.duration)
    assert.ok(!story.cinematic.offering)
  }
})

test('a reload at the last boat keeps the escort pending until arrival or skip',()=>{
  const save=storage(JSON.stringify({mode:'story',checkpoint:22}))
  const story=new Journey(save)
  story.next()
  const restored=new Journey(save)
  assert.equal(restored.cinematic.id,'crossing')
  restored.skip()
  assert.equal(new Journey(save).cinematic,null)
})
