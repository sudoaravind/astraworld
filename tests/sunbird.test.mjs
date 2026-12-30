import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from '../web/vendor/three.js'
import { rigBird } from '../web/bird.js'
import { Game } from '../web/loop.mjs'
import { loadBird } from './load-bird.mjs'
import { swatches, tintMaterial, zones } from '../web/pigments.js'

const asset = await loadBird(new URL('../web/models/sunbird.glb', import.meta.url))
const { scene } = asset

test('all five plumage tints return to the original painted colors after customization', () => {
  const found = new Set()
  scene.traverse(node => {
    if (!node.isMesh) return
    const material = node.material
    const i = zones.indexOf(material.name)
    if (i < 0) return
    found.add(material.name)
    assert.ok(material.isMeshBasicMaterial && material.vertexColors)
    assert.ok(node.geometry.hasAttribute('color'))
    assert.ok(material.map && node.geometry.hasAttribute('uv'))
    tintMaterial(material, swatches.Monsoon[i])
    assert.ok(material.color.toArray().some(c => Math.abs(c - 1) > .001))
    tintMaterial(material, swatches.Native[i])
    assert.ok(material.color.toArray().every(c => Math.abs(c - 1) < .00001))
  })
  assert.deepEqual(found, new Set(zones))
})

test('the crown, chest and both wrists form one skinned surface', () => {
  const parts = []
  scene.traverse(node => { if (node.isSkinnedMesh) parts.push(node) })
  assert.ok(parts.length)
  const skeleton = parts[0].skeleton
  const boneNames = skeleton.bones.map(bone => bone.name)
  const required = ['Chest', 'Humerus_L', 'Humerus_R', 'Wrist_L', 'Wrist_R', 'Skull']
  required.forEach(name => assert.ok(boneNames.includes(name)))

  // glTF splits a mesh at material seams. Reconnect only vertices with the
  // same position, bone weights, fold and wind offsets, so coincident surfaces
  // that pull apart under animation cannot pass this check.
  const ids = new Map(), parent = [], masks = [], crown = []
  function root(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }
  function join(i, j) {
    const a = root(i), b = root(j)
    parent[b] = a
    masks[a] |= masks[b]
  }
  for (const part of parts) {
    assert.equal(part.skeleton, skeleton)
    const { position, skinIndex, skinWeight } = part.geometry.attributes
    const offsets = part.geometry.morphAttributes.position
    const vertices = new Uint32Array(position.count)
    for (let i = 0; i < position.count; i++) {
      const key = [position, skinIndex, skinWeight, ...offsets].map(a =>
        Array.from({length: a.itemSize}, (_, k) => a.getComponent(i, k)).join(',')
      ).join('|')
      if (!ids.has(key)) {
        const index = ids.size
        ids.set(key, index)
        parent.push(index)
        const bone = required.indexOf(boneNames[skinIndex.getX(i)])
        masks.push(bone >= 0 && skinWeight.getX(i) > .98 ? 1 << bone : 0)
      }
      vertices[i] = ids.get(key)
      if (part.material.name === 'Crown' && boneNames[skinIndex.getX(i)] === 'Skull' && skinWeight.getX(i) === 1) {
        const motion = name => {
          const d = offsets[part.morphTargetDictionary[name]]
          return Math.hypot(d.getX(i), d.getY(i), d.getZ(i))
        }
        crown.push({id: vertices[i], lift: motion('Updraft'), side: motion('Crosswind')})
      }
    }
    const triangles = part.geometry.index.array
    for (let i = 0; i < triangles.length; i += 3) {
      join(vertices[triangles[i]], vertices[triangles[i+1]])
      join(vertices[triangles[i]], vertices[triangles[i+2]])
    }
  }
  const body = masks.findIndex((mask, i) => mask === (1 << required.length) - 1 && root(i) === i)
  assert.ok(body >= 0, 'No continuous path between skull, wrists and chest')

  // The swept feathers grow from the skull. The small surface barbs sit
  // on top of it and give us a reference for how far the tips may travel.
  const attached = crown.filter(v => root(v.id) === body)
  const barbs = crown.filter(v => root(v.id) !== body)
  assert.ok(attached.some(v => v.lift === 0 && v.side === 0))
  for (const direction of ['lift','side']) {
    const tip = Math.max(...attached.map(v => v[direction]))
    const reference = Math.max(...barbs.map(v => v[direction]))
    assert.ok(tip > 0 && tip <= reference, 'Crest should flex within the range of the head feathers')
  }
})

test('idle gestures, flight wind and pauses preserve the rig pose', () => {
  const bird = rigBird(new Scene(), asset)
  const game = new Game()
  const eye = scene.getObjectByName('Eye_L')
  const neck = scene.getObjectByName('Skull')
  const plumage = []
  scene.traverse(o => { if (o.isSkinnedMesh) plumage.push(o) })
  const crest = plumage.find(o => o.material.name === 'Crown')
  const lift = () => crest.morphTargetInfluences[crest.morphTargetDictionary.Updraft]
  const capture = () => {
    const result = []
    scene.traverse(o => result.push(...o.position, ...o.quaternion, ...o.scale, ...(o.morphTargetInfluences ?? [])))
    return result
  }
  let blinks=0, closed=false
  function advance(controls) {
    game.frame(1/60,controls)
    bird.update(game,1/60,false)
    const q = eye.parent.quaternion
    assert.deepEqual(neck.quaternion.toArray(),[q.x,-q.z,q.y,q.w])
    for (const part of plumage) assert.deepEqual(part.morphTargetInfluences, crest.morphTargetInfluences)
    if (!closed && eye.scale.y<.2) blinks++
    closed = eye.scale.y<.2
  }
  for (let i=0;i<110;i++) advance()
  assert.equal(blinks,2)
  const still = lift()
  for (let i=0;i<120;i++) advance({thrust:1,boost:true})
  assert.notEqual(lift(), still)
  for (let i=0;i<30;i++) advance({thrust:1,turn:1})
  const paused = capture()
  for (let i=0;i<12;i++) bird.update(game,0,false)
  assert.deepEqual(capture(),paused)
})
