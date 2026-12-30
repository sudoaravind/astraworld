import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group, Vector3 } from '../web/vendor/three.js'
import { addTerrain, relief } from '../web/gardens/ground.mjs'

const field = relief(readFileSync(new URL('../web/gardens/relief.bin', import.meta.url)))
const scene = new Group()
const update = addTerrain(scene,field,null)

test('adjacent terrain tiles light their shared edges identically', () => {
  const edges = new Map()
  let shared = 0
  for (const {geometry} of scene.children) {
    const {position,normal} = geometry.attributes
    const row = Math.sqrt(position.count)
    for (let i=0; i<position.count; i++) {
      if (i>=row && i<position.count-row && i%row!==0 && i%row!==row-1) continue
      const key = [position.getX(i),position.getZ(i)].join(',')
      const n = new Vector3().fromBufferAttribute(normal,i)
      assert.ok(Math.abs(n.length()-1)<1e-6 && n.y>0)
      if (edges.has(key)) {
        assert.deepEqual(n,edges.get(key),'Lighting seam at '+key)
        shared++
      } else edges.set(key,n)
    }
  }
  assert.ok(shared>10000)
})

function shoreline({attributes:{position},index:{array}}) {
  const faces = new Set()
  for (let i=0; i<array.length; i+=3) {
    const a=array[i], b=array[i+1], c=array[i+2]
    const x=position.getY(a), y=position.getY(b), z=position.getY(c)
    if (Math.min(x,y,z)<=0 && Math.max(x,y,z)>0) faces.add([a,b,c].join(','))
  }
  return faces
}

test('every shoreline triangle survives the switch to distant terrain', () => {
  const tiles = scene.children.map(mesh=>mesh.geometry)
  const near = tiles.map(shoreline)
  assert.ok(near.some(faces=>faces.size))
  update(new Vector3(0,500,0))
  for (const [i,tile] of tiles.entries()) {
    assert.deepEqual(shoreline(tile),near[i],'Bank changed near '+tile.boundingSphere.center.toArray())
  }
})
