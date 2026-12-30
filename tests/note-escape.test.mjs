import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group} from '../web/vendor/three.js'
import {makeCampaign,lastScene} from '../web/note/campaign.mjs'
import {performanceClock} from '../web/note/capture.mjs'
import {scenes} from '../web/note/cave.mjs'

function escape(){
  const cast={},sounds=[]
  const game=makeCampaign({
    scenes:Object.fromEntries(Array.from({length:lastScene},(_,i)=>[i+1,scenes[i+1]??{}])),
    storage:{getItem:()=>'{"id":19,"auto":false}',setItem(){}},
    mount(c){
      c.root=new Group()
      c.sound=name=>sounds.push(name)
      c.actor=c.bird=(name,at)=>cast[name]={...at}
      return {update(){},dispose(){}}
    },
  })
  game.send('skip')
  return {game,c:game.current,cast,sounds,step:performanceClock(game,game.send)}
}

// Full keyboard turns. A tap left, then right as the bells go past, then
// straighten up over the flags. These are events on the gameplay clock.
function racingLine(boost){
  return [
    {at:.5,thrust:1,lift:-1,turn:-1,boost},
    {at:.58,turn:0},
    {at:boost?1:2,key:'call'},
    {at:boost?1.51:2.4,turn:1},
    {at:boost?1.75:2.6,turn:0,lift:1},
    {at:boost?3.08:3.95,lift:0},
    {at:boost?3.12:5.74,turn:-1},
    {at:boost?3.4:5.94,turn:0},
  ]
}

test('call on the dive and bank through both garlands without breaking flight',()=>{
  for(const boost of [false,true]){
    const {c,cast,sounds,step}=escape()
    const controls=racingLine(boost)
    let last=33,led=false
    const crossings=[]
    for(let i=0;i<540&&!c.line;i++){
      step(1/60,controls)
      const bird=cast.Royal
      if(c.g.z<24&&!c.line)assert.ok(c.distance(bird)<.56,'Royal stayed within a wingbeat')
      for(const z of [24,8])if(last>z&&bird.z<=z)crossings.push(bird)
      if(c.g.z<5&&bird.z<c.g.z-.1)led=true
      last=bird.z
    }
    assert.equal(c.line?.speaker,'Gardener')
    assert.equal(crossings.length,2)
    assert.ok(crossings[0].x<-.6&&crossings[0].y<1)
    assert.ok(crossings[1].x>.5&&crossings[1].y>2.4)
    assert.equal(sounds.filter(name=>name==='whisper').length,1)
    assert.equal(sounds.filter(name=>name==='pair').length,1)
    assert.ok(led)
  }
})

test('an early call works down the middle too and the return remains a choice',()=>{
  const {game,c,cast,step,sounds}=escape()
  const controls=[{at:0,key:'call',thrust:1,lift:-1},{at:2.3,lift:1},{at:3.6,lift:0}]
  for(let i=0;i<90&&!c.line;i++)step(.1,controls)
  assert.equal(c.line?.speaker,'Gardener')
  assert.ok(!sounds.includes('pair'))
  for(let i=0;i<3;i++)game.send('advance')
  assert.equal(c.line.text,'Pip?')
  game.tick(.1,{})
  assert.equal(Math.cos(c.g.heading),-1)
  game.send('advance')
  game.tick(.1,{})
  assert.equal(game.current.id,20)
  assert.ok(cast.Royal.z<0)
  assert.equal(game.current.line,null)
})

test('a snag cancels the early call and leaves the forgiving invitation available',()=>{
  const {game,c,sounds}=escape()
  game.send('call')
  for(let i=0;i<150&&!sounds.includes('alarm');i++)game.tick(1/60,{thrust:1,boost:true})
  assert.ok(sounds.includes('alarm'))
  for(let i=0;i<160&&!c.line;i++)game.tick(1/60,{thrust:1,lift:-1})
  assert.equal(c.line?.speaker,'Royal')
  game.send('advance')
  assert.equal(c.line.answer,'Call him through')
  game.send('call')
  assert.equal(c.line,null)
})
