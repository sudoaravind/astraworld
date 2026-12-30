import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,floor} from '../web/loop.mjs'
import {airAt} from '../web/air.mjs'
import {granite} from '../web/outcrop.mjs'
import {obstacles} from '../web/gardens/ground.mjs'
import {skimTrail} from '../web/wake.mjs'
import {Scene,Vector3} from '../web/vendor/three.js'
import {rigBird} from '../web/bird.js'
import {wingTrails} from '../web/wing-trails.mjs'
import {brushSheet} from '../web/brushwork.mjs'
import {loadBird} from './load-bird.mjs'

const pool={height:()=>0,blocked:obstacles(granite())}
const start=()=>Object.assign(new Game(pool),{x:169.5,y:14.7,z:-17.7,heading:1.22,chase:1.22})
const split=()=>Object.assign(new Game(pool),{x:159,y:1.45,z:-15,heading:Math.PI/2,chase:Math.PI/2})
const forward={thrust:1}
const dive={thrust:1,lift:-1}
function fly(g,seconds,input={},hz=60){
  for(let i=0;i<Math.round(seconds*hz);i++)g.frame(1/hz,{manual:true,...input})
}

test('a first dive clears the wide channel, carries speed across water and pays for a pull-up',()=>{
  const g=start()
  fly(g,2,dive)
  assert.equal(g.y,floor)
  assert.ok(g.speed>12)
  const speed=g.speed
  fly(g,.4,dive)
  assert.ok(g.speed<speed && g.speed>11 && g.x<148)
  fly(g,.8,{...forward,lift:1})
  assert.ok(g.y>5 && g.speed<10 && g.speed>6)
  const flat=new Game()
  fly(flat,5,dive)
  assert.ok(flat.speed<=5.61)
})

test('manual flight is independent of display rate, including bank, weather and reserve',()=>{
  let reference
  for(const hz of [30,60,120,144]){
    const g=start()
    fly(g,1,{...forward,lift:1,boost:true},hz)
    fly(g,1,{turn:.37},hz)
    fly(g,1,dive,hz)
    reference??=g
    assert.deepEqual(g,reference)
  }
})

test('a single power stroke launches, a sustained burst tires and a glide recovers',()=>{
  const g=new Game()
  fly(g,1/60,{boost:true})
  fly(g,.18)
  assert.ok(g.speed>6 && g.reserve<1)
  fly(g,3,{...forward,boost:true})
  assert.ok(g.reserve<.05)
  fly(g,1)
  assert.ok(g.reserve>.25)
  fly(g,6)
  assert.equal(g.speed,0)
  assert.equal(g.reserve,1)
})

test('flare, fine approach, reverse and an immediate turn stay distinct',()=>{
  const g=start()
  fly(g,1,forward)
  fly(g,.1,{thrust:-1})
  assert.ok(g.pitch>0 && g.speed<1.5)
  fly(g,.21,{thrust:-1})
  assert.ok(g.speed>=0 && g.speed<.1)
  fly(g,.4,{thrust:-1})
  assert.ok(g.speed<0)
  fly(g,.5,{thrust:-1,creep:true,lift:-1,turn:1})
  assert.ok(g.speed>.8 && g.speed<1 && g.climb>-.9 && g.climb<-.7)
  assert.ok(g.heading>1.5 && g.heading<1.8 && g.heading>g.chase && g.bank>0)
})

test('circling on spread wings sustains a climb without thrust, folding or leaving loses lift',()=>{
  const g=start()
  fly(g,3,forward)
  const y=g.y
  fly(g,4,{turn:1})
  assert.ok(g.y>y+8 && g.speed>4 && g.soaring)
  fly(g,.5,{fold:true})
  assert.ok(g.climb<0)
  const still=Object.assign(new Game(),{speed:5.6,y:12})
  fly(still,4,{turn:1})
  assert.ok(still.y<12 && still.speed<.05)
})

test('monsoon drift is sheltered down low and the falls can both lift and buffet',()=>{
  const run=y=>{
    const g=Object.assign(new Game(),{y})
    fly(g,3,forward)
    return g
  }
  assert.equal(run(12).x,0)
  assert.ok(run(32).x>1.5)
  const up=Array.from({length:60},(_,i)=>airAt(159,4,94,i/20).up)
  assert.ok(Math.min(...up)<-1 && Math.max(...up)>1)
  assert.equal(airAt(159,25,94,1).spray,0)
})

test('the rendered split stops spread wings but a timed tuck clears it and reopens',()=>{
  const wide=split(), narrow=split()
  fly(wide,2,forward)
  assert.ok(wide.x>151 && wide.speed===0)
  fly(narrow,1.35,forward)
  fly(narrow,.3,{...forward,fold:true})
  assert.ok(narrow.fold>.98 && narrow.y<1.2)
  fly(narrow,.05,forward)
  assert.ok(narrow.fold>.98,'releasing inside the split should not spread the wings into stone')
  fly(narrow,.55,forward)
  assert.ok(narrow.x<149 && narrow.speed>5 && narrow.fold<.01)
  fly(wide,1.5,{...forward,fold:true})
  assert.ok(wide.x<151,'the player can tuck after hitting the entrance')
})

test('a dive cannot skip a thin wall in one tick, even with folded wings',()=>{
  const wall={height:()=>0,blocked:(x,y,z,r)=>Math.abs(z-.12)<r}
  const g=Object.assign(new Game(wall),{speed:15,fold:1})
  fly(g,1/60,{...forward,fold:true})
  assert.ok(g.z<.12 && g.speed===0)
  fly(g,.5,{...forward,fold:true})
  assert.ok(g.z<.12)
})

test('the tuck folds the visible wings while keeping feet retracted and suppressing downstrokes',async()=>{
  const scene=new Scene()
  const bird=rigBird(scene,await loadBird(new URL('../web/models/sunbird.glb',import.meta.url)))
  const g=split()
  const wing=scene.getObjectByName('Plumage__•__body_and_wings_5')
  const leg=scene.getObjectByName('06___Tarsus_1')
  bird.update(g,1/60,false,{step:-1})
  const foot=leg.position.clone()
  fly(g,1,forward)
  fly(g,.35,{...forward,fold:true})
  assert.ok(bird.update(g,1/60,false,{step:-1})<.001)
  assert.ok(wing.morphTargetInfluences[wing.morphTargetDictionary.Closed]>.99)
  assert.ok(leg.position.distanceTo(foot)<.001)
})

test('the flight feathers sweep back and reopen progressively even when the tuck is interrupted',async()=>{
  const scene=new Scene()
  const bird=rigBird(scene,await loadBird(new URL('../web/models/sunbird.glb',import.meta.url)))
  const g=Object.assign(new Game(),{speed:10,y:5})
  const wing=scene.getObjectByName('Plumage__•__body_and_wings_5')
  const p=new Vector3()
  function frame(fold){
    fly(g,1/60,{...forward,fold})
    bird.update(g,1/60,false,{step:-1})
  }
  // Measure the animated mesh in metres, including bone and feather motion.
  function reach(){
    scene.updateMatrixWorld(true)
    let width=0
    for(let i=0;i<wing.geometry.attributes.position.count;i+=23){
      wing.getVertexPosition(i,p).applyMatrix4(wing.matrixWorld)
      width=Math.max(width,Math.abs(p.x-g.x))
    }
    return width
  }
  for(let i=0;i<30;i++)frame(false)
  let previous=reach()
  assert.ok(previous>.05)
  for(const [fold,frames] of [[true,6],[false,2],[true,8],[false,14]]){
    const start=previous
    for(let i=0;i<frames;i++){
      frame(fold)
      const next=reach()
      assert.ok(Math.abs(next-previous)<.015,'wingtips should not snap between poses')
      previous=next
    }
    assert.ok(fold ? previous<start : previous>start)
    if(g.fold===1)assert.ok(previous<.021,'tucked feathers should fit inside the collision radius')
  }
  assert.ok(previous>.05)
})

test('a flap paints both tips from hover and the tuck clears the old strokes',async()=>{
  const scene=new Scene()
  const bird=rigBird(scene,await loadBird(new URL('../web/models/sunbird.glb',import.meta.url)))
  const game=Object.assign(new Game(),{y:5})
  const draw=wingTrails(scene,bird.player,brushSheet())
  const trail=scene.getObjectByName('Brush trails · outer primaries')
  function frame(input){
    fly(game,1/60,input)
    const f={game,time:game.ticks/60,step:-1}
    bird.update(game,1/60,false,f)
    draw(f)
    return trail.visible
  }
  assert.ok(!frame({}))
  frame({boost:true})
  assert.ok(frame({}) && game.speed<2.8,'the first beat should leave a trail before cruise speed')
  const tips=trail.geometry.attributes.position
  assert.ok(tips.getX(0)<game.x && tips.getX(tips.count/2)>game.x)
  for(let i=0;i<20;i++)frame({boost:true,turn:.4})
  assert.ok(trail.visible)
  for(let i=0;i<12;i++)frame({...forward,fold:true})
  assert.ok(!trail.visible && game.speed>5)
  for(let i=0;i<15;i++)frame({boost:true})
  assert.ok(trail.visible)
  for(let i=0;i<90;i++)frame(forward)
  assert.ok(trail.visible && !game.stroke,'both trails remain visible during a normal glide')
  draw({game,time:game.ticks/60,step:-1,trails:false})
  assert.ok(!trail.visible)
  assert.ok(!frame(forward),'re-enabling trails should start a new stroke')
  assert.ok(frame(forward))
})

test('skim crests follow both wings, stay in world space, fade and clear on reset',()=>{
  const rings=[]
  const trail=skimTrail((...args)=>rings.push(args))
  const game=Object.assign(new Game(),{y:floor,speed:9})
  const frame=time=>trail({game,time,step:-1})
  frame(0)
  game.z=.45
  frame(.05)
  assert.ok(rings.length>=10 && rings.some(r=>r[0]<0) && rings.some(r=>r[0]>0))
  rings.length=0
  game.y=2
  game.z=.9
  frame(.1)
  assert.ok(rings[0][2]<.45)
  rings.length=0
  frame(.7)
  assert.equal(rings.length,0)
  game.y=floor
  game.z=1.2
  frame(.75)
  game.z=1.6
  frame(.8)
  assert.ok(rings.length)
  rings.length=0
  trail({game:new Game(),time:.8,step:-1})
  assert.equal(rings.length,0)
})
