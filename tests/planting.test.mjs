import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group } from '../web/vendor/three.js'
import { west, north, margin, spacing } from '../web/gardens/plan.mjs'
import { relief, obstacles } from '../web/gardens/ground.mjs'
import { Game, floor } from '../web/loop.mjs'
import { makeSites } from '../web/story/sites.mjs'
import { flightWorld } from '../web/story/play.mjs'
import { guidedFlight, perchBelow } from '../web/story/flight.mjs'
import { cascadeSurfaces } from '../web/gardens/cascades.mjs'
import { groves } from '../web/gardens/groves.mjs'
import { lotusRipples } from '../web/gardens/ripples.mjs'
import { lampStands } from '../web/gardens/lamps.mjs'
import { brushwork, closePlanting, rootShade } from '../web/gardens/brush.mjs'

const field=relief(readFileSync(new URL('../web/gardens/relief.bin',import.meta.url)))
const bed=new Group()
const streams=groves(bed,null,field.height)
const planted=bed.children.slice()

function checkMesh(mesh) {
  const {index,attributes}=mesh.geometry
  const n=attributes.position.count
  assert.ok(n>0,mesh.name)
  assert.equal((index?.count??n)%3,0,mesh.name)
  if(index)assert.ok(index.array.every(i=>i<n),mesh.name)
  for(const attr of Object.values(attributes)){
    assert.equal(attr.count,n,mesh.name)
    assert.ok(attr.array.every(Number.isFinite),mesh.name)
  }
  if(attributes.growth){
    assert.equal(mesh.userData.solid,false)
    assert.equal(attributes.uv.count,n)
  }
}

test('all planting and waterfall meshes have valid attributes and complete triangles',()=>{
  assert.ok(planted.some(m=>m.userData.brush))
  for(const mesh of planted)checkMesh(mesh)
})

test('floating petals pick up their parent flower colour and stay on water in all three pools',()=>{
  const crowns=bed.userData.lotusCrowns
  const ripples=lotusRipples(crowns,{seconds:{value:0}})
  const {origin,pigment,position}=ripples.geometry.attributes
  assert.equal(origin.count,crowns.length)
  assert.equal(pigment.count,crowns.length)
  const pools=new Set()
  for(const [i,[x,z,ink]] of crowns.entries()){
    assert.equal(field.height(origin.getX(i),origin.getY(i)),0)
    assert.ok(Math.hypot(x-origin.getX(i),z-origin.getY(i))<1e-4)
    assert.deepEqual(Array.from(pigment.array.slice(3*i,3*i+3)),[ink>>16,ink>>8&255,ink&255])
    pools.add(x>100?'spring':z>60?'lake':'pavilion')
  }
  assert.equal(pools.size,3)
  for(let i=0;i<position.count;i++)assert.ok(position.getY(i)>0 && position.getY(i)<.05)
  assert.equal(ripples.material.depthWrite,false)
})

test('brass lanterns sit above ground and leave low flight paths unobstructed',()=>{
  const stands=new Group()
  const lights=lampStands(stands,null,field.height,{lamplight:{value:0},seconds:{value:0}})
  const {wick}=lights.geometry.attributes
  const blocked=obstacles(stands)
  assert.ok(wick.count>0)
  assert.equal(lights.visible,false)
  const locations=new Set()
  for(let i=0;i<wick.count;i++){
    const x=wick.getX(i),y=wick.getY(i),z=wick.getZ(i),r=wick.getW(i)
    assert.ok(r>0 && y>field.height(x,z))
    assert.equal(blocked(x,y,z,r),false)
    locations.add(x+','+z)
  }
  assert.equal(locations.size,wick.count)
})

test('both cascades have clear pools, foaming drops and separate foam over the river',()=>{
  assert.equal(streams.length,2)
  for(const {mesh} of streams){
    const {position,channel,normal}=mesh.geometry.attributes
    let pool=false,fall=false,eddy=false
    for(let i=0;i<position.count;i++){
      const foam=channel.getX(i),depth=channel.getY(i)
      assert.ok(foam>=0 && foam<=1 && depth>=0 && depth<=1)
      // A foam triangle must never interpolate into an opaque water surface.
      assert.equal(depth===0,channel.getY(i-i%3)===0)
      if(depth>0 && foam===0 && normal.getY(i)>.95)pool=true
      if(depth>0 && foam>.3 && Math.abs(normal.getY(i))<.6)fall=true
      if(depth===0 && foam>0 && position.getY(i)<.001)eddy=true
    }
    assert.ok(pool && fall && eddy,mesh.name)
  }
})

test('both cascades keep Pip above the water without allowing a landing on it',()=>{
  const gardens={height:field.height,cascades:cascadeSurfaces(streams),blocked:obstacles(bed)}
  const world=flightWorld(gardens,{water:()=>0},{blocked:()=>false})
  const {water}=world
  for(const {mesh} of streams){
    const {position,channel}=mesh.geometry.attributes
    for(let i=0;i<position.count;i+=3){
      if(!channel.getY(i))continue
      const centre=axis=>(position[axis](i)+position[axis](i+1)+position[axis](i+2))/3
      const x=centre('getX'),y=centre('getY'),z=centre('getZ')
      assert.ok(water(x,z)>=y-1e-6,mesh.name+' at '+[x,y,z])
    }
  }
  const sites=makeSites(field.height)
  const g=new Game(world)
  Object.assign(g,{x:west(430),z:north(387),y:1.1})
  const fly=guidedFlight(g,sites.falls,world,'visit','falls')
  for(let i=0;i<900 && !fly(g,1/60);i++)assert.ok(g.y>=water(g.x,g.z))
  assert.equal(g.x,sites.falls.x-6)
  assert.equal(g.z,sites.falls.z-6)
  let skimmed=false
  for(let i=0;i<180;i++){
    g.frame(1/60,{thrust:1,boost:true,lift:-1})
    const h=water(g.x,g.z)
    assert.ok(g.y>=h+floor-1e-6)
    if(h>6 && g.y<h+.1){
      assert.equal(perchBelow(g,world,water),null)
      skimmed=true
    }
  }
  assert.ok(skimmed)
  assert.equal(water(0,0),0)

  // Continuing northwest from the guide must clear the head of the ravine.
  Object.assign(g,sites.falls,{heading:-Math.PI/4,speed:0,climb:0})
  for(let i=0;i<480;i++){
    g.frame(1/60,{thrust:1})
    assert.ok(g.y>=gardens.cascades.bank(g.x,g.z)+floor-1e-6)
  }
  assert.ok(g.x>west(170) && g.z>north(130),'Stopped at the upstream rock')
  const top=g.y
  for(let i=0;i<240;i++)g.frame(1/60,{lift:1})
  assert.ok(g.y>top+8)
})

test('soft shade follows low shrubs and stays off open water and high crowns',()=>{
  const patch=new Group()
  const {brush}=brushwork(patch,null)
  for(const [u,y] of [[400,1],[480,10],[560,0]]){
    brush(0,[u,y,604],[u+6,y+.7,604],[0,0,4],0x193833,0x93ab40,.23)
  }
  const texture=rootShade(patch,x=>x<west(500)?0:1)
  const {width,data}=texture.image
  const at=(u,v)=>data[Math.floor((v+margin)/spacing)*width+Math.floor((u+margin)/spacing)]
  assert.ok(at(402,604)>220)
  assert.ok(at(402,604)>at(402,610))
  assert.equal(at(482,604),0)
  assert.equal(at(562,604),0)
  assert.equal(at(402,420),0)
  texture.dispose()
})

test('close foliage stays stable, leaves the map clear and releases distant geometry',()=>{
  const update=closePlanting(bed,null)
  const eye={x:west(590),y:4.4,z:north(491)}
  const shoots=()=>bed.children.slice(planted.length)
  update(eye,true)
  assert.equal(shoots().length,0)
  update(eye,false)
  const near=shoots()
  // Cells just outside the visible radius are prefetched during flight.
  const visible=near.map(m=>m.visible)
  assert.ok(visible.some(Boolean))
  for(const mesh of near)checkMesh(mesh)
  update(eye,true)
  assert.ok(near.every(m=>!m.visible))
  update(eye,false)
  const resumed=shoots()
  assert.ok(near.every((m,i)=>m.visible===visible[i] && m===resumed[i]))
  let disposed=0
  for(const mesh of near)mesh.geometry.addEventListener('dispose',()=>disposed++)
  update({...eye,y:120},false)
  assert.equal(disposed,near.length)
  assert.equal(shoots().length,0)
  update(eye,false)
  const again=shoots()
  assert.equal(again.length,near.length)
  for(const [i,m] of near.entries()){
    for(const name of ['position','growth','color','uv']){
      assert.deepEqual(m.geometry.attributes[name].array,again[i].geometry.attributes[name].array)
    }
  }
})

test('the surrounding planting keeps both measured openings through Kadali clear',()=>{
  const blocked=obstacles(bed), x=west(566), z=north(454), y=field.height(x,z)-.15
  // Rotate the Blender export half a turn about world Y to face the landing.
  for(let step=-200;step<=200;step++){
    const s=step*.04
    assert.ok(!blocked(x-1.54-.18*s,y+5.02,z+s,.475))
    assert.ok(!blocked(x+.68+.18*s,y+4.91,z+s,.26))
  }
})
