import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from '../web/vendor/three.js'
import { Game } from '../web/loop.mjs'
import { rigBird } from '../web/bird.js'
import { loadBird } from './load-bird.mjs'

async function setup() {
  const scene = new Scene()
  const bird = rigBird(scene, await loadBird(new URL('../web/models/sunbird.glb', import.meta.url)))
  const game = new Game()
  Object.assign(game, {x:125, y:7.2, z:-134})
  function frame(f, dt=1/60, editing=false) {
    game.ticks += dt*60
    const stroke = bird.update(game,dt,editing,f)
    scene.updateMatrixWorld(true)
    return stroke
  }
  const part = name => scene.getObjectByName(name)
  function pose() {
    const values = []
    scene.traverse(o => values.push(...o.position,...o.quaternion,...o.scale,...(o.morphTargetInfluences ?? [])))
    return values
  }
  return {bird,game,part,frame,pose}
}

test('touchdown folds both wings, plants claws on the support and stops downstrokes', async () => {
  const {game,part,frame,pose} = await setup()
  const perch = {perched:true}
  const wing = part('Plumage__•__body_and_wings_5')
  const fold = () => wing.morphTargetInfluences[wing.morphTargetDictionary.Closed]
  const shoulder = part('Humerus_L')
  frame()
  const open = shoulder.quaternion.clone()
  let previous = 0, intermediate = false
  for (let i=0; i<32; i++) {
    frame(perch)
    assert.ok(fold() >= previous && fold() - previous < .25)
    if (fold() > .2 && fold() < .8) intermediate = true
    previous = fold()
  }
  assert.ok(intermediate && fold() === 1)
  assert.ok(open.angleTo(shoulder.quaternion) > .8)
  const support = game.y - .03
  const v = new Vector3()
  for (const grasp of [part('Grasp'),part('Grasp001')]) {
    let low = Infinity, high = -Infinity
    for (let i=0; i<grasp.geometry.attributes.position.count; i++) {
      grasp.localToWorld(grasp.getVertexPosition(i,v))
      low = Math.min(low,v.y)
      high = Math.max(high,v.y)
    }
    assert.ok(low < support && high > support)
  }
  const foot = part('Grasp').getWorldPosition(v).clone()
  for (let i=0; i<130; i++) {
    assert.equal(frame(perch),0)
    assert.equal(fold(),1)
    assert.ok(part('Grasp').getWorldPosition(v).distanceTo(foot) < 1e-7)
  }
  const paused = pose()
  frame(perch,0)
  assert.deepEqual(pose(),paused)

  let strokes = 0
  for (let i=0; i<45; i++) {
    if (frame() > .5) strokes++
    assert.ok(fold() <= previous && previous - fold() < .25)
    previous = fold()
  }
  assert.equal(fold(),0)
  assert.ok(strokes>0)
})

test('interrupting the fold and returning from the palette preserve the current pose', async () => {
  const {part,frame,pose} = await setup()
  frame()
  const perch = {perched:true,carry:'twig'}
  for (let i=0; i<17; i++) frame(perch)
  const half = pose()
  frame({perched:false,carry:'twig'},0)
  assert.deepEqual(pose(),half)
  frame(perch,0,true)
  assert.ok(!part('Red_leaf_twig').visible)
  frame(perch,0)
  assert.deepEqual(pose(),half)
  for (let i=0; i<18; i++) frame()
  assert.equal(part('Plumage__•__body_and_wings_5').morphTargetInfluences[0],0)
})

test('three notes open the bill, raise the head and settle back into the authored grip', async () => {
  const {part,frame} = await setup()
  const jaw = part('Lower_bill')
  const gaze = part('Eye_L').parent
  const sample = callAge => frame({perched:true,callAge},0)
  sample(999)
  const neutral = gaze.quaternion.clone()
  for (const age of [.06,.23,.49]) {
    sample(age)
    assert.ok(jaw.rotation.x > .22)
    assert.ok(gaze.quaternion.angleTo(neutral) > .19)
    const {x,y,z,w} = gaze.quaternion
    assert.deepEqual(part('Skull').quaternion.toArray(), [x,-z,y,w])
  }
  for (const age of [.16,.36,.9]) {
    sample(age)
    assert.equal(jaw.rotation.x,0)
  }
  assert.deepEqual(gaze.quaternion.toArray(),neutral.toArray())
})

test('the twig and grass pass between the jaws and project beyond the body in flight', async () => {
  const {part,frame,game} = await setup()
  const twig = part('Red_leaf_twig'), grass = part('Binding_grass')
  const jaw = part('Lower_bill')
  const bill = part('Bill__•__nectar_curve_1')
  const v = new Vector3()
  game.speed = 5
  game.bank = .26
  game.heading = 1.2
  for (const carry of ['twig','grass',null]) {
    for (let i=0; i<30; i++) frame({carry})
    assert.equal(twig.visible,carry==='twig')
    assert.equal(grass.visible,carry==='grass')
    if (!carry) {
      assert.equal(jaw.rotation.x,0)
      continue
    }
    const item = carry==='twig' ? twig : grass
    const centre = mesh => {
      const p = mesh.geometry.attributes.position
      const a = new Vector3().fromBufferAttribute(p,20*28+8)
      const b = new Vector3().fromBufferAttribute(p,20*28+20)
      return mesh.localToWorld(a.lerp(b,.5))
    }
    const grip = centre(bill).lerp(centre(jaw),.5)
    assert.ok(grip.distanceTo(item.getWorldPosition(v)) < .00005)
    let left=0, right=0
    for (let i=0; i<item.geometry.attributes.position.count; i++) {
      item.localToWorld(item.getVertexPosition(i,v)).sub(grip)
      const across = Math.cos(game.heading)*v.x + Math.sin(game.heading)*v.z
      left = Math.min(left,across)
      right = Math.max(right,across)
    }
    assert.ok(left < -.035 && right > .035)
  }
})
