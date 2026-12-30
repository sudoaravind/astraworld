import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group} from '../web/vendor/three.js'
import {obstacles,relief} from '../web/gardens/ground.mjs'
import flowering from '../web/gardens/flowering.mjs'
import cascades,{cascadeSurfaces} from '../web/gardens/cascades.mjs'
import {makeLandmarks} from '../web/story/landmarks.mjs'
import {makeSites} from '../web/story/sites.mjs'
import {makeCampaign,lastScene} from '../web/note/campaign.mjs'
import {scenes} from '../web/note/home.mjs'
import {raceClock} from '../web/note/race.mjs'

// Run actual game ticks against the cottage, inlet arch, rose trees and
// waterfall. Only the display, sound output and speaking rigs are stand-ins.
const gardens=relief(readFileSync(new URL('../web/gardens/relief.bin',import.meta.url)))
const sites=makeSites(gardens.height), scene=new Group()
flowering(scene,null,gardens.height)
const pools=cascadeSurfaces(cascades(scene,null,gardens.height))
const blocked=obstacles(scene)
const landmarks=makeLandmarks({scene,sites,gardens})
const outdoors={
  water:pools.water,
  height:(x,z)=>Math.max(gardens.height(x,z),pools.water(x,z),pools.bank(x,z)),
  blocked:(...args)=>blocked(...args)||landmarks.blocked(...args),
}
function start(id){
  const actors={},sounds=[]
  const story=makeCampaign({
    scenes:Object.fromEntries(Array.from({length:lastScene},(_,i)=>[i+1,scenes[i+1]??{title:'Next'}])),
    storage:{getItem:()=>JSON.stringify({id,auto:false}),setItem(){}},
    sites,gardens,outdoors,
    mount(c){
      c.root=new Group()
      c.actor=(name,p,yaw,pose)=>actors[name]={...p,yaw,pose}
      c.sound=(name,position)=>c.cues.push({name,position})
      return {dispose(){},update(){
        sounds.push(...c.cues.splice(0).map(cue=>cue.name))
        const shot=c.line?.shot??c.shot
        const view=typeof shot==='function'?shot(c):shot
        if(view)for(const p of [view.eye,view.target]){
          assert.ok([p.x,p.y,p.z].every(Number.isFinite),'Invalid camera for '+c.line?.text)
        }
      }}
    },
  })
  const tick=(seconds=.05,input={})=>{
    let ui
    for(let i=0;i<Math.round(seconds*20);i++)ui=story.tick(.05,{...input})
    return ui
  }
  const send=key=>{story.send(key);return tick()}
  const skip=()=>send('skip')
  tick()
  return {story,c:story.current,tick,send,skip,actors,sounds}
}

test('the nestling calls through rain, sips, repeats a whistle, then launches under player control',()=>{
  const {story,c,tick,send,skip,actors,sounds}=start(1)
  assert.ok(c.storm>.6 && c.hidePip)
  assert.equal(actors.Gardener.pose,'kneel')
  assert.equal(skip().main,'Peep')
  tick(1,{thrust:1})
  assert.ok(c.lock&&c.perched)
  send('call')
  skip()
  assert.equal(skip().main,'Sip nectar')
  send('main')
  tick(.6)
  assert.equal(c.root.getObjectByName('Pip · flower nectar').visible,false)
  skip()
  send('alt')
  assert.equal(sounds.filter(name=>name==='pair').length,2)
  send('call')
  assert.equal(sounds.at(-1),'last')
  skip()
  send('advance')
  tick(1.2)
  assert.ok(!c.hidePip && !c.perched)
  skip()
  assert.ok(!c.hidePip && !c.lock && c.perched)
  send('main')
  assert.ok(!c.perched)
  tick(1.8,{thrust:1})
  assert.equal(story.current.id,2)
})

test('a real dive rides the spray and puts Pip in sight of the scout',()=>{
  const {story,skip,tick,actors,sounds}=start(2)
  skip()
  const ui=tick(5,{thrust:1,lift:-1})
  assert.equal(ui.line?.speaker,'Scout')
  assert.equal(actors.Scout.pose,'point')
  assert.ok(sounds.includes('wind'))
  assert.equal(skip().id,3)
  const travel=tick(12.65,{thrust:1,boost:true})
  assert.equal(travel.main,'Visit the window',JSON.stringify(story.current.g))
})

test('the empty window leads to a directional reply and a second flight to the gardener',()=>{
  const {c,tick,skip,send,sounds,actors}=start(3)
  send('call')
  assert.equal(sounds.at(-1),'call')
  const arrival=tick(12.55,{thrust:1,boost:true})
  assert.equal(arrival.main,'Visit the window',JSON.stringify(c.g))
  send('land')
  skip()
  assert.ok(c.perched && c.distance(sites.basket)<.1)
  assert.equal(sounds.at(-1),'reply')
  // A call well before reaching the gardener gets one distant reply.
  send('call')
  tick(1.3)
  assert.equal(sounds.filter(name=>name==='reply').length,2)
  tick(2.1,{thrust:1})
  assert.equal(actors.Gardener.pose,'kneel')
  assert.equal(tick().main,'Call to him',JSON.stringify(c.g))
  send('call')
  assert.equal(c.line?.speaker,'Gardener')
  assert.equal(skip().main,'Sing the third note')
  send('alt')
  tick(3)
  assert.equal(sounds.filter(name=>name==='reply').length,2)
  send('call')
  assert.equal(sounds.at(-1),'last')
  assert.equal(skip().id,4)
})

function flyRace(tick,boost){
  // Hold forward to the inlet, bank right over open water and level out.
  const input={thrust:1,boost}
  tick(boost?2.95:5.65,input)
  tick(boost?.5:.4,{...input,turn:1})
  return tick(4,input)
}

test('racing requires a turn, supports both results, clears stale choices and opens the village',()=>{
  const {tick,c,send,skip}=start(4)
  skip()
  tick(2.8)
  send('call')
  assert.match(c.line.text,/Seven/)
  skip()
  tick(5,{thrust:1,boost:true})
  assert.equal(c.line,null)
  assert.equal(send('main').main,'')
  assert.equal(flyRace(tick,false).line?.speaker,'Gardener',JSON.stringify(c.g))
  assert.equal(c.flags.homeWonRace,false)
  assert.equal(skip().alt,'Race again')
  assert.equal(send('alt').alt,'')
  assert.equal(flyRace(tick,true).line?.speaker,'Gardener',JSON.stringify(c.g))
  assert.equal(c.flags.homeWonRace,true)
  skip()
  assert.ok(!c.lock)
  tick(12,{thrust:1,boost:true})
  assert.ok(c.distance(sites.landing)<5)
  assert.equal(send('call').line?.speaker,'Child')
  skip()
  assert.ok(c.flags.homeVillage)
  assert.equal(send('main').id,5)
})

test('the Captain walks up to the window and both perches lead to the summons at the cottage',()=>{
  for(const roof of [true,false]){
    const {c,actors,tick,send,skip}=start(5)
    const x=actors.Captain.x
    tick(3.7)
    assert.ok(actors.Captain.x<x-3)
    assert.equal(actors.Guard1.pose,'idle')
    assert.equal(actors.Guard2.pose,'idle')
    skip()
    send(roof?'alt':'main')
    assert.equal(c.g.y>6,roof)
    assert.equal(skip().alt,'Stay quiet')
    send(roof?'alt':'call')
    assert.equal(c.flags.homeSpokeUp,!roof)
    const lines=[]
    while(c.line){
      lines.push(c.line.text)
      send('advance')
    }
    assert.ok(lines.some(line=>line.includes('won’t catch her')))
    assert.ok(lines.some(line=>line.includes('capital')))
    assert.ok(c.distance(sites.basket)<3)
  }
})

test('calling on an invitation works before its final caption clears',()=>{
  const {c,send,skip,tick,sounds}=start(1)
  send('advance')
  assert.equal(c.line.answer,'Peep')
  send('call')
  assert.match(c.line.text,/wing/)
  skip()
  send('advance')
  send('advance')
  assert.equal(c.line.answer,'Sip nectar')
  send('call')
  send('advance')
  assert.equal(c.line.answer,'Sing back')
  send('call')
  assert.equal(c.line,null)
  assert.ok(sounds.includes('pair'))
  tick(.7)
  assert.match(c.line.text,/anywhere/)
  assert.equal(sounds.filter(s=>s==='last').length,1)
})

test('a win opens a faster five-gate high course with independent splits',()=>{
  const {c,skip,send,tick}=start(4)
  skip();tick(2.8);send('call');skip()
  flyRace(tick,true)
  assert.match(skip().alt,/High course/)
  send('alt')
  assert.equal(c.race.course.gates.length,5)
  tick(1.9,{thrust:1,boost:true})
  assert.equal(c.race.gate,1)
  send('main')
  assert.equal(c.race.gate,0)
  assert.deepEqual(c.race.splits,[])
  for(let i=0;i<110&&!c.line;i++){
    const turn=i>=13&&i<20?-1:i>=28&&i<39||i>=68&&i<76?1:0
    const lift=i<22?1:i>=39&&i<63?-1:0
    tick(.05,{thrust:1,boost:true,turn,lift})
  }
  assert.ok(c.flags.homeWonRace)
  assert.equal(c.flags.inletRace.splits.length,3)
  assert.equal(c.flags.highRace.splits.length,5)
  send('advance')
  assert.match(c.line.text,/Five garlands/)
  assert.ok(c.flags.highRace.time<c.local.flock.duration)
  const best=c.flags.highRace
  assert.ok(best.path.length>120)
  skip()
  send('alt')
  tick(.8,{thrust:1})
  const ghost=c.root.getObjectByName('High course · personal best')
  assert.ok(ghost.visible)
  const miss=tick(2.4,{thrust:1,boost:true})
  assert.ok(c.race.missed && c.race.seconds<best.time)
  assert.equal(ghost.visible,false)
  assert.doesNotMatch(miss.toast,/turquoise/)
  send('main')
  tick(.8,{thrust:1})
  assert.ok(ghost.visible)
  assert.equal(c.flags.highRace,best)
})

test('late flyers can practice a missed gate without skipping it or setting a best',()=>{
  const {c,skip,send,tick}=start(4)
  skip();send('call');skip()
  tick(2.3,{thrust:1,boost:true})
  assert.match(raceClock(c.race),/Gate 1/)
  const ui=tick(3.4,{thrust:1,boost:true})
  assert.equal(c.race.gate,2)
  assert.match(raceClock(c.race),/Swallows finished/)
  assert.equal(ui.alt,'Retry gate 3')
  assert.equal(send('alt').alt,'')
  assert.equal(c.race.gate,2)
  assert.match(raceClock(c.race),/Practice.*Gate 3 target [\d.]+ s/)
  assert.ok(Math.abs(c.distance(c.race.course.gates[2].point)-4.6)<.05)
  const result=tick(1,{thrust:1,boost:true})
  assert.equal(c.line,null)
  assert.equal(c.flags.homeWonRace,undefined)
  assert.match(result.toast,/Practice complete.*Gate 3.*You 0\.\d+ s.*Target/)
  assert.equal(result.alt,'Race again')
  assert.equal(c.flags.inletRace,undefined)
})

test('the next garland stays readable when Pip climbs past or dives below it',async()=>{
  const {PerspectiveCamera,Vector3}=await import('../web/vendor/three.js')
  const {c,skip,send,tick}=start(4)
  skip();tick(2.8);send('call');skip()
  const camera=new PerspectiveCamera(54,1.8,.01,100)
  const {course,flock}=c.race
  camera.position.copy(course.gates[0].point).add(new Vector3(0,-6,4))
  camera.updateMatrixWorld()
  assert.equal(course.marker(0,camera).lift,1)
  camera.position.y+=12
  camera.updateMatrixWorld()
  assert.equal(course.marker(0,camera).lift,-1)
  assert.equal(flock.splits.at(-1),flock.duration)
  assert.ok(flock.splits.every((t,i)=>t>(flock.splits[i-1]||0)))
})

test('winning allows a direct inlet rematch with the personal best preserved',()=>{
  const {c,skip,send,tick}=start(4)
  skip();tick(2.8);send('call');skip()
  flyRace(tick,true)
  assert.equal(skip().extra,'Race inlet again')
  const best=c.flags.inletRace
  assert.equal(send('extra').extra,'')
  assert.equal(c.race.course.gates.length,3)
  assert.equal(c.race.seconds,0)
  assert.equal(c.flags.inletRace,best)
})
