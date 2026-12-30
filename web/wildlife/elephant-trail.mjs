import { T, v, atan2, sin, cos, mix, ramp, min, max, abs, PI } from './paint.mjs'

// Metres from the trail marker. The two directions share the narrow part
// of the track. Turn in the grass at the bridge fork and in the wide gap
// between the stones uphill. The follower takes the same bends as the leader.
const track = new T.CatmullRomCurve3(
  [
    [0.37, -0.23],
    [-2.34, 2.08],
    [-5.04, 3.96],
    [-8.07, 5.71],
    [-10.0, 7.38],
    [-9.75, 9.12],
    [-8.12, 9.88],
    [-6.12, 9.42],
    [-4.63, 8.06],
    [-4.15, 5.85],
    [-3.57, 3.4],
    [-1.1, 1.09],
    [2.12, -2.06],
    [4.6, -5.49],
    [6.19, -7.86],
    [8.53, -9.17],
    [9.87, -10.46],
    [9.32, -11.64],
    [7.85, -12.09],
    [6.69, -11.3],
    [6.27, -9.45],
    [5.71, -7.54],
    [4.36, -5.21],
    [2.12, -2.06],
  ].map(([x, z]) => v(x, 0, z)),
  true,
)
track.arcLengthDivisions = 1200
const length = track.getLength()
const point = (s, out) => track.getPointAt((((s % length) + length) % length) / length, out)
const difference = (a, b) => atan2(sin(a - b), cos(a - b))
const stance = 0.66
const front = v(),
  back = v()
function heading(s, span, center) {
  point(s + span, front)
  point(s - span, back)
  center?.lerpVectors(back, front, 0.5)
  return atan2(back.z - front.z, front.x - back.x)
}

// Sample the route in strides as well as metres. Around a tight bend
// an outside foot travels farther than an inside foot. Shorten the steps
// there so both can reach their next print without stretching the legs.
const steps = [0]
const divisions = 600,
  spacing = length / divisions
for (let i = 0; i < divisions; i++) {
  const s = (i + 0.5) * spacing
  const bend = abs(difference(heading(s + 0.92, 1), heading(s - 0.72, 1)))
  const stride = mix(1.51, 0.83, ramp(bend, 0.12, 0.82))
  steps.push(steps[i] + spacing / stride)
}
const lap = steps[divisions]
function stepAt(distance) {
  const turns = Math.floor(distance / length)
  const u = (distance - turns * length) / spacing,
    i = min(divisions - 1, Math.floor(u))
  return turns * lap + mix(steps[i], steps[i + 1], u - i)
}
function distanceAt(step) {
  const turns = Math.floor(step / lap)
  const u = step - turns * lap
  let lo = 0,
    hi = divisions
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (steps[mid] <= u) lo = mid
    else hi = mid
  }
  return turns * length + spacing * (lo + (u - steps[lo]) / (steps[hi] - steps[lo]))
}

export function trailWalker(start, phase, origin, height, size=1) {
  const foot = v(),
    inverse = new T.Matrix4(),
    shift = phase - stepAt(start)/size
  const state = { distance: start, speed: 0, yaw: 0, position: v(), steer: 0, advance, feet }
  function advance(dt, pace, stop = false) {
    const d = state.distance
    // Look slightly ahead and keep cadence below 0.7 strides per second.
    const target = min(pace, (0.7+.28*(1-size))*size / (stepAt(d + 0.8) - stepAt(d - 0.2)))
    state.speed = stop ? 0 : mix(state.speed, target, 1 - Math.exp(-4 * dt))
    state.distance += state.speed * dt
    const s = state.distance
    const ahead = heading(s + 1.3, 1)
    // Sit on the chord between hips and shoulders. Look into the curve
    // before the hindquarters have come around.
    state.yaw += difference(heading(s, 1.03*size, state.position), state.yaw)
    state.steer = max(-0.31, min(0.31, difference(ahead, state.yaw) * 0.55))
    state.phase = stepAt(s)/size + shift
    state.lap = Math.floor(s / length)
  }
  // Each pad has a fixed track coordinate through stance. Only carry it to
  // the next footprint during swing, including around the inside of a bend.
  function plant(x, z, offset) {
    const t = state.phase + offset - Math.floor(state.phase + offset)
    const swing = max(0, (t - stance) / (1 - stance))
    const s = distanceAt(size*(state.phase - shift + stance * 0.5 - t + ramp(swing, 0, 1)))
    const tangent = heading(s + x * 0.001*size, 0.62*size)
    const yaw = heading(s, 1.03*size, foot)
    foot.x += (cos(yaw) * x + sin(yaw) * z) * 0.001*size
    foot.z += (cos(yaw) * z - sin(yaw) * x) * 0.001*size
    foot.y = height(foot.x + origin.x, foot.z + origin.z)
    foot.applyMatrix4(inverse).multiplyScalar(1000)
    return {
      x: foot.x,
      z: foot.z,
      ground: foot.y,
      angle: difference(yaw, state.yaw) + 0.26 * difference(tangent, yaw),
      lift: 138 * sin(PI * swing) ** 2 * ramp(state.speed, 0, 0.5),
    }
  }
  function feet(root) {
    root.updateMatrix()
    inverse.copy(root.matrix).invert()
    return plant
  }
  advance(0, 0)
  return state
}
