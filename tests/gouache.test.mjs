import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Group, Vector3, PerspectiveCamera, RepeatWrapping } from '../web/vendor/three.js'
import { Game } from '../web/loop.mjs'
import { rigBird } from '../web/bird.js'
import { brushSheet } from '../web/brushwork.mjs'
import { makeGouache } from '../web/gouache.mjs'
import { wingTrails } from '../web/wing-trails.mjs'
import { loadBird } from './load-bird.mjs'

test('brush marks repeat across the garden and keep the same grain after reloading', () => {
  const sheet = brushSheet()
  const { data } = sheet.image
  assert.deepEqual(data, brushSheet().image.data)
  assert.equal(sheet.wrapS, RepeatWrapping)
  assert.equal(sheet.wrapT, RepeatWrapping)
  assert.ok(sheet.generateMipmaps)
  for (let channel=0; channel<4; channel++) {
    let sum=0, low=255, high=0
    for (let i=channel; i<data.length; i+=4) {
      sum+=data[i]
      low=Math.min(low,data[i])
      high=Math.max(high,data[i])
    }
    assert.ok(low<90 && high>166, 'brush channel needs both highlights and recesses')
    assert.ok(Math.abs(4*sum/data.length-128)<10, 'avoid tinting or dragging the whole scene')
  }
})

test('the painted view keeps the colour and depth of the active camera together through resize', () => {
  const scene=new Scene(), player=new Group()
  const canvas={width:1920,height:1080}
  const views=[new PerspectiveCamera(52,16/9,.018,950),new PerspectiveCamera(12,390/844,100,10000)]
  let target, paper, strength
  const renderer={
    domElement:canvas,
    setRenderTarget(value) { target=value },
    render(object,view) {
      if (object===scene) {
        assert.equal(target.width,canvas.width)
        assert.equal(target.height,canvas.height)
        assert.ok(target.depthTexture.isDepthTexture)
        paper=target
      } else {
        assert.equal(target,null)
        const u=object.material.uniforms
        assert.equal(u.picture.value,paper.texture)
        assert.equal(u.depth.value,paper.depthTexture)
        assert.deepEqual(u.clip.value.toArray(),[view.near,view.far])
        strength=u.strength.value
      }
    }
  }
  const draw=makeGouache(renderer,scene,4,player)
  draw(views[0],{})
  const flight=strength
  Object.assign(canvas,{width:390,height:844})
  draw(views[1],{aerial:true})
  assert.ok(strength>0 && strength<flight)
  draw(views[0],{})
  assert.equal(strength,flight)
})

test('trails stay on both animated wingtips, stop at rest and never connect across jumps', async () => {
  const scene=new Scene(), game=new Game()
  const bird=rigBird(scene,await loadBird(new URL('../web/models/sunbird.glb',import.meta.url)))
  const update=wingTrails(scene,bird.player,brushSheet())
  const trail=scene.children.find(o=>o.isMesh)
  let wing, time=0
  bird.player.traverse(o=>{ if(o.material?.name==='Flight')wing=o })
  const rest=wing.geometry.attributes.position
  const tips=[0,0]
  for (let i=1;i<rest.count;i++) {
    if(rest.getX(i)<rest.getX(tips[0]))tips[0]=i
    if(rest.getX(i)>rest.getX(tips[1]))tips[1]=i
  }
  Object.assign(game,{x:125,y:8,z:-134})
  function frame(dt,controls,extra={}) {
    game.frame(dt,controls)
    time+=dt
    const f={game,time,...extra}
    bird.update(game,dt,!!f.editing,f)
    update(f)
    return trail.visible
  }
  const boost={thrust:1,turn:.35,boost:true}
  const path=trail.geometry.attributes.position
  assert.ok(!frame(1/60,{}))
  for (const fps of [30,60,144]) {
    for (let i=0;i<24;i++) {
      const visible=frame(1/fps,boost)
      if (i<10)continue
      assert.ok(visible)
      for (const [side,index] of tips.entries()) {
        const tip=wing.localToWorld(wing.getVertexPosition(index,new Vector3()))
        const head=new Vector3().fromBufferAttribute(path,side*path.count/2)
        assert.ok(tip.distanceTo(head)<.000025)
      }
      for (let j=0;j<path.count;j++) {
        const point=new Vector3().fromBufferAttribute(path,j)
        assert.ok(point.distanceTo(bird.player.position)<.27)
      }
    }
  }
  const paused=path.array.slice()
  assert.ok(frame(0,{}))
  assert.deepEqual(path.array,paused)
  assert.ok(!frame(0,{},{aerial:true}))
  assert.ok(!frame(0,{},{editing:true}))
  assert.ok(frame(1/60,boost))
  game.x-=90
  assert.ok(!frame(1/60,boost))
  assert.ok(frame(1/60,boost))
  assert.ok(!frame(0,{},{perched:true}))
  assert.ok(!frame(1/60,boost))
  assert.ok(frame(1/60,boost))
  for(let i=0;i<60;i++)frame(1/60,{})
  assert.ok(!trail.visible)
})
