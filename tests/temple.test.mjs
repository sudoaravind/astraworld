import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DataTexture, GLTFLoader } from '../web/vendor/three.js'
import { court, lotusCourt } from '../web/gardens/plan.mjs'
import { lotusLevels } from '../web/gardens/temple.mjs'
import { Game } from '../web/loop.mjs'
import { guidedFlight, rest } from '../web/story/flight.mjs'
import { makeSites } from '../web/story/sites.mjs'

async function temple(suffix,source) {
  const bytes = readFileSync(new URL('../web/models/lotus-court'+suffix+'.glb',import.meta.url))
  const original = readFileSync(new URL('../assets/chola-temple/pigment/temple-paint'+source+'.glb',import.meta.url))
  assert.ok(bytes.equals(original), 'Run make temple to update the in-game export')
  const loader = new GLTFLoader()
  // Load the actual meshes in Node without requiring a browser JPEG decoder.
  loader.register(() => ({name:'paint',async loadTexture(){ return new DataTexture() }}))
  const {scene} = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  scene.traverse(n => { if (n.isMesh) n.userData.solid = true })
  scene.rotation.y = Math.PI
  scene.position.set(lotusCourt.x,court,lotusCourt.z)
  return scene
}

test('the main map streams the painted export once and keeps its aisles open in both views',async () => {
  const skyline = await temple('','-far')
  let requests = 0, detail
  const levels = lotusLevels(skyline,async () => {
    requests++
    detail = await temple('-close','')
    return detail
  })
  const approach = (distance,aerial=false) => levels.update({x:lotusCourt.x,z:lotusCourt.z-distance},aerial)
  approach(300)
  approach(30,true)
  assert.equal(requests,0)
  approach(200)
  approach(185)
  await levels.preload()
  const world={height:()=>court,blocked:levels.blocked}
  const sites=makeSites(world.height)
  for(const [from,to] of [['lake','temple'],['temple','lake']]){
    const pip={...sites[from],heading:0}
    rest(pip,pip)
    const glide=guidedFlight(pip,sites[to],world,'visit',to)
    let arrived=false
    for(let i=0;i<1500&&!arrived;i++){
      arrived=glide(pip,1/60)
      assert.ok(!levels.blocked(pip.x,pip.y,pip.z,.27),'guide crossed the tower')
    }
    assert.ok(arrived)
  }
  assert.equal(requests,1)
  assert.ok(skyline.visible && !detail.visible)
  approach(140)
  approach(160)
  assert.ok(!skyline.visible && detail.visible)
  function checkPassages() {
    // The temple faces south. Transform measured glTF coordinates to the map.
    const point = (x,y,z) => [lotusCourt.x-x,court+y,lotusCourt.z-z]
    assert.ok(levels.blocked(...point(0,2.53,0)))
    assert.ok(levels.blocked(...point(1.55,4.04,2.374)))
    const game = new Game({height:()=>court,blocked:levels.blocked})
    const [x,y,z] = point(0,3.04,24.884)
    Object.assign(game,{x,y,z})
    for(let i=0;i<205;i++) game.frame(1/60,{thrust:1,boost:true})
    assert.ok(game.z > lotusCourt.z+5, 'Flight stopped in the central aisle')
    for(let i=-163;i<=163;i++){
      assert.ok(!levels.blocked(...point(i/10,3.04,4.124)), 'Cross aisle blocked at '+i/10)
    }
  }
  approach(15)
  checkPassages()
  approach(15,true)
  assert.ok(skyline.visible && !detail.visible)
  checkPassages()
  approach(15)
  assert.ok(!skyline.visible && detail.visible)
  approach(180)
  assert.ok(skyline.visible && !detail.visible)
  // The same geometry and paint are legible from across the island at 4K.
  levels.update({x:lotusCourt.x,z:lotusCourt.z-230},false,true)
  assert.ok(detail.visible && !skyline.visible)
  const westBank={x:lotusCourt.x+350,z:lotusCourt.z}
  levels.update(westBank,true,true)
  assert.ok(detail.visible && !skyline.visible)
  checkPassages()
  levels.update(westBank,false,true)
  assert.ok(!detail.visible && skyline.visible)
  assert.equal(requests,1)
})
