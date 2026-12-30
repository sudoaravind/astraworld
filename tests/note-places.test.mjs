import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chapter,stone,actions,read} from './note-sim.mjs'
import {Game,openRadius} from '../web/loop.mjs'
import {riverBlocked} from '../web/note/river-art.mjs'
import {inlet,throat,cutDelta,inletBlocked,clearance} from '../web/note/inlet.mjs'
import {waterGate} from '../web/note/inlet-view.mjs'
import {perspective} from '../web/renderer.mjs'
import {Scene,Vector3,FloatType} from '../web/vendor/three.js'
import {crossGate} from '../web/note/places.mjs'
import {flightMark,readMark,clearStart} from '../web/note/free-start.mjs'
import {direction} from '../web/note/direction.mjs'
import {readSave} from '../web/note/campaign.mjs'

test('the water gate clips at the arch in both directions with either depth convention',()=>{
  for(const reversedDepthBuffer of [false,true]){
    const scene=new Scene(),room=new Scene()
    let target,draws=0
    const renderer={
      capabilities:{reversedDepthBuffer},domElement:{width:800,height:600},
      getRenderTarget:()=>target,setRenderTarget:t=>{target=t},
      render(space,lens){
        draws++
        const door=space===scene?inlet:throat, sign=space===scene?-1:1
        const depth=(x,dz)=>new Vector3(door.x+x,door.y,door.z+sign*dz).project(lens).z
        assert.equal(lens.reversedDepth,reversedDepthBuffer)
        if(reversedDepthBuffer)assert.equal(target.depthTexture.type,FloatType)
        for(const x of [-1,0,1]){
          assert.ok(Math.abs(depth(x,0)-(reversedDepthBuffer?1:-1))<1e-6)
          assert.ok(reversedDepthBuffer?depth(x,-.01)>1:depth(x,-.01)<-1)
          assert.ok(reversedDepthBuffer?depth(x,.01)<1:depth(x,.01)>-1)
        }
      },
    }
    const render=waterGate({scene,renderer},()=>room)
    const camera=perspective(renderer,52,4/3,.018,950)
    for(const [door,sign] of [[inlet,1],[throat,-1]]){
      camera.position.set(door.x+.78,door.y+.25,door.z-sign*3)
      camera.lookAt(door.x,door.y,door.z)
      render(camera,door===throat?room:null)
      assert.equal(target,undefined)
    }
    assert.equal(draws,2)
  }
})

test('crossing the working water gate changes only the coordinate origin',()=>{
  const g={...inlet,z:inlet.z+.18,heading:-.611,speed:7.14,bank:.44,climb:.837,ticks:127}
  const before={...g}
  assert.equal(crossGate({...g,y:3.89},false),false)
  assert.equal(crossGate({...g,x:g.x+2.4},false),false)
  assert.ok(crossGate(g,false))
  assert.deepEqual(g,{...before,x:before.x-cutDelta.x,z:before.z-cutDelta.z})
  assert.ok(Math.abs(g.x-throat.x)<1e-7)
  assert.equal(crossGate(g,true),false)
  g.z=throat.z-.18
  assert.ok(crossGate(g,true))
  assert.ok(Math.abs(g.z-(inlet.z-.18))<1e-7)
  assert.equal(g.speed,before.speed)
  assert.equal(g.ticks,before.ticks)
})

test('every admitted crossing clears the jambs, lintel and curved stone on the other side',()=>{
  for(const inside of [false,true]){
    const from=inside?throat:inlet
    const blocked=inside?inletBlocked:riverBlocked
    for(let i=-1800;i<=1800;i++){
      const side=i/1000
      const top=Math.min(2.74,clearance(Math.abs(side)+openRadius)-.075)-openRadius
      for(const y of [.12,top-1e-10,top,top+1e-10,2.78]){
        const g={x:from.x+side,y,z:from.z+(inside?-.161:.161)}
        const passed=crossGate(g,inside)
        if(passed)assert.equal(blocked(g.x,g.y,g.z,openRadius),false)
        if(Math.abs(side)<1.7&&y<top)assert.ok(passed)
        if(Math.abs(side)>1.72||y>top)assert.ok(!passed)
      }
    }
  }
})

test('Free Flight can descend from a high approach and fly on through the gate',async()=>{
  const {c,game}=chapter(10,{}, {places:true,solid:await stone()})
  c.visit.chapter(0)
  for(const side of [0,.82,-1.29]){
    c.visit.reset()
    const g=Object.assign(new Game(game.world),{x:inlet.x+side,y:1.06,z:56.23})
    for(let i=0;i<99;i++){
      g.frame(1/60,{manual:true,thrust:1,lift:i<33?1:0})
      assert.equal(c.visit.cross(g),false)
    }
    assert.ok(g.y>2.74&&g.z<inlet.z)
    for(let i=0;i<100;i++){
      g.frame(1/60,{manual:true,thrust:1,lift:i<42?-1:0})
      if(c.visit.cross(g))assert.equal(game.world.blocked(g.x,g.y,g.z,openRadius),false)
    }
    assert.ok(c.visit.inside&&g.z>throat.z+5)
  }
})

test('a high approach on the skiff route can lower into chapter 16 and keep flying',()=>{
  for(const [side,fold] of [[0,false],[-.82,false],[1.29,true]]){
    const {c,s,game,skip,step}=chapter(15,{}, {places:true})
    skip()
    c.spawn({...inlet,x:inlet.x+side,y:2.78,z:60},null)
    s.side=1
    step(59/60,{thrust:1})
    assert.ok(!game.transitioning&&c.g.z<inlet.z)
    step(1.6,{thrust:1,lift:-1,fold})
    assert.ok(game.transitioning)
    assert.equal(game.tick(0,{}).id,16)
    const g=game.current.g
    assert.equal(riverBlocked(g.x,g.y,g.z,openRadius),false)
    for(let i=0;i<60;i++)game.tick(1/60,{thrust:1})
    assert.ok(g.z>throat.z+3)
  }
})

// Start just outside the entrance. No teleports inside. Climb past the
// broken span, bank towards the roots and take the high route over the drain.
const inward=[{"at":0,"thrust":1,"lift":1},{"at":0.39,"lift":0},{"at":1.66,"lift":0.8},{"at":2.03,"lift":0},{"at":3.08,"turn":-1},{"at":3.3,"turn":0},{"at":4.55,"turn":1},{"at":4.76,"turn":0},{"at":10.35,"lift":-0.47},{"at":10.81,"lift":0},{"at":11.62,"thrust":-1},{"at":11.97,"thrust":0}]
const back=[{"at":0,"turn":1},{"at":1.18,"turn":0,"thrust":1,"lift":1},{"at":1.94,"lift":0},{"at":8.83,"turn":-1},{"at":8.99,"turn":0},{"at":10.61,"turn":1},{"at":10.78,"turn":0},{"at":11.48,"lift":-0.46},{"at":11.98,"lift":0},{"at":13.41,"thrust":-1},{"at":13.79,"thrust":0}]
function steer({c,tick,send},events,seconds){
  const keys={}
  let i=0
  for(let n=0;n<Math.round(60*seconds);n++){
    while(i<events.length&&events[i].at<=n/60+1e-7){
      const {at,key,...input}=events[i++]
      Object.assign(keys,input)
      if(key)send(key)
    }
    tick(1/60,keys)
    c.visit.update({time:c.time,game:c.g,dt:1/60,callAge:c.callAge})
  }
}
function enter(sim){
  const {c}=sim
  c.spawn({...inlet,y:1.28,z:61.95},inlet)
  steer(sim,inward,12.27)
  assert.ok(c.visit.inside)
  assert.ok(c.g.z>32&&c.g.z<34)
  return c.visit.room
}

test('an early detour meets the first bird, tries the heavy bolt and resumes the gallery flight',async()=>{
  const sim=chapter(7,{}, {places:true,solid:await stone()})
  const {c,ui,step,send,storage}=sim
  const chamber=enter(sim)
  const door=chamber.getObjectByName('Vermilion silk latch')
  const stopped=c.t
  assert.equal(door.rotation.y,0)
  assert.ok(chamber.getObjectByName('Royal').visible)
  assert.equal(c.flags.sawCage,true)
  assert.equal(ui.main,'Try the bolt')
  send('call')
  step(1.28)
  assert.ok(sim.sounds.some(({name,voice})=>name==='last'&&voice==='First bird'))
  send('main')
  step(.7)
  assert.ok(c.visit.held&&c.grip)
  assert.equal(ui.main,'Lift')
  send('alt')
  assert.ok(!c.grip&&!c.visit.held)
  step(.2)
  send('main')
  step(.7)
  step(.34,{lift:1})
  assert.ok(door.userData.latch.rotation.z>.01)
  step(1.32,{thrust:-1})
  assert.ok(!c.coasting&&!c.grip)
  assert.equal(door.rotation.y,0)
  assert.equal(door.userData.latch.rotation.z,0)
  assert.equal(c.t,stopped)
  assert.equal(readSave(storage).flags.sawBolt,true)
  step(.43)
  steer(sim,back,14.37)
  assert.equal(c.visit.inside,false)
  assert.ok(c.t>stopped&&c.g.z<61)
  assert.equal(ui.main,'Whistle two notes')
  assert.equal(c.id,7)
})

test('the same flight after the rescue finds an empty cage with the door swung clear',()=>{
  const sim=chapter(22,{}, {places:true})
  const chamber=enter(sim)
  const door=chamber.getObjectByName('Vermilion silk latch')
  assert.equal(door.rotation.y,2.14)
  assert.equal(chamber.getObjectByName('Royal'),undefined)
  assert.ok(!sim.c.flags.sawCage)
  assert.notEqual(sim.ui.main,'Try the bolt')
  sim.send('main')
  assert.equal(sim.c.visit.held,false)
})

test('a failed lift gives Pip a choice and the direct flight home reaches the same window',async()=>{
  const sim=chapter(10,{}, {places:true,solid:await stone()})
  const {events}=JSON.parse(read('tools/film-variants.json'))[10][0]
  const {c,g,storage,game,run}=sim
  run(events)
  assert.ok(game.transitioning)
  assert.ok(c.flags.heardLid&&c.flags.sawBolt)
  assert.equal(c.visit.inside,false)
  assert.equal(c.sun,'morning')
  const before=[g.x,g.y,g.z,g.heading,g.speed]
  assert.equal(game.tick(0,{}).id,14)
  assert.equal(game.current.g,g)
  assert.deepEqual([g.x,g.y,g.z,g.heading,g.speed],before)
  assert.equal(game.current.storm,c.storm)
  assert.ok(game.current.distance(game.current.local.twig)<15)
  assert.equal(readSave(storage).id,14)
  c.flags.riverReunion='window'
  for(const id of [11,12,13]){
    game.send('replay',id)
    assert.ok(game.current.flags.heardLid)
    assert.equal(game.current.flags.riverReunion,undefined)
    game.send('continue')
    assert.equal(game.current.id,14)
  }
})

test('the unscouted flight can reach either the lake or Mullai by sight',()=>{
  const sim=chapter(10,{}, {places:true})
  sim.run(actions[10])
  assert.ok(sim.game.transitioning)
  assert.ok(!sim.c.flags.sawCage)
  assert.equal(sim.game.tick(0,{}).id,11)
  const {c,press,step,game,ui}=chapter(10,{}, {places:true})
  step(.1)
  assert.equal(ui.extra,'Face home')
  press('extra')
  step(.4)
  assert.match(ui.main,/ferry/)
  press('alt')
  step(.2)
  assert.match(ui.main,/swallows/)
  c.spawn({x:37.91,y:6,z:43.11},c.sites.basket)
  step(.18,{thrust:1})
  assert.equal(game.tick(0,{}).id,14)
  assert.ok(!c.flags.sawBolt&&!c.flags.heardLid)
})

test('Free Flight keeps a cutaway at the elephants, a normal flight at Pip and the chick above the leaf',()=>{
  const {c,step}=chapter(5)
  step(3.7)
  const view=direction(c.line.shot,c)
  const mark=readMark(flightMark(c,view,false))
  assert.ok(Math.abs(mark.x-view.eye.x)<.0001&&Math.abs(mark.z-view.eye.z)<.0001)
  assert.equal(mark.sun,'sunset')
  assert.ok(mark.phase<0&&mark.phase>-.5)
  const flying=readMark(flightMark(c,null,false))
  assert.ok(Math.abs(flying.x-c.g.x)<.0001&&Math.abs(flying.z-c.g.z)<.0001)
  const {c:chick}=chapter(1)
  const above=readMark(flightMark(chick,direction(chick.line.shot,chick),false))
  assert.ok(above.y>chick.sites.basket.y&&above.y>chick.g.y+1)
  assert.equal(above.x,+chick.g.x.toFixed(4))
})

test('Free Flight can start below the palace and pass back through the same arch',()=>{
  const {c,game}=chapter(10,{}, {places:true})
  const g={x:throat.x,y:1.3,z:throat.z+.41,heading:Math.PI}
  const mark=readMark(flightMark({g},null,true))
  c.visit.chapter(0)
  c.visit.reset(mark.inside)
  assert.ok(c.visit.room)
  const spot=clearStart(mark,game.world)
  assert.ok(spot&&Math.abs(spot.z-g.z)<.0001)
  spot.z=throat.z-.13
  assert.ok(c.visit.cross(spot))
  assert.equal(c.visit.inside,false)
  assert.ok(Math.abs(spot.z-inlet.z+.13)<.0001)
})

test('a borrowed camera clears solids and leaves regular Free Flight starts alone',()=>{
  const mark=readMark('garden,1,2,3,0,morning,0.2')
  const world={height:()=>1,blocked:(x,y,z)=>y<2.21}
  assert.ok(clearStart(mark,world).y>2.21)
  for(const start of [null,'','sluice','palace','garden,0,0,0,0,missing,0','channel,,0,0,1,day,0',
    'channel,0,NaN,0,1,day,0','garden,0,2,0,0,night,Infinity','garden,1,1,1,1,day,1,more']){
    assert.equal(readMark(start),undefined)
  }
})
