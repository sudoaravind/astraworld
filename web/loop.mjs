// Metres, seconds and radians. North is +Z, clockwise turns are positive.
const step = 1 / 60
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
const damp = (start, end, rate) => end + (start - end) * Math.exp(-step * rate)
export const floor = 0.095
export const ceiling = 72

export class Game {
  ticks = 0
  x = 0
  z = 0
  y = 0.65
  heading = 0
  yawSpeed = 0
  speed = 0
  climb = 0
  bank = 0
  pitch = 0
  chase = 0
  #pending = 0
  #world
  #waterFloor

  constructor(world, waterFloor = floor) {
    this.#world = world
    this.#waterFloor = waterFloor
  }

  #minimum(x,z) {
    const bank = this.#world?.height(x,z) ?? 0
    return bank > 0 ? bank + floor : this.#waterFloor
  }

  frame(seconds, controls = {}) {
    this.#pending += clamp(seconds, 0, 0.1)
    while (this.#pending + 1e-12 >= step) {
      this.#tick(controls)
      this.#pending -= step
    }
  }

  #tick({ thrust = 0, turn = 0, lift = 0, boost = false }) {
    const forward = clamp(thrust, -1, 1)
    const climb = 2.55 * clamp(lift, -1, 1)
    const cruise = forward < 0 ? 1.35 : boost ? 9.5 : 4.8
    const braking = this.speed * forward < 0
    this.speed = damp(this.speed, cruise * forward, braking ? 8 : forward ? 3.9 : 2.45)
    if (!forward && Math.abs(this.speed) < 0.015) this.speed = 0
    this.climb = damp(this.climb, climb, 6)
    if (!lift && Math.abs(this.climb) < 0.01) this.climb = 0
    const limit = 2.1 - 0.071 * Math.abs(this.speed)
    this.yawSpeed = damp(this.yawSpeed, clamp(turn, -1, 1) * limit, 7.5)
    this.heading += this.yawSpeed * step
    this.chase = damp(this.chase, this.heading, 7.8)
    this.bank = damp(this.bank, (0.23 + Math.min(0.46, Math.abs(this.speed) * 0.14)) * this.yawSpeed / limit, 8)
    this.pitch = damp(this.pitch, Math.atan2(this.climb, 4 + Math.abs(this.speed) * 0.45), 6)
    const x = this.x - Math.sin(this.heading) * this.speed * step
    const z = this.z + Math.cos(this.heading) * this.speed * step
    const ground = this.#minimum(x,z)
    const y = clamp(this.y + this.climb * step, ground, ceiling)
    if (!this.#world?.blocked(x,y,z)) {
      this.x = x
      this.z = z
      this.y = y
    } else {
      // The player can still climb away from a wall or fly out from
      // under a roof while holding both controls.
      const liftY = clamp(this.y + this.climb * step, this.#minimum(this.x,this.z), ceiling)
      if (!this.#world.blocked(this.x,liftY,this.z)) this.y = liftY
      else this.climb = 0
      const slideY = Math.max(ground,this.y)
      if (!this.#world.blocked(x,slideY,z)) {
        this.x = x
        this.z = z
        this.y = slideY
      } else this.speed = 0
    }
    if (this.y === ground || this.y === ceiling) this.climb = 0
    this.ticks++
  }
}
