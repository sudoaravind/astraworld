import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DataTexture, GLTFLoader, Group, Vector3 } from '../web/vendor/three.js'
import { Game } from '../web/loop.mjs'
import { court, lotusCourt, north, west } from '../web/gardens/plan.mjs'
import { buildDistricts } from '../web/gardens/build.mjs'
import { obstacles, relief } from '../web/gardens/ground.mjs'
import { cloisterStart, loadPrecinct } from '../web/gardens/precinct.mjs'

const read=path=>readFileSync(new URL('../'+path,import.meta.url))
const checks=JSON.parse(read('assets/temple-precinct/checks.json'))
const group=new Group(), loader=new GLTFLoader(), loads=[]
loader.register(()=>({name:'paint',async loadTexture(){return new DataTexture()}}))
const parse=bytes=>loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
const install=await loadPrecinct({
  async loadAsync(path){
    const name=path.split('/').pop(), bytes=read('web/'+path)
    assert.ok(bytes.equals(read('assets/temple-precinct/models/'+name)),'Run make precinct to refresh '+name)
    loads.push(name)
    return parse(bytes)
  }
})
const precinct=install(group,(defines,map)=>({defines,map,dispose(){}}))
const sites=group.children
const type=mesh=>mesh.userData.design
const site=name=>sites.find(m=>type(m)===name)
const far=sites.map(m=>m.geometry)
const point=(e,h,s)=>[lotusCourt.x-e,court+h,lotusCourt.z-s]

test('Lotus Court shares ten models across the perimeter and four marked shrine centres',async()=>{
  assert.equal(sites.length,45)
  assert.equal(loads.length,10)
  for(const [name,u,v] of [['Crown',1239,349],['Vault',1459,349],['Lotus',1239,492],['Square',1459,492],['Pool',1178,638]]){
    assert.deepEqual(site(name).position.toArray(),[west(u),court,north(v)])
  }
  precinct.update(cloisterStart,true)
  precinct.update({x:100,z:100,y:2},false)
  assert.equal(loads.length,10)
  await Promise.all(sites.map(m=>precinct.preload(m.position)))
  assert.equal(loads.length,20)
  assert.equal(new Set(loads).size,20)
  const shared=new Map()
  for(const [i,m] of sites.entries()){
    const name=type(m)
    assert.equal(far[i].index.count,checks[name].far.triangles*3)
    precinct.update(m.position,true)
    assert.equal(m.geometry,far[i])
    assert.ok(m.material.defines.TEMPLE)
    if(name==='Threshold'){
      assert.ok(precinct.blocked(...m.localToWorld(new Vector3(.704,2,0)).toArray()))
    }
    if(name!=='Wall' && shared.has(name))assert.equal(far[i],shared.get(name))
    shared.set(name,far[i])
  }
})

const field=relief(read('web/gardens/relief.bin'))
const district=new Group()
buildDistricts(district,null,field.height)
const {scene:garden}=await parse(read('web/models/court-garden.glb'))
garden.position.set(...point(0,0,0))
garden.rotation.y=Math.PI
garden.traverse(o=>{if(o.isMesh)o.userData.solid=/limbs|stems/.test(o.name)})
district.add(garden)
const fixed=obstacles(district)
const blocked=(...p)=>fixed(...p)||precinct.blocked(...p)

test('the bridge, roof run and distant door keep flight detail across map toggles',async()=>{
  const at=async(e,y,s)=>{
    const [x,h,z]=point(e,y,s)
    const eye={x,y:h,z}
    await precinct.preload(eye)
    precinct.update(eye,false)
    return eye
  }
  const full=m=>assert.equal(m.geometry.index.count,checks[type(m)].near.triangles*3,m.name)
  await at(-70.24,4.72,26.73)
  full(site('Lotus'))
  const edge=await at(-85,2.5,21.9)
  full(site('Lotus'))
  precinct.update(edge,true)
  assert.equal(site('Lotus').geometry.index.count,checks.Lotus.far.triangles*3)
  precinct.update(edge,false)
  full(site('Lotus'))
  await at(-90,2.5,21.9)
  assert.equal(site('Lotus').geometry.index.count,checks.Lotus.far.triangles*3)
  await at(-39.8,24.74,18.6)
  const row=sites.filter(m=>Math.abs(m.position.x-lotusCourt.x-47.85)<.01)
  assert.equal(row.length,6)
  row.forEach(full)
  await at(-47.47,1.71,-26.63)
  full(site('Walk'))
  precinct.update({x:100,z:100,y:2},false)
})

test('the nine clay courses meet across each flute and the stroke data stays off the skyline',async()=>{
  const original=read('assets/temple-precinct/art/Filament.png')
  assert.ok(original.equals(read('web/gardens/precinct-brush.png')))
  const models=new Map(sites.map(m=>[type(m),m]))
  for(const [name,m] of models){
    assert.ok(!far[sites.indexOf(m)].attributes._reed)
    await precinct.preload(m.position)
    precinct.update(m.position,false)
    const {position:p,_reed:grain}=m.geometry.attributes
    assert.equal(grain.count,p.count)
    assert.ok(grain.normalized)
    if(!['Quiet','Walk','Turn'].includes(name))continue
    const joins=new Map()
    for(let i=0;i<p.count;i++){
      if(Math.round(grain.getZ(i)*32767/2000)!==4)continue
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const course=grain.getX(i)*32767/4000
      const expected=name==='Turn'?(3.31-Math.max(Math.abs(x),Math.abs(z)))/2.96:
        (3.167-Math.abs(z))/3.167
      assert.ok(Math.abs(course-expected*9*.383)<.00013)
      const key=[x,y,z].map(n=>Math.round(n*1e4)).join('/')
      joins.set(key,(joins.get(key)||0)+1)
    }
    // Only the four outer eave tips of a straight section are unpaired.
    assert.equal([...joins.values()].filter(n=>n===1).length,name==='Turn'?0:4)
  }
  precinct.update({x:100,z:100,y:2},false)
})

test('the side landing, south view, four porches and real gallery joins remain clear',async()=>{
  for(let i=0;i<=300;i++){
    const t=i/300
    assert.ok(!blocked(...point(-54+15*t,1.5,25.8-.87*t)),'east bridge landing')
    assert.ok(!blocked(...point(0,1,44-13*t)),'tank approach')
    assert.ok(!blocked(...point(-15.25+t*15.85*39/78.63,.25,71.05-39*t)),'launch')
  }
  for(const [index,m] of sites.entries()){
    const name=type(m)
    await precinct.preload(m.position)
    precinct.update(m.position,false)
    assert.equal(m.geometry.index.count,checks[name].near.triangles*3)
    for(const route of checks[name].near.routes){
      const toWorld=([x,y,z])=>m.localToWorld(new Vector3(x,z,-y))
      const a=toWorld(route.start),b=toWorld(route.end),p=new Vector3()
      const steps=Math.ceil(a.distanceTo(b)/.04)
      for(let k=0;k<=steps;k++){
        p.lerpVectors(a,b,k/steps)
        assert.ok(!blocked(p.x,p.y,p.z),m.name+' '+route.route+' at '+p.toArray())
      }
    }
    if(name==='Walk'||name==='Quiet'){
      const floor=m.localToWorld(new Vector3(0,.40,0))
      assert.ok(precinct.blocked(...floor.toArray()))
      precinct.update(m.position,true)
      assert.equal(m.geometry,far[index])
      assert.ok(precinct.blocked(...floor.toArray()))
    }
  }
  await precinct.preload(cloisterStart)
  const rising=Object.assign(new Game({height:field.height,blocked}),cloisterStart)
  for(let i=0;i<270;i++)rising.frame(1/60,{thrust:1,boost:true,lift:1})
  assert.ok(rising.y<court+3.45,'climbed into the rafters')
  assert.ok(rising.z>cloisterStart.z+30,'stalled below a beam')
  const game=Object.assign(new Game({height:field.height,blocked}),cloisterStart)
  for(let i=0;i<360;i++){
    precinct.update(game,false)
    game.frame(1/60,{thrust:1,boost:true})
  }
  assert.ok(game.z>cloisterStart.z+53,'stopped in the west gallery')
  precinct.update({x:100,z:100,y:2},false)
  assert.ok(sites.every((m,i)=>m.geometry===far[i]))
  await precinct.preload(cloisterStart)
  precinct.update(cloisterStart,false)
  assert.equal(site('Walk').geometry.index.count,3*checks.Walk.near.triangles)
})
