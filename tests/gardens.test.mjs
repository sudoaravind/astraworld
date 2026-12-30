import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DataTexture, GLTFLoader, Group } from '../web/vendor/three.js'
import { Game, floor } from '../web/loop.mjs'
import { mappedCrossings } from './load-crossings.mjs'
import { bridges, west, north, tanks, court, palace } from '../web/gardens/plan.mjs'
import { relief, obstacles } from '../web/gardens/ground.mjs'
import { buildDistricts } from '../web/gardens/build.mjs'
import { groves } from '../web/gardens/groves.mjs'
import { loadPalace } from '../web/gardens/palace.mjs'

const field = relief(readFileSync(new URL('../web/gardens/relief.bin', import.meta.url)))
const site = new Group()
buildDistricts(site, null)
groves(site, null, field.height)
const district = obstacles(site)
const requests = []
const models = new Group()
const installPalace = await loadPalace({
  async loadAsync(path) {
    requests.push(path)
    const file = path.endsWith('-close.glb') ? 'Palace' : 'Palace-skyline'
    const bytes = readFileSync(new URL('../web/'+path, import.meta.url))
    const source = readFileSync(new URL('../assets/royal-palace/export/'+file+'.glb',import.meta.url))
    assert.ok(bytes.equals(source),'Run make palace to sync the reviewed model')
    const loader = new GLTFLoader()
    loader.register(()=>({name:'paint',async loadTexture(){return new DataTexture()}}))
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  }
})
const royal = installPalace(models,(defines,map)=>({defines,map}))
const crossings = await mappedCrossings()
const world = {height:field.height, blocked:(...p)=>crossings.blocked(...p)||district(...p)||royal.blocked(...p)}
const height = (u,v) => world.height(west(u),north(v))

test('the island has navigable water on four sides, with separate pools and level courts', () => {
  for (const [u,v] of [[418,460],[790,322],[1096,510],[794,708],[204,574],[847,576],[1370,137],...tanks]) {
    assert.equal(height(u,v),0,`Expected water at ${u},${v}`)
  }
  for (const [u,v] of [[569,462],[986,576],[720,600],[932,481],[758,854],[300,850]]) {
    assert.ok(height(u,v) > .35,`Expected land at ${u},${v}`)
  }
  assert.ok(Math.abs(height(1349,419)-court)<.04)
  assert.ok(Math.abs(height(778,230)-palace)<.04)
  assert.equal(height(5000,5000),0)
})

test('three raised decks span water, with dry landings and open flight below', () => {
  for (const [a,b,c,d,rise] of bridges) {
    const x=west((a+c)/2), z=north((b+d)/2)
    assert.equal(world.height(x,z),0)
    for (const [u,v] of [[a,b],[c,d]]) {
      assert.ok(height(u,v)>.8)
      assert.ok(world.blocked(west(u),height(u,v)+.1,north(v)))
    }
    assert.ok(world.blocked(x,(height(a,b)+height(c,d))/2+rise+.1,z))
    const game=new Game(world)
    const heading=Math.atan2(d-b,a-c)
    Object.assign(game,{x:x+Math.sin(heading)*6,z:z-Math.cos(heading)*6,heading,y:1})
    for(let i=0;i<90;i++)game.frame(1/60,{thrust:1,boost:true})
    assert.ok((game.z-z)*Math.cos(heading)-(game.x-x)*Math.sin(heading)>5)
    assert.equal(game.y,1)
  }
})

test('a low boost follows the bank, stops at a wall and can climb clear', () => {
  const game=new Game(world)
  Object.assign(game,{x:west(680),z:north(318),y:floor})
  for(let i=0;i<170;i++) {
    game.frame(1/60,{thrust:1,boost:true,lift:-1})
    assert.ok(game.y>=world.height(game.x,game.z)+floor)
  }
  assert.ok(game.z<north(251) && game.z>north(259))
  const before=game.z
  for(let i=0;i<115;i++)game.frame(1/60,{thrust:1,lift:1})
  assert.ok(game.z>before+1)
})

test('the eastern bridge and stepped tank each lead through a gap into the temple court', () => {
  for(let u=1179;u<=1203;u++) assert.ok(!world.blocked(west(u),court+1,north(503)))
  for(let v=566;v>=513;v--) assert.ok(!world.blocked(west(1349),court+1,north(v)))
})

test('the palace streams once from either wing and keeps the real stair and flight aisles open', async () => {
  const x=west(778), z=north(205)
  const look=(u,v,map=false)=>royal.update({x:west(u),z:north(v)},map)
  look(203,571)
  look(778,205,true)
  assert.equal(requests.length,1)
  assert.equal(models.children.length,1)
  assert.equal(height(778,274),0)
  assert.ok(height(812,274)>1)
  // No duplicate wall or pool stairs are left in the procedural district.
  assert.ok(!district(west(680),palace+1,north(251)))
  for(const [u,v,w,d] of tanks.slice(1)){
    const south=north(v+d/2)
    assert.ok(!district(west(u),palace+.07,south+.25))
    assert.ok(royal.blocked(west(u),palace+.07,south+.25))
    assert.ok(!royal.blocked(west(u),.21,north(v)))
  }
  look(460,479)
  look(1090,479)
  assert.equal(requests.length,2)
  await royal.preload()
  assert.deepEqual(requests,['./models/royal-palace.glb','./models/royal-palace-close.glb'])
  const [far,close]=models.children
  assert.ok(far.visible && !close.visible)
  look(778,338)
  assert.ok(close.visible && !far.visible)
  assert.deepEqual(close.position.toArray(),[x,palace,z])
  assert.equal(close.rotation.y,Math.PI)
  assert.equal(close.children.length,39)
  assert.ok(close.children.every(node=>node.material===close.children[0].material))
  assert.ok(close.children[0].material.defines.PALACE)
  // The gate's hanging flowers exist only in the detailed mesh.
  for(const aerial of [false,true,false]){
    look(778,251,aerial)
    assert.equal(far.visible,aerial)
    assert.equal(close.visible,!aerial)
    assert.ok(royal.blocked(x,palace+2.727,z-16.36))
    assert.ok(royal.blocked(x-2.05,palace+1.95,north(251)))
    assert.ok(!royal.blocked(x,palace+1.94,north(251)))
  }
  const game=new Game(world)
  Object.assign(game,{x,y:palace+1.94,z:north(338)})
  for(let i=0;i<425;i++)game.frame(1/60,{thrust:1,boost:true})
  assert.ok(game.z>z+24,'Stopped between the river and the inner pool at '+game.z)
  assert.equal(game.y,palace+1.94)
  for(const [u,y] of [[486,1.95],[704,1.83],[872,1.79],[1071,1.92]]){
    for(let i=-80;i<=454;i++)assert.ok(!world.blocked(west(u),palace+y,z+i/10),'Gallery at '+u)
  }
  look(778,599)
  assert.ok(far.visible && !close.visible)
  assert.equal(requests.length,2)
})
