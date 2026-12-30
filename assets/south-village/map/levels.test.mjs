import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DataTexture, GLTFLoader, Group } from '../../../web/vendor/three.js'
import { west, north } from '../../../web/gardens/plan.mjs'
import { loadVillage } from '../../../web/gardens/village.mjs'

const read=path=>readFileSync(new URL('../../../web/'+path,import.meta.url))

test('the houses keep their paint across a map toggle and release it between visits',async()=>{
  const group=new Group(), requests=[], freed={geometry:0,material:0,texture:0}
  const loader=new GLTFLoader()
  loader.register(()=>({name:'paint',async loadTexture(){return new DataTexture()}}))
  const install=await loadVillage({async loadAsync(path){
    const bytes=read(path)
    requests.push(path)
    const glb=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
    const {geometry,material}=glb.scene.children[0]
    geometry.addEventListener('dispose',()=>freed.geometry++)
    material.map.addEventListener('dispose',()=>freed.texture++)
    return glb
  }})
  const village=install(group,(_,map)=>({map,dispose(){freed.material++}}))
  const homes=group.children
  const sky=homes.map(m=>m.geometry)
  const grove={x:west(203),y:14.7,z:north(571)}
  const landing={x:west(770),y:4,z:north(763)}
  const fromFields={x:west(645),y:14,z:north(1044)}
  const skyline=()=>homes.every((m,i)=>m.geometry===sky[i])
  village.update(grove,false)
  village.update(landing,true)
  assert.ok(skyline())
  assert.equal(requests.length,5)

  await Promise.all([village.preload(landing),village.preload(landing)])
  village.update(fromFields,false)
  const shed=homes[11]
  assert.notEqual(shed.geometry,sky[11])
  assert.equal(new Set(requests).size,10)
  assert.equal(requests.length,10)
  const detail=shed.geometry
  // Moving radially away from this south-facing work bay, the wide
  // shed should stay visible for several metres beyond the inward switch.
  const bounds=sky[11].boundingBox.clone().applyMatrix4(shed.matrixWorld)
  const approach=distance=>({x:shed.position.x,y:3,z:bounds.min.z-distance})
  const show=d=>village.update(approach(d),false)
  show(87)
  assert.equal(shed.geometry,detail)
  village.update(approach(87),true)
  assert.ok(skyline())
  assert.equal(freed.geometry,0)
  show(87)
  assert.equal(shed.geometry,detail)
  show(97)
  assert.equal(shed.geometry,sky[11])
  show(87)
  assert.equal(shed.geometry,sky[11])
  show(84)
  assert.equal(shed.geometry,detail)

  village.update(grove,false)
  assert.ok(skyline())
  assert.deepEqual(freed,{geometry:5,material:5,texture:5})
  village.update(landing,true)
  assert.equal(requests.length,10)
  await village.preload(landing)
  village.update(landing,false)
  assert.equal(requests.length,15)
  assert.notEqual(shed.geometry,detail)
  assert.equal(shed.geometry.index.count,detail.index.count)
  assert.equal(shed.geometry,homes[2].geometry)
})

test('the five close meshes share one directional sheet with no material changes inside a triangle',async t=>{
  const group=new Group(), loader=new GLTFLoader()
  const requests=[]
  const previous=Object.getOwnPropertyDescriptor(globalThis,'Image')
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'Image',previous)
    else delete globalThis.Image
  })
  globalThis.Image=class {
    async decode(){
      requests.push(this.src)
      const png=readFileSync(new URL(this.src))
      assert.equal(png.readUInt32BE(16),1536)
      assert.equal(png.readUInt32BE(20),1536)
    }
  }
  loader.register(()=>({name:'paint',async loadTexture(){return new DataTexture()}}))
  const install=await loadVillage({async loadAsync(path){
    const bytes=read(path)
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  }})
  const village=install(group,(_,map)=>({
    vertexShader:'void main(){}',fragmentShader:'void main(){vec3 linearPaint=tint*paint.rgb;}',
    uniforms:{pigment:{value:map}},dispose(){}
  }))
  const sites=group.children
  const centre=sites[9].position
  assert.equal(requests.length,0)
  await village.preload(centre)
  village.update(centre,false)
  const near=sites.filter(m=>m.geometry.hasAttribute('_fibre'))
  const designs=new Set(near.map(m=>m.geometry))
  assert.equal(designs.size,5)
  const sheets=new Set(near.map(m=>m.material.uniforms.villagePaint.value))
  assert.equal(requests.length,1)
  assert.equal(sheets.size,1)
  const [sheet]=sheets
  assert.equal(sheet.generateMipmaps,true)
  const tags=new Set()
  for(const geometry of designs){
    const fibre=geometry.getAttribute('_fibre')
    assert.equal(fibre.count,geometry.getAttribute('position').count)
    assert.ok(fibre.array.every(Number.isFinite))
    for(let j=0;j<geometry.index.count;j+=3){
      const tag=fibre.getZ(geometry.index.getX(j))
      assert.equal(tag,fibre.getZ(geometry.index.getX(j+1)))
      assert.equal(tag,fibre.getZ(geometry.index.getX(j+2)))
      tags.add(tag)
    }
  }
  assert.deepEqual([...tags].sort(),[0,1,2,3,4,5,6,7])
  let disposed=0
  sheet.addEventListener('dispose',()=>disposed++)
  village.update(centre,true)
  assert.equal(disposed,0)
  village.update({x:west(200),y:10,z:north(100)},false)
  assert.equal(disposed,1)
  await village.preload(centre)
  village.update(centre,false)
  assert.equal(requests.length,2)
  assert.notEqual(sites[9].material.uniforms.villagePaint.value,sheet)
})
