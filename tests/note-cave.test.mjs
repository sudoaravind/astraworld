import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group} from '../web/vendor/three.js'
import {makeCampaign,lastScene} from '../web/note/campaign.mjs'
import {scenes} from '../web/note/cave.mjs'
import {aim} from '../web/story/flight.mjs'

const p=(x,y,z)=>({x,y,z})
const {sin,cos,atan2,abs,hypot,max,min}=Math

// Use the campaign's clock, fixed-step Game, dialogue, actions and transition
// logic. Record cast poses so that the tests can check both sides of a rescue.
function play(id,opening=false){
  const cast={}, sounds=[]
  const story=makeCampaign({
    scenes:Object.fromEntries(Array.from({length:lastScene},(_,i)=>[i+1,scenes[i+1]??{title:'Outside'}])),
    storage:{getItem:()=>JSON.stringify({id,auto:false}),setItem(){}},
    mount(c){
      c.root=new Group()
      c.sound=name=>sounds.push(name)
      c.actor=c.bird=(name,at,yaw,pose)=>cast[name]={...at,yaw,pose,visible:true}
      return {update(){},dispose(){}}
    },
  })
  const c=story.current,g=c.g,send=story.send
  const run=(seconds,input={})=>{
    let state
    for(let i=0;i<Math.round(seconds*30);i++)state=story.tick(1/30,{...input})
    return state
  }
  function fly(to){
    for(let i=0;i<300;i++){
      if(c.line||story.transitioning)return
      const d=hypot(to.x-g.x,to.z-g.z)
      const a=aim(g,to)-g.heading
      const angle=atan2(sin(a),cos(a))
      if(c.distance(to)<.24&&abs(g.speed)<.8)return
      run(1/30,{
        thrust:abs(angle)<.68?max(0,min(1,(d-.17*g.speed)*.64)):0,
        turn:d>.09?angle*1.5:0,
        lift:(to.y-g.y)*1.36,
      })
    }
    assert.fail('Flight stalled at '+[g.x,g.y,g.z]+' aiming for '+JSON.stringify(to))
  }
  run(1/30)
  if(!opening)send('skip')
  return {story,c,g,run,fly,cast,sounds,send}
}

test('two lamp crossings need two signals and a warning sends the Gardener back to cover',()=>{
  const {story,fly,cast,send,run,sounds}=play(17)
  send('call')
  fly(p(0,.35,15))
  assert.ok(cast.Gardener.z<6)
  send('alt')
  send('alt')
  assert.equal(sounds.filter(s=>s==='rustle').length,1)
  send('call')
  run(1)
  assert.ok(cast.Gardener.z>7)
  send('main')
  run(.1)
  assert.ok(cast.Gardener.z>6&&cast.Gardener.yaw===Math.PI)
  run(.8)
  assert.ok(cast.Gardener.z<6)
  send('call')
  run(3.4)
  fly(p(0,3.5,27.4))
  assert.ok(cast.Gardener.z<19)
  send('alt')
  assert.ok(!sounds.includes('water'))
  fly(p(0,.4,27.4))
  send('alt')
  assert.ok(sounds.includes('water'))
  send('call')
  run(3.4)
  fly(p(0,.4,32))
  run(1.5)
  assert.equal(story.current.id,18)
})

test('the crossing needs a nearby distraction and a retry stays safe through multiple sweeps',()=>{
  for(const fps of [10,30,60]){
    const {story,c,g,sounds,send}=play(17)
    send('alt')
    assert.ok(!sounds.includes('rustle'))
    c.spawn(p(0,1.7,10),p(0,1.7,35))
    for(let i=0;i<fps*21;i++)story.tick(1/fps,{})
    assert.equal(sounds.filter(s=>s==='alarm').length,1)
    assert.ok(g.z<6&&g.y<.6)
    assert.equal(story.world.blocked(g.x,g.y,g.z),false)
  }
})

test('the opening bird portraits are inside the bars and aim directly at their speakers',()=>{
  for(const [id,name,center,radius] of [[18,'Royal',p(0,1.55,35),.53],[20,'Parrot',p(-2.9,1.55,19.5),.79]]){
    const {c,cast,run,send}=play(id,true)
    if(id===20){send('call');run(1.8)}
    const {eye,target}=c.line.shot, bird=cast[name]
    assert.ok(hypot(eye.x-center.x,eye.z-center.z)<radius)
    assert.ok(hypot(target.x-bird.x,target.y-bird.y,target.z-bird.z)<.02)
    assert.ok(hypot(eye.x-bird.x,eye.y-bird.y,eye.z-bird.z)<.5)
  }
})

test('the bird recoils at noise and a closed door stays shut until both visitors give him space',()=>{
  const {story,c,cast,send,run,fly}=play(18)
  const sill=p(0,1.55,33.95)
  assert.ok(story.world.blocked(0,1.55,35))
  fly(p(0,1.55,32.62))
  send('land')
  assert.ok(c.perched&&c.distance(sill)<.1)
  run(1.6)
  send('call')
  run(.25)
  assert.ok(cast.Royal.z>35)
  run(3.2)
  assert.ok(cast.Royal.z<34.6)
  send('main')
  send('skip')
  send('call')
  assert.equal(c.line,null)
  run(2.5,{thrust:-1})
  send('call')
  assert.equal(c.line.speaker,'Gardener')
  run(2.5)
  assert.ok(c.root.getObjectByName('Vermilion silk latch').rotation.y>1.8)
  send('skip')
  assert.ok(story.transitioning)
})

test('a silent hover works without landing and the first bird flies out through the open door',()=>{
  const {story,c,cast,send,run,fly}=play(18)
  fly(p(0,1.55,33.47))
  run(2.5)
  assert.equal(c.perched,false)
  send('call')
  assert.ok(c.line)
  send('skip')
  run(2.4,{thrust:-1})
  send('call')
  run(3)
  for(let i=0;i<3;i++)send('advance')
  run(2)
  assert.ok(cast.Royal.z<34)
  send('advance')
  assert.ok(story.transitioning)
})

test('a high approach and a low approach each snag the wrong net, with a local retry',()=>{
  const {c,run,g,send,sounds}=play(19)
  run(2.1,{thrust:1,boost:true})
  assert.ok(sounds.includes('alarm'))
  assert.ok(g.z>24)
  run(1,{lift:-1})
  run(2.5,{thrust:1})
  assert.ok(c.line)
  send('skip')
  send('call')
  run(3.6,{thrust:1})
  assert.ok(g.z>8&&g.z<24)
  assert.ok(sounds.filter(n=>n==='alarm').length>=2)
})

test('the royal bird waits, flies Pip’s route under and over, and escapes before she turns back',()=>{
  const {story,run,send,cast,c}=play(19)
  run(2.7,{thrust:1,lift:-1})
  assert.ok(c.line)
  send('skip')
  run(1.1)
  assert.ok(cast.Royal.z>24)
  send('call')
  const crossings=[]
  for(let i=0;i<210&&!c.line;i++){
    const from=cast.Royal.z
    run(1/30,{thrust:1,lift:i<41?1:0})
    for(const z of [24,8])if(from>=z&&cast.Royal.z<z)crossings.push(cast.Royal.y)
  }
  assert.equal(crossings.length,2)
  assert.ok(crossings[0]<1&&crossings[1]>2.4)
  assert.ok(c.line&&cast.Royal.z<2.1)
  send('skip')
  assert.ok(story.transitioning)
})

test('a fast low return cannot tunnel through the mesh between frames',()=>{
  const {story,g,c,run,send}=play(20)
  send('call')
  run(1.8)
  send('skip')
  c.spawn(p(0,.515,0),p(0,.515,14))
  // One unboosted frame puts the samples at z=7.66 then 8.60, outside
  // the thickness of the mesh on both sides of the crossing.
  for(let i=0;i<18;i++)story.tick(.1,{thrust:1,boost:i>0})
  assert.ok(g.y>2.4)
})

test('Royal waits at the exit until Pip turns back, even without a call',()=>{
  const {run,c,cast,sounds}=play(20)
  assert.equal(run(4).callLabel,'Call Royal back')
  assert.equal(c.line,null)
  assert.ok(cast.Royal.z<0)
  run(1.55,{turn:-1})
  assert.equal(c.local.phase,'turn')
  run(1.3)
  assert.ok(sounds.includes('reply'))
  assert.equal(c.line.speaker,'Parakeet')
  assert.ok(cos(c.g.heading)>.9)
})

test('double back, open the aviary, rally, lift together and leave with both birds and the Gardener',()=>{
  const {story,run,send,cast,g,fly,c}=play(20)
  const latch=p(-2.37,1.55,18.62),ring=p(2.15,2.35,14)
  send('call')
  run(1.8)
  assert.equal(c.line.speaker,'Parakeet')
  send('skip')
  assert.ok(cast.Parrot.pose)
  fly(p(0,3.1,13))
  fly(p(-1.76,1.81,17.59))
  assert.ok(c.distance(latch)<2)
  const hatch=c.local.art.hatch
  assert.ok(hatch.parent.material.opacity<1 && hatch.material.opacity<1)
  assert.equal(hatch.getObjectByName('Red silk').material.opacity,1)
  assert.ok(story.world.blocked(-2.9,1.55,19.5))
  send('main')
  send('call')
  assert.ok(c.line)
  run(2.8)
  assert.equal(hatch.material.opacity,1)
  assert.equal(cast.Parrot.pose,false)
  send('skip')
  run(.05)
  assert.deepEqual(c.marker,ring)
  assert.ok(story.world.blocked(-2.9,1.55,19.5))
  assert.equal(story.world.blocked(-2.9,1.55,19.5,.04,true),false)
  fly(ring)
  const reached=run(.05)
  assert.equal(c.marker,null)
  assert.equal(reached.main,'Take the ring')
  assert.match(reached.hint,/hold/i)
  send('main')
  const start=c.shot().target.y
  run(.45,{lift:1})
  assert.ok(c.shot().target.y>start)
  send('main')
  run(.35)
  assert.equal(cast.Gardener.pose,'kneel')
  send('main')
  run(1.2,{lift:1})
  assert.ok(g.y>3.85)
  run(5.7,{thrust:1})
  assert.ok(g.z<=0&&cast.Gardener.z<=0&&cast.Royal.z<=0)
  assert.ok(c.line)
  send('skip')
  assert.ok(story.transitioning)
})

test('answering the invitation to call through the first net releases the royal bird once',()=>{
  const {c,run,send}=play(19)
  run(2.7,{thrust:1,lift:-1})
  assert.ok(c.line)
  send('advance')
  assert.equal(c.line.answer,'Call him through')
  send('call')
  assert.equal(c.line,null)
  assert.equal(c.local.called,true)
  assert.doesNotMatch(run(.1).hint,/Call him/)
})

test('the pair of white lotuses marks the exact point where the call can start a crossing',()=>{
  const {run,c,send}=play(17)
  c.spawn(p(0,.35,12.95),p(0,.35,16))
  assert.equal(run(.1).callLabel,'')
  send('call')
  assert.equal(c.local.crossing,false)
  c.g.z=13
  assert.equal(run(.1).callLabel,'Call him across')
  send('call')
  assert.equal(run(.1).callLabel,'')
  assert.equal(c.local.crossing,true)
})

test('Pip keeps her promise to the parakeet on both approaches',()=>{
  for(const action of ['call','main']){
    const {run,fly,c,send}=play(18)
    fly(p(0,1.55,33.47))
    run(2.5)
    send(action)
    send('advance')
    assert.equal(c.line.speaker,'Pip')
    assert.match(c.line.text,/place on the swing/)
    send('advance')
    assert.match(c.line.text,/middle/)
  }
})
