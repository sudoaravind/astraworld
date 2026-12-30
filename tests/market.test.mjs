import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DataTexture, GLTFLoader, Group, Vector3 } from '../web/vendor/three.js'
import { Game, floor } from '../web/loop.mjs'
import { west, north } from '../web/gardens/plan.mjs'
import { relief, obstacles } from '../web/gardens/ground.mjs'
import { buildDistricts } from '../web/gardens/build.mjs'
import { groves } from '../web/gardens/groves.mjs'
import { loadMarket, quay } from '../web/gardens/market.mjs'
import { loadVillage } from '../web/gardens/village.mjs'
import { mappedCrossings } from './load-crossings.mjs'

const read=path=>readFileSync(new URL('../'+path,import.meta.url))
const models=new GLTFLoader()
models.register(()=>({name:'paint',async loadTexture(){return new DataTexture()}}))
const requests=[]
const loader={
  loadAsync(path) {
    const bytes=read('web/'+path)
    if (path.includes('/river-market')) {
      requests.push(path)
      const name=path.endsWith('-close.glb') ? 'Egret' : 'Egret-skyline'
      assert.ok(bytes.equals(read('assets/river-market/exports/'+name+'.glb')),'Run make market to refresh '+name)
    }
    return models.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  }
}
const pigment=(defines,map)=>({defines,map,dispose(){}})
const field=relief(read('web/gardens/relief.bin'))
const mapped=([x,y,z])=>new Vector3(quay.x-x,y,quay.z-z)

test('the two painted market exports share anchors, stream once and switch at each shop',async()=>{
  const set=new Group()
  const market=(await loadMarket(loader))(set,pigment)
  const pos=mapped([-24,2.76,16.8])
  market.update(pos,true)
  market.update(new Vector3(west(203),14.7,north(571)),false)
  assert.deepEqual(requests,['./models/river-market.glb'])
  const deck=mapped([-24,1.33,0])
  assert.ok(market.blocked(...deck.toArray()))
  market.update(pos,false)
  await Promise.all([market.preload(),market.preload()])
  assert.deepEqual(requests,['./models/river-market.glb','./models/river-market-close.glb'])
  assert.equal(set.children.length,2)
  const [far,close]=set.children
  const survey=Object.values(JSON.parse(read('assets/river-market/exports/Egret.json')))
  for(const level of [far,close]){
    assert.equal(level.children.length,14)
    assert.equal(new Set(level.children.map(m=>m.material)).size,1)
    for(const [i,mesh] of level.children.entries()){
      const [u,v,,h]=survey[i].anchor
      assert.ok(mesh.getWorldPosition(new Vector3()).distanceTo(new Vector3(west(u),h,north(v)))<1e-4)
      assert.equal(mesh.material.defines.PAINTED,1)
      assert.ok(mesh.geometry.attributes.color.normalized)
      assert.ok(mesh.geometry.attributes.uv)
      if(level===close) assert.equal(mesh.geometry.index.count,3*survey[i].triangles)
    }
  }
  for (const [i,mesh] of close.children.entries()) {
    market.update(mesh.getWorldPosition(new Vector3()),false)
    assert.ok(mesh.visible && !far.children[i].visible)
  }
  market.update(pos,false)
  assert.ok(close.children[1].visible && close.children[13].visible)
  assert.ok(!close.children[6].visible && far.children[6].visible)
  market.update(pos,true)
  assert.ok(close.children.every(m=>!m.visible) && far.children.every(m=>m.visible))
  // The centre cargo jar is absent at skyline detail but stays solid on the map.
  assert.ok(market.blocked(...mapped([-22.4,1.76,-.61]).toArray()))
  market.update(pos,false)
  assert.equal(requests.length,2)
  let released=0
  close.children[0].material.map.addEventListener('dispose',()=>released++)
  market.update(new Vector3(west(203),14.7,north(571)),false)
  assert.equal(released,1)
  assert.equal(set.children.length,1)
  assert.ok(market.blocked(...deck.toArray()))
  market.update(pos,false)
  await market.preload()
  market.update(pos,false)
  assert.equal(set.children.length,2)
  assert.ok(set.children[1].children[1].visible)
  assert.equal(requests.length,3)
})

test('the wharf meets a dry apron with open water beyond the step and jetty edges',()=>{
  const height=(u,v)=>field.height(west(u),north(v))
  for (let u=824;u<=1060;u+=2) {
    assert.ok(Math.abs(height(u,931)-1.2)<.03)
    assert.equal(height(u,945),0)
  }
  for (const [u,v] of [[903,977],[973,964],[1049,961.5],[937.5,960]]) assert.equal(height(u,v),0)
})

test('bridge, hall, cloth passages, quay and stair remain flyable with the adjoining village',async()=>{
  const group=new Group()
  buildDistricts(group,null)
  groves(group,null,field.height)
  const district=obstacles(group)
  const village=(await loadVillage(loader))(new Group(),pigment)
  const bridges=await mappedCrossings()
  const market=(await loadMarket(loader))(new Group(),pigment)
  const routes=JSON.parse(read('assets/river-market/exports/Egret-checks.json')).routes
  const start=mapped(Object.values(routes)[0].points[0])
  await Promise.all([bridges.preload(start),village.preload(start),village.preload(mapped([-29,3,-35])),market.preload()])
  const blocked=(...p)=>market.blocked(...p)||village.blocked(...p)||bridges.blocked(...p)||district(...p)
  for(const [label,{points}] of Object.entries(routes)){
    for(let j=1;j<points.length;j++){
      const a=mapped(points[j-1]), b=mapped(points[j])
      const steps=Math.ceil(a.distanceTo(b)/.04), p=new Vector3()
      for(let i=0;i<=steps;i++){
        p.lerpVectors(a,b,i/steps)
        assert.ok(p.y>=floor+field.height(p.x,p.z),'Terrain intrudes on '+label)
        assert.ok(!blocked(p.x,p.y,p.z,.15),label+' blocked at '+p.toArray())
      }
    }
  }
  // Fly from the water through the red/cream gap and out the back of the hall.
  const game=new Game({height:field.height,blocked})
  Object.assign(game,{x:west(858),z:north(994),y:2.76})
  for(let i=0;i<330;i++) game.frame(1/60,{thrust:1,boost:true})
  assert.ok(game.z>north(838),'Market flight stopped early at '+game.z)
})
