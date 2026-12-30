import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chapter,actions,read,stone} from './note-sim.mjs'
import {readSave} from '../web/note/campaign.mjs'
import {roomBlocked,rail,parakeet,screen} from '../web/note/palace-hall.mjs'
import {lotus,mouth} from '../web/note/palace-echo.mjs'
import {riverGate} from '../web/note/palace-quay.mjs'
import {tassels} from '../web/note/quay-bells.mjs'
import {wayOut} from '../web/note/palace.mjs'

const solid=await stone()
const variants=JSON.parse(read('tools/film-variants.json'))
const palace=(id,flags={})=>chapter(id,flags,{solid,places:true})

test('Pip can fly past the ferry and merchants without starting a distant conversation',()=>{
  const {c,g,s,game,step,skip,press}=palace(6)
  skip()
  press('main')
  press('alt')
  press('call')
  assert.equal(c.line,null)
  assert.ok(!s.aboard&&!s.sip&&!c.lock)
  assert.equal(s.bearing,riverGate)
  c.spawn({x:-3,y:8.1,z:80.4},riverGate)
  step(.26)
  assert.ok(!game.transitioning)
  c.spawn(riverGate,{x:-3,y:4,z:82})
  step(.6,{thrust:1})
  assert.ok(game.transitioning&&g.z>78.94)
  assert.equal(c.flags.pipBell,undefined)
  assert.equal(c.flags.pipMango,undefined)
  assert.equal(c.flags.pipGarland,undefined)
})

test('both grips follow the sweep, the boat carries Pip, and thrust can leave it early',()=>{
  const {skip,step,press,c,s,cast,g,ui}=palace(6)
  skip()
  step(1.47,{thrust:1,lift:-.96})
  assert.equal(ui.main,'Alight on the prow')
  press('main')
  assert.ok(c.lock&&!c.perched)
  step(1.16)
  assert.ok(c.perched)
  const a={x:g.x,z:g.z},boat=s.boat
  const hands=cast.Villager3.blocking.hands
  assert.ok(hands.every(h=>h.shaft&&h.weight===1&&h.curl>.9))
  step(.58)
  assert.ok(cast.Villager3.blocking.hands[0].mark.distanceTo(hands[0].mark)>.04)
  assert.ok(Math.hypot(g.x-a.x,g.z-a.z)>1)
  assert.ok(Math.abs(g.x-a.x-(s.boat.x-boat.x))<.001)
  assert.equal(ui.main,'Take flight')
  step(.22,{thrust:1})
  assert.ok(!s.aboard&&!c.lock&&!c.perched&&g.speed>2.7)
  const passenger=palace(6)
  passenger.run(actions[6])
  assert.ok(passenger.game.transitioning&&!passenger.s.aboard)
  assert.equal(passenger.s.crossing,1)
})

test('a first visit and a returning visit each permit fruit, garlands and a three-bell phrase',()=>{
  for(const {events,flags} of variants[6]){
    const {c,game,cast,run,sounds,storage}=palace(6,flags)
    run(events)
    assert.ok(game.transitioning)
    for(const key of ['pipMango','mangoJuice','pipBell','pipGarland'])assert.equal(readSave(storage).flags[key],true,key)
    assert.equal(c.flags.quayChimes,3)
    assert.equal(c.flags.bellEcho,'middle')
    assert.equal(sounds.filter(q=>q.name==='dew').length,2)
    for(const sound of ['bronze','mimic'])
      assert.deepEqual(sounds.filter(q=>q.name===sound).map(q=>q.voice),['small','large','middle'])
    assert.equal(cast.Merchant2.blocking.hands.length,2)
    assert.equal(cast.Merchant0.blocking.hands.length,1)
    assert.ok(!c.grip&&!c.lock)
  }
})

test('bells need a moving wing and cannot repeat until the bird clears the moving silk',()=>{
  const {c,skip,step,press,sounds,tick}=palace(6)
  skip()
  const p=tassels[0]
  c.spawn(p,tassels[2],true)
  step(1)
  press('call')
  assert.ok(!c.flags.quayChimes)
  c.spawn({...p,x:p.x+.33},tassels[2])
  tick()
  step(.16,{thrust:1})
  assert.equal(c.flags.quayChimes,1)
  c.spawn(p,tassels[2],true)
  step(.42)
  assert.ok(!sounds.some(q=>q.name==='mimic'))
  step(.64)
  assert.equal(c.flags.quayChimes,1)
  assert.equal(sounds.filter(q=>q.name==='mimic').length,1)
  assert.equal(c.flags.bellEcho,'small')
})

test('the answer at the floor lotus comes after the parakeet, even if Pip calls twice',()=>{
  const {c,sounds,step,press}=palace(7)
  press('main')
  step(.47)
  press('main')
  assert.equal(sounds.filter(q=>q.name==='pair').length,1)
  assert.ok(!sounds.some(q=>q.name==='imitate'))
  step(.45)
  assert.equal(sounds.at(-1).name,'imitate')
  assert.deepEqual(sounds.at(-1).position,parakeet)
  step(.79)
  assert.equal(sounds.at(-1).voice,'First bird')
  assert.deepEqual(sounds.at(-1).position,lotus)
  assert.equal(c.marker,lotus)
  assert.ok(!c.lock)
})

test('a quiet hover, the fast central draft and the side arcade lead to distinct entrances',()=>{
  const arch=palace(7)
  arch.c.spawn(lotus,rail)
  arch.step(1.22)
  assert.ok(arch.c.line)
  assert.equal(arch.c.flags.pipPalaceEntry,'arcade')
  assert.equal(arch.sounds.filter(q=>q.name==='last').length,1)
  arch.skip()
  assert.ok(arch.game.transitioning)
  const fast=palace(7,{bellEcho:'large'})
  fast.run([{at:0,thrust:1,lift:1},{at:.23,lift:0}],8)
  assert.ok(fast.game.transitioning)
  assert.equal(fast.c.flags.pipHallDraft,true)
  assert.equal(fast.c.flags.pipPalaceEntry,'gallery')
  assert.equal(fast.sounds.find(q=>q.name==='mimic').voice,'large')
  const pool=palace(7)
  pool.c.spawn({...mouth,y:1},rail)
  pool.step(.08)
  assert.ok(pool.game.transitioning)
  assert.equal(pool.c.flags.pipPalaceEntry,'pool')
})

test('the low grate and the submerged step both lead back to the same swing',()=>{
  for(const {events,flags} of [{},...variants[8]]){
    const {game,c,s,cast,sounds,run}=palace(8,flags)
    run(events)
    assert.ok(game.transitioning&&s.heard&&s.flood)
    assert.equal(c.flags.pipHeardFirst,true)
    assert.equal(!!c.flags.pipAtSteps,flags?.pipPalaceEntry==='arcade')
    assert.ok(c.distance(rail)<.001&&c.perched)
    assert.equal(sounds.filter(q=>q.name==='water').length,1)
    assert.ok(cast.Parrot)
    if(events===variants[8].at(-1).events)assert.ok(s.shown)
  }
})

test('the rising shutter follows the brass pin and cannot pass the bird while lowered',()=>{
  const {c,s,press,step,sounds,cast}=palace(9)
  const {x,z}=screen
  assert.ok(roomBlocked(x,3.92,z,.07,s.open))
  press('advance')
  step(1.61)
  const hand=cast.Keeper.blocking.hands[0]
  assert.ok(hand.pinch&&hand.curl>.95)
  assert.ok(cast.Villager4.blocking.hands.every(h=>h.support===1&&h.weight>.99))
  step(.78)
  assert.ok(s.loose&&s.landed&&!s.roll)
  press('advance')
  step(2.12)
  assert.ok(s.roll&&s.open>.98)
  assert.equal(roomBlocked(x,3.92,z,.07,s.open),false)
  assert.deepEqual(sounds.filter(q=>['pin','tap','rustle'].includes(q.name)).map(q=>q.name),['pin','tap','rustle'])
  assert.ok(c.perched)
})

test('the gallery exit is a flyable turn through solid palace geometry',()=>{
  const {c,game,run}=palace(9)
  for(const p of wayOut.getSpacedPoints(120))assert.ok(!solid(p.x,p.y,p.z,.074))
  run()
  assert.ok(game.transitioning&&c.flags.pipThroughGallery)
  const {x,y,z}=c.g
  assert.equal(game.tick(0,{}).id,10)
  const g=game.current.g
  assert.deepEqual([g.x,g.y,g.z],[x,y,z])
})
