import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DataTexture, GLTFLoader, Group } from '../web/vendor/three.js'
import { Game } from '../web/loop.mjs'
import { buildDistricts } from '../web/gardens/build.mjs'
import { obstacles, relief } from '../web/gardens/ground.mjs'
import { pavilionSite, west, north } from '../web/gardens/plan.mjs'
import { loadPavilion, pavilionStart } from '../web/gardens/pavilion.mjs'

const read = path=>readFileSync(new URL('../'+path,import.meta.url))

test('Reedwater sits on the island terrace and stays flyable across detail and map switches',async ()=>{
  const {height} = relief(read('web/gardens/relief.bin'))
  const {x,z} = pavilionSite, y = height(x,z)
  assert.deepEqual([x,y,z],[west(930),1.6875,north(483)])
  const district = new Group()
  buildDistricts(district,null)
  assert.ok(!obstacles(district)(x,1.96,z),'The old deck must be removed')

  const group = new Group(), loader = new GLTFLoader(), loads = []
  loader.register(()=>({name:'paint',async loadTexture(){return new DataTexture()}}))
  const install = await loadPavilion({
    async loadAsync(path) {
      const bytes = read('web/'+path)
      const suffix = path.endsWith('-close.glb')?'':'-skyline'
      assert.ok(bytes.equals(read('assets/queens-pavilion/Reedwater'+suffix+'.glb')),'Run make pavilion')
      loads.push(path)
      return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
    }
  })
  const site = install(group,(defines,map)=>({defines,map,dispose(){}}),height)
  const look = (distance,map=false)=>site.update({x,y,z:z-distance},map)
  const [far] = group.children
  look(100)
  look(0,true)
  assert.deepEqual(loads,['./models/queens-pavilion.glb'])
  assert.ok(site.blocked(x,1.96,z))
  look(61)
  look(56)
  await site.preload()
  assert.deepEqual(loads,['./models/queens-pavilion.glb','./models/queens-pavilion-close.glb'])
  const near = group.children[1]
  assert.deepEqual(near.position.toArray(),[x,y,z])
  assert.equal(near.rotation.y,Math.PI)
  assert.equal(near.children.length,7)
  assert.ok(near.children.every(mesh=>mesh.material===near.children[0].material && mesh.material.defines.PAINTED))
  assert.ok(far.visible && !near.visible)
  for (const aerial of [false,true,false]) {
    look(12,aerial)
    assert.equal(near.visible,!aerial)
    assert.equal(far.visible,aerial)
    // The hanging flower string exists only in the close model, on the southwest side.
    assert.ok(site.blocked(x+4.54,y+2.81,z-5.53))
    assert.ok(!site.blocked(x-4.54,y+2.81,z+5.53))
    assert.ok(site.blocked(x,1.96,z))
    assert.ok(site.blocked(x,11.55,z))
    assert.ok(site.blocked(x,y+3.74,z),"Pip cannot climb into the roof beams")
    for (let i=-180;i<=180;i++) {
      assert.ok(!site.blocked(x+i/20,y+.61,z),'Skimming the deck')
      assert.ok(!site.blocked(x+2.12,y+3.3,z+i/20),'Below the brackets')
    }
  }
  assert.equal(height(pavilionStart.x,pavilionStart.z),0)
  for (const boost of [false,true]) {
    const game = Object.assign(new Game({height,blocked:site.blocked}),pavilionStart)
    for(let i=0;i<(boost?275:540);i++) game.frame(1/60,{thrust:1,boost})
    assert.ok(game.z>z+8,'Level flight from the pond clears both rows of posts')
    assert.equal(game.y,pavilionStart.y)
  }
  look(48)
  assert.ok(near.visible)
  look(60)
  assert.ok(far.visible && !near.visible)
  look(100)
  assert.deepEqual(group.children,[far])
  assert.ok(site.blocked(x,1.96,z))
  look(15)
  await site.preload()
  look(15)
  assert.ok(!far.visible && group.children[1].visible)
  assert.equal(loads.length,3)
})
