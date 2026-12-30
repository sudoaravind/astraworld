import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera, Scene, Vector3 } from '../web/vendor/three.js'
import { makeFlightCamera } from '../web/camera.mjs'
import { relief } from '../web/gardens/ground.mjs'
import { makeSites } from '../web/story/sites.mjs'
import { beats, rescueOrbit } from '../web/story/journey.mjs'
import { makeBoat } from '../web/story/boat.mjs'
import { makePeople } from '../web/story/people.mjs'
import { makeLandmarks } from '../web/story/landmarks.mjs'

const gardens=relief(readFileSync(new URL('../web/gardens/relief.bin',import.meta.url)))
const sites=makeSites(gardens.height)
const scene=new Scene()
const camera=new PerspectiveCamera(52,1,.018,950)
const context={scene,camera,gardens,sites}
const boat=makeBoat(context)
const people=makePeople(context)
const world={height:gardens.height,blocked:makeLandmarks(context).blocked}
const orbit={manual:false}

function frame(rig,f) {
  const p=new Vector3().copy(f.game)
  const target=p.clone().add(new Vector3(0,.03,.1))
  camera.position.copy(p).add(new Vector3(0,.06,-.24))
  rig.update(p,target,f,beats[f.step],orbit)
  camera.lookAt(target)
  camera.updateMatrixWorld()
}
function inFrame(point) {
  const {x,y,z}=new Vector3().copy(point).project(camera)
  assert.ok(Math.abs(x)<.78 && Math.abs(y)<.72 && z<1 && z>-1,JSON.stringify({x,y,z}))
}

for(const aspect of [16/9,390/844]){
  test('Pip and the landing or speaker both fit at aspect '+aspect,()=>{
    camera.aspect=aspect
    camera.updateProjectionMatrix()
    for(const [step,x,y,z,actor] of [
      [0,.075,.21,.29], [1,.27,.17,.025], [2,0,0,0,'Mullai'],
      [9,2.3,.3,.25,'Dev'], [11,0,0,0,'Dev'], [12,-1.45,.84,.56,'Ravi'],
      [20,-.73,.84,-1.37,'Mullai'], [21,1.37,.84,.73,'Mullai'],
      [24,.13,.21,-.41], [25,0,0,0,'Mullai'],
    ]){
      const site=sites[beats[step].site]
      const game=new Vector3().copy(site).add(new Vector3(x,y,z))
      const f={step,game,sites,actors:people.actors,age:999,callAge:999,time:9,boat,water:()=>0,dt:1/60}
      people.update(f)
      frame(makeFlightCamera(camera,world),f)
      inFrame(game)
      inFrame(actor ? f.actors[actor].getObjectByName('Head').getWorldPosition(new Vector3()) : site)
      const eye=camera.position
      assert.ok(!world.blocked(eye.x,eye.y,eye.z,.04),beats[step].site)
    }
  })

  test('the manual roof circuit stays framed across the angle wrap at aspect '+aspect,()=>{
    camera.aspect=aspect
    camera.updateProjectionMatrix()
    for(const [step,b] of beats.entries())if(b.action==='circle')for(const sign of [1,-1]){
      const rig=makeFlightCamera(camera,world)
      const site=sites[beats[step].site], game=new Vector3()
      const previous=new Vector3()
      for(let i=0;i<=360;i++){
        const t=sign*i*Math.PI/180
        game.set(site.x+rescueOrbit.radius*Math.sin(t),site.y+rescueOrbit.rise,site.z+rescueOrbit.radius*Math.cos(t))
        frame(rig,{step,game,sites,dt:1/60,gliding:i<60})
        inFrame(game)
        inFrame(site)
        if(i)assert.ok(previous.distanceTo(camera.position)<.25)
        previous.copy(camera.position)
      }
    }
  })
}

test('manual orbit and map detours override focus, but a thin wall still stops the camera',()=>{
  const game=new Vector3().copy(sites.nest)
  const f={step:1,game,sites,dt:.1}
  const rig=makeFlightCamera(camera,world)
  frame(rig,f)
  rig.takeOver(orbit)
  for(let i=0;i<12;i++)frame(rig,f)
  const chase=game.clone().add(new Vector3(0,.06,-.24))
  assert.ok(camera.position.distanceTo(chase)<.001)
  orbit.manual=false
  frame(rig,{...f,waypoint:'market'})
  assert.ok(camera.position.distanceTo(chase)<.001)
  const wall={height:()=>0,blocked:(x,y,z,r)=>Math.abs(z-game.z+.15)<r}
  frame(makeFlightCamera(camera,wall),{...f,step:-1})
  assert.ok(camera.position.z>game.z-.15 && camera.position.z<game.z)
})
