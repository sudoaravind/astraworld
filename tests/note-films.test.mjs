import {test} from 'node:test'
import assert from 'node:assert/strict'
import {filmTime,fitsFilm} from '../web/note/films.mjs'
import {chase} from '../web/note/runtime.mjs'
import {shoulder} from '../web/note/shoulder.mjs'
import {PerspectiveCamera,Quaternion,Vector3} from '../web/vendor/three.js'
import {carry,compose,direction,editLength,fitShot} from '../web/note/direction.mjs'

test('the adaptive cameras take over where a 16:9 cut would shrink or crop the composition',()=>{
  assert.ok(fitsFilm(16/9)&&fitsFilm(16/10))
  assert.ok(!fitsFilm(390/844)&&!fitsFilm(4/3)&&!fitsFilm(21/9))
})

test('manual reading holds just before the next camera cut and never advances the picture past the clip',()=>{
  const film={starts:[0,3.75,6],duration:10}
  assert.deepEqual(filmTime(film,0,2),{time:2,hold:false})
  assert.deepEqual(filmTime(film,0,20),{time:3.7,hold:true})
  assert.deepEqual(filmTime(film,1,0),{time:3.75,hold:false})
  assert.deepEqual(filmTime(film,0,3.74,true),{time:3.74,hold:false})
  assert.deepEqual(filmTime(film,1,0,true),{time:3.75,hold:false})
  assert.deepEqual(filmTime(film,2,10),{time:9.95,hold:true})
  assert.equal(filmTime(film,3,0),null)
})

test('camera motion respects hand-directed marks and holds the last framing on a paused caption',()=>{
  const view={eye:{x:1,y:2,z:3},target:{x:0,y:0,z:0},fov:44}
  const state={id:1,elapsed:0,line:{index:1,seconds:4}}
  const opening=direction(view,state)
  state.elapsed=4
  const final=direction(view,state)
  assert.equal(final,opening,'a still does not automatically orbit')
  const dolly=carry(view,{...view,eye:{x:3,y:0,z:1},fov:34},1,2)
  const middle=direction(dolly,state)
  assert.deepEqual(middle.eye,new Vector3(2,1,2))
  assert.equal(middle.fov,39)
  state.elapsed=20
  assert.deepEqual(direction(dolly,state),middle)
  state.elapsed=0
  state.line.index=2
  assert.deepEqual(direction(dolly,state),middle,'the move continues across the caption')
  state.elapsed=5
  assert.deepEqual(direction(dolly,state).eye,new Vector3(3,0,1))
  assert.equal(direction(view,{line:null}),view)
})

test('a crossing or continued dolly keeps its motion and a change of geography dissolves',()=>{
  const a={id:15,eye:new Vector3(-14.72,1.31,63.4),rotation:new Quaternion(),range:1.1,fov:48}
  const b={...a,id:16,room:true,eye:new Vector3(-14.73,1.3,63.48)}
  assert.equal(editLength(a,b,.016),0)
  const shot={...a,directed:true,line:{},sequence:'A'}
  assert.equal(editLength(shot,{...shot,line:{}},.016),0)
  const reverse={...shot,rotation:new Quaternion(0,1,0,0),line:{}}
  const cut=editLength(shot,reverse,.016)
  assert.ok(cut>0&&cut<.3)
  assert.ok(editLength(a,{...b,eye:new Vector3(28,4,64)},.016)>cut)
})

test('launch, braking and landing ease the lens without moving the bird',()=>{
  const p=new Vector3(0,2,0),camera=new PerspectiveCamera(55,16/9)
  const follow={focus(){},update(){},clear:()=>1}
  follow.shoulder=shoulder(follow)
  const c={id:3,perched:true,g:{y:2,speed:0,pitch:0,chase:0,bank:0},time:0,dt:1/60,pullback:0}
  const frame=()=>{
    c.time+=c.dt
    chase(camera,follow,c,p,{yaw:0,pitch:0})
    return camera.position.distanceTo(p)
  }
  const rest=frame()
  c.perched=false
  const launch=frame()
  assert.ok(launch<rest&&launch>rest*.94)
  c.g.speed=9
  for(let i=0;i<48;i++)frame()
  const cruise=frame()
  assert.ok(cruise>rest)
  c.g.speed=0
  const brake=frame()
  assert.ok(brake<cruise&&brake>cruise*.9)
  c.perched=true
  assert.ok(frame()>rest)
  for(let i=0;i<60;i++)frame()
  assert.ok(Math.abs(frame()-rest)<.0001)
  assert.deepEqual(p.toArray(),[0,2,0])
})

test('the camera holds its shoulder under a low lintel when paused and eases back out',()=>{
  let roof=Infinity
  const p=new Vector3(0,2,0),camera=new PerspectiveCamera(55,16/9)
  const follow={focus(){},update(){},clear:(a,b,r)=>b.y+r>roof?.5:1}
  follow.shoulder=shoulder(follow)
  const c={id:6,g:{y:2,speed:8,pitch:0,chase:0,bank:0},time:0,pullback:0}
  function move(dt){
    c.time+=dt
    c.dt=dt
    chase(camera,follow,c,p,{yaw:0,pitch:0})
    return camera.position.clone()
  }
  const start=move(1/60)
  roof=2.065
  for(let i=0;i<6;i++)assert.ok(move(1/60).y<roof)
  const ducked=camera.position.clone(),look=camera.quaternion.clone()
  for(let i=0;i<5;i++){
    assert.ok(move(0).distanceTo(ducked)<1e-8)
    assert.ok(look.angleTo(camera.quaternion)<1e-7)
  }
  roof=Infinity
  assert.ok(move(1/60).distanceTo(ducked)<start.distanceTo(ducked)/3)
  for(let i=0;i<60;i++)move(1/60)
  assert.ok(camera.position.distanceTo(start)<.001)
})

test('portrait two-shots preserve the wide take and respect scenery behind the lens',()=>{
  const shot={eye:new Vector3(0,0,2),target:new Vector3(),fov:38}
  const aspect=390/844
  const wide=compose(shot,1.32)
  assert.equal(fitShot(wide,16/9),wide)
  const framed=fitShot(wide,aspect)
  const span=(framed.eye.z*Math.tan(framed.fov*Math.PI/360)*aspect)
  assert.ok(Math.abs(span-1.32*shot.eye.z*Math.tan(shot.fov*Math.PI/360))<.00001)
  const inside=compose(()=>shot,1.32,-.09,.012)
  const safe=fitShot(inside(),aspect)
  assert.ok(safe.fov>framed.fov&&safe.fov<=88)
  assert.ok(safe.target.x<0)
  assert.ok(safe.eye.z<=2.012)
  assert.deepEqual(shot.eye.toArray(),[0,0,2])
})
