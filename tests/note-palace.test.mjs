import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group} from '../web/vendor/three.js'
import {makeCampaign,lastScene} from '../web/note/campaign.mjs'
import {scenes} from '../web/note/palace.mjs'
import {makeSites} from '../web/story/sites.mjs'
import {obstacles,relief} from '../web/gardens/ground.mjs'
import flowering from '../web/gardens/flowering.mjs'

const {height}=relief(readFileSync(new URL('../web/gardens/relief.bin',import.meta.url)))
const sites=makeSites(height)
const grove=new Group()
flowering(grove,null,height)
const blocked=obstacles(grove)
const p=(x,y,z)=>({x,y,z})
const forward={thrust:1}
const boost={...forward,boost:true}
const dive={...forward,lift:-1}

// Keep the real dialogue, controls, collision, fixed physics steps and scene changes.
function play(id){
  const cast={}, sounds=[]
  const story=makeCampaign({
    scenes:Object.fromEntries(Array.from({length:lastScene},(_,i)=>[i+1,scenes[i+1]??{title:'Outside'}])),
    storage:{getItem:()=>JSON.stringify({id,auto:false}),setItem(){}},
    mount(c){
      c.root=new Group()
      c.actor=c.bird=(name,pos,yaw)=>cast[name]={...pos,yaw,visible:true}
      c.sound=name=>sounds.push(name)
      return {update(){},dispose(){}}
    },
    sites,gardens:{height},outdoors:{height,water:()=>0,blocked},
  })
  const c=story.current,g=c.g,send=story.send
  function run(frames,input={}){
    let state
    for(let i=0;i<frames&&!story.transitioning;i++)state=story.tick(1/60,{...input})
    return state
  }
  run(1)
  send('skip')
  return {story,c,g,run,send,sounds,cast}
}

test('the gate cannot bypass the escort or start a distant market conversation',()=>{
  const {c,story,run,send}=play(6)
  const gate=p(-3,3.74,76)
  c.spawn(gate)
  run(720)
  assert.equal(c.line,null)
  assert.equal(story.transitioning,false)
  c.spawn(p(48,3,50))
  run(10)
  c.spawn(gate)
  run(600)
  assert.equal(c.line,null)
  c.spawn(p(24,3,60))
  run(1)
  assert.equal(c.line.speaker,'Child')
  send('skip')
  run(1)
  assert.equal(c.line,null)
  assert.equal(story.transitioning,false)
})

test('Pip flies from the cottage, rides both the ferry and Valli, then flies to the palace',()=>{
  const {c,story,g,run,send,cast}=play(6)
  assert.ok(c.distance(sites.basket)<3)
  assert.equal(run(95,{thrust:1,lift:-.6}).main,'Ride the ferry')
  send('land')
  run(550)
  assert.ok(c.line && !c.lock)
  assert.notEqual(cast.Gardener.x,cast.Captain.x)
  send('skip')
  assert.equal(run(82,forward).main,'Ride Valli')
  send('main')
  run(120)
  assert.ok(c.perched && c.lock && g.x<19 && g.y>4)
  assert.equal(run(21).alt,'Ring the bells')
  send('alt')
  assert.equal(c.line.speaker,'Coppersmith')
  const pause=g.x
  run(45)
  assert.equal(g.x,pause)
  send('skip')
  run(500)
  assert.ok(!c.lock && !c.perched && c.flags.pipValli)
  run(150,forward)
  assert.equal(c.line.speaker,'Guard')
  send('skip')
  assert.ok(story.transitioning)
})

test('follow by air and visit three distinct merchants without taking a ride',()=>{
  const {c,run,send,sounds}=play(6)
  c.spawn(p(48,2,50))
  run(3)
  c.spawn(p(24,3,62))
  run(550)
  send('skip')
  for(const [x,z,name] of [[23,66.8,'Fruit seller'],[16,63.25,'Coppersmith'],[9,66.8,'Flower seller']]){
    c.spawn(p(x,2.9,z))
    run(1)
    send('main')
    assert.equal(c.line.speaker,name)
    send('skip')
  }
  assert.ok(c.flags.pipMango && c.flags.pipBell && c.flags.pipGarland)
  assert.ok(sounds.filter(name=>name==='bell').length>=2)
  run(30)
  assert.equal(c.line,null)
})

test('holding forward through retries cannot slip past the first sentry, even at boost',()=>{
  for(const input of [forward,boost]){
    const {story,g,run,sounds}=play(7)
    run(900,input)
    assert.ok(sounds.filter(sound=>sound==='alarm').length>3)
    assert.ok(g.z<10)
    assert.equal(story.transitioning,false)
    assert.equal(story.world.blocked(g.x,g.y,g.z),false)
  }
})

test('both the echo and the high route allow a clean flight past the guards',()=>{
  for(const call of [false,true]){
    const {story,run,send,sounds}=play(7)
    if(call)send('call')
    run(50,{...boost,lift:call?0:1})
    run(148,boost)
    assert.ok(story.transitioning)
    assert.ok(!sounds.includes('alarm'))
  }
})

test('the side galleries have opposing clearances and cover the bird from patrols',()=>{
  for(const side of [-1,1]){
    const {story,c,g,run,sounds,send}=play(7)
    const x=side*5, y=side===1?1.4:3.15
    assert.ok(story.world.blocked(x,side===1?3:1,side===1?9.5:14.5))
    c.spawn(p(x,y,0))
    run(291,forward)
    assert.ok(!sounds.includes('alarm') && g.z>21)
    c.spawn(p(0,1.7,12))
    send('call')
    assert.match(run(24).toast,/last guard/i)
  }
})

test('the parakeet must be approached, then Pip dives to the lost feather',()=>{
  const {story,c,cast,run,send}=play(8)
  assert.ok(cast.Parrot.visible && cast.Flock8.visible)
  send('call')
  assert.equal(c.line,null)
  run(130,forward)
  assert.equal(c.line,null)
  assert.ok(story.world.blocked(0,2.3,8.8))
  send('call')
  assert.equal(c.line.speaker,'Parakeet')
  assert.ok(c.perched)
  send('skip')
  run(85,dive)
  assert.ok(c.line && c.flags.pipHeardFirst)
  send('skip')
  assert.ok(story.transitioning)
})

function snared(){
  const game=play(9)
  game.run(110,forward)
  assert.equal(game.c.line.speaker,'Pip')
  game.send('advance')
  game.send('advance')
  game.send('advance')
  assert.deepEqual([game.c.line.speaker,game.c.line.text],['Catcher','You taught me that one yourself.'])
  game.send('skip')
  return game
}

test('the net stops a level bird, and a low escape reaches daylight without a button sequence',()=>{
  const {story,c,g,run,send}=snared()
  run(180,boost)
  assert.ok(g.z<9.5)
  run(245,dive)
  assert.ok(c.line && c.flags.pipEscaped)
  assert.ok(g.z>22,'Pip has crossed the open doorway')
  send('skip')
  assert.ok(story.transitioning)
  story.tick(1/60,{})
  assert.equal(story.current.id,10)
  assert.equal(story.current.fresh,true)
})

test('a falling curtain carries Pip down if she climbs into it mid-boost',()=>{
  const {story,g,c,run,send}=snared()
  send('main')
  run(22,{...boost,lift:-1})
  run(11,boost)
  run(33,{...boost,lift:1})
  assert.ok(Math.abs(g.z-16)<.3)
  run(180,{lift:-1})
  assert.ok(g.y<.2)
  assert.equal(story.world.blocked(g.x,g.y,g.z),false)
  run(180,{thrust:-1})
  assert.ok(g.z<16.5)
  run(200,dive)
  assert.ok(c.flags.pipEscaped)
})
