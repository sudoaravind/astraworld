import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from '../web/vendor/three.js'
import { Game } from '../web/loop.mjs'
import { makeSites } from '../web/story/sites.mjs'
import { Journey, beats } from '../web/story/journey.mjs'
import { aim, drift, guidedFlight, rest } from '../web/story/flight.mjs'
import { makeChallenges } from '../web/story/challenges.mjs'

const sites=makeSites(()=>0)
const {lake,reeds}=sites
const water={height:()=>.22,blocked:()=>false}
function at(site) {
  const checkpoint=beats.findIndex(b=>b.site===site)
  return new Journey({getItem:()=>JSON.stringify({mode:'story',checkpoint})})
}
const low=(x,y=.9)=>({...lake,x:lake.x+x,y})

test('the skim needs 9 horizontal metres below 2 m and a finish within 10 m',()=>{
  const story=at('lake')
  const fly=p=>story.act('fly',p,sites,.1)
  for(let i=0;i<80;i++)assert.equal(fly(low(0,i%2?.4:1.99)),false)
  assert.equal(story.skim,0)
  assert.equal(fly(low(15)),false)
  assert.equal(story.skim,0,'a jump does not count as flight')
  for(let x=16;x<=20;x++)assert.equal(fly(low(x)),false)
  assert.ok(story.skim>0)
  fly(low(21))
  assert.equal(story.skim,0)
  for(let x=20;x>=11;x--)assert.equal(fly(low(x)),false)
  assert.equal(story.skim,1)
  assert.equal(fly(low(10,2)),false)
  assert.equal(story.skim,0,'rising breaks the low run')
  for(let x=18;x>=10;x--)assert.equal(fly(low(x)),false)
  assert.equal(fly(low(9.01)),false)
  assert.equal(fly(low(9)),true)
  assert.equal(story.goal.site,'palace')
  assert.equal(story.skim,0)
})

test('manual flight from the reeds and late guide takeovers can finish the same run',()=>{
  for(const dt of [.1,1/60,1/120]){
    for(const start of [reeds,low(0),low(4,1.99),low(0,36),low(110,15),null]){
      const story=at('lake')
      const pip=new Game(water)
      pip.heading=aim(reeds,lake)
      rest(pip,start??reeds)
      const guide=start && guidedFlight(pip,lake,water,'fly','lake')
      for(let t=0;t<30;t+=dt){
        let arrived=false
        if(guide)arrived=guide(pip,dt)
        else{
          pip.frame(dt,{thrust:1,boost:true})
          drift(pip,water,sites,.37,dt,t)
        }
        if(!start || start.y<2)assert.ok(pip.y<2)
        assert.ok(pip.y>=water.height())
        if(story.act('fly',pip,sites,dt))break
        assert.ok(!arrived,'the guide must not strand Pip at the marker')
      }
      assert.equal(story.goal.site,'palace')
      assert.ok(Math.hypot(pip.x-lake.x,pip.z-lake.z)<=10)
    }
  }
})

function around(target,a,r=6,y=1) {
  return {x:target.x+r*Math.sin(a),y:target.y+y,z:target.z+r*Math.cos(a)}
}
test('leaving the roof fades progress with time and re-entry never credits a skipped arc',()=>{
  for(const {site} of beats.filter(b=>b.action==='circle')){
    const target=sites[site]
    for(const direction of [-1,1]){
      const losses=[]
      for(const rate of [10,60,120]){
        const story=at(site)
        const fly=p=>story.act('circle',p,sites,1/rate)
        for(let i=0;i<=40;i++)fly(around(target,i*.1*direction))
        const progress=story.lap
        for(const p of [target,around(target,0,13),around(target,0,6,-2),around(target,0,6,7)]){
          const before=story.lap
          for(let i=0;i<rate/2;i++)assert.equal(fly(p),false)
          const after=story.lap
          assert.ok(after>0 && after<before)
          fly(around(target,0))
          assert.equal(story.lap,after)
        }
        losses.push(progress-story.lap)
        const beforeJump=story.lap
        fly(around(target,Math.PI))
        assert.ok(story.lap>0 && story.lap<=beforeJump)
        for(let i=0;i<rate*8;i++)fly(target)
        assert.equal(story.lap,0)
      }
      assert.ok(Math.max(...losses)-Math.min(...losses)<1e-10)
    }
  }
})

test('only the active challenge has a 3D cue and flight feedback',()=>{
  const scene=new Scene()
  const story=at('lake')
  const update=makeChallenges({scene,sites},story)
  const f={game:low(14,3)}
  const visible=()=>scene.children.filter(m=>m.visible)
  update(f,.04)
  assert.match(f.challengeHint,/0%.*below 2 m/)
  assert.equal(visible().length,1)
  const arches=visible()[0]
  scene.updateMatrixWorld()
  for(const arch of arches.children){
    const p=arch.getWorldPosition(new Vector3())
    assert.ok(Math.abs(aim(reeds,p)-aim(reeds,lake))<1e-6)
    const vertices=arch.geometry.attributes.position
    let top=0
    for(let i=0;i<vertices.count;i++)top=Math.max(top,p.y+vertices.getY(i))
    assert.ok(Math.abs(top-2)<.06,'the arch marks the 2 m limit')
  }
  for(let x=16;x>=11;x--)story.act('fly',f.game=low(x),sites,.1)
  update(f,.1)
  assert.match(f.challengeHint,/55%/)
  for(const name of ['waypoint','cinematic','aerial','editing']){
    f[name]=true
    update(f,0)
    assert.equal(f.challengeHint,'')
    assert.equal(visible().length,0)
    f[name]=false
  }
  for(const {site} of beats.filter(b=>b.action==='circle')){
    story.checkpoint=beats.findIndex(b=>b.site===site)
    story.resetCircle()
    const target=sites[site]
    for(const [p,tip] of [[target,/Widen/],[around(target,0,6,-3),/Climb/],
      [around(target,0,6,8),/Descend/],[around(target,0),/either direction/]]){
      f.game=p
      update(f,.1)
      assert.match(f.challengeHint,tip)
      assert.doesNotMatch(f.challengeHint,/%/)
    }
    assert.equal(visible().length,1)
    const orbit=visible()[0]
    assert.equal(orbit.position.x,target.x)
    assert.equal(orbit.position.z,target.z)
    const trail=orbit.children[0].geometry
    assert.equal(trail.drawRange.count,0)
    for(let i=0;i<=10;i++)story.act('circle',f.game=around(target,.2*i),sites,.1)
    update(f,.1)
    assert.ok(trail.drawRange.count>0 && trail.drawRange.count<trail.index.count)
  }
  story.select('free')
  update(f,0)
  assert.equal(f.challengeHint,'')
  assert.equal(visible().length,0)
})

test('the rescue marks Pip first and reveals the landing only after a delay or blocked approach',()=>{
  const story=at('roof'),scene=new Scene()
  const update=makeChallenges({scene,sites},story)
  story.next()
  const f={game:sites.landing,cinematic:story.cinematic}
  function visible(){
    update(f,.04)
    return scene.children.filter(m=>m.visible).length
  }
  story.tick(4.9)
  assert.equal(visible(),1)
  story.tick(.2)
  assert.equal(visible(),2)
  story.skip()
  assert.ok(story.watch('channel'))
  f.cinematic=story.cinematic
  assert.equal(visible(),1)
  story.steerFerry('left')
  assert.equal(visible(),2)
  story.tick(3)
  story.steerFerry('right')
  assert.equal(visible(),0)
})
