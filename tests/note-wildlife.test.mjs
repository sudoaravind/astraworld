import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Group,Scene,Vector3} from '../web/vendor/three.js'
import {loadBird} from './load-bird.mjs'
import {rigBird} from '../web/bird.js'
import {makeFledgling} from '../web/note/fledgling.mjs'
import {unpackFrog,treeFrog} from '../web/wildlife/tree-frog.mjs'
import {onWater,paint} from '../web/wildlife/wash.mjs'

test('Pip grows into the same plumage without changing the player’s armature',async()=>{
  const gltf=await loadBird(new URL('../web/models/sunbird.glb',import.meta.url))
  const rig=rigBird(new Scene(),gltf)
  const adult=rig.player
  const shoulder=adult.getObjectByName('Humerus_L')
  const rest=shoulder.quaternion.clone()
  const b=makeFledgling(new Group(),rig)
  const young=b.down
  const part=name=>young.getObjectByName(name)
  assert.ok(part('Rectrix_05').parent.scale.z<adult.getObjectByName('Rectrix_05').parent.scale.z)
  const crown=part('Pip · crown down')
  assert.equal(crown.material,adult.getObjectByName(crown.parent.name)?.children.find(n=>n.material?.name==='Crown')?.material)
  assert.ok(crown.skeleton.bones.includes(part('Skull')))
  assert.ok(!crown.skeleton.bones.includes(adult.getObjectByName('Skull')))
  const rain={time:1,found:true,peep:0,awake:1,blink:0,sip:0,strain:0,lift:0,chirp:0,raise:0,up:0}
  b.pose(rain)
  const tucked=part('Humerus_L').quaternion.clone()
  const before=b.tip(new Vector3())
  b.pose({...rain,raise:1,peep:1})
  assert.ok(tucked.angleTo(part('Humerus_L').quaternion)>.35)
  assert.ok(before.distanceTo(b.tip(new Vector3()))>.001)
  assert.ok(shoulder.quaternion.equals(rest))
  b.dispose()
  assert.equal(young.children.length,0)
  assert.equal(adult.getObjectByName('Humerus_L'),shoulder)
})

test('the frog has one connected, closed skin and carries the eyes below the waterline',()=>{
  const raw=gunzipSync(readFileSync(new URL('../web/models/tree-frog.bin.gz',import.meta.url)))
  const skin=unpackFrog(Uint8Array.from(raw).buffer)
  const n=skin.attributes.position.count, tri=skin.index.array
  const parent=Uint32Array.from({length:n},(_,i)=>i),edges=new Map()
  function find(i){
    while(i!==parent[i])i=parent[i]=parent[parent[i]]
    return i
  }
  for(let i=0;i<tri.length;i++){
    const a=tri[i],b=tri[i%3===2?i-2:i+1]
    const edge=Math.min(a,b)*n+Math.max(a,b)
    edges.set(edge,(edges.get(edge)??0)+1)
    parent[find(a)]=find(b)
  }
  assert.ok(parent.every((_,i)=>find(i)===find(0)))
  for(const count of edges.values())assert.equal(count,2)
  const {body,perform}=treeFrog(new Group(),2)
  onWater(body)
  body.traverse(o=>{if(o.isMesh)assert.equal(o.material.defines.WATERLINE,1)})
  assert.equal(paint.defines.WATERLINE,undefined)
  const ankle=body.getObjectByName('Lake · tree frog').material.uniforms.ankle.value
  const rest=ankle.clone()
  perform(2,0,0,1)
  assert.ok(!rest.equals(ankle))
})
