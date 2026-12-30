import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, floor, ceiling } from '../web/loop.mjs'

function fly(game, seconds, controls, hz = 60) {
  for (let i = 0; i < Math.round(seconds * hz); i++) game.frame(1 / hz, controls)
}

test('the flight path, bank and camera lag are independent of display rate', () => {
  let first
  for (const rate of [30, 60, 120, 144]) {
    const bird = new Game()
    fly(bird, 1, { thrust: 1, turn: 0.6, lift: 0.4 }, rate)
    assert.equal(bird.ticks, 60)
    assert.ok(bird.z > 2 && bird.x < -1 && bird.y > 1)
    assert.ok(bird.bank > 0 && bird.heading > bird.chase)
    first ??= bird
    assert.deepEqual(bird, first)
  }
})

test('the bird climbs, dives and can immediately leave either limit', () => {
  const bird = new Game()
  fly(bird, 32, { lift: 1 })
  assert.equal(bird.y, ceiling)
  assert.equal(bird.climb, 0)
  bird.frame(1/60, { lift: -1 })
  assert.ok(bird.y < ceiling)
  fly(bird, 32, { lift: -1 })
  assert.equal(bird.y, floor)
  assert.equal(bird.climb, 0)
  bird.frame(1/60, { lift: 1 })
  assert.ok(bird.y > floor)
})

test('release coasts to a hover, braking stops faster, and boost increases speed', () => {
  const bird = new Game()
  fly(bird, 1, { thrust: 1 })
  const regular = bird.speed
  fly(bird, 1, { thrust: 1, boost: true })
  assert.ok(bird.speed > regular * 1.9)
  fly(bird, 0.2, { thrust: -1 })
  assert.ok(bird.speed < 1)
  fly(bird, 1, { thrust: -1 })
  assert.ok(bird.speed < 0)
  fly(bird, 3)
  const position = bird.z
  fly(bird, 1)
  assert.equal(bird.z, position)
})

test('stalls are bounded and negative time is ignored', () => {
  const bird = new Game()
  bird.frame(-1)
  assert.equal(bird.ticks, 0)
  bird.frame(15, { thrust: 1 })
  assert.equal(bird.ticks, 6)
})
