import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group, GLTFLoader, DataTexture } from '../web/vendor/three.js'
import { west, north } from '../web/gardens/plan.mjs'
import { relief, obstacles } from '../web/gardens/ground.mjs'
import banyan from '../web/gardens/banyan.mjs'

test('the pool fig blocks the trunk and leaves the arch and stream navigable', async()=>{
  const {height}=relief(readFileSync(new URL('../web/gardens/relief.bin',import.meta.url)))
  const bytes=readFileSync(new URL('../web/models/aal.glb',import.meta.url))
  const loader=new GLTFLoader()
  loader.register(parser=>({
    name:'bark',
    async loadTexture(i){
      const {textures,images}=parser.json
      const img=images[textures[i].source]
      assert.equal(img.mimeType,'image/jpeg')
      const jpeg=await parser.getDependency('bufferView',img.bufferView)
      assert.equal(new DataView(jpeg).getUint16(0),0xffd8)
      return new DataTexture()
    }
  }))
  const data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
  const {scene}=await loader.parseAsync(data,'')
  const pool=new Group(), x=west(160), z=north(490)
  scene.position.set(x,height(x,z),z)
  scene.rotation.y=Math.PI
  scene.traverse(node=>{if(node.isMesh)node.userData.solid=true})
  pool.add(scene)
  banyan(pool,null,height)
  const blocked=obstacles(pool)
  // Collision is tested against the outer skin, not the volume inside it.
  assert.ok(blocked(x-5.4,7.1,z),'missing east buttress')
  assert.ok(blocked(x+5.1,7.1,z),'missing west buttress')
  for(const [east,y] of [[8.6,7.1],[20.5,3.2]]){
    for(let i=-220;i<=160;i++){
      const northing=z+i/10
      assert.ok(y-height(x-east,northing)>.75)
      assert.equal(blocked(x-east,y,northing,.75),false,'blocked passage at '+[east,y,i/10])
    }
  }
})
