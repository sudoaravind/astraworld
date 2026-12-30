import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, floor } from '../web/loop.mjs'
import { Wake, size, extent } from '../web/wake.mjs'

function surface(y=.052, bank=0) {
  const game = new Game()
  game.y = y
  game.bank = bank
  const wake = new Wake()
  wake.update(game,0)
  return { game, wake }
}

function energy(wake, region) {
  let sum = 0
  for (let i=0; i<wake.pixels.length; i++) {
    const x = wake.x + ((i%size+.5)/size-.5)*extent
    const z = wake.z + ((Math.floor(i/size)+.5)/size-.5)*extent
    if (region(x,z)) sum += Math.abs(wake.pixels[i]-128)
  }
  return sum
}

test('a hovering downstroke spreads beyond the wings and freezes while paused', () => {
  const {game,wake} = surface()
  game.ticks++
  wake.update(game,1)
  const outside = (x,z) => Math.hypot(x,z)>.1
  assert.equal(energy(wake,outside),0)
  for (let i=0; i<10; i++) {
    game.ticks++
    wake.update(game,0)
  }
  assert.ok(energy(wake,outside)>0)
  const still = wake.pixels.slice()
  assert.equal(wake.update(game,1),false)
  assert.deepEqual(wake.pixels,still)
})

test('a glide leaves waves behind the bird and taking off lets them settle', () => {
  const {game,wake} = surface()
  for (let i=0; i<6; i++) {
    game.ticks++
    game.z+=.08
    wake.update(game,0)
  }
  assert.ok(energy(wake, (x,z)=>z<.24)>0)
  assert.equal(energy(wake, (x,z)=>z>game.z+.08),0)
  game.y = 1
  for(let i=0; i<20; i++) {
    game.ticks+=6
    wake.update(game,1)
  }
  assert.ok(wake.pixels.every(p=>p===128))
})

test('at both skim heights a downstroke deepens the wake and the lower wing leads in a turn', () => {
  function trail(y, bank, stroke) {
    const {game,wake} = surface(y,bank)
    for (let i=0; i<5; i++) {
      game.ticks++
      game.z+=.08
      wake.update(game,stroke)
    }
    return [energy(wake,x=>x<0), energy(wake,x=>x>0)]
  }
  for (const y of [.052,floor]) {
    const [left,right] = trail(y,0,0)
    assert.equal(left,right)
    assert.ok(left>0)
    assert.ok(trail(y,0,1)[0]>left)
    const [lower,higher] = trail(y,.6,1)
    assert.ok(lower>higher)
    assert.deepEqual(trail(y,-.6,1),[higher,lower])
  }
})

test('the lower skim height applies only over water', () => {
  const world = {height: x=>x>0 ? .3 : 0, blocked: ()=>false}
  for (const [game,water] of [[new Game(world),floor],[new Game(world,.052),.052]]) {
    for(let i=0;i<10;i++) game.frame(.1,{lift:-1})
    assert.equal(game.y,water)
    game.x=1
    game.frame(.1,{lift:-1})
    assert.equal(game.y,.3+floor)
  }
})
