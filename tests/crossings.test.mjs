import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from '../web/vendor/three.js'
import { Game } from '../web/loop.mjs'
import { relief } from '../web/gardens/ground.mjs'
import { bridges, west, north, scale } from '../web/gardens/plan.mjs'
import { crossingStart } from '../web/gardens/crossings.mjs'
import { mappedCrossings } from './load-crossings.mjs'

const {height}=relief(readFileSync(new URL('../web/gardens/relief.bin',import.meta.url)))

test('each painted crossing meets its two banks, keeps the rail solid and clears three flight lanes',async()=>{
  const {group,loads,update,preload,blocked}=await mappedCrossings()
  assert.equal(group.children.length,3)
  assert.equal(crossingStart(null),undefined)
  for(const [i,[a,b,c,d,rise]] of bridges.entries()){
    const start=crossingStart(['bridge','bridge-east','bridge-south'][i])
    const far=group.children[i]
    const L=scale*Math.hypot(c-a,d-b)
    const A=height(west(a),north(b))+.1,B=height(west(c),north(d))+.1
    const crown=(A+B)/2+rise
    const point=(x,y,z)=>far.localToWorld(new Vector3(x,y,z))
    assert.ok(point(-L/2,0,0).distanceTo(new Vector3(west(a),0,north(b)))<1e-5)
    assert.ok(point(L/2,0,0).distanceTo(new Vector3(west(c),0,north(d)))<1e-5)
    update(start,true)
    assert.equal(loads.length,3+i)
    update(start,false)
    await Promise.all([preload(start),preload(start)])
    update(start,false)
    assert.equal(loads.length,4+i)
    const near=group.children.at(-1)
    assert.equal(near.children.length,14)
    assert.equal(near.visible,true)
    assert.equal(far.visible,false)
    assert.ok(near.matrixWorld.equals(far.matrixWorld))
    for(const mesh of near.children){
      assert.equal(mesh.material.defines.PAINTED,1)
      assert.ok(mesh.geometry.attributes.color && mesh.geometry.attributes.uv)
    }
    assert.ok(blocked(...point(-L/2,A,0).toArray()))
    assert.ok(blocked(...point(L/2,B,0).toArray()))
    // The inset frame is absent from the skyline. Its collision must survive M.
    for(const map of [true,false]){
      update(start,map)
      assert.equal(far.visible,map)
      assert.ok(blocked(...point(0,crown+.77,2.27).toArray(),.07))
    }
    for(const offset of [-.2,0,.2]){
      for(let k=-160;k<=160;k++){
        const p=point(L*offset,.34,k/20)
        assert.ok(height(p.x,p.z)<.24 && !blocked(...p.toArray()),'Blocked bay at '+p.toArray())
      }
    }
    for(let k=0;k<=300;k++){
      const t=k/300
      const p=point((t-.5)*L,A+(B-A)*t+4*rise*t*(1-t)+.525,0)
      assert.ok(!blocked(...p.toArray()),'Blocked deck at '+p.toArray())
    }
    const game=Object.assign(new Game({height,blocked}),start)
    for(let k=0;k<290;k++)game.frame(1/60,{thrust:1,boost:true})
    const beyond=(game.z-far.position.z)*Math.cos(game.heading)-(game.x-far.position.x)*Math.sin(game.heading)
    assert.ok(beyond>6)
    assert.equal(game.y,start.y)
  }
  assert.equal(new Set(loads).size,6)
  update({x:0,y:40,z:120},false)
  assert.equal(group.children.length,3)
  assert.ok(group.children.every(m=>m.visible))
  const back=crossingStart('bridge')
  await preload(back)
  update(back,false)
  assert.equal(group.children.length,4)
  assert.equal(group.children.at(-1).visible,true)
})
