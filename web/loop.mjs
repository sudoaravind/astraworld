import { fly } from './air.mjs'
// Metres, seconds and radians. North is +Z, clockwise turns are positive.
const step = 1 / 60
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
const damp = (start, end, rate) => end + (start - end) * Math.exp(-step * rate)
export const floor = 0.095
export const ceiling = 72
export const openRadius = .068

export class Game {
  stroke = 0
  braking = 0
  reserve = 1
  fold = 0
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

  #classic({thrust=0,lift=0,boost=false,hover=false}) {
    const forward = clamp(thrust, -1, 1)
    const climb = 2.55 * clamp(lift, -1, 1)
    const cruise = forward < 0 ? 1.35 : boost ? 9.5 : 4.8
    const braking = this.speed * forward < 0
    this.speed = damp(this.speed, cruise * forward, hover ? 14 : braking ? 8 : forward ? 3.9 : 2.45)
    if (!forward && Math.abs(this.speed) < 0.015) this.speed = 0
    this.climb = damp(this.climb, climb, 6)
    if (!lift && Math.abs(this.climb) < 0.01) this.climb = 0
    return 2.1 - 0.071 * Math.abs(this.speed)
  }

  #tick(input) {
    const {turn=0,manual=false}=input
    const fold=this.fold
    const {dx=0,dz=0,limit}=manual
      ? fly(this,input,this.y-this.#minimum(this.x,this.z),step)
      : {limit:this.#classic(input)}
    // Keep the tuck until the entire opening stroke will clear the rock.
    if (manual && this.fold < fold && this.#world?.blocked(this.x,this.y,this.z,openRadius)) this.fold = fold
    this.yawSpeed = damp(this.yawSpeed, clamp(turn, -1, 1) * limit, manual ? 13 : 7.5)
    this.heading += this.yawSpeed * step
    this.chase = damp(this.chase, this.heading, manual ? 12 : 7.8)
    this.bank = damp(this.bank, (0.23 + Math.min(0.46, Math.abs(this.speed) * 0.14)) * clamp(this.yawSpeed / limit,-1,1), 8)
    this.pitch = damp(this.pitch, manual && this.flare ? .46 : Math.atan2(this.climb, 4 + Math.abs(this.speed) * 0.45), 6)
    // At dive speed a single tick can cross a thin roof or a wing-width
    // gap. Sweep in increments smaller than the collision diameter.
    const radius=manual ? openRadius-.047*this.fold : undefined
    const stride=manual?radius*1.45:this.#world?.maxStep
    const steps=stride ? Math.max(1,Math.ceil(Math.hypot(this.speed, this.climb,dx,dz)*step/stride)) : 1
    for(let i=0;i<steps;i++)this.#move(step/steps,dx,dz,radius)
    this.ticks++
  }

  #move(dt,dx,dz,radius) {
    const x = this.x + (dx - Math.sin(this.heading) * this.speed) * dt
    const z = this.z + (dz + Math.cos(this.heading) * this.speed) * dt
    const ground = this.#minimum(x,z)
    const y = clamp(this.y + this.climb * dt, ground, ceiling)
    const blocked=(a,b,c)=>this.#world?.blocked(a,b,c,radius)
    if (!blocked(x,y,z)) {
      this.x = x
      this.z = z
      this.y = y
    } else {
      // The player can still climb away from a wall or fly out from
      // under a roof while holding both controls.
      const liftY = clamp(this.y + this.climb * dt, this.#minimum(this.x,this.z), ceiling)
      if (!blocked(this.x,liftY,this.z)) this.y = liftY
      else this.climb = 0
      const slideY = Math.max(ground,this.y)
      if (!blocked(x,slideY,z)) {
        this.x = x
        this.z = z
        this.y = slideY
      } else this.speed = 0
    }
    if (this.y === ground || this.y === ceiling) this.climb = 0
  }
}
