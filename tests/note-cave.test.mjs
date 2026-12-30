import {test} from 'node:test'
import assert from 'node:assert/strict'
import {performanceClock} from '../web/note/capture.mjs'
import {chapter,actions,journey,play} from './note-sim.mjs'
import {flower} from '../web/note/trumpet.mjs'
import {point as p} from '../web/note/river-camera.mjs'
import {direction} from '../web/note/direction.mjs'
import {distance} from '../web/story/flight.mjs'

const twig=p(0,1.55,33.99)
const inside=p(0,1.55,35)
function approach(flags,config){
  const sim=chapter(18,flags,config)
  sim.skip()
  sim.c.spawn(p(0,1.55,32.9),inside)
  sim.step(.07)
  sim.send('main')
  sim.step(.56)
  return sim
}

test('the keeper tries his familiar signal and the bird retreats before Pip arrives',()=>{
  const {c,s,step,cast,sounds,skip,game}=chapter(17,{}, {auto:true})
  step(8.52)
  assert.equal(c.line.speaker,'Keeper')
  const at=cast.Royal.position.clone()
  assert.equal(sounds.filter(q=>q.name==='tap').length,2)
  step(1.2)
  assert.ok(at.distanceTo(cast.Royal.position)>.34)
  assert.equal(s.art.door.rotation.y,0)
  assert.ok(s.art.hatch.rotation.y>2)
  skip()
  assert.equal(s.phase,'tunnel')
  assert.equal(game.world.blocked(-.4,.75,15.32),true)
  assert.equal(game.world.blocked(-.4,1.82,15.32),false)
  assert.equal(game.world.blocked(-.4,1.82,24.46),true)
  assert.equal(game.world.blocked(-.4,.75,24.46),false)
  assert.equal(game.world.blocked(2.04,1.82,24.46),false)
})

test('the spare cage rewards a close approach through the opening, never a reach through brass',()=>{
  const {c,g,s,game,skip,send,step,ui}=chapter(17)
  skip()
  c.spawn(p(-1.46,1.56,19.51),flower)
  step(.24)
  assert.ok(c.flags.emptyCage)
  assert.notEqual(ui.main,'Take a flower')
  send('main')
  assert.equal(c.lock,false)
  c.spawn(p(-1.48,1.86,17.84),flower)
  step(.04)
  assert.equal(ui.main,'Take a flower')
  send('main')
  step(.36)
  assert.ok(c.lock)
  assert.ok(!c.flags.pickedFlower)
  for(let i=0;i<101;i++){
    step(1/60)
    assert.equal(game.world.blocked(g.x,g.y,g.z,.048),false)
  }
  assert.ok(c.flags.pickedFlower)
  assert.equal(s.carrying,true)
  assert.equal(c.grip.prop,s.art.bloom)
  assert.ok(c.silentCall)
  assert.ok(!c.lock)
  assert.notEqual(ui.main,'Take a flower')
})

test('flying straight to the far end works without collecting anything or signaling people',()=>{
  const {c,game,run,sounds}=chapter(17)
  run(actions[17])
  assert.equal(game.transitioning,true)
  assert.ok(!c.flags.pickedFlower)
  assert.ok(!sounds.some(q=>q.name==='alarm'))
  game.tick(1/60,{})
  assert.equal(game.current.id,18)
  assert.equal(game.current.grip,undefined)
})

test('the first portrait answers an earlier attempt at the bolt and stays inside the bars',()=>{
  for(const sawBolt of [false,true]){
    const {c,send,tick,cast}=chapter(18,{sawBolt})
    send('advance')
    tick()
    const shot=direction(c.line.shot,c)
    assert.equal(c.line.speaker,'First bird')
    assert.ok(distance(shot.target,cast.Royal.position)<.04)
    assert.ok(distance(shot.eye,inside)<.65)
    assert.equal(c.line.text.includes('basket'),!sawBolt)
    send('advance')
    assert.equal(c.line.speaker,'Pip')
  }
})

test('the assist is only offered on an unobstructed line to the outer twig',()=>{
  const {c,g,send,skip,ui,step}=chapter(18)
  skip()
  for(const x of [-.84,.84]){
    c.spawn(p(x,1.64,35.36),twig)
    step(.1)
    assert.equal(ui.main,'')
    send('main')
    step(.72)
    assert.equal(c.lock,false)
    assert.equal(g.z,35.36)
    c.spawn(p(x,1.64,33.26),twig)
    step(.1)
    assert.equal(ui.main,'Sit beside him')
  }
})

test('a full power stroke cannot tunnel through the twig’s narrowest clearance',()=>{
  const {c,g,step,skip}=chapter(18)
  skip()
  for(const fps of [10,20,30,60]){
    for(let i=0;i<10;i++){
      c.spawn(p(0,1.55,32.3+.016*i),inside)
      g.speed=9.5
      step(.72,{thrust:1,boost:true},fps)
      assert.ok(g.z<34.434&&g.z>34.17)
    }
  }
})

test('a loud call breaks trust and a quiet hover works without an assisted landing',()=>{
  const {c,s,send,skip,ui,step,cast}=chapter(18)
  skip()
  c.spawn(p(.024,1.56,33.85),inside)
  step(1.66)
  assert.ok(cast.Royal.position.z<34.79)
  send('call')
  step(.46)
  assert.ok(cast.Royal.position.x<-.4)
  assert.ok(s.quiet===0)
  step(3.1)
  assert.equal(s.phase,'listen')
  assert.equal(ui.main,'Listen')
  assert.equal(c.perched,false)
  send('call')
  step(.84)
  assert.equal(c.flags.cageAnswer,true)
  assert.equal(s.phase,'talk')
  assert.equal(c.line.speaker,'First bird')
})

test('an oblique landing goes straight to the perch camera with or without nectar',()=>{
  for(const pickedFlower of [false,true])for(const fps of [20,60,120]){
    const {c,s,send,skip,step}=chapter(18,{pickedFlower})
    skip()
    c.spawn(p(-.73,1.51,33.29),inside)
    step(.12,{},fps)
    send('main')
    assert.ok(s.approach)
    for(let i=0;i<fps&&s.approach;i++)step(1/fps,{},fps)
    assert.ok(c.perched&&!s.approach)
    assert.ok(c.shot,'no chase frame after aligning with the twig')
    const landing=direction(c.shot,c)
    step(1/fps,{},fps)
    assert.ok(distance(landing.eye,direction(c.shot,c).eye)<.01)
  }
})

test('a sip is voluntary, happens once and never opens the door on its own',()=>{
  for(const rate of [20,30,60]){
    const {c,s,step,send,cast,sounds,ui}=approach({pickedFlower:true},{touch:true})
    assert.ok(s.feeding)
    step(1.3,{},rate)
    assert.ok(s.art.door.rotation.y===0)
    step(.14,{thrust:-1},rate)
    assert.equal(s.feeding,false)
    assert.ok(s.carrying)
    assert.ok(!c.flags.sharedNectar)
    step(.4,{},rate)
    assert.ok(cast.Royal.position.x<-.39)
    send('main')
    step(1.26,{},rate)
    assert.ok(c.perched)
    for(let i=0;i<rate*4;i++){
      step(1/rate,{},rate)
      // On the very first tick after the sip, don't cut back inside
      // the bars for a frame before the birds return to a two-shot.
      if(s.phase==='listen')assert.ok(direction(c.shot,c).eye.x<-.6)
      assert.ok(c.g.z<34.434)
      assert.ok(cast.Royal.position.z>34.434)
      assert.equal(s.art.door.rotation.y,0)
    }
    assert.deepEqual(sounds.filter(q=>q.name==='dew').length,1)
    assert.equal(c.flags.sharedNectar,true)
    assert.ok(!s.carrying&&!c.silentCall&&!c.grip)
    assert.equal(ui.main,'Listen')
    assert.equal(s.phase,'listen')
  }
})

test('the latch only moves in Mullai’s hand and the bird waits for space from both visitors',()=>{
  const {c,step,s,cast,send,skip}=approach()
  step(2.6)
  send('main')
  for(let i=0;i<5;i++){step(.05);assert.equal(s.art.door.rotation.y,0);send('advance')}
  assert.equal(c.line.index,5)
  step(.815)
  assert.ok(s.art.latch.rotation.z>.44)
  assert.ok(cast.Gardener.blocking.hands[0].weight>.83)
  step(.63)
  assert.ok(s.art.door.rotation.y>.012)
  skip()
  step(1)
  send('call')
  step(3)
  assert.equal(s.phase,'space')
  assert.ok(cast.Royal.position.z>34.43)
  assert.ok(cast.Gardener.position.z<30)
  step(2.09,{thrust:-1})
  step(.9)
  assert.equal(s.phase,'open')
  assert.ok(s.art.door.rotation.y>2)
  assert.ok(cast.Royal.position.z<34.43)
})

test('both ways of earning trust feed the same unbroken flight out',()=>{
  for(const pickedFlower of [true,false]){
    const {c,game,run}=chapter(18,{pickedFlower})
    run(pickedFlower?journey[18]:actions[18])
    assert.equal(game.transitioning,true)
    assert.equal(!!c.flags.sharedNectar,pickedFlower)
    const last=c.local.wake
    game.tick(0,{})
    assert.equal(game.current.local.wake,last)
    assert.equal(game.current.g,c.g)
    assert.equal(game.current.id,19)
  }
})

test('a restart or reload after the sip restores a playable offering at every cut',()=>{
  for(const when of ['sip','conversation','open'])for(const reload of [false,true]){
    const sim=approach({pickedFlower:true})
    const {send,step,c,storage}=sim
    step(when==='sip'?3.26:4.58)
    assert.ok(c.flags.sharedNectar&&!c.grip&&!c.silentCall)
    if(when!=='sip'){
      send('main')
      assert.equal(c.line.speaker,'First bird')
      if(when==='open'){
        sim.skip()
        step(.35)
        assert.equal(c.local.phase,'space')
      }
    }
    send('mute') // A preference change can persist flags during a take.
    if(!reload)send('restart')
    const game=reload?play(storage):sim.game
    const fresh=game.current
    assert.ok(fresh.grip&&fresh.silentCall&&!fresh.flags.sharedNectar)
    if(!game.tick(0,{}).auto)game.send('auto')
    const advance=performanceClock(game,game.send)
    for(let i=0;i<3600&&!game.transitioning;i++)advance(i?1/60:0,journey[18])
    assert.ok(game.transitioning,when+(reload?' reload':' restart'))
    assert.equal(game.stage.sounds.filter(q=>q.name==='dew').length,1)
    assert.ok(fresh.flags.sharedNectar&&!fresh.grip&&!fresh.silentCall)
  }
})

test('the keeper sees both birds approach, hesitates at the locked door and yields the latch',()=>{
  for(const pickedFlower of [false,true]){
    const {c,step,send,s,cast,sounds}=approach({pickedFlower})
    step(pickedFlower?4.58:2.61)
    send('main')
    for(let i=0;i<3;i++)send('advance')
    assert.equal(c.line.text,'')
    step(1.53)
    assert.ok(cast.Keeper.blocking.hands[0].weight>.94)
    assert.equal(s.art.latch.rotation.z,0)
    assert.ok(c.g.z>34.34&&cast.Royal.position.z<34.51)
    assert.ok(sounds.some(q=>q.voice==='First bird'&&q.name==='last'))
    step(1.31)
    assert.ok(cast.Keeper.blocking.hands[0].weight<.06)
    assert.equal(s.art.door.rotation.y,0)
    step(.51)
    assert.equal(c.line.speaker,'Keeper')
    assert.ok(c.g.z<34&&cast.Royal.position.z>34.55)
  }
})
