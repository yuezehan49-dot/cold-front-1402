import { resetBody, collapse } from './Melee.js'
import { roles } from './InfectedRoles.js'
import { coldDock } from './PlantRoom.js'
import * as T from 'three'
import { group, box, glow, move } from './World.js'
import { Routes, clear } from './Pursuit.js'
import { infectedRig } from './HallActors.js'
import { articulated } from './Infected.js'
import { DepotEffects } from './DepotEffects.js'
import { buildDepot, supplies, switchboard } from './DepotArt.js'
import { ParticleSystem } from './ParticleSystem.js'
import { Rescue, sequence } from './Rescue.js'

const { lerp, smoothstep } = T.MathUtils
function pursuer(scene, i) {
  const rig = infectedRig(scene, [4, 1, 3][i])
  const zed = rig?.actor || group(scene)
  const arms = [],
    legs = []
  if (!rig) articulated(zed, i, arms, legs)
  const delta = new T.Vector3(),
    offset = (i - 1) * 1.04
  let alternate = false
  let strike = -10,
    hit = false
  const index = [4, 1, 3][i]
  const e = {
    actor: zed,
    rig,
    index,
    role: roles[index],
    slot: i,
    shield: true,
    reset() {
      resetBody(this)
      this.shield = true
      this.stun = 0
      strike = -10
      hit = true
      rig?.motion.reset()
    },
    stop(seconds) {
      this.stun = this.recoilStart = seconds
      strike = -10
      hit = true
    },
  }
  e.reset()
  e.tick = (area, t, dt, elapsed, player) => {
    if (collapse(e, dt)) return
    if (e.stun > 0) {
      e.stun = Math.max(0, e.stun - dt)
      rig?.motion.update(t, dt, { stunned: e.stun, recoil: e.recoilStart - e.stun })
      return
    }
    if (t > e.nextGroan) {
      area.sound.voice('roam', index, zed.position.distanceTo(player), area.pan(zed.position), e.shield)
      e.nextGroan = t + 5 + Math.random() * 5
    }
    const x = zed.position.x,
      z = zed.position.z
    const ready = elapsed > 4.5 + i * 0.79
    e.shield = !ready || zed.position.z < -4.01
    if (!ready) {
      zed.position.set(offset + 0.16 * Math.sin(t * 0.83 + i), 0, -5.43 - 0.12 * i + 0.153 * Math.cos(t + i))
      zed.rotation.y = 0.17 * Math.cos(t * 1.38 + i)
      strike = -10
    } else {
      const p = zed.position
      const distance = Math.hypot(player.x - p.x, player.z - p.z)
      const entering = p.z < -4.08
      const target = entering ? { x: offset, z: -3.5 } : area.routes.next(p, player)
      delta.set(target.x - p.x, 0, target.z - p.z).normalize()
      if (distance > 0.68 && t - strike > 1.02) {
        delta.multiplyScalar(dt * (1.01 + i * 0.153))
        if (entering) p.add(delta)
        else move(area, p, delta)
      }
      const turn = Math.atan2(delta.x, delta.z) - zed.rotation.y
      if (t - strike > 0.99 || t - strike < 0.32)
        zed.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 7)
      if (distance < 1.38 && clear(area.blocks, p, player) && t - strike > 1.65) {
        alternate = !alternate
        strike = t
        hit = false
        area.sound.voice('slash', index, distance, area.pan(p))
      }
      if (!hit && t - strike > 0.61) {
        const facing =
          (player.x - p.x) * Math.sin(zed.rotation.y) + (player.z - p.z) * Math.cos(zed.rotation.y)
        if (facing > distance * 0.42 && distance < 1.24 && clear(area.blocks, p, player) && area.run.hurt())
          area.damage()
        hit = true
      }
    }
    const age = t - strike
    const punch = ready
      ? smoothstep(age, 0, 0.21) * (1 - smoothstep(age, 0.73, 1.12))
      : Math.pow(Math.max(0, Math.sin(t * 1.2 + i * 2.1)), 8)
    if (rig) {
      rig.motion.update(t, dt, {
        metres: ready ? Math.hypot(zed.position.x - x, zed.position.z - z) : 0,
        age,
        windup: 0.61,
        alternate,
        alert: ready,
        cry: !ready && punch > 0.43 ? 0.45 + punch * 0.51 : 0,
        seed: i * 0.43,
      })
    } else {
      for (const { shoulder, s } of arms) shoulder.rotation.x = -0.81 - punch + 0.31 * s * Math.sin(t * 5)
      for (const { thigh, s } of legs) thigh.rotation.x = 0.33 * s * Math.cos(t * 5)
    }
  }
  return e
}

export class SceneDepot {
  constructor(env, stock, sound, maps, notify, shake, story) {
    this.run = new Rescue(stock, story.bonus, story.kit === 1 ? 4 : 3)
    this.delay = story.delay
    this.sound = sound
    this.notify = notify
    this.shake = shake
    this.scene = new T.Scene()
    this.scene.environment = env
    this.bounds = [-4.48, 4.48, -4.01, 5.657]
    this.blocks = []
    this.all = []
    this.time = 0
    this.flashLeft = story?.hasFlash ? 1 : 0
    this.stunUntil = 0
    this.nextArc = 1.09
    this.nextHit = 3.21
    this.particles = new ParticleSystem(this.scene)
    this.particles.flare = maps[1]
    this.fx = new DepotEffects(this.scene, maps)
    buildDepot(this)
    this.fans = coldDock(this.scene)
    supplies(this)
    switchboard(this)
    this.target('exit', this.scene, 0, 1.389, 5.996, 3.34, 2.76, 0.27, '14F · 货梯', 'F', '进入货梯')
    this.routes = new Routes(this)
    this.ear = new T.Vector3()
    this.right = new T.Vector3()
    this.enemies = [0, 1, 2].map((i) => pursuer(this.scene, i))
    this.scene.updateMatrixWorld()
    this.refresh()
  }
  target(id, root, x, y, z, w, h, d, label, key, verb) {
    const hit = box(root, 0, w, h, d, x, y, z)
    hit.visible = false
    const center = new T.Vector3()
    hit.getWorldPosition(center)
    const face =
      id === 'panel' || id.startsWith('switch')
        ? new T.Vector3(0, 0, 1).transformDirection(hit.matrixWorld)
        : null
    this.all.push({ hit, id, root, center, label, key, verb, action: verb, face })
  }
  pan(at) {
    return at.clone().sub(this.ear).normalize().dot(this.right)
  }
  refresh() {
    const r = this.run
    this.targets = this.all.filter(({ id }) => r.active(id))
    for (const t of this.targets) {
      t.verb = t.action
      if (t.id === 'aid' && r.stage !== 'run') t.verb = '冷柜断电 · 先合闸'
      if (t.id === 'exit' && r.stage !== 'run') t.verb = '货梯断电 · 先合闸'
      if (t.id === 'panel' && r.stage === 'search') t.verb = '缺少备用电芯'
    }
    this.inserted.visible = this.run.stage !== 'search' && this.run.stage !== 'connect'
    this.switches.forEach(({ led }, i) => {
      led.material = sequence.indexOf(i) < r.chain ? glow(0x74ffb5, 3) : glow(0xff452a, 2.54)
    })
    this.shadow.needsUpdate = true
    this.mirror.invalidate()
  }
  use(target, cam) {
    const { id, root, hit } = target
    const result = this.run.use(id)
    if (!result) return
    if (result === 'pickup') {
      this.particles.absorb(hit, cam)
      root.visible = false
      this.sound.collect(this.run.picked.size)
      this.notify('＋ ' + target.label)
    } else if (['locked', 'offline', 'missing'].includes(result)) {
      this.notify(target.verb)
      this.sound.relay(false)
    } else if (result === 'choice') {
      this.sound.bolt()
    } else {
      this.fx.burst(...this.sparkPoint.toArray(), result === 'run' ? 1.17 : 0.71)
      this.sound.relay(result !== 'trip')
      this.shake(result === 'trip' ? 0.035 : 0.013)
      if (result === 'trip') this.notify('过载跳闸　/　请按铭牌顺序重试')
      if (result === 'switch') this.notify('电芯就位　/　按黄色铭牌顺序合闸')
      if (result === 'run') {
        if (!this.delay) this.sound.releaseGate()
        this.notify(this.delay ? '副闸已落下　/　争取到 5 秒' : '冷柜已解锁！隔离闸正在升起')
      }
    }
    this.refresh()
  }
  flashStun(player) {
    if (!this.flashLeft) return false
    this.flashLeft--
    this.stunUntil = this.time + 3.5
    for (const e of this.enemies) if (e.hp) e.stop(0.32)
    this.fx.burst(player.x, 1.35, player.z, 1.55)
    this.sound.spark()
    this.shake(0.03)
    return true
  }
  damage() {
    this.shake(0.087)
    this.sound.wound()
  }
  objective() {
    const { stage, chain } = this.run
    if (stage === 'search') return ['取走备用电芯', '左侧工作台上的黄色箱子', 'cell']
    if (stage === 'connect') return ['给应急配电柜供电', '到右前方配电柜装入电芯', 'panel']
    if (stage === 'switch')
      return ['依次合闸　' + chain + ' / 3', '2 水泵　→　1 供暖　→　3 货梯', 'switch' + sequence[chain]]
    return [
      '赶回入口货梯',
      this.run.picked.has('aid')
        ? '急救箱已收取　/　援助需 12 件物资'
        : '闸门左侧可取急救箱，援助需 12 件物资',
      'exit',
    ]
  }
  update(dt, player, camera) {
    const r = this.run
    if (!r.live) return
    const t = (this.time += dt)
    const prev = r.left
    r.tick(dt)
    const run = r.stage === 'run',
      elapsed = run ? r.duration - r.left - this.delay : 0
    if (this.delay && run && elapsed >= 0 && r.duration - prev < this.delay) this.sound.releaseGate()
    this.fans(dt, run)
    this.gate.position.y = 2.65 * smoothstep(elapsed, 1.4, 5.19)
    this.alarm.intensity = run ? 4.1 + Math.sin(7.8 * t) * 3.67 : 1.8 + Math.cos(t * 3) * 1.08
    this.service.intensity = run ? 7.7 : 4.25 + Math.cos(t * 32) * 0.143
    this.torch.position.copy(camera.position)
    camera.getWorldDirection(this.torch.target.position).multiplyScalar(4).add(camera.position)
    if (!run && t >= this.nextArc) {
      this.nextArc = t + 3.89
      this.fx.burst(...this.sparkPoint.toArray(), 0.73)
      this.sound.spark()
    }
    if (!run && t >= this.nextHit) {
      this.nextHit = t + 5.32
      this.sound.impact(true)
      this.shake(0.012)
      this.fx.burst(-0.96, 1.25, -4.34, 0.62)
    }
    if (run && Math.ceil(prev) !== Math.ceil(r.left) && r.left < 10) this.sound.warning()
    for (const [i, needle] of this.needles.entries()) {
      const powered = sequence.indexOf(i) < r.chain
      const angle = powered ? -1.62 + 0.046 * Math.sin(t * 8.4 + i) : 2.12
      needle.rotation.z = lerp(needle.rotation.z, angle, 1 - Math.exp(-dt * 8))
    }
    this.switches.forEach(
      ({ lever }, i) =>
        (lever.rotation.x = lerp(
          lever.rotation.x,
          sequence.indexOf(i) < r.chain ? -0.81 : 0.81,
          1 - Math.exp(-dt * 17),
        )),
    )
    this.ear.copy(player)
    this.right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    for (const e of this.enemies) if (t >= this.stunUntil || !e.hp) e.tick(this, t, dt, elapsed, player)
    this.fx.update(dt)
  }
}
