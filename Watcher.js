import { harm, rival, guardTick } from './People.js'
import { resetBody, collapse } from './Melee.js'
import * as T from 'three'
import { group, move, sameFloor } from './World.js'
import { infectedRig } from './HallActors.js'
import { articulated } from './Infected.js'
import { stepIn } from './InfectedMotion.js'
import { roles } from './InfectedRoles.js'
import { detect, range, clear } from './Pursuit.js'

export class Watcher {
  constructor(scene, index, slot, path) {
    this.faction = 'infected'
    this.index = index
    this.role = roles[index]
    this.slot = slot
    this.path = path.map(([x, z]) => new T.Vector3(x, 0, z))
    this.rig = infectedRig(scene, index)
    this.actor = this.rig?.actor || group(scene)
    if (!this.rig) articulated(this.actor, index % 3, [], [])
    this.delta = new T.Vector3()
    this.lastSeen = new T.Vector3()
    this.lock = new T.Vector3()
    this.previous = new T.Vector3()
    this.reset()
  }
  reset() {
    this.waiting = false
    this.aimTime = 0
    this.hidden = false
    if (this.laser) {
      this.laser.visible = false
      this.light.visible = true
    }
    resetBody(this)
    this.rig?.motion.reset()
    this.alternate = this.index % 2 === 0
    this.previous.copy(this.path[0])
    this.aim = 0
    this.actor.position.copy(this.path[0])
    this.actor.rotation.y = this.slot % 2 ? Math.PI : 0
    this.patrol = 1
    this.cool = 0
    this.stun = 0
    this.memory = 0
    this.strike = -10
    this.hit = true
    this.alert = false
    this.sees = false
    this.call = 0
    this.rush = 0
    this.wait = 0
    this.bait = 0
    this.mode = '巡行'
    this.via = null
  }
  listen(point, seconds, bait = false) {
    if (!this.hp || this.stun || this.rush || this.call) return
    this.lastSeen.copy(point)
    this.memory = seconds
    this.bait = bait ? seconds : 0
    this.via = null
  }
  stop(seconds) {
    this.recoilStart = Math.max(seconds, this.stun)
    this.stun = this.recoilStart
    this.rush = this.call = this.memory = this.bait = 0
    this.alert = false
    this.strike = -10
    this.hit = true
    this.mode = '眩晕'
    this.via = null
  }
  damage(area) {
    if (area.hurt > 0 || area.hearts <= 0) return
    area.hurt = 1.64
    area.hearts--
    area.sound.wound()
  }
  tick(area, t, dt, p, pace) {
    if (collapse(this, dt)) return
    if (this.hidden) {
      this.animate(t, dt)
      if (range(this.actor.position, p) > 2.9 && !this.bait) return
      this.hidden = false
      this.actor.rotation.y = Math.atan2(p.x - this.actor.position.x, p.z - this.actor.position.z)
      area.sound.warning()
    }
    if (this.faction === 'raider') return guardTick(this, area, t, dt, p, pace)
    const foe = area.raiders ? rival(area, this, p) : null
    if (foe) {
      p = foe.actor.position
      pace = 'run'
      this.bait = 0
    }
    const hitTarget = () => (foe ? harm(area, foe, 38, 0.36) : this.damage(area))
    const pos = this.actor.position,
      role = this.role,
      d = range(pos, p)
    this.previous.copy(pos)
    const dx = p.x - pos.x,
      dz = p.z - pos.z
    const yaw = this.actor.rotation.y
    const dot = (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / Math.max(0.001, d)
    const sightline = sameFloor(area, pos, p, 2.5) && clear(area.blocks, pos, p)
    if (!this.stun && t > this.nextGroan && d < 14) {
      area.sound.voice('roam', this.index, d, area.pan(pos), !sightline)
      this.nextGroan = t + 5 + Math.random() * 6
    }
    const { seen, heard } = detect(
      role,
      d / (area.conditions?.senses ?? 1),
      dot,
      sightline,
      pace,
      this.alert && !this.bait,
    )
    for (const key of ['stun', 'cool', 'memory', 'bait', 'wait']) this[key] = Math.max(0, this[key] - dt)
    if (this.stun) return this.animate(t, dt)
    const draws = this.bait > 0 && d > 1.95
    this.sees = (seen || !!foe) && !draws
    const siren = area.boarding > 0 || area.run.alarm || area.ward?.fight || area.ride
    if (!draws && (this.sees || heard || siren)) {
      if (this.sees && !this.alert && d < 7) area.sound.voice('hunt', this.index, d, area.pan(pos))
      this.bait = 0
      this.memory = this.index === 2 ? 7 : 3.9
      this.lastSeen.copy(p)
      if (this.index === 6 && this.sees && d > 3.2) {
        const lead = this.delta.copy(area.velocity).multiplyScalar(0.74)
        move(area, this.lastSeen, lead)
      }
    }
    this.alert = this.memory > 0
    const goal = this.alert ? this.lastSeen : this.path[this.patrol]
    if (range(pos, goal) < 0.29 && !this.alert) {
      this.patrol = (this.patrol + 1) % this.path.length
      this.via = null
    }
    const age = t - this.strike
    const diff = Math.atan2(dx, dz) - yaw
    this.aim = this.sees ? Math.atan2(Math.sin(diff), Math.cos(diff)) : 0
    if (!this.hit) {
      // The attacker commits to a direction before the hand comes forward.
      // Dodge behind the shoulder and the strike will miss.
      if (age < role.windup * 0.56) this.actor.rotation.y += this.aim * Math.min(1, dt * 5.4)
      const lunge =
        ([4, 8].includes(this.index) ? 0.31 : 0.24) *
        (stepIn(age, role.windup) - stepIn(age - dt, role.windup))
      if (lunge > 0 && d > 0.88 && sightline) {
        const angle = this.actor.rotation.y
        move(
          area,
          pos,
          this.delta.set(Math.sin(angle), 0, Math.cos(angle)).multiplyScalar(Math.min(lunge, d - 0.88)),
        )
      }
    }
    if (!this.hit && age >= role.windup) {
      this.hit = true
      if (
        clear(area.blocks, pos, p) &&
        dot > 0.42 &&
        range(pos, p) < ([4, 8].includes(this.index) ? 1.64 : 1.21)
      )
        hitTarget()
    }
    if (this.sees && age > 1.48 && !this.rush && !this.call) {
      if (d < ([4, 8].includes(this.index) ? 1.74 : 1.33) && age > 2.1) {
        this.alternate = !this.alternate
        this.strike = t
        this.hit = false
        area.sound.voice('slash', this.index, d, area.pan(pos))
      } else if (!this.cool && d > 2.3) {
        if (this.index === 5) {
          this.call = 1.17
          this.cool = 11
        }
        if (this.index === 3 && d < 7.8) {
          this.lock.set(dx, 0, dz).normalize()
          this.rush = 1.74
          this.cool = 7.8
          area.sound.voice('slash', this.index, d, area.pan(pos))
        }
      }
    }
    this.mode = this.bait ? '循声' : this.sees ? '追击' : this.alert ? '搜寻' : '巡行'
    if (this.call) {
      this.mode = '呼援'
      this.call = Math.max(0, this.call - dt)
      if (!this.call) {
        area.sound.voice('call', this.index, d, area.pan(pos))
        for (const other of area.enemies)
          if (other !== this && other.faction === this.faction && range(pos, other.actor.position) < 15)
            other.listen(this.lastSeen, 5.5)
      }
      return this.animate(t, dt)
    }
    if (this.rush) {
      this.rush = Math.max(0, this.rush - dt)
      const diff = Math.atan2(this.lock.x, this.lock.z) - this.actor.rotation.y
      this.actor.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 9)
      const charging = this.rush < 0.94
      this.mode = charging ? '冲撞' : '蓄力'
      if (charging) {
        const x = pos.x,
          z = pos.z
        move(area, pos, this.delta.copy(this.lock).multiplyScalar(6.15 * dt))
        if (range(pos, p) < 1.12 && clear(area.blocks, pos, p)) {
          hitTarget()
          this.stop(1.09)
        } else if (!this.rush || Math.hypot(pos.x - x, pos.z - z) < 6 * dt) {
          this.stop(1.92)
          area.sound.play('woodhit', 0.29, 0.6, area.pan(pos))
        }
      }
      return this.animate(t, dt)
    }
    if (t - this.strike < role.windup + 0.49) {
      this.mode = this.hit ? '收势' : '挥击'
      return this.animate(t, dt)
    }
    // Replan periodically while a target is out of sight. Never steer
    // directly at a player who is hidden behind a solid obstacle.
    if (!this.wait || !this.via || range(pos, this.via) < 0.11 || clear(area.blocks, pos, goal)) {
      this.via = area.routes.next(pos, goal)
      this.wait = 0.35
    }
    const target = this.via
    const steer = this.delta.set(target.x - pos.x, 0, target.z - pos.z).normalize()
    const search = this.alert && !this.sees && range(pos, goal) < 0.33
    const turn = Math.atan2(steer.x, steer.z) - yaw
    this.actor.rotation.y += search
      ? dt * 1.8
      : Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * ([4, 8].includes(this.index) ? 3.2 : 6))
    const speed = search || (this.sees && d < 0.84) ? 0 : this.alert ? role.speed : 0.68 + this.index * 0.029
    for (const other of area.enemies)
      if (other !== this && other.hp) {
        const at = other.actor.position,
          dist = range(pos, at)
        // Allow room for broad shoulders and for the crawler's outstretched arms.
        const spacing =
          [4, 8].includes(this.index) || [4, 8].includes(other.index)
            ? 1.24
            : this.index === 7 || other.index === 7
              ? 1.1
              : 1
        if (dist < spacing && dist > 0.001) {
          const f = ((spacing - dist) * 2.35) / dist
          steer.x += (pos.x - at.x) * f
          steer.z += (pos.z - at.z) * f
        }
      }
    if (speed)
      move(
        area,
        pos,
        steer
          .clampLength(0, 1)
          .multiplyScalar(speed * dt * (this.alert ? (area.conditions?.pursuit ?? 1) : 1)),
      )
    this.animate(t, dt)
  }
  animate(t, dt) {
    this.rig?.motion.update(t, dt, {
      metres: range(this.actor.position, this.previous),
      age: t - this.strike,
      alternate: this.alternate,
      aim: this.stun ? 0 : this.aim,
      alert: this.alert,
      stunned: this.stun,
      recoil: this.stun ? this.recoilStart - this.stun : 2,
      cry: this.call ? 1.3 - this.call : this.rush > 0.94 ? 1.78 - this.rush : 0,
      seed: this.slot * 0.39,
    })
  }
}
