import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {loadPortraits} from '../web/note/portrait.mjs'
import * as T from '../web/vendor/three.js'
import { makeActors, loadCast } from '../web/note/cast.mjs'
import { makeGlbLibrary } from '../web/story/cast-glb.mjs'

const origin={x:0,y:0,z:0}
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,`${a} ≠ ${b}`)
const centre=(group,name)=>group.getObjectByName(name).getWorldPosition(new T.Vector3())

function bounds(root){
  root.updateMatrixWorld(true)
  const lo=new T.Vector3().setScalar(Infinity), hi=new T.Vector3().setScalar(-Infinity)
  const v=new T.Vector3()
  root.traverseVisible(part=>{
    if(!part.isMesh || part.name==='Footfall')return
    for(let i=0;i<part.geometry.attributes.position.count;i++){
      part.getVertexPosition(i,v).applyMatrix4(part.matrixWorld)
      lo.min(v)
      hi.max(v)
    }
  })
  return {lo,hi,size:hi.clone().sub(lo)}
}

test('unbound placements reuse a named group, restore visibility and keep feet on the ground',()=>{
  const c={root:new T.Group()}
  const {actor,update,dispose}=makeActors(c)
  const a=actor('Guard1',origin)
  const b=actor('Guard2',origin)
  assert.notEqual(a,b)
  assert.equal(a.parent,c.root)
  assert.ok(bounds(a).size.y>1.5 && bounds(a).size.y<1.85)
  const p={x:12,y:3.7,z:-4}
  a.visible=false
  assert.equal(actor('Guard1',p,Math.PI/2,'walk'),a)
  assert.equal(a.visible,true)
  assert.deepEqual(a.position.toArray(),[12,3.7,-4])
  const look=a.getWorldDirection(new T.Vector3())
  near(look.x,1)
  near(look.z,0)
  const wrist=centre(a,'Wrist')
  update(.2)
  assert.ok(wrist.distanceTo(centre(a,'Wrist'))>.05)
  a.visible=false
  const hidden=centre(a,'Wrist')
  update(.2)
  assert.deepEqual(centre(a,'Wrist'),hidden)
  assert.equal(c.root.children.length,2)
  dispose()
  assert.equal(c.root.children.length,0)
})

test('a placed figure continues to act and speak with the reading clock',()=>{
  const c={root:new T.Group(),elapsed:.12}
  const {actor,update,dispose}=makeActors(c)
  const g=actor('Gardener',origin)
  const jaw=g.getObjectByName('Smile')
  const y=centre(g,'Head').y
  const idle=centre(g,'Wrist')
  for(const action of ['point','reach','wave','whistle','row','kneel']){
    actor('Gardener',origin,0,action)
    update(.11)
    assert.ok(centre(g,'Wrist').distanceTo(idle)>.15,action)
  }
  assert.ok(centre(g,'Head').y<y-.3)
  actor('Gardener',origin)
  c.line={speaker:'Gardener'}
  update(.03)
  const open=jaw.scale.y
  assert.ok(open>1)
  c.elapsed+=.12
  update(.12)
  assert.notEqual(jaw.scale.y,open)
  c.line={speaker:'Pip'}
  update(.1)
  near(jaw.scale.y,1)
  const child=actor('Child',origin)
  assert.ok(bounds(child).size.y<1.3)
  for(const name of ['Catcher','Captain','Villager','Merchant','Scout']){
    const model=actor(name,origin)
    assert.ok(model.getObjectByName(name+' headwear'))
    near(bounds(model).lo.y,0)
  }
  dispose()
})

test('the royal bird folds the same wing on landing, grips the perch and answers dialogue',()=>{
  const c={root:new T.Group(),elapsed:.32}
  const {bird,update,dispose}=makeActors(c)
  const royal=bird('Royal',origin,0,true)
  const wing=royal.getObjectByName('Left wing')
  const perched=bounds(royal)
  assert.ok(perched.size.z>.105 && perched.size.z<.14)
  assert.ok(perched.size.x<.05 && perched.lo.y<-.028 && perched.lo.y>-.035)
  assert.equal(bird('Royal',origin),royal)
  update(.08)
  const airborne=bounds(royal)
  assert.ok(airborne.size.x>perched.size.x)
  const tilt=wing.rotation.z
  update(.16)
  assert.notEqual(wing.rotation.z,tilt)
  c.line={speaker:'Royal'}
  update(.04)
  assert.ok(royal.getObjectByName('Lower bill').rotation.x>0)
  const parrot=bird('Parrot',origin,Math.PI,true,1.5)
  c.line={speaker:'Parakeet'}
  update(.12)
  assert.ok(parrot.getObjectByName('Lower bill').rotation.x>0)
  near(royal.getObjectByName('Lower bill').rotation.x,0)
  near(parrot.scale.z,1.5)
  const first=bird('Flock1',origin,0,true), other=bird('Flock5',origin)
  const a=first.getObjectByName('Right wing'), b=other.getObjectByName('Right wing')
  assert.equal(a.geometry,b.geometry)
  assert.notEqual(a.morphTargetInfluences[0],b.morphTargetInfluences[0])
  let freed=0
  a.geometry.addEventListener('dispose',()=>freed++)
  dispose()
  assert.equal(freed,1)
})

test('demo is scoped to its scene, async replacements preserve placement and receive the latest pose',async()=>{
  const demo=makeActors({root:new T.Group(),search:'?castDemo=Gardener'})
  assert.equal(demo.actor('Gardener',origin).userData.castModel,'indigoGardener')
  demo.dispose()
  let finish,latest
  const cast=makeActors({root:new T.Group(),castModels:{
    Guard:()=>new Promise(resolve=>finish=resolve),
  }})
  assert.equal(cast.actor('Gardener',origin).userData.castModel,'painted')
  await cast.ready
  const unit=cast.actor('Guard2',origin)
  const ready=cast.ready
  cast.actor('Guard2',{x:3,y:0,z:4},-.8,'reach',.25)
  cast.update(.32)
  const root=new T.Group()
  finish({root,pose:frame=>latest={...frame}})
  assert.equal((await ready).length,1)
  assert.deepEqual(await cast.ready,[])
  assert.equal(root.parent,unit)
  assert.deepEqual(unit.position.toArray(),[3,0,4])
  assert.equal(unit.rotation.y,-.8)
  assert.equal(latest.action,'reach')
  assert.equal(latest.amount,.25)
  near(latest.actionTime,.32)
  assert.deepEqual(cast.failures,[])
  cast.dispose()
})

test('failed replacements are reported and late installs are discarded on scene changes',async t=>{
  t.mock.method(console,'warn',()=>{})
  const root=new T.Group()
  let resolve, released=0
  const cast=makeActors({root,castModels:{
    Royal:()=>Promise.reject(Error('bad model')),
    Guard:function painted(){return {root:new T.Group(),pose(){throw Error('bad pose')}}},
    Parrot:()=>new Promise(done=>resolve=done),
  }})
  const bird=cast.bird('Royal',origin), guard=cast.actor('Guard1',origin)
  await cast.ready
  assert.equal(bird.userData.castModel,'painted')
  assert.equal(guard.userData.castModel,'painted')
  assert.deepEqual(cast.failures,[{name:'Guard1',message:'bad pose'},{name:'Royal',message:'bad model'}])
  cast.bird('Parrot',origin)
  cast.dispose()
  resolve({root:new T.Group(),pose(){},dispose(){released++}})
  await cast.ready
  assert.equal(released,1)
  assert.equal(root.children.length,0)
})

test('an out-of-directory GLB is rejected before loading and its painted actor can still speak',async t=>{
  t.mock.method(console,'warn',()=>{})
  const requests=t.mock.method(globalThis,'fetch',()=>assert.fail('unexpected request'))
  const c={root:new T.Group(),castModels:{Guard:{file:'../outside.glb'}}}
  const cast=makeActors(c)
  const a=cast.actor('Guard1',origin)
  const b=cast.actor('Guard2',origin)
  await cast.ready
  assert.equal(requests.mock.calls.length,0)
  assert.equal(cast.failures.length,2)
  assert.match(cast.failures[0].message,/web\/models/)
  c.line={speaker:'Guard'}
  cast.update(.19)
  assert.ok(a.getObjectByName('Smile').scale.y>1)
  near(b.getObjectByName('Smile').scale.y,1)
  c.line={speaker:'Guard2'}
  cast.update(.19)
  near(a.getObjectByName('Smile').scale.y,1)
  assert.ok(b.getObjectByName('Smile').scale.y>1)
  cast.dispose()
})

// An embedded triangle moves one metre along +Z over one second. Sampling
// the actual Three mixer also checks the local GLB loader and its axis fix.
function gestureFile(){
  const data=new Float32Array([0,0,0,1,0,0,0,1,0, 0,1, 0,0,0,0,0,1])
  const json=JSON.stringify({
    asset:{version:'2.0'}, scene:0, scenes:[{nodes:[0]}], nodes:[{name:'Hand',mesh:0}],
    meshes:[{primitives:[{attributes:{POSITION:0}}]}], buffers:[{byteLength:data.byteLength}],
    bufferViews:[[0,36],[36,8],[44,24]].map(([byteOffset,byteLength])=>({buffer:0,byteOffset,byteLength})),
    accessors:[{count:3,type:'VEC3',min:[0,0,0],max:[1,1,0]},{count:2,type:'SCALAR',min:[0],max:[1]},
      {count:2,type:'VEC3'}].map((a,bufferView)=>({...a,bufferView,componentType:5126})),
    animations:['Lift','Step'].map(name=>({
      name,samplers:[{input:1,output:2,interpolation:name==='Step'?'STEP':'LINEAR'}],
      channels:[{sampler:0,target:{node:0,path:'translation'}}],
    })),
  })
  const header=Buffer.from(json.padEnd(Math.ceil(json.length/4)*4))
  const size=28+header.length+data.byteLength
  const words=(...v)=>Buffer.from(new Uint32Array(v).buffer)
  return Buffer.concat([words(0x46546c67,2,size,header.length,0x4e4f534a),header,
    words(data.byteLength,0x004e4942),Buffer.from(data.buffer)])
}

test('GLB models face the same direction, hold, scrub and loop independently without changing flood timing',async t=>{
  const requests=t.mock.method(globalThis,'fetch',async url=>{
    assert.ok(url.pathname.endsWith('/web/models/test-gesture.glb'))
    return new Response(gestureFile())
  })
  const entry={file:'test-gesture.glb',clips:{idle:'Lift',reach:'Lift',wave:'Step',walk:'Lift'},playback:{wave:'hold'}}
  const cast=makeActors({root:new T.Group(),castModels:{Guard:entry,Guard2:{...entry,yaw:Math.PI/2,scale:2}}})
  const a=cast.actor('Guard',origin,Math.PI/2,'reach',.25)
  const b=cast.actor('Guard2',origin,0,'wave')
  await cast.ready
  assert.deepEqual(cast.failures,[])
  assert.equal(requests.mock.calls.length,1)
  cast.update(1.61)
  near(centre(a,'Hand').x,.25)
  near(centre(b,'Hand').x,2)
  cast.actor('Guard',origin,0,'reach',.87)
  cast.update(.1)
  near(centre(a,'Hand').z,.87)
  cast.actor('Guard',origin,0,'walk')
  cast.update(.24)
  near(centre(a,'Hand').z,.24)
  cast.actor('Guard',origin,0,'walk')
  cast.update(1.34)
  near(centre(a,'Hand').z,.58)
  cast.actor('Guard',origin,0,'point')
  cast.update(.3)
  near(centre(a,'Hand').z,.3)
  cast.dispose()
  const flood=await makeGlbLibrary()({name:'Tara'},{file:entry.file,clips:{reach:'Lift',offer:'Lift'}})
  flood.pose({action:'reach',amount:.55,time:3.12})
  near(centre(flood.root,'Hand').z,.12)
  flood.pose({action:'offer',amount:.55,time:3.12})
  near(centre(flood.root,'Hand').z,.55)
})

test('a named cast file can replace the Gardener without touching the production registry',async t=>{
  let config={Gardener:{file:'test-gesture.glb',clips:{reach:'Lift'}}}
  const requests=t.mock.method(globalThis,'fetch',async (url,options)=>{
    if(url.pathname.endsWith('/models/cast/lifelike.json')){
      assert.equal(options.cache,'no-store')
      return Response.json(config)
    }
    assert.ok(url.pathname.endsWith('/models/test-gesture.glb'))
    return new Response(gestureFile())
  })
  assert.equal(await loadCast(null),undefined)
  await assert.rejects(loadCast('../outside'),/cast name/)
  assert.equal(requests.mock.calls.length,0)
  const cast=makeActors({root:new T.Group(),castModels:await loadCast('lifelike')})
  const man=cast.actor('Gardener',origin,0,'reach',.8)
  await cast.ready
  assert.deepEqual(cast.failures,[])
  near(centre(man,'Hand').z,.8)
  cast.dispose()
  const normal=makeActors({root:new T.Group()})
  assert.equal(normal.actor('Gardener',origin).userData.castModel,'painted')
  normal.dispose()
  config={Gardenner:{file:'wrong.glb'}}
  await assert.rejects(loadCast('lifelike'),/Unknown cast role/)
  config={Gardener:{file:'example.fbx'}}
  await assert.rejects(loadCast('lifelike'),/local GLB/)
})

test('a spoken close-up breathes at the full stop and comes to rest on a held line',()=>{
  const c={root:new T.Group(),elapsed:.32,line:{speaker:'Royal',text:'Pip. Come here.',seconds:3}}
  const {bird,update,dispose}=makeActors(c)
  const royal=bird('Royal',origin,0,true)
  const bill=royal.getObjectByName('Lower bill')
  const head=royal.getObjectByName('Head')
  const at=t=>{ c.elapsed=t;update(1/60);return bill.rotation.x }
  assert.ok(at(.3)>0)
  near(at(.11+3.5*(2.69-.11)/15),0)
  assert.ok(at(1.35)>0)
  near(at(3),0)
  near(at(7),0)
  assert.ok(head.quaternion.toArray().every(Number.isFinite))
  dispose()
})

test('the gallery can reset while another parakeet is in flight',()=>{
  const side=group=>group.getObjectByName('Primaries · right')
  const show=()=>{
    const cast=makeActors({root:new T.Group(),id:8})
    const parrot=cast.bird('Parrot',origin,0,true)
    const flock=cast.bird('Flock1',origin,0,true)
    cast.update(1/60)
    return {cast,parrot,flock,wing:side(parrot)}
  }
  const leaving=show()
  const spread=actor=>actor.wing.material.uniforms.beat.value[0]
  const folded=leaving.wing.geometry.attributes.position.array.slice()
  assert.equal(spread(leaving),0)
  assert.notDeepEqual(leaving.wing.geometry.attributes.flight.array,folded)
  leaving.cast.bird('Parrot',origin,0,false)
  leaving.cast.bird('Flock1',origin,0,false)
  leaving.cast.update(.3)
  assert.equal(spread(leaving),1)
  const waiting=show()
  assert.equal(spread(waiting),0)
  assert.equal(leaving.wing.geometry,waiting.wing.geometry)
  assert.notEqual(leaving.wing.material.uniforms.beat.value,waiting.wing.material.uniforms.beat.value)
  const left=bird=>bird.getObjectByName('Left wing')
  const right=bird=>bird.getObjectByName('Right wing')
  assert.equal(left(waiting.flock).geometry,right(waiting.flock).geometry)
  assert.notEqual(left(leaving.flock).geometry,left(waiting.flock).geometry)
  assert.notEqual(left(leaving.flock).morphTargetInfluences[0],left(waiting.flock).morphTargetInfluences[0])
  leaving.cast.dispose()
  waiting.cast.update(.2)
  assert.equal(spread(waiting),0)
  assert.deepEqual(waiting.wing.geometry.attributes.position.array,folded)
  waiting.cast.dispose()
})

test('Mullai B and the people in the palace use the authored mesh with independent acting and wardrobe',async t=>{
  const archive=readFileSync(new URL('../web/models/note-cast.bin.gz',import.meta.url))
  t.mock.method(globalThis,'fetch',async url=>{
    assert.ok(url.pathname.endsWith('/note-cast.bin.gz'))
    return new Response(archive)
  })
  const c={id:14,root:new T.Group(),portrait:await loadPortraits(),elapsed:.26}
  const cast=makeActors(c)
  const all=['Gardener','Keeper','Child','Merchant0','Merchant1','Merchant2','Villager3','Villager4']
    .map(name=>cast.actor(name,origin))
  const [woman,keeper,child]=all
  const skin=o=>o.getObjectByName('skin')
  assert.ok(woman.getObjectByName('Mullai · B'))
  assert.ok(centre(child,'Head').y<centre(woman,'Head').y*.8)
  assert.ok(centre(keeper,'Head').y>centre(woman,'Head').y)
  for(const person of all.slice(1)){
    assert.equal(skin(person).geometry.attributes.position,skin(woman).geometry.attributes.position)
    assert.notEqual(skin(person).geometry.attributes.stride,skin(woman).geometry.attributes.stride)
    assert.notEqual(skin(person).material.uniforms.bones.value,skin(woman).material.uniforms.bones.value)
  }
  const profiles=all.map(a=>JSON.stringify(skin(a).material.uniforms.profile.value))
  assert.equal(new Set(profiles).size,all.length)
  c.line={speaker:'Mullai',text:'I set the wire.',seconds:2.12}
  const perch=new T.Vector3(-.246,1.11,.368)
  cast.actor('Gardener',origin,0,'idle',1,{hands:[{mark:perch,weight:1,support:1}]})
  cast.update(1/60)
  assert.ok(centre(woman,'Right palm').distanceTo(perch)<.001)
  assert.ok(skin(woman).material.uniforms.expression.value[2]>0)
  assert.equal(skin(keeper).material.uniforms.expression.value[2],0)
  c.line=null
  cast.actor('Gardener',{x:0,y:0,z:.13},0,'walk',1,{basket:true})
  cast.update(.1)
  assert.ok(woman.getObjectByName('basket').visible)
  assert.ok(woman.getObjectByName('sari').geometry.attributes.stride.array.some(x=>x!==0))
  const next=makeActors({...c,id:17,root:new T.Group()})
  const offer=next.actor('Keeper',origin)
  const wrap=o=>o.getObjectByName('Keeper headwear')
  assert.equal(wrap(offer).geometry,wrap(keeper).geometry)
  assert.notEqual(wrap(offer).material.uniforms.bones,wrap(keeper).material.uniforms.bones)
  cast.dispose()
  next.update(.1)
  assert.ok(centre(offer,'Head').y>1.4)
  next.dispose()
  assert.equal(c.root.children.length,0)

  globalThis.fetch.mock.mockImplementation(async()=>new Response(gunzipSync(archive),{headers:{'Content-Encoding':'gzip'}}))
  const actor=(await loadPortraits())({model:'Gardener',index:0},c)
  assert.equal(skin(actor.root).geometry.attributes.position.count,skin(woman).geometry.attributes.position.count)
  actor.dispose()
})
