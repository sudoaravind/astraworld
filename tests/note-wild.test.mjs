import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chapter,sites,actions,journey,stone} from './note-sim.mjs'
import {readSave} from '../web/note/campaign.mjs'
import {direction} from '../web/note/direction.mjs'
import {shelter} from '../web/note/wild.mjs'
import {perch} from '../web/note/wild-temple.mjs'
import {pool,shelfHeight} from '../web/note/lake-bank.mjs'
import {cascadePools} from '../web/story/sites.mjs'

const solid=await stone()
const run=(id,flags)=>chapter(id,flags,{solid})
const at=(x,y,z)=>({x,y,z})

function shallows(){
  const sim=run(10)
  sim.c.spawn(at(-154.8,.48,110.4),pool)
  sim.step(.1)
  sim.skip()
  return sim
}

test('no wildlife encounter is required to leave the lake, and the player can linger freely',()=>{
  const {c,g,ui,step,send,game}=shallows()
  step(18)
  assert.equal(ui.main,'Face the current')
  assert.equal(ui.extra,'Face the bell')
  assert.deepEqual(c.flags,{})
  assert.ok(!game.transitioning)
  const p={...g}
  send('extra')
  step(1.5)
  assert.equal(c.distance(p),0)
  assert.ok(!game.transitioning)
  c.spawn(at(-152,3,92),sites.temple)
  step(.62,{thrust:1})
  assert.equal(c.flags.wildOutlet,false)
  assert.ok(game.transitioning)
})

test('the dry shelf, vocal sacs and croaks share one place and one call',()=>{
  const {c,step,send,sounds,storage}=shallows()
  const throat=c.root.getObjectByName('Lake · tree frog').material.uniforms.voice.value
  assert.ok(shelfHeight(pool.x,pool.z)>.11)
  assert.equal(shelfHeight(pool.x+1,pool.z),0)
  const rest=throat.x
  send('call')
  step(.46)
  assert.ok(throat.x>rest+.85)
  step(1.3)
  assert.equal(sounds.filter(q=>q.name==='croak').length,2)
  assert.ok(sounds.some(q=>q.name==='water'))
  assert.deepEqual(readSave(storage).flags,{wildChorus:true})
})

test('a low wake can cross the current, an early dash loses the duckling, and she can be called back',()=>{
  const {c,s,step,send}=shallows()
  const ready=()=>{
    const p=s.family.little.position
    c.spawn(at(p.x,.263,p.z),at(-180,.263,114.7))
    send('call')
    assert.ok(s.family.following)
  }
  ready()
  step(2.2,{lift:1,boost:true,thrust:1})
  assert.ok(!s.family.following&&!c.flags.wildDuck)
  ready()
  step(5.7,{thrust:1})
  assert.ok(c.flags.wildDuck&&!s.family.following)
  assert.ok(c.flags.wildCarp)
})

test('the winding race around the stream earns a reunion and reaches the real outlet',()=>{
  const {run:perform,c,g,game}=run(10)
  perform()
  assert.ok(game.transitioning)
  for(const key of ['wildCarp','wildDuck','wildChorus','wildOutlet'])assert.ok(c.flags[key],key)
  assert.ok(g.y<1&&c.height(g.x,g.z)===0)
  const heading=g.heading
  game.tick(0,{})
  game.send('skip')
  assert.equal(game.current.g.heading,heading)
})

test('the banyan and spray pools still answer when Pip takes a detour',()=>{
  const {c,send,step,storage,game}=shallows()
  c.spawn(sites.banyan,sites.falls)
  send('call')
  step(.9)
  assert.ok(readSave(storage).flags.wildBanyan)
  for(const p of cascadePools.slice(2,4)){
    c.spawn({...p,y:p.y+1.4},sites.lake)
    step(.2)
  }
  assert.ok(readSave(storage).flags.wildSpray)
  assert.ok(!game.transitioning)
})

test('in the monsoon the wings catch a gust above the roofs and tuck into the lee of the tower',()=>{
  const {c,game,run:perform}=run(11)
  assert.ok(shelter(c.g))
  assert.equal(shelter(at(-139,8,63)),false)
  perform()
  assert.ok(game.transitioning)
  assert.ok(c.flags.wildTailwind)
  assert.ok(shelter(c.g))
  const before={...c.g},rain=c.storm
  game.tick(0,{})
  assert.ok(Math.abs(game.current.storm-rain)<.01)
  game.send('skip')
  assert.equal(game.current.distance(before),0)
  assert.equal(game.current.g.heading,before.heading)
})

test('the monsoon time trial has a fixed start and ghost, retries and returns to the exact sanctuary perch',()=>{
  const {game,send,run:perform,c,storage}=run(22,{freeCare:3})
  const initial={...c.g}
  c.revisit(11)
  assert.ok(game.current.activity)
  assert.equal(game.current.line,null)
  for(let i=0;i<60;i++)game.tick(1/60,{})
  assert.match(game.tick(0,{}).watch,/^0.00/)
  perform(actions[11].map(e=>({...e,at:e.at+1})),17)
  const best=readSave(storage).flags.stormFlight
  assert.ok(best.time<13&&best.path.length>100)
  assert.equal(game.tick(0,{}).main,'Fly again')
  send('main')
  assert.equal(game.current.id,11)
  assert.equal(game.current.t,0)
  assert.equal(game.current.flags.stormFlight.time,best.time)
  game.tick(.05,{thrust:1})
  assert.ok(game.current.root.getObjectByName('Flight · personal best').visible)
  send('alt')
  game.tick(0,{})
  assert.equal(game.current.id,22)
  assert.equal(game.current.distance(initial),0)
  assert.equal(game.current.flags.freeCare,3)
  assert.ok(game.current.perched)
})

for(const side of [-1,1]){
  test('the '+(side>0?'west':'east')+' ear accepts a landing, a whispered question and a climb away',()=>{
    const {game,step,skip,send,sounds,c,ui}=run(12)
    skip()
    send('call')
    step(.85)
    assert.ok(sounds.some(q=>q.name==='reply'))
    const here=perch(side)
    c.spawn({...here,z:here.z-1.18},here)
    step(.1)
    assert.equal(ui.main,'Ask about the whistle')
    send('land')
    step(1.4)
    assert.ok(c.perched)
    assert.ok(solid(c.g.x,c.g.y,c.g.z,.164))
    assert.ok(!solid(c.g.x,c.g.y,c.g.z,.019))
    send(side===1?'main':'alt')
    step(.05)
    game.tick(0,{})
    const a=game.current
    assert.equal(a.id,13)
    assert.equal(a.flags.wildEar,side)
    assert.equal(a.flags.wildRelease,side<0)
    const stone=solid.group.getObjectByName('Nandi')
    assert.ok(a.local.skin&&stone.visible)
    assert.notEqual(a.local.skin.geometry.attributes.position,stone.geometry.attributes.position)
    const eye=a.root.getObjectByName('Nandhi · eye').parent
    assert.equal(eye.visible,false)
    step(2.96)
    assert.equal(eye.visible,true)
    send('skip')
    send(side>0?'main':'alt')
    send('skip')
    assert.equal(step(.1).main,'Fly home')
    send('alt')
    step(.49,{lift:1})
    assert.ok(!a.perched&&a.g.y>here.y+.2)
    send('extra')
    assert.ok(game.transitioning)
  })

  test('every direction of takeoff can clear the '+side+' ear',()=>{
    for(const input of [{thrust:1},{thrust:-1},{lift:1},{lift:1,turn:.4,thrust:.8}]){
      const {c,step,skip,send}=run(13,{wildEar:side})
      skip()
      send('call')
      skip()
      send('alt')
      const start={...c.g}
      // Reverse follows the same 420 ms flare as Free Flight.
      step(input.thrust<0?.9:.48,input)
      assert.ok(!c.perched&&c.distance(start)>.28,'stuck '+JSON.stringify(input))
    }
  })
}

test('a whispered answer from the sanctum leaves the player to rehearse either question',()=>{
  for(const wing of [false,true]){
    const {step,send,c,sounds,ui}=run(13)
    const lines=[]
    for(let i=0;i<2;i++){
      while(c.line){
        const {speaker,shot,text}=c.line
        const view=direction(shot,c)
        assert.ok(!solid(view.eye.x,view.eye.y,view.eye.z,.026),speaker+' lens intersects stone')
        if(speaker==='Shiva')assert.ok(view.target.z>32)
        lines.push(text)
        step(.37)
        send('advance')
      }
      if(i===0){
        step(5)
        assert.match(ui.alt,/my wing/)
        send(wing?'alt':'main')
      }
    }
    assert.match(lines.join(' '),/let you fly again/)
    assert.match(lines.at(-1),wing?/your wire/:/sell him/)
    assert.equal(c.flags.wildAskedWing,wing)
    assert.ok(sounds.some(q=>q.name==='bell'&&q.position.z>32))
    assert.equal(step(5).id,13)
  }
})

test('the main route crosses the actual bridge and arrives at the cottage in flight',()=>{
  const {c,g,game,run:perform}=run(13)
  perform(journey[13])
  assert.ok(game.transitioning)
  assert.ok(c.local.overBridge)
  assert.ok(g.speed>1)
  assert.ok(c.distance(sites.basket)<17)
  const p={...g}
  game.tick(0,{})
  assert.equal(game.current.distance(p),0)
})
