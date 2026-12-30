import {test} from 'node:test'
import assert from 'node:assert/strict'
import {actions,chapter} from './note-sim.mjs'
import {beam,roots} from '../web/note/cave-river.mjs'
import {foothold,curtainZ,bustle,silkAt} from '../web/note/storm-blind.mjs'
import {offset,point as p} from '../web/note/river-camera.mjs'
import {inlet,throat,cutDelta,inMouth} from '../web/note/inlet.mjs'
import {distance} from '../web/story/flight.mjs'

test('the second bird follows the dive and climb through real obstacles and clears the hem before the handoff',()=>{
  for(const rate of [30,60]){
    const {c,s,cast,sounds,game,run}=chapter(19)
    assert.ok(c.blocked(0,1.37,beam))
    assert.ok(!c.blocked(0,.83,beam))
    assert.ok(c.blocked(0,.92,roots))
    assert.ok(!c.blocked(0,1.71,roots))
    run(actions[19],25,rate)
    assert.ok(game.transitioning)
    assert.equal(c.flags.drainPath,'water')
    assert.ok(c.flags.birdDive&&c.flags.birdLift)
    assert.ok(c.relay.friend.z<curtainZ)
    assert.ok(cast.Royal.position.distanceTo(s.wake.position)<.00001)
    assert.ok(sounds.some(e=>e.name==='reply'&&e.voice==='First bird'))
    const here=offset(c.g,0,0,0)
    game.tick(0,{})
    assert.equal(game.current.id,20)
    assert.equal(distance(here,game.current.g),0)
    assert.equal(distance(c.relay.friend,game.current.local.friend),0)
  }
})

test('the water brings the shutter down even if Pip waits, with three viable lines past the lintel',()=>{
  for(const [x,y,route] of [[-.4,3.52,'high'],[2.16,1.53,'walkway'],[-.5,.73,'water']]){
    const a=chapter(19)
    a.step(7)
    assert.equal(a.s.phase,'fall')
    assert.ok(a.g.z>beam)
    a.skip()
    assert.equal(a.s.level,bustle.braced)
    a.c.spawn(p(x,y,beam+2),p(x,y,curtainZ))
    a.step(1.49,{thrust:1})
    assert.ok(a.g.z<beam-1)
    assert.equal(a.c.flags.drainPath,route)
  }
})

test('watching or skipping the drop leaves the player clear of the slats on the same side',()=>{
  for(const skip of [true,false])for(const sign of [-1,1]){
    const {c,s,step,until,skip:jump,g}=chapter(19,{}, {auto:true})
    step(6.2)
    c.spawn(p(0,1.86,curtainZ+sign*.09),p(0,.61,6.7))
    until(()=>s.phase==='fall')
    if(skip)jump()
    else until(()=>s.phase==='under')
    assert.ok((g.z-curtainZ)*sign>.54)
    assert.ok(!c.blocked(g.x,g.y,g.z,.044))
    assert.ok(c.blocked(0,1.63,curtainZ))
  }
})

function fromBelow(){
  const a=chapter(20)
  a.c.spawn(offset(foothold,0,-.216,-.006),foothold)
  a.tick()
  a.press('main')
  assert.equal(a.s.phase,'catch')
  return a
}

test('a low approach swings clear of the tray, then the beak and silk hold through a weak pull',()=>{
  const {c,g,s,press,tick,step,skip,ui,cast}=fromBelow()
  let low=g.z
  for(let i=0;i<90&&s.phase==='catch';i++){
    const last=offset(g,0,0,0)
    tick()
    assert.ok(distance(last,g)<.064)
    assert.ok(!c.blocked(g.x,g.y+.016,g.z,.022))
    low=Math.min(low,g.z)
  }
  assert.ok(low<foothold.z-.29)
  assert.equal(s.phase,'grip')
  step(.73)
  assert.equal(ui.main,'Signal for a lift')
  assert.ok(c.grip.weight===1&&c.perched)
  assert.equal(distance(c.grip.point,silkAt(0,1)),0)
  assert.equal(s.tug,0)
  press('call')
  assert.equal(c.line.speaker,'Mullai')
  step(.74)
  assert.ok(cast.Gardener.blocking.hands.every(hand=>hand.weight>.79))
  skip()
  step(.24,{lift:1})
  const tight=s.tug
  assert.ok(tight>.2&&tight<.4)
  step(.37)
  assert.ok(s.tug<tight&&s.tug>0)
  assert.ok(distance(c.grip.point,silkAt(s.tug,1))<1e-8)
  press('call')
  step(1,{thrust:-1})
  assert.equal(s.phase,'heave')
  skip()
  assert.ok(c.flags.pipPulled&&c.flags.handPulled)
  assert.ok(!c.grip&&!c.perched)
  assert.equal(s.level,bustle.up)
  step(.35)
  press('main')
  assert.ok(s.glide&&c.coasting)
  step(.12,{turn:1})
  assert.ok(!s.glide&&!c.coasting)
})

test('the second bird can answer a distant call without recalling Pip through stone',()=>{
  const {s,g,c,cast,press,skip,step,until}=chapter(20)
  step(3.17,{thrust:1})
  assert.ok(g.z< -6.22)
  const before=offset(g,0,0,0)
  press('call')
  until(()=>s.phase==='grip')
  step(.74)
  assert.ok(s.help&&!c.grip)
  assert.ok(cast.Royal.blocking.grip.weight===1)
  press('call')
  skip()
  assert.equal(s.phase,'pull')
  step(3)
  assert.equal(s.tug,0)
  press('call')
  until(()=>s.phase==='heave')
  skip()
  assert.equal(c.flags.pipPulled,false)
  assert.ok(!c.flags.handPulled)
  assert.equal(distance(g,before),0)
})

test('the shared flight returns through the same arch and keeps velocity, heading and position',()=>{
  const {c,game,run}=chapter(20)
  run(actions[20],50)
  assert.ok(game.transitioning)
  assert.ok(c.flags.pipPulled&&c.flags.handPulled)
  const leaving={...c.g}
  assert.ok(inMouth(leaving,throat))
  game.tick(0,{})
  const {g,id}=game.current
  assert.ok(id===21&&inMouth(g,inlet))
  assert.ok(distance(g,offset(leaving,cutDelta.x,0,cutDelta.z))<.00001)
  for(const k of ['speed','heading','chase','climb','pitch','bank'])assert.equal(g[k],leaving[k])
})
