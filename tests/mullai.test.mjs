import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Scene,PerspectiveCamera} from '../web/vendor/three.js'
import {makeHuman} from '../web/story/human.mjs'
import {makePeople} from '../web/story/people.mjs'
import {makeSites} from '../web/story/sites.mjs'
import {makeBoat} from '../web/story/boat.mjs'

test('Mullai carries the flowers in the garden and frees both hands at the wheel',()=>{
  const gardens={height:()=>1}
  const sites=makeSites(gardens.height)
  const ctx={gardens,sites,scene:new Scene(),camera:new PerspectiveCamera()}
  const people=makePeople(ctx)
  const boat=makeBoat(ctx)
  const root=people.actors.Mullai
  const basket=root.getObjectByName('Flower basket')
  const grip=root.getObjectByName('Grip')
  for(const [step,game,carrying] of [[2,sites.mullai,true],[22,sites.gate,false],[25,sites.sapling,true]]){
    for(const time of [1,1.66,3]){
      people.update({step,game,time,age:5,dt:.04,water:()=>0,callAge:999,boat})
      assert.ok(root.visible)
      assert.equal(basket.visible,carrying)
      assert.equal(grip.visible,carrying)
      if(carrying){
        const fingers=grip.localToWorld(new Vector3(0,-35,-4))
        assert.ok(fingers.distanceTo(basket.getWorldPosition(new Vector3()))<.001)
      }
    }
  }
})

test('the face and pleats return to their resting pose after the call and garden work',()=>{
  const {root,pose}=makeHuman('Mullai')
  const face=root.getObjectByName('Smile and eyelids').geometry.attributes.position.array
  const sari=root.getObjectByName('Pleated sari and lifted hem').geometry.attributes.position.array
  const rest=face.slice(),hem=sari.slice()
  pose(1.66,'look')
  assert.notDeepEqual(face,rest)
  pose(2,'whistle')
  assert.notDeepEqual(face,rest)
  pose(2,'walk')
  assert.notDeepEqual(sari,hem)
  pose(3,'kneel')
  assert.ok(sari.every(Number.isFinite))
  pose(4,'idle')
  assert.deepEqual(face,rest)
  assert.deepEqual(sari,hem)
})

test('a blink during the whistle keeps the eyelids and lips on the face',()=>{
  const {root,pose}=makeHuman('Mullai')
  const face=root.getObjectByName('Smile and eyelids').geometry.attributes.position
  const rest=face.clone()
  const before=new Vector3(),after=new Vector3()
  for(const time of [1.6,1.66,1.72]){
    pose(time,'whistle',1,undefined,true)
    let lid=0,lip=0
    for(let i=0;i<face.count;i++){
      before.fromBufferAttribute(rest,i)
      after.fromBufferAttribute(face,i)
      const distance=after.distanceTo(before)
      // The figure is modelled in pixels of the 512 × 1024 painting.
      assert.ok(distance<3)
      if(before.y>15)lid=Math.max(lid,distance)
      if(Math.abs(before.y)<5)lip=Math.max(lip,distance)
    }
    assert.ok(lid>0 && lip>0)
  }
})
