import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera, Scene } from '../web/vendor/three.js'
import { Game, floor } from '../web/loop.mjs'
import { relief } from '../web/gardens/ground.mjs'
import { makeSites } from '../web/story/sites.mjs'
import { makeFlood } from '../web/story/flood.mjs'
import { makeWeather } from '../web/story/weather.mjs'
import { storm } from '../web/story/journey.mjs'
import { waterMix } from '../web/story/audio.mjs'

const gardens = relief(readFileSync(new URL('../web/gardens/relief.bin',import.meta.url)))
const sites = makeSites(gardens.height)
const ctx = {gardens:{...gardens,setLamplight(){}},sites}

function flight(site) {
  const game = Object.assign(new Game(),site)
  const view = new PerspectiveCamera()
  view.position.set(game.x,game.y,game.z)
  view.updateMatrixWorld()
  return {game,view,water:()=>0,step:-1,age:999,mode:'free',sun:'day',time:0,dt:1/60}
}

test('a low pass over the rice field only makes a wake after it floods', () => {
  const f = flight(sites.field)
  const flood = makeFlood({...ctx,scene:new Scene()})
  f.water = flood.water
  const p = f.game
  p.speed = 9.5
  p.y = gardens.height(p.x,p.z)+floor
  assert.ok(p.y < 1.7)
  assert.equal(waterMix(f,ctx).lapping,0)
  assert.equal(waterMix(f,ctx).wake,0)
  flood.update({step:12,age:999,storm:storm(12),time:30})
  p.y = f.water(p.x,p.z)+floor
  assert.ok(waterMix(f,ctx).wake > 0)
})

test('a lower wing reaches the river first and the water stays audible after takeoff', () => {
  const f = flight(sites.ferry)
  f.game.y = .39
  assert.equal(waterMix(f,ctx).wake,0)
  f.game.bank = .6
  assert.ok(waterMix(f,ctx).wake > 0)
  f.game.y = 1
  const high = waterMix(f,ctx)
  assert.equal(high.wake,0)
  assert.ok(high.lapping > 0)
  f.game.y = floor
  f.perched = true
  assert.equal(waterMix(f,ctx).wake,0)
})

test('orbiting the camera swaps the falls between channels without changing their loudness', () => {
  const f = flight({...sites.falls,x:sites.falls.x+24})
  const left = waterMix(f,ctx)
  assert.ok(left.rush > 0 && left.balance < 0)
  f.game.heading += Math.PI
  assert.equal(waterMix(f,ctx).balance,left.balance)
  f.view.rotateY(Math.PI)
  f.view.updateMatrixWorld()
  const right = waterMix(f,ctx)
  assert.ok(right.balance > 0)
  assert.equal(right.rush,left.rush)
  assert.equal(waterMix(flight(sites.palace),ctx).rush,0)
})

test('the gate starts rushing when it opens and falls quiet after the crest', () => {
  const f = flight(sites.berm)
  const rush = (step,age) => waterMix({...f,step,age},ctx).rush
  assert.equal(rush(22,4),0)
  assert.ok(rush(22,4.5)>0 && rush(22,4.5)<rush(22,6))
  assert.equal(rush(22,6),rush(23,0))
  assert.equal(rush(24,0),0)
})

test('the rain heard during the fall of the tree clears with the last shower', () => {
  const weather = makeWeather({...ctx,scene:new Scene()})
  const f = flight(sites.safe)
  const rain = age => weather.update({...f,mode:'story',step:24,storm:storm(24),age})
  assert.ok(rain(2)>rain(5) && rain(5)>0)
  assert.equal(rain(7),0)
  assert.equal(weather.update(f),0)
})

test('free flight keeps daylight spray and limits lamplight to evening views',()=>{
  const scene=new Scene()
  let light
  const weather=makeWeather({scene,sites,gardens:{...gardens,setLamplight:value=>light=value}})
  const f=flight(sites.falls)
  const spray=scene.getObjectByName('Ravine spray')
  weather.update(f)
  assert.equal(light,0)
  assert.ok(spray.visible)
  weather.update({...f,sun:'night',dt:0})
  assert.equal(light,1)
  weather.update({...f,sun:'night',aerial:true})
  assert.equal(light,0)
  assert.equal(spray.visible,false)
})
