import { roofPrompt } from './Roof.js'
import * as T from 'three'
import { group, ring, box, rod, glow, pbr, sameFloor } from './World.js'
import { range, clear } from './Pursuit.js'

export const plans = [
  '护送药箱，床边按住 F 输液。到 1204 查验三批访客，答对可拖慢追兵。用 35 秒钉窗拉绊线，守到病人撤走。',
  '找行车记录卡旁的撬棍能开公交侧门，也可从侧巷绕行。清户队守着 017 救护车，可悄悄取车号，也可拉响警报或投喇叭引尸。调频后冲向广播桩。',
  '一层敲开红阀，沿黄线去二层找蓝阀、总阀，三层给机组送电。蒸汽能融冰，配电箱能让积水通电。',
  '沿四段折返坡道上行。在距天线 3 至 16 米处瞄准光环，按住 F 转动天线。白化时按 4 发信号弹，或等风止。',
  '升桥后守住车门，击倒两波追兵。广播体靠近火桶会融冰，绕背重击红灯。驾驶除雪车开路，穿过车厢，从检修梯上车顶。',
]
const el = (id) => document.getElementById(id)
const mint = glow(0x62fff1, 2.1)
const orange = glow(0xff8825, 2.4)
export function carry(stability, dt, pace, hit) {
  return T.MathUtils.clamp(
    stability +
      (pace === 'run' ? -39 : pace === 'still' ? 37 : pace === 'quiet' ? 16 : -3) * dt -
      (hit ? 32 : 0),
    0,
    100,
  )
}
export function signal(p, dir, target) {
  const d = range(p, target)
  return d >= 3 && d <= 16 && target.clone().sub(p).normalize().dot(dir) > 0.996
}
export const steamPhase = (t, i) => (t + i * 2.4) % 5.6
export class Assignment {
  constructor(area) {
    this.area = area
    this.leg = area.run.leg
    this.scope = group(area.scene)
    this.dir = new T.Vector3()
    if (this.leg === 1) {
      this.bait = new T.Vector3(-2, 0.07, -33.25)
    }
    if (this.leg === 2) {
      this.valves = [new T.Vector3(-2, 1.3, 5), new T.Vector3(2, 4.3, -6)]
      this.vents = this.valves.map((v, i) => {
        const col = glow(i ? 0x218dff : 0xee3623, 2)
        const wheel = group(area.scene, v.x, v.y, v.z, i ? -Math.PI / 2 : Math.PI / 2)
        ring(wheel, col, 0.296, 0.037, 0, 0, 0).rotation.x = 0
        rod(wheel, pbr(0x6e7476, 0.4, 0.75), 0.117, [0, 0, -0.74], [0, 0, 0.025])
        for (let k = 0; k < 3; k++)
          box(wheel, col, 0.58, 0.037, 0.036, 0, 0, 0).rotation.z = (k * Math.PI) / 3
        const mist = group(area.scene, v.x, v.y - 1.2, v.z)
        const mat = new T.MeshBasicMaterial({
          color: 0xeef4ff,
          transparent: true,
          opacity: 0.23,
          depthWrite: false,
        })
        for (let j = 0; j < 11; j++) {
          const puff = new T.Mesh(new T.IcosahedronGeometry(1, 1), mat)
          mist.add(puff)
        }
        const warning = ring(area.scene, orange, 1.59, 0.021, v.x, v.y - 1.267, v.z)
        return { wheel, warning, mist }
      })
      ring(this.scope, mint, 0.43, 0.014, 0, 0, 0).rotation.y = Math.PI / 2
      this.scope.children[0].rotation.x = 0
    }
    if (this.leg === 3) {
      this.masts = [new T.Vector3(-7.5, 10.18, -14.35), new T.Vector3(-2.5, 17.68, 14.35)]
      for (const r of [0.36, 0.53]) ring(this.scope, mint, r, 0.017, 0, 0, 0).rotation.x = 0
      for (let j = 0; j < 4; j++)
        box(group(this.scope), orange, 0.04, 0.21, 0.03, 0, 0.6, 0).parent.rotation.z = j * Math.PI * 0.5
    }
    this.reset()
  }
  reset() {
    this.stable = 100
    this.fill = 0
    this.hit = false
    this.diverted = false
    this.ready = false
    this.scope.visible = false
    el('assignment').hidden = true
  }
  get step() {
    return this.area.run.step
  }
  get carry() {
    return this.leg === 0 && this.step === 2
  }
  get divert() {
    return this.leg === 1 && this.step === 1 && !this.diverted && !this.area.raiders
  }
  get repair() {
    return this.leg === 2 && [1, 2].includes(this.step)
  }
  get tune() {
    return this.leg === 3 && [1, 2].includes(this.step)
  }
  get custom() {
    return this.divert || this.repair || this.tune
  }
  get marker() {
    if (this.divert) return { center: this.bait, label: '投罐区' }
    if (this.repair)
      return { center: this.valves[this.step - 1], label: this.step === 1 ? '红阀 · 挥击' : '蓝阀 · 挥击' }
    if (this.tune)
      return { center: this.masts[this.step - 1], label: this.step === 1 ? '东向信标' : '西向信标' }
    return this.area.goal
  }
  guideCan(p, dir) {
    if (!this.divert || range(p, this.bait) > 10.6 || range(p, this.bait) < 1.7) return false
    const d = this.bait.clone().sub(p).setY(0).normalize()
    return d.dot(dir) > 0.93 && clear(this.area.blocks, p, this.bait)
  }
  landed(pt) {
    if (!this.divert) return
    if (range(pt, this.bait) <= 1.9) {
      this.diverted = true
      this.area.refresh()
      this.area.sound.relay(true)
    } else this.area.rattle = 0.8
  }
  strike(p, dir, reach) {
    if (!this.repair || this.ready) return false
    const q = this.marker.center
    if (
      range(p, q) > reach ||
      !clear(this.area.blocks, p, q) ||
      q.clone().sub(p).setY(0).normalize().dot(dir) < 0.54
    )
      return false
    this.ready = true
    this.area.sound.hiss(1240, 164, 0.84, 0.42, 0, true)
    return true
  }
  show(text, fraction = 1, warn = false) {
    const node = el('assignment')
    node.hidden = false
    node.classList.toggle('warn', warn)
    if (node.firstElementChild.textContent !== text) node.firstElementChild.textContent = text
    node.lastElementChild.style.transform = 'scaleX(' + T.MathUtils.clamp(fraction, 0, 1) + ')'
  }
  tick(dt, p, cam, pace, press) {
    const a = this.area,
      t = a.time
    this.scope.visible = this.custom
    if (this.custom) this.scope.position.copy(this.marker.center)
    cam.getWorldDirection(this.dir)
    if (this.vents)
      for (const [i, { wheel, mist, warning }] of this.vents.entries()) {
        const done = this.step > i + 1
        const u = steamPhase(t, i),
          hot = u >= 3.7
        if (!done && hot && !mist.visible && range(p, wheel.position) < 7)
          a.sound.hiss(2200, 470, 1.54, 0.53, 0, true, 0.9, 2700, a.pan(wheel.position))
        wheel.rotation.z = done ? 1.3 : 0.015 * Math.sin(63 * t)
        warning.visible = !done && u > 2.35
        mist.visible = !done && hot
        if (!mist.visible) continue
        for (const e of a.field.around(wheel.position, 1.85)) {
          a.field.melt(e)
          if (!e.armoured) e.hp = Math.max(0, e.hp - dt * 55)
        }
        if (!a.grace && range(wheel.position, p) < 1.59 && sameFloor(a, wheel.position, p, 1.8) && !a.hurt) {
          a.hearts = Math.max(0, a.hearts - 1)
          a.hurt = 1.64
          a.sound.wound()
        }
        for (const [j, m] of mist.children.entries()) {
          const v = (t * 0.95 + j / 11) % 1
          m.position.set((i ? -1 : 1) * 0.97 * v, 0.14 + v * 2.21, 0.39 * Math.sin(j * 2.9 + t))
          m.scale.setScalar(0.21 + 0.24 * v)
        }
      }
    if (this.carry) {
      this.stable = carry(this.stable, dt, pace, a.hurt > 1.56 && !this.hit)
      this.hit = a.hurt > 1
      const close = a.near(p) === a.goal
      const can = close && this.stable >= 55 && press
      this.fill = Math.max(0, this.fill + dt * (can ? 0.77 : -0.45))
      this.show(
        can
          ? '输液中 · 保持 F'
          : this.stable < 55
            ? '药箱震动 · 停步回稳至 55%'
            : close
              ? '按住 F 输液'
              : '药箱稳定度 ' + Math.floor(this.stable) + '% · 步行护送',
        can ? this.fill : this.stable / 100,
        this.stable < 55,
      )
      if (this.fill >= 1) this.ready = true
    } else if (this.divert) {
      const can = this.guideCan(p, this.dir.setY(0).normalize())
      this.show(
        a.toss ? '等待空罐落地' : can ? '目标已锁定 · F 或 R 投罐' : '朝向光圈 · 距离 2 至 10 米',
        can ? 1 : 0.32,
        !can,
      )
    } else if (this.leg === 1 && this.step === 1) this.show('偷取车号 · 轻走绕行 / 警报引尸 / 正面突入')
    else if (this.repair) {
      const u = steamPhase(t, this.step - 1)
      this.show(
        u > 3.7 ? '热汽喷发 · 退至圈外' : u > 2.35 ? '橙圈预警 · 快撤' : '靠近发光阀 · F 敲击',
        u > 3.7 ? (5.6 - u) / 1.9 : 1 - u / 3.7,
        u > 2.35,
      )
    } else if (this.tune) {
      this.scope.quaternion.copy(cam.quaternion)
      const q = this.marker.center,
        d = range(p, q),
        locked = signal(p, this.dir, q) && clear(a.blocks, p, q) && Math.abs(q.y - p.y) < 5
      a.dishes[this.step - 1].rotation.y = this.fill * 2.12
      this.fill = T.MathUtils.clamp(this.fill + (locked && press ? 0.79 : -0.41) * dt, 0, 1)
      this.show(
        d < 3
          ? '距离太近 · 后退至 3 米外'
          : d > 16
            ? '靠近至 16 米内'
            : !locked
              ? '瞄准空中的青色光环'
              : press
                ? '旋转天线 ' + Math.round(this.fill * 100) + '%'
                : '已对准 · 按住 F',
        this.fill,
        !locked,
      )
      if (this.fill >= 1) this.ready = true
    } else if (a.roof) roofPrompt(this)
    else if (a.cab) this.show('接通电台 · 决定后车如何过桥')
    else if (a.ride) this.show('前往设备车检修梯 · F 关门 / 释放干冰', (15 - p.z) / 29)
    else if (a.whiteout > 0.3) this.show('白化风雪 · 按 4 照明或暂避', a.whiteout, true)
    else if (a.boarding)
      this.show(
        '第 ' + a.wave + ' 波　/　剩余 ' + a.enemies.filter((e) => e.hp).length + ' 名追兵',
        a.enemies.filter((e) => e.hp).length / (a.wave === 1 ? 2 : 3),
      )
    else el('assignment').hidden = true
  }
}
