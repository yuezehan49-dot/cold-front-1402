import { roofFight } from './Roof.js'
import { Ward } from './Ward.js'
import { Tactics } from './Tactics.js'
import { checkpoint } from './District.js'
import { equipGuard, breathe } from './People.js'
import { updateBroadcast } from './Broadcast.js'
import { Assignment } from './Assignments.js'
import * as T from 'three'
import { buildNorth, weather } from './NorthArt.js'
import { groundY, sameFloor, move, group, cylinder, ring, pbr, glow, disposeExclusive } from './World.js'
import { ParticleSystem } from './ParticleSystem.js'
import { marker } from './DepotHUD.js'
import { Watcher } from './Watcher.js'
import { Routes, clear, range as distance } from './Pursuit.js'

const el = (id) => document.getElementById(id)
export class SceneNorth {
  constructor(env, run, sound, tell = () => {}, save = () => {}) {
    this.tell = tell
    this.save = save
    this.scene = new T.Scene()
    this.scene.userData.pursuit = true
    this.scene.environment = env
    this.run = run
    this.sound = sound
    this.blocks = []
    this.particles = new ParticleSystem(this.scene)
    buildNorth(this, run.leg)
    this.routes = new Routes(this)
    this.velocity = new T.Vector3()
    this.last = new T.Vector3()
    this.right = new T.Vector3()
    this.from = new T.Vector3()
    this.landing = new T.Vector3()
    this.tin = group(this.scene)
    cylinder(this.tin, pbr(0xb8713b, 0.36, 0.63), 0.061, 0.155, 0, 0, 0)
    for (const y of [-0.076, 0.076]) cylinder(this.tin, pbr(0xaabcc0, 0.22, 0.83), 0.064, 0.01, 0, y, 0)
    this.pulse = ring(this.scene, glow(0xffb443, 2.2), 0.63, 0.012, 0, 0.06, 0)
    this.raiders = run.leg === 1
    const list = this.cab
      ? []
      : this.roof
        ? [4, 1, 3]
        : this.ride
          ? [1, 7, 2, 6]
          : !run.leg
            ? [1, 4, 0, 1, 2]
            : this.raiders
              ? [...run.map.patrol, 0, 6]
              : run.map.patrol
    this.enemies = list.map((index, i) => new Watcher(this.scene, index, i, this.paths[i]))
    if (this.raiders) {
      equipGuard(this.enemies[3], '探照巡兵')
      equipGuard(this.enemies[4], Math.random() < 0.5 ? '清户射手' : '清户队长')
    }
    this.field = new Tactics(this)
    if (!run.leg) this.ward = new Ward(this)
    this.task = new Assignment(this)
    this.reset()
  }
  reset() {
    if (this.patrolLead) {
      this.boss.actor.visible = false
      this.enemies[0] = this.patrolLead
    }
    this.interference = 0
    this.task.reset()
    this.wave = 0
    this.time = 0
    this.cleared = false
    this.whistle = this.blow = this.bruise = -1
    this.hearts = this.run.capacity
    this.hurt = 0
    this.cool = 0
    this.grace = 4
    this.countdown = this.run.alarmSeconds
    this.boarding = 0
    this.onTrain = this.ride
    if (this.ward) this.points[5].verb = '提前迎击追兵'
    if (this.dishes) this.dishes.forEach((dish, i) => (dish.rotation.y = this.run.step > i + 1 ? 2.12 : 0))
    this.expired = false
    this.flash.intensity = 0
    this.pushCool = 0
    this.toss = 0
    this.rattle = 0
    this.warmth = 100
    this.nearHeat = false
    this.scanCool = 0
    this.scanTime = 0
    this.tin.visible = this.pulse.visible = false
    const [x, z] = checkpoint(this.run, this.spawn)
    this.last.set(x, 1.58 + groundY(this, x, z), z)
    this.velocity.setScalar(0)
    this.whiteout = 0
    this.fireNear = this.flareNear = false
    if (this.siren) this.siren.intensity = 0
    for (const e of this.enemies) {
      e.reset()
      const q = e.actor.position
      q.y = e.floor = groundY(this, q.x, q.z)
      e.hidden = e.index === 7
      e.iced = e.index === 3
      e.overboard = 0
      if (this.roof) e.actor.rotation.y = 0
      if (this.ride) e.hp = e.maxHp = this.roof ? [168, 46, 72][e.slot] : 28
      if (e.role.name === '清户队长') e.hp = e.maxHp = 148
    }
    this.ward?.reset()
    this.field.reset()
    this.refresh()
  }
  pan(pos) {
    return (
      ((pos.x - this.last.x) * this.right.x + (pos.z - this.last.z) * this.right.z) /
      Math.max(1, distance(pos, this.last))
    )
  }
  throwCan(p, cam) {
    if (this.toss || this.rattle) return '空罐还在响'
    const dir = cam.getWorldDirection(new T.Vector3())
    dir.y = 0
    dir.normalize()
    const assist = this.task.guideCan(p, dir)
    dir.multiplyScalar(0.14)
    this.from.copy(p)
    this.landing.copy(p)
    for (let i = 0; i < 64; i++) {
      const x = this.landing.x,
        z = this.landing.z
      move(this, this.landing, dir)
      if (Math.hypot(x - this.landing.x, z - this.landing.z) < 0.139) break
    }
    if (assist) this.landing.copy(this.task.bait)
    if (distance(p, this.landing) < 1.65) return '前方有遮挡，换个方向投罐'
    this.landing.y = groundY(this, this.landing.x, this.landing.z) + 0.078
    this.tin.position.copy(this.from)
    this.tin.visible = true
    this.toss = 0.62
    return '已投出空罐　/　等它落地，绕到背后'
  }
  updateCan(dt) {
    if (this.toss) {
      this.toss = Math.max(0, this.toss - dt)
      const u = 1 - this.toss / 0.62
      this.tin.position.lerpVectors(this.from, this.landing, u)
      this.tin.position.y += 3.6 * u * (1 - u)
      this.tin.rotation.z = u * Math.PI * 4
      if (!this.toss) {
        this.rattle = 5
        this.task.landed(this.landing)
        const winch = this.field.objects.find(
          (f) =>
            f.type === 'drop' &&
            !f.done &&
            distance(f.center, this.landing) < 1.08 &&
            clear(this.blocks, f.center, this.landing),
        )
        if (winch) this.tell(this.field.use(winch, this.landing))
        this.pulse.visible = true
        this.pulse.position.copy(this.landing)
        this.run.world.noise(this.run.leg, 14)
        this.sound.lure(this.pan(this.landing))
        for (const e of this.enemies)
          if (distance(e.actor.position, this.landing) < (e.index === 1 ? 18 : 12))
            e.listen(this.landing, 5, true)
      }
    } else if (this.rattle) {
      this.rattle = Math.max(0, this.rattle - dt)
      this.pulse.scale.setScalar(0.35 + (1 - (this.rattle % 1)) * 1.2)
      if (!this.rattle) this.pulse.visible = this.tin.visible = false
    }
  }
  push(p, cam) {
    if (this.pushCool > 0) return '推挡恢复中'
    const forward = cam.getWorldDirection(new T.Vector3())
    forward.y = 0
    forward.normalize()
    let hits = 0
    for (const e of this.enemies) {
      if (!e.hp) continue
      const at = e.actor.position
      const dir = at.clone().sub(p)
      dir.y = 0
      if (
        dir.length() > 2.24 ||
        !sameFloor(this, p, at) ||
        dir.normalize().dot(forward) < 0.33 ||
        !clear(this.blocks, p, at)
      )
        continue
      const heavy = [4, 8].includes(e.index)
      e.stop(heavy ? 0.62 : 1.61)
      dir.multiplyScalar(heavy ? 0.045 : 0.16)
      for (let i = 0; i < 12; i++) move(this, at, dir)
      hits++
    }
    this.pushCool = hits ? 4.2 : 0.67
    this.sound.play(hits ? 'hit' : 'pack', hits ? 0.42 : 0.16, 0.8)
    return hits ? '推开 ' + hits + ' 名感染者' : '面向近处的感染者再推挡'
  }
  refresh() {
    this.goal = this.points[this.run.step]
    if (this.run.platform)
      this.goal.verb = this.cab
        ? this.run.current.verb
        : this.roof
          ? '进入司机室'
          : this.ride
            ? '翻上车顶'
            : this.onTrain
              ? '驾驶除雪车'
              : '迎击两波追兵'
    this.letter = this.roof || this.run.letters.includes(this.run.leg) ? null : this.points[6]
    this.archivePoint = this.roof || this.run.archives.includes(this.run.leg) ? null : this.points[7]
    this.beacon.position.copy(this.task.marker.center).add(new T.Vector3(0, 1.34, 0.3))
  }
  near(p) {
    const available = [
      this.boarding > 0 || this.task.custom || this.ward?.fight ? null : this.goal,
      this.letter,
      this.archivePoint,
    ]
    const close = available
      .filter(Boolean)
      .filter((o) => {
        const q = o.center
        if (distance(q, p) > 2.42 || Math.abs(p.y - q.y) > 2.15) return false
        // Ignore the target's own footprint, never the wall in front of it.
        return clear(
          this.blocks.filter(([l, r, b, t]) => !(q.x > l && q.x < r && q.z > b && q.z < t)),
          p,
          q,
        )
      })
      .sort((a, b) => distance(a.center, p) - distance(b.center, p))[0]
    const prop = this.field.near(p)
    if (prop && (!close || distance(prop.center, p) < distance(close.center, p) - 0.4)) return prop
    return close ?? null
  }
  get coldFactor() {
    return (this.soup ? 1.12 : this.warmth < 25 ? 0.78 : 1) * (1 - this.whiteout * 0.36)
  }
  pulseScan(p) {
    if (this.scanCool > 0) return '脉冲冷却中　' + Math.ceil(this.scanCool) + 's'
    this.scanCool = 12
    this.scanTime = 3.5
    this.sound.radio()
    const parts = []
    if (this.archivePoint) parts.push('残卷 ' + distance(this.archivePoint.center, p).toFixed(0) + 'm')
    if (this.letter) parts.push('信件 ' + distance(this.letter.center, p).toFixed(0) + 'm')
    if (this.heaters?.length) {
      const hd = Math.min(...this.heaters.map((h) => Math.hypot(h.x - p.x, h.z - p.z)))
      parts.push('火桶 ' + hd.toFixed(0) + 'm')
    }
    const ed = Math.min(
      ...this.enemies.filter((e) => e.hp && !e.hidden).map((e) => distance(e.actor.position, p)),
    )
    if (Number.isFinite(ed)) parts.push('最近威胁 ' + ed.toFixed(0) + 'm')
    return '脉冲扫描　/　' + parts.join(' · ')
  }
  warmDrink() {
    if (!this.nearHeat) return '先到橙色火桶或火墙旁煮汤'
    if (this.soup > 0) return '暖流还剩 ' + Math.ceil(this.soup) + ' 秒'
    if (!this.run.stock.spend(1)) return '物资不足，靠近橙色燃烧桶取暖'
    this.warmth = 100
    this.soup = 60
    this.sound.openCan()
    return '物资 −1　/　热汤 60 秒抗寒 · 移速 +12%'
  }
  burst(p) {
    if (this.cool > 0) return false
    this.flash.position.copy(p)
    this.flash.intensity = 88
    this.cool = this.run.cooldown
    this.sound.spark()
    for (const e of this.enemies)
      if (
        e.hp &&
        distance(e.actor.position, p) < 7 &&
        sameFloor(this, p, e.actor.position) &&
        clear(this.blocks, p, e.actor.position)
      )
        e.stop([4, 8].includes(e.index) ? 2 : 4.5)
    return true
  }
  protect(wave = 1) {
    this.wave = wave
    this.boarding = 1
    this.cool = this.grace = 0
    this.sound.releaseGate()
    // The boss takes the patrol leader's slot, including its salvage bit.
    if (wave === 2 && this.run.map?.boss != null) {
      this.patrolLead ??= this.enemies[0]
      this.patrolLead.actor.visible = false
      this.boss ??= new Watcher(this.scene, this.run.map.boss, 0, this.paths[0])
      this.enemies[0] = this.boss
    }
    const slots = wave === 1 ? [1, 4] : [0, 2, 3]
    for (const e of this.enemies) {
      e.reset()
      const j = slots.indexOf(e.slot)
      e.waiting = j < 0
      if (e.waiting) {
        e.actor.visible = false
        e.hp = 0
        continue
      }
      const pos = e.actor.position
      pos.set([-1.24, 1.35, 0][j], 0, [-5.7, -4.15, -1.3][j])
      e.actor.rotation.y = Math.PI
      e.listen(this.last, 10)
    }
  }
  defend(dt, p) {
    const inside = distance(this.goal.center, p) < 7
    const alive = this.enemies.filter((e) => e.hp)
    el('objective').textContent = inside ? '清除车门追兵　' + this.wave + ' / 2' : '返回蓝标 7 米内'
    el('progress').textContent = '左键轻击　/　右键重击　/　Q 闪光'
    if (this.wave === 2 && this.boss?.hp) {
      const boss = this.boss
      const event = updateBroadcast(boss, dt, this.heaters, this.run.gave)
      const pos = boss.actor.position
      if (event === 'melt') {
        this.sound.hiss(1980, 310, 0.92, 0.38, 0, true)
        this.particles.shatter(pos, 1.63)
      } else if (event === 'pulse') {
        this.interference = 0.8
        this.sound.voice('call', boss.index, distance(pos, p), this.pan(pos))
        this.sound.radio()
      }
      const hint = boss.armoured
        ? '引到橙色火桶 2.5 米内融冰'
        : boss.broadcasting
          ? (this.run.gave && boss.stun > 4.5 ? '陈砚拖住了它！' : '') + '绕到背后，按 Z 重击红灯'
          : '广播已断，继续攻击'
      el('objective').textContent = '冻核清道夫　' + Math.ceil(boss.hp) + ' / ' + boss.maxHp
      el('progress').textContent =
        hint + (boss.broadcasting ? '　·　脉冲 ' + Math.ceil(boss.pulseIn) + 's' : '')
    }
    if (alive.length || !inside) {
      this.boarding = 1
      return
    }
    this.boarding = Math.max(0, this.boarding - dt)
    if (this.boarding) return
    if (this.wave === 1) return this.protect(2)
    this.onTrain = true
    this.goal.verb = this.ride === false ? '驾驶除雪车' : this.run.current.verb
    this.sound.dawn()
    el('objective').textContent = '清理前方桥面'
    el('progress').textContent = '靠近北岸列车按 F 接管除雪车'
  }
  update(dt, p, cam, pace, press, brace = false) {
    this.right.set(1, 0, 0).applyQuaternion(cam.quaternion)
    this.velocity
      .subVectors(p, this.last)
      .multiplyScalar(1 / Math.max(0.001, dt))
      .clampLength(0, 4.66)
    this.last.copy(p)
    this.crateDetail?.(p)
    this.updateCan(dt)
    this.pushCool = Math.max(0, this.pushCool - dt)
    this.time += dt
    this.soup = Math.max(0, this.soup - dt)
    this.conditions = this.run.world.read(this.run.leg)
    this.field.tick(dt, p, pace)
    this.hearts = Math.max(0, this.hearts)
    weather(this, p, dt)
    if (this.ride) cam.position.y += 0.012 * Math.sin(this.time * 18.84)
    if (this.run.alarm) {
      const prev = Math.ceil(this.countdown)
      this.countdown = Math.max(0, this.countdown - dt)
      if (prev !== Math.ceil(this.countdown) && prev <= 10) this.sound.warning()
      el('deadline').textContent = '诱导广播重启'
      el('time').textContent = '00:' + String(Math.ceil(this.countdown)).padStart(2, '0')
      if (!this.countdown) {
        this.expired = true
        this.hearts = 0
      }
    }
    if (this.boarding) this.defend(dt, p)
    this.grace = Math.max(0, this.grace - dt)
    this.hurt = Math.max(0, this.hurt - dt)
    this.cool = Math.max(0, this.cool - dt)
    this.scanCool = Math.max(0, this.scanCool - dt)
    this.scanTime = Math.max(0, this.scanTime - dt)
    // Warmth & fire-barrel flicker system
    let nearHeat = this.fireNear
    if (this.heaters) {
      for (const [hi, h] of this.heaters.entries()) {
        const flicker = 5.4 + Math.sin(this.time * 9 + hi * 2.1) * 1.1 + Math.cos(this.time * 15 + hi) * 0.5
        h.light.intensity = flicker
        if (Math.hypot(h.x - p.x, h.z - p.z) < 3.2 && Math.abs(h.y + 1.58 - p.y) < 1.4) nearHeat = true
      }
    }
    this.nearHeat = nearHeat
    const temp = this.conditions.temp
    if (!this.run.alarm && !this.ride) {
      const value = (temp < 0 ? '−' : '+') + Math.abs(temp) + '°C'
      if (el('time').textContent !== value) el('time').textContent = value
    }
    if (nearHeat || temp > 0 || this.soup || this.ride) {
      this.warmth = Math.min(100, this.warmth + (nearHeat ? 16 : 6) * dt)
    } else {
      const chill = this.conditions.chill
      this.warmth = Math.max(8, this.warmth - chill * dt)
    }
    this.flash.intensity *= Math.exp(-10 * dt)
    this.interference = Math.max(0, this.interference - dt)
    this.torch.intensity = 8.6 * (1 - this.interference)
    for (const h of this.heaters) h.light.intensity *= 1 - this.interference * 0.85
    this.torch.position.copy(cam.position)
    cam.getWorldDirection(this.torch.target.position).multiplyScalar(3).add(cam.position)
    this.beacon.intensity = 5 + Math.cos(this.time * 3)
    if (!this.grace) {
      for (const enemy of this.enemies) if (!enemy.waiting) enemy.tick(this, this.time, dt, p, pace)
    } else
      for (const enemy of this.enemies) {
        if (enemy.waiting) continue
        if (enemy.faction === 'raider') breathe(enemy.rig, this.time, dt)
        else enemy.rig?.motion.update(this.time, dt)
      }
    for (const e of this.enemies) {
      if (!e.hp) continue
      const q = e.actor.position
      q.y = e.floor = groundY(this, q.x, q.z)
      if (e.iced && this.heaters.some((h) => distance(h, q) < 2.5 && Math.abs(h.y - q.y) < 1.2))
        this.field.melt(e)
    }
    if (this.roof) {
      roofFight(this, dt, p, brace)
      if (this.cleared) {
        el('objective').textContent = '从天窗返回司机室'
        el('progress').textContent = '追兵已清除　　信件 ' + this.run.letters.length + ' / 5'
      }
    }
    this.task.tick(dt, p, cam, pace, press)
    this.ward?.tick(dt, p)
    if (this.run.leg === 1 && this.run.step === 0 && p.z < 10.3) this.task.ready = true
    if (this.run.leg === 3 && this.run.step === 0 && distance(p, this.goal.center) < 2.7)
      this.task.ready = true
    cam.updateMatrixWorld()
    const focus = this.near(p)
    const point = this.task.marker
    this.beacon.position.copy(point.center).y += 1.34
    marker('trail', cam, point, focus, point.label)
    const event = this.field.objects.find((f) => ['cache', 'rescue'].includes(f.type) && !f.done)
    const other = event && (this.scanTime > 0 || distance(p, event.center) < 12) ? event : this.letter
    marker(
      'aux',
      cam,
      other,
      focus,
      event && event === other
        ? event.label + (event.type === 'cache' ? ' ' + Math.ceil(event.timer) + 's' : '')
        : '信件与补给',
    )
    el('wound').style.opacity = Math.max(0, this.hurt - 0.8) * 0.84
    const wPct = Math.round(this.warmth)
    const wLabel = this.soup
      ? '暖流 ' + Math.ceil(this.soup) + 's'
      : this.nearHeat
        ? '取暖 ' + wPct + '%'
        : wPct < 25
          ? '失温 ' + wPct + '%'
          : '体温 ' + wPct + '%'
    const health =
      '体力  ' +
      '▰ '.repeat(Math.max(0, this.hearts)) +
      '▱ '.repeat(this.run.capacity - this.hearts) +
      '　' +
      wLabel +
      '　闪光 ' +
      (this.cool > 0 ? Math.ceil(this.cool) + 's' : '就绪')
    if (el('health').textContent !== health) el('health').textContent = health
    mapUI(this, p, cam)
    threat(this, p, cam, pace)
  }
  retire() {
    this.mirror?.dispose()
    this.scene.traverse((m) => {
      // InstancedMesh.dispose frees only the per-instance matrix buffer;
      // shared geometry/material stay alive for the next district.
      if (m.isInstancedMesh) m.dispose()
      if (m.isLight) m.shadow?.dispose()
    })
    disposeExclusive(this.scene)
  }
}
function mapUI(area, p, cam) {
  const c = el('radar').getContext('2d')
  const scale = area.ride ? 8.7 : 6.3
  c.clearRect(0, 0, 186, 238)
  c.save()
  c.translate(93, 119)
  c.scale(scale, scale)
  const offset = area.ride || area.raiders ? Math.min(13, Math.max(area.bounds[2] + 12, p.z)) : 0
  c.beginPath()
  c.rect(-93 / scale, -119 / scale, 186 / scale, 238 / scale)
  c.clip()
  c.translate(0, -offset)
  c.fillStyle = '#05151ec2'
  const [l, r, z, Z] = area.bounds
  c.fillRect(l, z, r - l, Z - z)
  c.fillStyle = '#d2e9ed57'
  for (const [x, X, z, Z] of area.blocks) c.fillRect(x, z, X - x, Z - z)
  function dot(pt, color, r) {
    c.beginPath()
    c.arc(pt.x, pt.z, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  for (const h of area.heaters) dot(h, '#ff7b33', 0.56)
  for (const ally of area.field.allies) dot(ally.actor.position, '#a4ed96', 0.57)
  for (const f of area.field.objects)
    if (f.root.visible && (!f.done || f.active))
      dot(f.center, f.type === 'oil' ? '#ec5530' : f.type === 'ice' ? '#95b5f3' : '#f3dc83', 0.43)
  for (const tool of area.field.props) if (tool.root.visible) dot(tool.root.position, '#fff18f', 0.46)
  dot(area.task.marker.center, '#72f1ff', 0.8)
  if (area.letter) dot(area.letter.center, '#ffbd6a', 0.74)
  if (area.archivePoint) dot(area.archivePoint.center, '#5ef2c2', 0.72)
  if (area.scanTime > 0) {
    const r = (3.5 - area.scanTime) * 5.2
    c.beginPath()
    c.arc(p.x, p.z, r, 0, Math.PI * 2)
    c.strokeStyle = 'rgba(114, 241, 255, ' + Math.min(0.85, area.scanTime / 3.5) + ')'
    c.lineWidth = 0.25
    c.stroke()
  }
  for (const e of area.enemies) {
    if (!e.hp || e.hidden) continue
    const pos = e.actor.position,
      a = Math.PI / 2 - e.actor.rotation.y
    if (!e.stun) {
      c.beginPath()
      c.moveTo(pos.x, pos.z)
      const arc = e.index === 0 ? 0.88 : 1.27
      c.arc(pos.x, pos.z, 2.3, a - arc, a + arc)
      c.fillStyle = e.alert ? '#ff573eaf' : '#fab78a55'
      c.fill()
    }
    dot(
      pos,
      e.faction === 'raider' ? '#e497ff' : e.stun ? '#82aaa9' : e.alert ? '#ff361e' : '#fa8877',
      e.alert ? 0.85 : 0.62,
    )
  }
  if (area.rattle) dot(area.landing, '#ffc464', 0.68)
  c.translate(p.x, p.z)
  c.rotate(-cam.rotation.y)
  c.fillStyle = '#fff'
  c.beginPath()
  c.moveTo(0, -1.35)
  c.lineTo(-0.82, 0.94)
  c.lineTo(0, 0.56)
  c.lineTo(0.82, 0.94)
  c.fill()
  c.restore()
}

const advice = {
  瞄准: '躲到掩体后',
  警戒: '避开光束',
  包抄: '拉响警报',
  呼援: '闪光打断',
  蓄力: '横向躲避',
  冲撞: '快横移',
  挥击: '后撤或推挡',
  搜寻: '轻走脱身',
  循声: '趁机绕行',
  巡行: '避开视线',
  眩晕: '趁机通过',
  追击: '利用掩体',
  收势: '拉开距离',
}
function threat(area, p, cam, pace) {
  let primary,
    priority = Infinity
  for (const e of area.enemies) {
    if (!e.hp || e.hidden) continue
    const d = distance(e.actor.position, p)
    const urgent = ['瞄准', '冲撞', '挥击', '呼援', '蓄力'].includes(e.mode)
    const weight = d - (urgent ? 13 : e.alert ? 4 : 0) + (e.stun ? 3 : 0)
    if (weight < priority && (d < 6.5 || e.alert || urgent)) {
      priority = weight
      primary = e
    }
  }
  const box = el('threat')
  box.hidden = !primary
  if (primary) {
    const pos = primary.actor.position,
      d = distance(pos, p)
    box.dataset.level = ['瞄准', '呼援', '挥击', '冲撞', '蓄力'].includes(primary.mode)
      ? 'danger'
      : primary.stun || primary.bait
        ? 'clear'
        : primary.alert
          ? 'hunt'
          : 'idle'
    const turn = Math.atan2(pos.x - p.x, p.z - pos.z) + cam.rotation.y
    el('bearing').style.transform = 'rotate(' + turn + 'rad)'
    el('enemyName').textContent =
      primary.role.name +
      ' ' +
      Math.ceil(primary.hp) +
      '/' +
      primary.maxHp +
      '　' +
      primary.mode +
      '　' +
      d.toFixed(1) +
      ' m'
    const tactic = primary.iced
      ? '重击破冰 / 引到火边'
      : primary.armoured
        ? '引到橙色火桶'
        : primary.broadcasting && primary.stun
          ? '绕背重击红灯'
          : advice[primary.mode]
    el('counter').textContent = tactic + (primary.stun ? '　' + primary.stun.toFixed(1) + ' s' : '')
  }
  const ready = (n) => (n > 0 ? Math.ceil(n) + 's' : '就绪')
  const label = { quiet: '轻步', run: '奔跑', walk: '行走', still: '静止' }[pace]
  const line =
    label +
    '　·　空罐 ' +
    ready(area.rattle + area.toss) +
    '　推挡 ' +
    ready(area.pushCool) +
    '　扫描 ' +
    ready(area.scanCool)
  if (el('tactics').textContent !== line) el('tactics').textContent = line
}
