import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {graphicsProfile,recommendGraphics} from '../web/graphics.mjs'
import {renderScale} from '../web/resolution.mjs'

test('Auto protects phones in either orientation, low-end hardware and data savers',()=>{
  const desktop={cores:12,memory:8,pixels:2560*1440}
  assert.equal(recommendGraphics(desktop),'high')
  for(const hint of [{mobile:true},{coarse:true},{touch:true,shortSide:390},
    {memory:4},{cores:2},{saveData:true}]){
    assert.equal(recommendGraphics({...desktop,...hint}),'low')
  }
  assert.equal(recommendGraphics({touch:true,shortSide:390}),'low')
  assert.equal(recommendGraphics({...desktop,touch:true,shortSide:1080}),'high')
  assert.equal(recommendGraphics({...desktop,pixels:5120*2880}),'balanced')
  assert.equal(recommendGraphics({}),'balanced')
})

test('a valid link overrides the saved level, Auto follows the device, and paint=off still works',()=>{
  const profile=(query,saved)=>graphicsProfile(new URLSearchParams(query),saved,'low')
  assert.equal(profile('','high').level,'high')
  assert.equal(profile('quality=auto','high').level,'low')
  assert.equal(profile('quality=balanced','low').painted,true)
  assert.equal(profile('quality=high&paint=off','low').painted,false)
  assert.equal(profile('quality=low','balanced').painted,false)
  assert.equal(profile('quality=constructor','balanced').level,'balanced')
  assert.equal(profile('quality=invalid','broken').choice,'auto')
  assert.equal(profile('').painted,false)
})

test('Low stays within one sample per CSS pixel, 720p area and device limits',()=>{
  for(const [w,h] of [[390,844],[844,390],[1366,1024],[3840,2160]]){
    const scale=renderScale(w,h,3,8192,'low')
    assert.ok(scale<=1 && Math.floor(w*scale)*Math.floor(h*scale)<=1280*720)
    assert.ok(scale<renderScale(w,h,3,8192,'balanced'))
  }
  assert.equal(renderScale(390,844,3,8192,'low'),1)
  assert.equal(renderScale(390,844,3,512,'low'),512/844)
})

function unpack(file){
  const end=20+file.readUInt32LE(12)
  const json=JSON.parse(file.toString('utf8',20,end))
  const data=file.subarray(end+8)
  assert.equal(file.readUInt32LE(8),file.length)
  assert.equal(data.length,json.buffers[0].byteLength)
  return {json,view:i=>{
    const {byteOffset=0,byteLength}=json.bufferViews[i]
    return data.subarray(byteOffset,byteOffset+byteLength)
  }}
}

test('Low preserves the bird rig and skyline geometry while reducing transfer size',()=>{
  const read=path=>readFileSync(new URL('../web/'+path,import.meta.url))
  for(const name of ['sunbird','kadali','court-garden','aal','royal-palace','lotus-court',
    'river-market','queens-pavilion','garden-crossings/west-far']){
    const path='models/'+name+'.glb'
    const original=read(path),packed=read('low/'+path+'.gz')
    assert.ok(packed.length<original.length,name)
    const source=unpack(original),low=unpack(gunzipSync(packed))
    for(const key of ['nodes','meshes','skins','animations','accessors','images']){
      assert.deepEqual(low.json[key],source.json[key],name)
    }
    const images=new Set(source.json.images.map(image=>image.bufferView))
    for(const i of source.json.bufferViews.keys()){
      if(!images.has(i))assert.ok(low.view(i).equals(source.view(i)),name+' buffer '+i)
    }
  }
})
