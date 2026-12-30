import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderScale } from '../web/resolution.mjs'

test('full quality preserves display pixels and supersamples smaller windows', () => {
  for (const [w,h,dpr] of [[1920,1080,2],[2560,1440,2],[3840,2160,1],[390,844,3]]) {
    assert.equal(renderScale(w,h,dpr,16384),dpr)
  }
  assert.equal(renderScale(1440,900,1,16384),2)
  assert.equal(renderScale(2560,1440,1,16384),1.5)
})

test('respect GPU dimensions in either orientation and keep balanced mode available', () => {
  for (const [w,h] of [[3000,2000],[2000,3000]]) {
    assert.equal(renderScale(w,h,2,4096),4096/3000)
  }
  const scale=renderScale(1920,1080,2,16384,false)
  assert.ok(scale<2 && Math.floor(1920*scale)*Math.floor(1080*scale)<=2900000)
})
