import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DataTexture, GLTFLoader, Group, Vector3 } from '../web/vendor/three.js'
import { Game } from '../web/loop.mjs'
import { market, west, north } from '../web/gardens/plan.mjs'
import { relief, obstacles } from '../web/gardens/ground.mjs'
import { buildDistricts } from '../web/gardens/build.mjs'
import { groves } from '../web/gardens/groves.mjs'
import { mappedCrossings } from './load-crossings.mjs'
import { loadVillage } from '../web/gardens/village.mjs'
import { loadMarket } from '../web/gardens/market.mjs'

const read = path => readFileSync(new URL('../'+path,import.meta.url))
const plots = JSON.parse(read('assets/south-village/anchors.json'))
const checks = JSON.parse(read('assets/south-village/review/checks.json'))
const houses = new Group(), requests = []
const loader = new GLTFLoader()
loader.register(()=>({name:'paint', async loadTexture(){return new DataTexture()}}))
const install = await loadVillage({
  async loadAsync(path){
    const name = path.split('/').pop()
    const bytes = read('web/'+path)
    assert.ok(bytes.equals(read('assets/south-village/models/'+name)), 'Run make village to refresh '+name)
    requests.push(name)
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  }
})
const village = install(houses,(_,map)=>({map}))
const sites = houses.children
const skyline = sites.map(m=>m.geometry)
await Promise.all(sites.map(m=>village.preload(m.position)))

test('the south village shares five painted designs and switches detail in the map',()=>{
  assert.equal(sites.length,22)
  assert.equal(sites.length,plots.length)
  assert.equal(requests.length,10)
  assert.equal(new Set(requests).size,10)
  const detail = new Map()
  for (const [i,mesh] of sites.entries()){
    const {house,x,z,plan_scale,yaw} = plots[i]
    assert.ok(mesh.position.distanceTo(new Vector3(x,market,z))<1e-5)
    assert.ok(Math.abs(mesh.rotation.y-yaw)<1e-6)
    assert.deepEqual(mesh.scale.toArray(),[plan_scale,1,plan_scale])
    assert.equal(skyline[i].index.count,3*checks[house].skyline.triangles)
    village.update(mesh.position,false)
    assert.equal(mesh.geometry.index.count,3*checks[house].triangles)
    if(detail.has(house))assert.equal(mesh.geometry,detail.get(house))
    detail.set(house,mesh.geometry)
    village.update(mesh.position,true)
    assert.equal(mesh.geometry,skyline[i])
    assert.ok(village.blocked(...mesh.localToWorld(new Vector3(0,.43,0)).toArray()))
  }
  assert.equal(detail.size,5)
})

test('the denser rows leave room between eaves and respect the painted lane edges',()=>{
  const roofs=plots.map(({house,plan_scale,a,x,z,spine_m,minor_m})=>{
    // The survey measures to the centre of each 4.8 m wide lane.
    assert.ok(Math.min(spine_m,minor_m)>2.4)
    const [w,d]=checks[house].envelope.map(n=>n*plan_scale/2)
    const c=Math.cos(a), s=Math.sin(a)
    // Project each roof rectangle onto both ridge and cross-ridge axes.
    const radius=(u,v)=>w*Math.abs(u*c+v*s)+d*Math.abs(v*c-u*s)
    return {x,z,radius,axes:[[c,s],[-s,c]]}
  })
  for(const [i,p] of roofs.entries()){
    for(const q of roofs.slice(0,i)){
      const space=([u,v])=>Math.abs((p.x-q.x)*u+(p.z-q.z)*v)-p.radius(u,v)-q.radius(u,v)
      assert.ok([...p.axes,...q.axes].some(axis=>space(axis)>.8),'Crowded eaves at '+sites[i].name)
    }
  }
})

const field = relief(read('web/gardens/relief.bin'))
const district = new Group()
buildDistricts(district,null)
groves(district,null,field.height)
const solid = obstacles(district)
// Include the bridge deck and shops, which load separately from the terrain.
const neighbours = {
  loadAsync(path){
    const bytes=read('web/'+path)
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  }
}
const pigment=(_,map)=>({map})
const wharf=(await loadMarket(neighbours))(new Group(),pigment)
await wharf.preload()
const crossings = await mappedCrossings()
await crossings.preload({x:west(770),y:2,z:north(763)})
const blocked = (x,y,z)=>crossings.blocked(x,y,z)||solid(x,y,z)||village.blocked(x,y,z)||wharf.blocked(x,y,z)

test('painted verandas, open courts and work bays are flyable in their actual surroundings',()=>{
  for(const [i,mesh] of sites.entries()){
    const point = ([x,y,z])=>mesh.localToWorld(new Vector3(x,z,-y))
    for(const route of checks[plots[i].house].clearanceBlender){
      const a=point(route.start), b=point(route.end)
      const p=new Vector3(), steps=Math.ceil(a.distanceTo(b)/.04)
      for(let k=0;k<=steps;k++){
        p.lerpVectors(a,b,k/steps)
        assert.ok(!blocked(p.x,p.y,p.z),mesh.name+' blocked at '+p.toArray())
      }
      if(a.y!==b.y)continue
      const game=new Game({height:field.height,blocked})
      Object.assign(game,{x:a.x,y:a.y,z:a.z,heading:Math.atan2(a.x-b.x,b.z-a.z)})
      for(let n=0;n<150 && b.distanceTo(game)>.16;n++)game.frame(1/60,{thrust:1,boost:true})
      assert.ok(b.distanceTo(game)<=.16,mesh.name+' flight stopped early')
    }
  }
})

test('the low route from the south bridge to the paddies stays clear',()=>{
  // Same two lane curves as the ground painting in sculpt.mjs.
  const p=(u,v)=>new Vector3(west(u),2.4,north(v))
  const a=p(775,745), b=p(778,808), c=p(856,806), d=p(759,882), e=p(707,919), f=p(621,936)
  for(let i=0;i<=1200;i++){
    const t=i/1200
    const ab=a.clone().lerp(b,t), bc=b.clone().lerp(c,t), cd=c.clone().lerp(d,t)
    const approach=ab.lerp(bc,t).lerp(bc.lerp(cd,t),t)
    // The first 5.4 m of paint are beneath the sloping timber deck.
    approach.y+=Math.max(0,2.1-(a.z-approach.z)*.29)
    const exit=d.clone().lerp(e,t).lerp(e.clone().lerp(f,t),t)
    for(const {x,y,z} of [approach,exit]){
      assert.ok(!blocked(x,y,z),'Lane blocked at '+[x,y,z])
    }
  }
})
