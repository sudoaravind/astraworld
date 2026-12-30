import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../web/loop.mjs'
import {navigation,bankAroundRoof} from '../web/story/navigation.mjs'
import {makeSites} from '../web/story/sites.mjs'
import {beats,storm,Journey} from '../web/story/journey.mjs'
import {drift,aim} from '../web/story/flight.mjs'

const sites=makeSites(()=>0)
const world={height:()=>0,blocked:()=>false}
for(const step of [7,16,18])test('navigation hands control back at '+beats[step].site,()=>{
  const g=new Game(world)
  Object.assign(g,sites[beats[step-1].site])
  const story=new Journey()
  story.checkpoint=step
  story.mode='story'
  const route=navigation(g,sites,world,story.goal,false,null)
  const dt=1/60
  let ticks=0
  while(!route(g,dt))assert.ok(++ticks<1800)
  assert.equal(g.speed,0)
  if(step===7){
    assert.equal(g.heading,aim(sites.reeds,sites.lake))
    assert.ok(g.y<2)
    return
  }
  if(step===18){
    assert.equal(story.act('fly',g,sites),true)
    assert.equal(story.goal.site,'launch')
    return
  }
  const target=sites[story.goal.site]
  for(let i=0;i<600 && story.step===step;i++){
    g.frame(dt,bankAroundRoof(g,target,{thrust:1,turn:-1}))
    drift(g,world,sites,storm(step),dt,i*dt)
    story.act('circle',g,sites,dt)
  }
  assert.equal(story.step,step+1)
})

test('the lake line-up lets a player skim through with forward thrust alone',()=>{
  const g=new Game(world)
  Object.assign(g,sites.reeds)
  const story=new Journey()
  story.mode='story'
  story.checkpoint=7
  const route=navigation(g,sites,world,story.goal,false,null)
  assert.equal(route(g,1/60),true)
  assert.equal(story.act('fly',g,sites),false)
  for(let i=0;i<420 && story.step===7;i++){
    g.frame(1/60,{thrust:1})
    drift(g,world,sites,storm(7),1/60,i/60)
    assert.ok(g.y<2)
    story.act('fly',g,sites,1/60)
  }
  assert.equal(story.step,8)
})

test('the full guide still finishes both rescues and the skim',()=>{
  const g=new Game(world)
  for(const step of [7,16,18]){
    Object.assign(g,sites[beats[step-1].site])
    const story=new Journey()
    story.mode='story'
    story.checkpoint=step
    const route=navigation(g,sites,world,story.goal,true,null)
    for(let i=0;i<900 && story.step===step;i++){
      route(g,.04)
      story.act(story.goal.action,g,sites,.04)
    }
    assert.equal(story.step,step+1)
  }
})
