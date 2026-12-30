import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Vector3} from '../web/vendor/three.js'
import {relief} from '../web/gardens/ground.mjs'
import {gardenPath,canWalk,walkPhase,stopFrame} from '../web/story/walk.mjs'
import {unpackWalk} from '../web/story/walk-model.mjs'

test('the guided walk follows the painted garden lane at constant speed on dry terrain',()=>{
  const {height}=relief(readFileSync(new URL('../web/gardens/relief.bin',import.meta.url)))
  const world={height,water:()=>0,blocked:()=>false}
  const path=gardenPath(),length=path.getLength()
  let last=path.getPointAt(0)
  for(let i=1;i<=800;i++){
    const p=path.getPointAt(i/800)
    assert.ok(Math.abs(p.distanceTo(last)-length/800)<.001)
    assert.ok(canWalk(world,p.x,p.z,height(last.x,last.z)))
    last=p
  }
})

test('a walking character stops before water, a ledge or an obstacle at body height',()=>{
  const world={height:()=>1,water:()=>0,blocked:(_x,y)=>y>2}
  assert.equal(canWalk(world,0,0,1),false)
  world.blocked=()=>false
  assert.equal(canWalk(world,0,0,1.5),false)
  world.water=()=>1
  assert.equal(canWalk(world,0,0,1),false)
})

test('Mullai greets once, repeats a full stride and can stop with both feet down',()=>{
  const bytes=gunzipSync(readFileSync(new URL('../web/models/mullai-walk.bin.gz',import.meta.url)))
  const {clip,pose,body,group}=unpackWalk(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
  assert.equal(clip.frames,150)
  assert.equal(clip.fps,24)
  assert.equal(clip.cycle,30)
  assert.equal(group.children.filter(m=>m.name==='Cane hoop').length,1)
  assert.equal(group.children.filter(m=>m.geometry.attributes.uv).length,3)
  assert.deepEqual(walkPhase(149.5,clip),[149,120,.5])
  assert.deepEqual(walkPhase(181,clip),[121,122,0])
  const point=new Vector3(),pos=body.geometry.attributes.position
  const stops=new Set()
  for(let frame=.5;frame<190;frame++){
    const next=stopFrame(frame,clip)
    assert.ok(next>=frame && next-frame<17)
    stops.add(next)
  }
  for(const frame of stops){
    pose(...walkPhase(frame,clip))
    const low=[1,1]
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(body.matrix)
      const side=Number(point.x>0)
      low[side]=Math.min(low[side],point.y)
    }
    assert.ok(low.every(h=>Math.abs(h)<.004))
  }
  pose(119,119,0)
  const seam=pos.array.slice()
  pose(149,149,0)
  assert.deepEqual(pos.array,seam)
})
