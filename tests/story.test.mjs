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
      if(action==='circle') {
        if(story.act(action,pip,sites))break
      } else if(arrived) {
        assert.equal(story.act(action,pip,sites),true,site)
        if(action==='land')rest(pip,target)
        break
      }
    }
    assert.equal(story.step,i+1,site)
    assert.equal(new Journey(save).step,i+1)
  }
  films.push(story.cinematic.id)
  assert.deepEqual(films,['opening','reply','valley','bell','workers','rescue','launch','gate','fall','ending'])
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

test('roof rescues require a continuous circuit in either direction', () => {
  for (const direction of [-1,1]) {
    const story = new Journey(storage(JSON.stringify({mode:'story',checkpoint:16})))
    const roof = sites.roof
    const fly = a => story.act('circle',{x:roof.x+6*Math.sin(a),z:roof.z+6*Math.cos(a),y:roof.y+1},sites)
    for(let i=0;i<20;i++)assert.equal(fly(i%2*.9),false)
    assert.equal(fly(3.1),false)
    assert.equal(story.lap,0)
    fly(3.6)
    assert.ok(story.lap>0)
    assert.equal(story.act('circle',sites.ferry,sites),false)
    assert.equal(story.lap,0)
    for(let i=0;i<=12;i++)fly(i*.5*direction)
    assert.equal(story.goal.site,'landing')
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
