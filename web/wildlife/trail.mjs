import { Group } from '../vendor/three.js'
import { west, north } from '../gardens/plan.mjs'
import { ramp, pulse, sin, cos, max, min, atan2 } from './paint.mjs'

export const clearing = { x: west(318), z: north(426) }

// The same pair and path can be observed with the story camera or followed
// in flight. The keeper's trip to the quay has no bearing on their behaviour.
export function elephantTrail(parent, height) {
  const trail = new Group()
  trail.name = 'Elephants · bridge fork'
  trail.position.set(clearing.x, 0, clearing.z)
  trail.visible = false
  parent.add(trail)
  let pending, step, shot
  function prepare() {
    return pending ??= makePair(trail, height).then(run => { step = run })
  }
  function update(frame) {
    const { game, sun, storm, cutaway } = frame
    // Three days elapse at the title. Start this new evening at the
    // same bend independent of how long the player spent at the falls.
    if (cutaway && cutaway!==shot && step) {
      step.reset()
      shot=cutaway
    }
    const { x, z } = clearing
    const distance = Math.hypot(x - game.x, z - game.z)
    const active = !frame.aerial && !frame.editing && sun !== 'night' && storm < .77
    if (active && distance < 80 && !pending) prepare().catch(error => console.warn('Elephant trail', error))
    trail.visible = !!step && active && (cutaway || distance < 55)
    if (trail.visible) {
      step(frame)
      if (blocked(game.x, game.y, game.z)) trail.visible = false
    }
  }
  // Use smooth body volumes, leaving space beneath the belly and around
  // moving feet. The trail walkers yield when Pip comes within a body length.

  function blocked(x, y, z, r = 0.105) {
    if (!parent.visible || !trail.visible) return false
    for (const animal of trail.children) {
      const dx = x - trail.position.x - animal.position.x,
        dz = z - trail.position.z - animal.position.z
      if (dx * dx + dz * dz > 10) continue
      const c = Math.cos(animal.rotation.y),
        s = Math.sin(animal.rotation.y)
      const size = animal.scale.x
      const u = (dx * c - dz * s)/size,
        w = (dx * s + dz * c)/size,
        h = (y - animal.position.y)/size - u * Math.sin(animal.rotation.z)
      if (
        (u / (1.57 + r)) ** 2 + ((h - 1.63) / (0.84 + r)) ** 2 + (w / (0.76 + r)) ** 2 < 1 ||
        ((u - 1.53) / (0.66 + r)) ** 2 + ((h - 1.82) / (0.58 + r)) ** 2 + (w / (0.5 + r)) ** 2 < 1
      )
        return true
    }
    return false
  }

  return { prepare, update, blocked }
}

function resident(g, module, name, size) {
  const animal = module.make({young:size<1})
  animal.root.scale.setScalar(size)
  animal.root.name = name
  g.add(animal.root)
  return animal
}

// Convert a terrain sample to a height above the local XZ plane. Use the
// same relief triangles as flight collision, including at sloping path edges.
function groundY(m, x, z, height, lift = 0) {
  const a = m[0] * x + m[8] * z + m[12],
    b = m[2] * x + m[10] * z + m[14]
  const y = m[1] * x + m[9] * z + m[13]
  return (height(a, b) + lift - y) / m[5]
}

function landAnimal(g, module, name, height, size=1) {
  const animal = resident(g, module, name, size),
    { root, pose } = animal
  const shadows = []
  root.traverse((o) => {
    if (o.userData.groundShadow) shadows.push(o)
  })
  const ground = (x, z) => 1000 * groundY(root.matrixWorld.elements, x * 0.001, z * 0.001, height)
  animal.pose = (phase, options) => {
    root.updateWorldMatrix(true, false)
    pose(phase, { ...options, ground })
    // Drape each contact patch over the trail after the feet move.
    for (const mesh of shadows) {
      mesh.updateWorldMatrix(true, false)
      const m = mesh.matrixWorld.elements,
        p = mesh.geometry.attributes.position
      for (let i = 0; i < p.count; i++) p.setY(i, groundY(m, p.getX(i), p.getZ(i), height, 0.004))
      p.needsUpdate = true
    }
  }
  return animal
}

// Align the feet with the local slope instead of balancing the belly on one
// terrain sample. Sample along and across the stride in the animal's frame.
function stand(g, root, height, x, z, yaw, span) {
  const a = g.position.x + x,
    b = g.position.z + z,
    c = cos(yaw),
    s = sin(yaw)
  const front = height(a + c * span, b - s * span),
    back = height(a - c * span, b + s * span)
  const d = span * 0.43
  const left = height(a - s * d, b - c * d),
    right = height(a + s * d, b + c * d)
  root.rotation.set(atan2(left - right, 2 * d), yaw, atan2(front - back, 2 * span), 'YZX')
  root.position.set(x, (front + back) * 0.5 + 0.001, z)
}
const cycle = (x) => x - Math.floor(x)

async function makePair(g, height) {
  const [elephant, { trailWalker }] = await Promise.all([
    import('./elephant.mjs'),
    import('./elephant-trail.mjs'),
  ])
  const pair = [
    landAnimal(g, elephant, 'Trail leader', height),
    landAnimal(g, elephant, 'Trail follower', height, .823),
  ]
  let walkers, idle, lap, elapsed
  function reset(){
    walkers = [trailWalker(0,.17,g.position,height),trailWalker(-5.76,.55,g.position,height,pair[1].root.scale.x)]
    idle = [0,0]
    lap = elapsed = 0
  }
  reset()
  function step({dt,game,callAge,cutaway}) {
    const clearance = min(
      ...walkers.map(({ position: p }) => {
        const x = g.position.x + p.x,
          z = g.position.z + p.z
        return game.y > height(x, z) + 3.1 ? Infinity : Math.hypot(game.x - x, game.z - z)
      }),
    )
    const yieldToPip = ramp(clearance, 2.95, 3.9)
    // Pause to scent the air on the straight approach, clear of the bends.
    if (walkers[0].lap !== lap) {
      lap = walkers[0].lap
      elapsed = 0
    }
    // A manual reader can linger on the tide change. Keep the pair in
    // their natural scenting pause while their ears and trunks move.
    elapsed += dt * yieldToPip * (cutaway ? 1-ramp(elapsed,5.1,6.03) : 1)
    const pause = pulse(elapsed, 1.5, 3, 6.6, 8.2)
    for (const [i, walker] of walkers.entries()) {
      const animal = pair[i]
      const pace = i === 0 ? 1 - pause : ramp(walkers[0].distance - walker.distance, 4.73, 6.07) * 1.21
      walker.advance(dt, pace * yieldToPip, clearance <= 2.95)
      const { position: p, yaw, steer, speed, phase } = walker
      stand(g, animal.root, height, p.x, p.z, yaw, 1.03*animal.root.scale.x)
      const scent = max(
        i ? 0 : pulse(elapsed, 3.2, 4.6, 5.4, 7.4),
        clearance < 3.5 ? pulse(callAge, 0, 1, 2, 4) : 0,
      )
      const walk = min(1, speed)
      idle[i] += dt * 0.145 * (1 - ramp(speed, 0, 0.55))
      animal.pose(cycle(phase + idle[i]), {
        walk,
        scent,
        steer,
        gait: phase,
        plant: walker.feet(animal.root),
      })
    }
  }
  return Object.assign(step,{reset})
}
