import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from '../../../web/vendor/three.js'
import { readFileSync } from 'node:fs'
import { crossingStart } from '../../../web/gardens/crossings.mjs'
import { bridges, scale, west, north } from '../../../web/gardens/plan.mjs'
import { mappedCrossings } from '../../../tests/load-crossings.mjs'

test('the shared sheet and metric grain coordinates survive the map export',async()=>{
  const read=path=>readFileSync(new URL(path,import.meta.url))
  const png=read('../grain.png')
  assert.ok(png.equals(read('../../../web/models/garden-crossings/grain.png')))
  assert.equal(png.readUInt32BE(16),1024)
  assert.equal(png.readUInt32BE(20),1024)
  const {group,preload,update}=await mappedCrossings()
  for(const side of ['west','east','south']){
    const start=crossingStart('bridge-'+side)
    await preload(start)
    update(start,false)
    for(const {geometry:g,name} of group.getObjectByName(side+' crossing').children){
      const cut=g.attributes._cut, p=g.attributes.position, indices=g.index.array
      assert.equal(cut.count,p.count)
      assert.ok(cut.normalized && cut.itemSize===4)
      // Flat stock should preserve lengths to within the quantisation of
      // two pairs of 16-bit coordinates. Bent carvings are planar projections.
      const flat=/Threshold|Deck_boards|Rails|girders/.test(name)
      for(let k=0;k<indices.length;k++){
        const a=indices[k],b=indices[k%3===2?k-2:k+1]
        assert.equal(cut.getW(a),cut.getW(b))
        const length=Math.hypot(p.getX(a)-p.getX(b),p.getY(a)-p.getY(b),p.getZ(a)-p.getZ(b))
        const mapped=8*Math.hypot(cut.getX(a)-cut.getX(b),cut.getY(a)-cut.getY(b))
        if(length>.04)assert.ok(mapped>length*(flat?.98:.75) && mapped<length*1.02,name)
      }
    }
  }
})

test('both landing approaches retain the painted model through a map toggle',async()=>{
  const {group,preload,update}=await mappedCrossings()
  for(const [i,[a,b,c,d]] of bridges.entries()){
    const far=group.children[i],half=scale*Math.hypot(c-a,d-b)/2
    const name=far.name.split(' · ')[0]
    for(const side of [-1,1]){
      const approach=distance=>far.localToWorld(new Vector3(side*(half+distance),3,0))
      update(approach(94),false)
      assert.ok(!group.getObjectByName(name))
      await preload(approach(76))
      const detail=group.getObjectByName(name)
      assert.ok(detail && !detail.visible)
      for(const [distance,map,visible] of [[71,false,true],[76,false,true],[76,true,false],[76,false,true],[79,false,false]]){
        update(approach(distance),map)
        assert.equal(detail.visible,visible,name)
        assert.equal(far.visible,!visible,name)
      }
    }
  }
})

test('flying across the island releases the idle third atlas',async()=>{
  const {group,preload,update}=await mappedCrossings()
  // Both positions see south. The previous side remains within the usual
  // eviction margin as the next one streams in.
  for(const [u,side] of [[735,'west'],[805,'east'],[735,'west']]){
    const p={x:west(u),y:3,z:north(471)}
    await preload(p)
    update(p,false)
    assert.equal(group.children.length,5)
    for(const name of ['south',side])assert.ok(group.getObjectByName(name+' crossing').visible)
    assert.equal(group.children.filter(o=>o.visible).length,3)
  }
})
