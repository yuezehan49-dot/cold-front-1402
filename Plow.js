// Metres along the bridge. The front cutting edge is the distance reference.
export const snowBanks = [20, 60, 105, 147]
export const roadblocks = [
  { at: 37, side: 1 },
  { at: 82, side: -1 },
  { at: 125, side: 1 },
]
export const bridgeLength = 168
export const lane = 3.65
const clamp = (n, b, t) => Math.max(b, Math.min(t, n))
const ramp = (v, target, amount) => v + clamp(target - v, -amount, amount)
export class Plow {
  constructor() {
    this.reset()
  }
  reset() {
    this.x = this.distance = this.speed = this.steer = this.heading = this.rebound = 0
    this.hull = 4
    this.banks = 0
    this.mode = 'drive'
    this.ice = 0
    this.chip = 0
    this.chipping = 0
  }
  get next() {
    const b = roadblocks.find((b) => b.at > this.distance)
    const snow = snowBanks[this.banks] ?? Infinity
    return b && b.at < snow ? b : { at: Math.min(bridgeLength, snow), side: 0 }
  }
  get locked() {
    return this.mode === 'frozen' || this.mode === 'foot'
  }
  get onFoot() {
    return this.mode === 'foot'
  }
  // Two independent padlocks on the outside of the blade, one on each side.
  get locks() {
    return [-1, 1].map((side, i) => ({ x: this.x + 1.68 * side, z: -this.distance + 0.38, bit: 1 << i }))
  }
  get stepSide() {
    return this.x > 0 ? -1 : 1
  }
  get cab() {
    return { x: this.x + 1.38 * this.stepSide, z: 3.52 - this.distance }
  }
  near(p) {
    if (!this.onFoot) return null
    const distance = (q) => Math.hypot(p.x - q.x, p.z - q.z)
    return (
      this.locks.find((q) => this.ice & q.bit && distance(q) < 1.53)?.bit ||
      (!this.ice && distance(this.cab) < 1.65 ? 'cab' : null)
    )
  }
  interact(p) {
    if (this.mode === 'frozen') {
      this.mode = 'foot'
      return 'exit'
    }
    if (this.near(p) === 'cab') {
      this.mode = 'drive'
      return 'return'
    }
    if (this.mode === 'arrived') return 'board'
  }
  repair(p, hold, dt) {
    const part = this.near(p)
    if (!hold || !Number.isInteger(part) || this.chipping !== part) this.chip = 0
    this.chipping = part
    if (!hold || !Number.isInteger(part)) return false
    this.chip = Math.min(1, this.chip + dt / 1.15)
    if (this.chip < 1) return false
    this.ice &= ~part
    this.chip = 0
    return true
  }
  step(dt, input) {
    if (this.mode !== 'drive') return
    const { gas, brake, steer } = input
    this.steer = ramp(this.steer, steer, dt * 4.4)
    if (this.rebound > 0) {
      this.rebound = Math.max(0, this.rebound - dt)
      this.speed = -4.8
    } else {
      const target = brake ? 0 : gas > 0 ? 12 : gas < 0 ? -5.5 : 0
      this.speed = ramp(this.speed, target, (brake ? 18 : this.speed * gas < 0 ? 10 : gas ? 5.8 : 2.6) * dt)
    }
    const old = this.distance
    this.heading = ramp(this.heading, this.steer * 0.58, dt * 2.2)
    this.x = clamp(this.x + Math.sin(this.heading) * this.speed * dt, -5.42, 5.42)
    this.distance = clamp(old + Math.cos(this.heading) * this.speed * dt, 0, bridgeLength)
    if (!this.distance && this.speed < 0) this.speed = 0
    for (const { at, side } of roadblocks) {
      if (this.distance < at || this.distance > at + 7) continue
      if (this.x * side >= 1.86) continue
      if (old < at) {
        this.distance = at - 0.06
        this.speed = 0
        this.rebound = 1.4
        this.hull--
        if (!this.hull) this.mode = 'wreck'
        return 'crash'
      }
      if (old > at + 7) {
        this.distance = at + 7.01
        this.speed = 0
      } else this.x = side * 1.86
    }
    if (this.distance >= snowBanks[this.banks]) {
      if (this.speed < 16 / 3.6) {
        this.distance = snowBanks[this.banks] - 0.1
        this.rebound = 1.15
        return 'slow'
      }
      this.banks++
      this.speed *= 0.64
      if (this.banks === 2) {
        this.mode = 'frozen'
        this.ice = 3
        this.speed = this.heading = this.steer = 0
        this.x = clamp(this.x, -4.8, 4.8)
      }
      return 'smash'
    }
    if (this.distance >= bridgeLength) {
      this.mode = 'arrived'
      this.speed = 0
      return 'arrive'
    }
  }
}
