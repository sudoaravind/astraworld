import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from '../web/vendor/three.js'
import { width, depth, margin, scale, west, north } from '../web/gardens/plan.mjs'
import { meadow, turfPixels } from '../web/gardens/meadow.mjs'
import { brushwork, closePlanting } from '../web/gardens/brush.mjs'

test('the grass texture and the blades share one planting mask',()=>{
  const rgba=new Uint8ClampedArray(width*depth*4)
  function patch(u,v,r,g,b){
    const i=(v+margin)*width+u+margin
    rgba.set([r,g,b,255],4*i)
    return i
  }
  const grass=patch(959,576,51,106,48), path=patch(600,455,234,179,108)
  const stone=patch(1346,408,50,120,41), rice=patch(284,826,188,176,41)
  const water=patch(793,615,24,96,95), sand=patch(570,431,205,163,89)
  const mask=turfPixels(rgba)
  assert.equal(mask[grass],255)
  assert.equal(mask[rice],255)
  for(const k of [path,stone,water,sand])assert.equal(mask[k],0)
})

test('a continuous lawn crosses tile edges and streams back with identical roots',()=>{
  const mask=new Uint8Array(width*depth)
  // Two nine-metre cells on opposite sides of the origin, and one wet cell.
  for(let j=depth/2-30;j<depth/2+30;j++){
    mask.fill(255,j*width+width/2-30,j*width+width/2+30)
  }
  const height=(x,z)=>z>0?1+x*.025:0
  const nature=new Group(), bank={uniforms:{}}
  nature.userData.fallen=[[4.55,4.55,.1]]
  const update=meadow(nature,null,mask,height,bank)
  const lawn=nature.children.at(-1)
  const eye={x:0,y:1.4,z:3}
  update(eye,true)
  assert.equal(lawn.children.length,0)
  update(eye,false)
  assert.equal(lawn.children.length,2)
  assert.equal(bank.uniforms.lawn.value.image.data,mask)
  const bins=new Set(), first=[]
  let held=0, released=0
  for(const m of lawn.children){
    const g=m.geometry, {foot,offset,arc,stain,grade}=g.attributes
    assert.ok(g.isInstancedBufferGeometry && m.visible && !m.userData.solid)
    assert.ok(g.index.array.every(i=>i<offset.count))
    assert.equal(g.drawRange.count,g.index.count)
    assert.equal(foot.count,g.instanceCount)
    assert.equal(foot.count,grade.count)
    assert.equal(foot.count,arc.count)
    assert.equal(foot.count,stain.count)
    first.push(foot.array.slice())
    g.addEventListener('dispose',()=>released++)
    for(let i=0;i<foot.count;i++){
      const x=foot.getX(i), z=foot.getZ(i)
      bins.add(Math.floor(x*10)*1000+Math.floor(z*10))
      assert.ok(z>0 && Math.abs(foot.getY(i)-height(x,z)+.016)<1e-5)
      if(Math.hypot(x-4.55,z-4.55)<.06){
        assert.equal(arc.getY(i),0)
        held++
      }else if(x<0)assert.ok(arc.getY(i)>.06)
    }
  }
  assert.ok(held>0)
  assert.equal(bins.size,180*90)
  update(eye,true)
  assert.equal(lawn.visible,false)
  update({...eye,x:45},false)
  for(const {geometry:g} of lawn.children){
    assert.ok(g.drawRange.count<g.index.count)
    assert.ok(g.instanceCount>0 && g.instanceCount<g.attributes.foot.count)
  }
  update({...eye,y:130},false)
  assert.equal(released,2)
  update(eye,false)
  assert.deepEqual(lawn.children.map(m=>m.geometry.attributes.foot.array),first)
})

test('sprays and rice are prefetched before the fade and share their distance with the broad stroke',()=>{
  for(const [crop,reach] of [[null,54],['young',36]]){
    const group=new Group()
    const {brush,flush}=brushwork(group,null)
    const u=768-2/scale, v=512-2/scale
    brush(0,[u,1,v],[u+1,3,v],[2,0,.5],0x225234,0xbbaa44,.1,crop)
    const base=flush('test')
    const {position,growth}=base.geometry.attributes
    if(crop)for(let i=0;i<position.count;i++){
      assert.ok(Math.abs(position.getX(i)+growth.getX(i)-west(u))<1e-5)
      assert.ok(Math.abs(position.getZ(i)+growth.getZ(i)-north(v))<1e-5)
      assert.ok(Math.abs(position.getY(i)+growth.getY(i)-1)<1e-5)
    }
    const update=closePlanting(group,null)
    update({x:2,y:2,z:-9-reach},false)
    const spray=group.children[1]
    assert.ok(spray && !spray.visible)
    update({x:2,y:2,z:2-.47*reach},false)
    assert.ok(spray.visible)
    assert.equal(group.children[1],spray)
    assert.equal(spray.geometry.attributes.growth.getW(0),reach)
    assert.equal(growth.getW(0),reach)
  }
})

test('a cutaway keeps a second patch hidden, reuses it and frees it after the shot',()=>{
  const here={x:2,y:2,z:2},away={x:-193,y:2,z:126}
  const ground=new Group(),mask=new Uint8Array(width*depth)
  for(let row=depth/2-25;row<depth/2+25;row++)mask.fill(255,row*width+width/2-25,row*width+width/2+25)
  const grass=meadow(ground,null,mask,()=>1,{uniforms:{}})
  const garden=new Group()
  const {brush,flush}=brushwork(garden,null)
  const u=768-2/scale,v=512-2/scale
  brush(0,[u,1,v],[u+1,3,v],[2,0,.5],0x225234,0xbbaa44,.1)
  flush('broad leaves')
  const leaves=closePlanting(garden,null)
  for(const [update,pieces] of [[leaves,()=>garden.children.slice(1)],[grass,()=>ground.children.at(-1).children.slice()]]){
    const prepare=update.reserve(here)
    let n=0
    while(prepare())assert.ok(++n<256)
    const first=pieces()
    assert.ok(first.length>0&&first.every(m=>!m.visible))
    update(away,false)
    assert.ok(first.every(m=>pieces().includes(m)&&!m.visible))
    update(here,false)
    assert.ok(first.every(m=>pieces().includes(m)&&m.visible))
    update(away,false)
    assert.ok(first.every(m=>pieces().includes(m)&&!m.visible))
    let disposed=0
    for(const m of first)m.geometry.addEventListener('dispose',()=>disposed++)
    update.reserve(null)
    update(away,false)
    assert.equal(disposed,first.length)
    assert.ok(!pieces().some(m=>first.includes(m)))
  }
})
