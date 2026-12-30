import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera, Scene} from '../web/vendor/three.js'
import {periodSeconds, times} from '../web/story/daylight.mjs'
import {Journey, saveKey} from '../web/story/journey.mjs'
import {makeSites} from '../web/story/sites.mjs'
import {makeWeather} from '../web/story/weather.mjs'

function save(initial){
  const data=new Map([[saveKey,JSON.stringify(initial)]])
  return {getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)}
}

test('legacy daylight saves keep the selected sky and default to natural mist',()=>{
  const old=new Journey(save({checkpoint:6,sun:'dusk'}))
  assert.equal(old.sun,'dusk')
  assert.equal(old.checkpoint,6)
  assert.equal(old.mist,'auto')
  assert.equal(old.cycle,false)
  const invalid=new Journey(save({sun:'unknown',mist:['thick'],cycle:'yes',phase:2}))
  assert.deepEqual([invalid.sun,invalid.mist,invalid.cycle,invalid.phase],['day','auto',false,0])
})

test('the day loops in free flight and holds the same light during a replay and story',()=>{
  const storage=save({checkpoint:9,sun:'night',mist:'light',cycle:true})
  const story=new Journey(storage)
  story.tick(periodSeconds)
  assert.equal(story.sun,'predawn')
  story.tick(periodSeconds*(times.length-1))
  assert.equal(story.sun,'night')
  story.tick(periodSeconds*.25)
  assert.equal(story.watch('valley'),true)
  story.tick(10)
  story.skip()
  story.select('story')
  story.tick(100)
  story.select('free')
  const restored=new Journey(storage)
  assert.equal(restored.phase,.25)
  assert.equal(restored.sun,'night')
  assert.equal(restored.mist,'light')
  assert.equal(restored.cycle,true)
  restored.cycle=false
  restored.tick(200)
  assert.equal(restored.phase,.25)
  assert.equal(restored.sun,'night')
})

function garden(){
  const height=()=>0, scene=new Scene(), sites=makeSites(height)
  const lowMist={value:new Float32Array(4)}
  let lamps
  const gardens={height,river:{lowMist},setLamplight:value=>lamps=value}
  const weather=makeWeather({scene,sites,gardens})
  const view=new PerspectiveCamera()
  view.position.y=1
  return options=>{
    const rain=weather.update({view,water:height,age:10,mode:'free',step:-1,time:0,storm:0,...options})
    const mist=scene.getObjectByName('River mist')
    assert.equal(mist.visible,lowMist.value[3]>0)
    return {mist:lowMist.value[3],lamps,rain,fireflies:scene.getObjectByName('Fireflies').visible}
  }
}

test('mist follows the time, accepts independent overrides and clears for other views',()=>{
  const render=garden()
  assert.ok(render({sun:'dawn'}).mist>render({sun:'day'}).mist)
  const thick={sun:'night',mist:'thick'}
  const night=render(thick)
  assert.ok(night.mist>render({...thick,mist:'light'}).mist)
  assert.equal(night.mist,render({...thick,sun:'day'}).mist)
  assert.equal(render({...thick,mist:'off'}).mist,0)
  assert.equal(night.fireflies,true)
  for(const change of [{aerial:true},{editing:true},{step:9},{mode:'after',step:26}]){
    assert.deepEqual(render({...thick,...change}),{mist:0,lamps:0,rain:0,fireflies:false})
  }
  assert.ok(render({...thick,mode:'story',step:17,storm:1}).rain>0)
  assert.deepEqual(render(thick),night)
})

test('mist and lamps blend continuously across the night to pre-dawn transition',()=>{
  const render=garden()
  const night=render({sun:'night'}), early=render({sun:'predawn'})
  const before=render({sun:'night',phase:.49999}), after=render({sun:'predawn',phase:-.5})
  for(const key of ['mist','lamps']){
    assert.ok(Math.abs(before[key]-after[key])<.0001)
    assert.ok(Math.abs(after[key]-(night[key]+early[key])/2)<.0001)
  }
})
