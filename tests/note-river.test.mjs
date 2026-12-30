import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chapter,actions} from './note-sim.mjs'
import {readSave} from '../web/note/campaign.mjs'
import {cutDelta,inlet,throat} from '../web/note/inlet.mjs'
import {ferryLog,snagTime} from '../web/note/river-drift.mjs'
import {shoal} from '../web/note/river-art.mjs'
import {offset,point as p} from '../web/note/river-camera.mjs'
import {performanceClock} from '../web/note/capture.mjs'
import {distance} from '../web/story/flight.mjs'

function home(flags={}){
  const a=chapter(14,flags,{places:true})
  a.until(()=>a.c.line,6,{thrust:1})
  return a
}

function read(a){
  const spoken=[]
  while(a.c.line){
    if(a.c.line.text)spoken.push(a.c.line.text)
    a.send('advance')
  }
  return spoken
}

test('Pip can ask about either bird, take time and keep her distance after the confession',()=>{
  for(const wing of [true,false]){
    const a=home({wildAskedWing:wing})
    const words=read(a)
    assert.equal(words[0],wing?'Was it your wire?':'He knows our whistle.')
    assert.ok(words.includes(wing?'I’d have taken you straight to the palace.':'I set the wire.'))
    assert.ok(words.includes('One bird paid for the tiles.'))
    assert.ok(words.includes('You let me think you just found me.'))
    a.step(8)
    assert.ok(a.c.perched)
    assert.equal(a.s.phase,'space')
    assert.equal(a.ui.main,'Fly to the river')
    assert.equal(a.ui.alt,'Stay on the branch')
    assert.equal(a.ui.extra,'Cross to her')
    assert.equal(a.c.flags.riverReunion,undefined)
    a.press(wing?'alt':'extra')
    assert.ok(read(a).includes('Can you get us in?'))
    assert.ok(a.game.transitioning)
    a.tick(0)
    const saved=readSave(a.storage)
    assert.equal(saved.id,15)
    assert.equal(saved.flags.riverReunion,wing?'branch':'window')
    assert.equal(saved.flags.sawSnag,undefined)
  }
})

test('the river gives Pip something to discover while Mullai waits, on either bank',()=>{
  for(const side of [-1,1]){
    const a=home({sawBolt:true})
    const {c,s}=a
    a.skip()
    a.press('main')
    a.step(2)
    const early=s.log.at.x
    a.step(snagTime)
    assert.ok(early>ferryLog.x+1)
    assert.ok(Math.abs(s.log.at.x-ferryLog.x)<.24)
    c.spawn(offset(ferryLog,0,4,side*3),s.rest)
    a.tick()
    assert.ok(c.flags.sawSnag)
    assert.equal(c.flags.ferryGap,undefined)
    c.spawn(offset(ferryLog,0,.52,side*3),s.rest)
    a.tick()
    assert.equal(c.flags.ferryGap,side)
    c.spawn(offset(s.rest,0,.15,.31),s.rest)
    assert.equal(a.step(.1).main,'Settle on the branch')
    a.press('main')
    a.until(()=>s.phase==='space')
    assert.equal(a.ui.main,'Cross to her')
    a.press('main')
    assert.ok(read(a).includes('I can’t lift the bolt by myself.'))
    a.tick(0)
    const next=a.game.current
    assert.equal(next.id,15)
    assert.equal(next.local.side,side)
    assert.equal(next.flags.riverBank,side)
    assert.equal(next.line.speaker,'Pip')
    assert.match(next.line.text,side>0?/quay/:/near bank/)
  }
})

test('a call signals a visible gap from above, a low pass speaks for itself',()=>{
  for(const side of [-1,1])for(const high of [true,false]){
    const {c,s,skip,step,press}=chapter(15,{}, {places:true})
    skip()
    c.spawn(offset(ferryLog,0,3,0),inlet)
    press('call')
    assert.ok(!s.side)
    c.spawn(offset(ferryLog,0,high?4:.56,side*3),inlet)
    step(.1)
    if(high){
      assert.ok(!s.side)
      press('call')
    }
    assert.equal(c.flags.riverBank,side)
    step(8.08)
    assert.ok(Math.abs(s.boat.x-ferryLog.x)<4)
    assert.ok(side*(s.boat.z-ferryLog.z)>2)
  }
})

test('flying over the tree costs rowing time but never strands the skiff',()=>{
  const {c,s,skip,step}=chapter(15)
  skip()
  step(9)
  assert.ok(s.boat.x>ferryLog.x)
  assert.ok(!s.side)
  c.spawn(p(4.8,7,55),inlet)
  step(.1)
  assert.ok(s.cautious)
  assert.equal(c.flags.riverBank,undefined)
  step(7)
  assert.ok(s.boat.x<ferryLog.x)
})

test('ride the skiff through the water gate without a jump in seat, lens, keel or stroke',()=>{
  const a=chapter(15,{}, {places:true,auto:true})
  const clock=performanceClock(a.game,a.send)
  // Stay aboard after the question about the wicker. Record the actual
  // last outdoor frame, one tick before the transition becomes pending.
  const ride=actions[15].filter(e=>e.at<10)
  let last
  for(let i=0;i<60*50&&!a.game.transitioning;i++){
    last={bird:{...a.g},boat:{...a.s.boat},shot:a.c.shot,work:a.s.rowingWork}
    clock(1/60,ride)
  }
  assert.ok(a.game.transitioning)
  assert.equal(a.c.flags.riverBank,-1)
  assert.ok(a.c.flags.riverBasket&&a.c.flags.skimmedCrossing&&a.c.relay.boarded)
  a.tick(0)
  const b=a.game.current
  assert.ok(b.id===16&&b.local.boarded&&b.perched)
  const matches=(outer,inside)=>assert.ok(distance(outer,offset(inside,cutDelta.x,0,cutDelta.z))<1e-10)
  matches(last.bird,b.g)
  matches(last.boat,b.local.boat)
  matches(last.shot.eye,b.shot.eye)
  matches(last.shot.target,b.shot.target)
  assert.equal(last.shot.fov,b.shot.fov)
  assert.equal(last.boat.axis,b.local.boat.axis)
  assert.equal(last.work,b.local.rowingWork)
  a.press('main')
  assert.ok(!b.perched&&!b.lock&&!b.local.boarded)
  assert.ok(b.g.speed>0)
})

test('either channel takes the boat around the broken pier and on to the landing',()=>{
  for(const side of [-1,1])for(const rate of [30,60]){
    const {s,c,game,run}=chapter(16)
    run(actions[16].map(e=>e.turn?{...e,turn:e.turn*side}:e),26,rate)
    assert.ok(game.transitioning)
    assert.equal(c.flags.channelBank,side)
    assert.deepEqual(c.relay,{moored:true,side})
    assert.ok(Math.hypot(s.boat.x-.522,s.boat.z+.76)<.0001)
  }
})

test('Pip fits through the middle of the pier but must show the skiff a wider passage',()=>{
  const {c,s,step,press,game}=chapter(16)
  assert.ok(c.blocked(shoal.x+1.2,1.4,shoal.z))
  assert.ok(!c.blocked(shoal.x,1.4,shoal.z))
  assert.ok(c.blocked(throat.x,3,throat.z))
  c.spawn(p(shoal.x,1.4,shoal.z),throat)
  step(8)
  press('call')
  assert.ok(!s.side&&s.boat.z<shoal.z-5)
  assert.ok(!game.transitioning)
  c.spawn(p(3.9,1.23,-15),throat)
  assert.ok(!c.blocked(3.9,1.23,-15)&&c.blocked(3.9,1.23,-16))
  press('land')
  assert.ok(c.perched&&c.g.y>.64)
  press('call')
  assert.equal(s.side,1)
  step(8)
  assert.ok(s.boat.z>shoal.z&&!game.transitioning)
})
