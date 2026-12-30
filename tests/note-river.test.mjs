import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group } from '../web/vendor/three.js'
import { relief } from '../web/gardens/ground.mjs'
import { makeSites } from '../web/story/sites.mjs'
import { cottage } from '../web/story/landmark-cottage.mjs'
import { makeCampaign } from '../web/note/campaign.mjs'
import { scenes } from '../web/note/river.mjs'

const gardens=relief(readFileSync(new URL('../web/gardens/relief.bin',import.meta.url)))
const sites=makeSites(gardens.height)
const home=cottage({scene:new Group(),sites},null)
const outdoors={height:gardens.height,blocked:(x,y,z,r=0)=>home(x,y,z,r)}
const titles=Array.from({length:23},()=>({title:'Other chapter'}))
const {abs,atan2,cos,hypot,sin}=Math

// Drive the actual fixed-step flight and campaign clocks. The cast is
// stubbed so that the tests also run without a WebGL context or assets.
function start(id,hz=30){
  let save=JSON.stringify({id,auto:false})
  const game=makeCampaign({
    scenes:{...titles,...scenes},gardens,sites,outdoors,
    storage:{getItem:()=>save,setItem:(_,value)=>{save=value}},
    mount(c){
      c.root=new Group()
      c.actor=()=>({})
      c.bird=()=>({})
      c.sound=(name,position)=>c.cues.push({name,position})
      return {update(){},dispose(){}}
    }
  })
  const step=input=>{
    const ui=game.tick(1/hz,input??{})
    game.current.cues.length=0
    return ui
  }
  function fly(x,z){
    for(let i=0;i<hz*9;i++){
      const {g,line}=game.current
      if(line||game.transitioning||hypot(g.x-x,g.z-z)<.72)return
      const a=atan2(g.x-x,z-g.z)-g.heading
      const turn=atan2(sin(a),cos(a))
      step({turn:turn*2.3,thrust:abs(turn)<.65?Math.min(.8,hypot(g.x-x,g.z-z)/4):0})
    }
    assert.fail('Flight stalled on the way to '+x+', '+z)
  }
  function wait(seconds){
    for(let i=0;i<hz*seconds && !game.transitioning;i++)step()
  }
  return {game,step,wait,fly,send:game.send,read:()=>JSON.parse(save)}
}

test('the confession waits for Pip, and either answer persists into the boat lesson',()=>{
  for(const choice of ['window','branch']){
    const {game,send,wait,step,read}=start(14)
    const c=game.current
    wait(3)
    assert.equal(c.line,null)
    if(choice==='branch')send('call')
    for(let i=0;i<110&&!c.line;i++)step({thrust:1})
    assert.equal(c.line.speaker,'Pip')
    send('advance')
    send('advance')
    assert.match(c.line.text,/trap.*wing/)
    send('skip')
    wait(8)
    assert.equal(game.transitioning,false)
    assert.ok(c.lock)
    send(choice==='window'?'main':'alt')
    assert.equal(c.distance(sites.basket)<.1,choice==='window')
    assert.equal(read().flags.riverReunion,choice)
    send('skip')
    step()
    assert.equal(game.current.id,15)
    for(let i=0;i<3;i++)send('advance')
    assert.equal(game.current.line.text.includes('distance'),choice==='branch')
  }
})

test('the lesson requires flight, a warning on the move, a nearby distraction and a fresh call',()=>{
  const {game,send,step,wait,fly}=start(15)
  const c=game.current
  send('skip')
  send('land')
  assert.ok(!c.perched)
  send('call')
  wait(1)
  assert.equal(c.local.boat.z,0)
  send('main')
  assert.equal(c.line,null)
  send('call')
  fly(1,5.5)
  assert.ok(c.local.boat.z>.3)
  send('main')
  const stopped=c.local.boat.z
  assert.equal(c.line.speaker,'Gardener')
  send('skip')
  send('alt')
  assert.equal(c.line,null)
  fly(4.5,5.5)
  for(let i=0;i<56;i++)step({lift:1})
  send('alt')
  assert.equal(c.line,null,'too high above the sparrows')
  for(let i=0;i<56;i++)step({lift:-1})
  send('alt')
  assert.equal(c.line.speaker,'Gardener')
  send('skip')
  fly(3.5,13)
  wait(2)
  assert.equal(c.local.boat.z,stopped)
  assert.equal(game.transitioning,false)
  send('call')
  wait(5)
  assert.ok(game.transitioning)
  step()
  assert.equal(game.current.id,16)
})

test('an unbroken straight flight meets a patrol across frame rates and recovers at a safe crossing',()=>{
  for(const hz of [15,30,60,120]){
    const {game,send,step}=start(16,hz)
    const c=game.current
    send('skip')
    send('call')
    for(let i=0;i<hz*16&&!c.line;i++)step({thrust:1})
    assert.equal(c.line?.speaker,'Guard','at '+hz+' fps')
    send('skip')
    assert.ok(c.local.boat.z<c.g.z)
    assert.ok(!game.world.blocked(c.g.x,c.g.y,c.g.z))
    assert.equal(c.local.follow,false)
    assert.equal(step().progress,null)
  }
})

test('a warning prevents detection and distracting both patrols permits an escorted passage',()=>{
  const {game,send,step,wait,fly}=start(16)
  const c=game.current
  send('skip')
  send('land')
  assert.ok(!c.perched)
  send('call')
  let danger
  for(let i=0;i<180&&!danger;i++)danger=step({thrust:1}).progress
  assert.ok(danger)
  send('main')
  const stopped=c.local.boat.z
  wait(2)
  assert.equal(c.line,null)
  assert.equal(c.local.boat.z,stopped)
  assert.equal(step().progress,null)
  fly(4,12)
  send('alt')
  assert.ok(c.local.patrols[0].away>c.t)
  send('call')
  fly(3.4,27)
  send('alt')
  assert.ok(c.local.patrols[1].away>c.t)
  fly(3.4,45)
  fly(3.4,53)
  wait(6)
  assert.equal(c.line?.speaker,'Pip')
  assert.ok(c.local.boat.z>48)
  send('skip')
  assert.ok(game.transitioning)
})

test('a pilot can avoid both lanterns by changing banks and must bring the boat through the hidden arch',()=>{
  const {game,send,wait,fly}=start(16)
  const c=game.current
  send('skip')
  const {blocked}=game.world
  assert.ok(blocked(-3.4,1.4,48))
  assert.ok(blocked(0,1.4,48))
  assert.ok(blocked(3.4,5,48))
  assert.ok(!blocked(3.4,1.4,48))
  fly(-4,2)
  send('call')
  fly(-4,23)
  wait(2)
  fly(4,26)
  fly(4,43)
  wait(2)
  assert.equal(c.line,null)
  send('main')
  fly(3.4,53)
  wait(2)
  assert.equal(c.line,null,'Pip reached the cave alone')
  assert.equal(game.transitioning,false)
  send('call')
  wait(5)
  assert.equal(c.line?.speaker,'Pip')
  send('skip')
  assert.ok(game.transitioning)
})

test('the towpath remains perchable between solid columns and the sluice respects clearance',()=>{
  const {game,send}=start(16)
  const c=game.current
  send('skip')
  assert.ok(game.world.blocked(7.4,1.7,3))
  assert.ok(!game.world.blocked(7.4,1.7,5))
  c.spawn({x:7.4,y:1.7,z:5},{x:7.4,y:1.7,z:6})
  send('land')
  assert.ok(c.perched)
  assert.ok(c.g.y>.64)
  assert.ok(game.world.blocked(5.67,1.25,48,.1))
  assert.ok(!game.world.blocked(5.67,1.25,48))
})
