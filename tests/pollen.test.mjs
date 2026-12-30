import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group } from '../web/vendor/three.js'
import { makePollen } from '../web/water.js'

test('pollen fades on takeoff, stays hidden in flight and returns at rest', () => {
  const scene = new Group()
  const update = makePollen(scene)
  const [motes] = scene.children
  const amount = motion => {
    update(1, 2, motion)
    return motes.visible ? motes.material.uniforms.stillness.value : 0
  }
  assert.equal(amount(0), 1)
  const lift = amount(.7)
  assert.ok(lift > 0 && lift < 1)
  assert.ok(amount(1.1) < lift)
  for (const motion of [2.55, 4.8, 9.5, Infinity]) assert.equal(amount(motion), 0)
  assert.equal(amount(0), 1)
})
