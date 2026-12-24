import * as T from 'three'
import { groundY, sameFloor, group, move, box, rod, cylinder, glow, ring, ellipsoid, light } from './World.js'
import { clear, range, Routes } from './Pursuit.js'
import { harm, neighbour } from './People.js'
import { items } from './DecalTextureFactory.js'

const fire = glow(0xff6322, 3.3),
  signal = glow(0x65ffee, 2.4),
  iron = 0x313c42
const busUnlocked = 1 << 5 // bits 1…4 store one-off event rewards
const specs = {
  hatch: ['公交侧门', '用撬棍或 1 零件开门'],
  alarm: ['巡逻车', '拉响警报 · 10 秒'],
  oil: ['红油桶', '拧开油阀'],
  electric: ['配电箱', '接通水洼 · 6 秒'],
  drop: ['悬吊冰锥', '松开绞盘'],
  freeze: ['干冰管', '放气冻结追兵'],
  gate: ['气动隔门', '关闭隔门'],
  board: ['窗框', '钉上木板'],
  wire: ['走廊', '拉起绊线'],
  cache: ['应急箱', '拆锁取补给'],
  rescue: ['被困的邻居', '递出 1 件物资'],
}
export const tools = [
  ['火瓶', 1, '花生油 ×1 或物资 ×2，点火 8 秒'],
  ['喇叭', 2, '延迟 3 秒，持续诱敌 7 秒'],
  ['捕兽夹', 1, '放在脚边，定身 4 秒'],
  ['信号弹', 2, '照明 15 秒，驱散白化，点燃油渍'],
]
export function pay(run, id) {
  const spec = tools[id]
  if (!spec || run.kit.parts < spec[1]) return false
  if (id === 0) {
    const { stock } = run,
      oil = stock.lots.find((l) => l.cents === Math.round(items.oil[3] * 100) && l.amount)
    if (oil) {
      oil.amount--
      stock.total--
      stock.value = (Math.round(stock.value * 100) - oil.cents) / 100
    } else if (!stock.spend(2)) return false
  }
  run.kit.parts -= spec[1]
  return true
}
function fixture(a, [type, x, z]) {
  const h = groundY(a, x, z)
  const root = group(a.scene, x, h, z)
  const on = group(root),
    off = group(root)
  const info = specs[type]
  const f = {
    type,
    root,
    on,
    off,
    center: new T.Vector3(x, h + 0.85, z),
    label: info?.[0],
    verb: info?.[1],
    key: 'F',
    radius: 2.02,
  }
  if (type === 'hatch') {
    for (const s of [-1, 1]) {
      box(off, 0x385f59, 0.15, 2.88, 1.2, -0.11, 1.44, s * 0.6)
      box(off, iron, 0.17, 1.45, 0.94, -0.11, 1.92, s * 0.6)
      box(off, 0xe0ad36, 0.18, 0.14, 1.2, -0.11, 0.89, s * 0.6)
      box(off, signal, 0.2, 0.36, 0.05, -0.11, 1.35, s * 0.12)
    }
    f.block = a.busDoor
  } else if (type === 'gate') {
    for (const s of [-1, 1]) {
      box(on, 0x395358, 0.91, 2.37, 0.13, s * 0.46, 1.17, 0)
      box(on, iron, 0.61, 0.53, 0.16, s * 0.45, 1.54, 0)
      box(on, fire, 0.85, 0.06, 0.16, s * 0.45, 0.94, 0)
    }
    for (const s of [-1, 1]) box(root, signal, 0.16, 0.16, 0.41, s * 0.85, 1.25, 0)
    f.block = [-2, 2, z - 0.34, z + 0.34]
  } else if (type === 'oil') {
    cylinder(root, 0xa02c1e, 0.38, 1, 0, 0.5, 0)
    for (let j of [0.08, 0.48, 0.92]) cylinder(root, iron, 0.405, 0.058, 0, j, 0)
    box(root, 0xe0be85, 0.28, 0.2, 0.08, 0, 0.71, 0.36)
    ellipsoid(on, 0x160f0d, 2, 0.014, 1.6, 0, 0.023, 0)
    ring(on, fire, 1.8, 0.017, 0, 0.052, 0)
  } else if (type === 'board') {
    for (let s of [-1, 1]) box(root, iron, 0.1, 2.3, 0.14, s * 1.28, 1.16, 0)
    for (let i = 0; i < 4; i++)
      box(on, 0x9b6235, 2.64, 0.27, 0.09, 0, 0.4 + 0.42 * i, 0.08).rotation.z = 0.09 * Math.sin(i * 3.7)
    box(off, signal, 2.64, 0.06, 0.1, 0, 0.08, 0)
  } else if (type === 'wire') {
    for (const s of [-1, 1]) cylinder(root, iron, 0.056, 0.64, s * 2.65, 0.32, 0)
    box(on, fire, 5.3, 0.028, 0.028, 0, 0.23, 0)
    box(off, signal, 5.3, 0.025, 0.025, 0, 0.04, 0)
  } else if (type === 'electric' || type === 'ice') {
    ellipsoid(root, type === 'ice' ? 0x739cba : 0x18262b, 2.12, 0.029, 2.12, 0, 0.021, 0)
    for (let j = 0; j < 10; j++) {
      const r = j * 2.39
      rod(
        root,
        type === 'ice' ? 0xc5e2ea : 0x223940,
        0.018,
        [0, 0.05, 0],
        [Math.cos(r) * 1.89, 0.05, Math.sin(r) * 1.89],
      )
    }
    if (type === 'electric') {
      box(root, 0xb78435, 0.49, 1.17, 0.47, 0, 0.586, 0)
      box(root, signal, 0.36, 0.13, 0.49, 0, 0.88, 0)
      ring(on, signal, 2.1, 0.029, 0, 0.084, 0)
    } else ellipsoid(on, 0x0c1c2b, 2.12, 0.05, 2.12, 0, 0.04, 0)
  } else if (type === 'drop') {
    rod(root, iron, 0.045, [-2, 4.1, 0], [2, 4.1, 0])
    for (let i = -2; i <= 2; i++)
      cylinder(off, 0x94bbc5, 0.19, 1.33 + Math.cos(i) * 0.76, i * 0.34, 3.28, 0, 0.009, 6)
    ring(root, fire, 1.7, 0.023, 0, 0.05, 0)
    box(root, 0x804128, 0.34, 0.94, 0.3, 0, 0.47, 0)
  } else if (type === 'freeze') {
    cylinder(off, 0x56b5bf, 0.121, 1.48, 0, 0.74, 0)
    for (const y of [0.16, 0.88, 1.26]) ring(off, signal, 0.121, 0.025, 0, y, 0)
    ring(on, signal, 0.55, 0.043, 0, 0.04, 0)
  } else if (type === 'cache' || type === 'rescue') {
    box(root, 0x806a3e, 0.77, 0.49, 0.6, 0, 0.25, 0, 0.03)
    box(off, signal, 0.72, 0.047, 0.61, 0, 0.52, 0)
  }
  return f
}
function prop(a, id) {
  const root = group(a.scene)
  if (id === 0) {
    cylinder(root, 0x4f6634, 0.065, 0.22, 0, 0.11, 0)
    cylinder(root, 0x40532a, 0.026, 0.11, 0, 0.27, 0)
    box(root, fire, 0.04, 0.11, 0.046, 0, 0.36, 0)
  } else if (id === 1) {
    box(root, iron, 0.29, 0.2, 0.19, 0, 0.13, 0, 0.02)
    rod(root, 0xb5ad8a, 0.11, [0, 0.18, 0.05], [0, 0.19, 0.34], 0.036)
    box(root, fire, 0.059, 0.04, 0.02, 0.09, 0.19, 0.106)
  } else if (id === 2) {
    ring(root, iron, 0.36, 0.038, 0, 0.04, 0)
    for (let j = 0; j < 12; j++)
      cylinder(
        root,
        0xb4afb0,
        0.007,
        0.137,
        0.32 * Math.sin(j * 0.524),
        0.082,
        0.32 * Math.cos(j * 0.524),
        0.052,
        4,
      )
  } else cylinder(root, signal, 0.041, 0.41, 0, 0.22, 0)
  const fx = group(root)
  ring(fx, id === 0 ? fire : signal, [2.28, 0.7, 0.45, 1.32][id], 0.024, 0, 0.061, 0)
  if (!id)
    for (let i = 0; i < 19; i++) {
      const k = i * 2.4
      cylinder(
        fx,
        i % 3 ? fire : glow(0xffbc53, 2.5),
        0.009,
        1,
        0.39 * Math.sqrt(i) * Math.cos(k),
        0.45,
        0.39 * Math.sqrt(i) * Math.sin(k),
        0.23,
        6,
      )
    }
  const lamp = [0, 3].includes(id)
    ? light(root, id === 0 ? 0xff6227 : 0x98edff, 0, id === 0 ? 6 : 10, 0, 0.72, 0)
    : null
  root.visible = false
  return { root, fx, lamp, id }
}
export class Tactics {
  constructor(a) {
    this.a = a
    this.objects = a.fixtures.map((f) => fixture(a, f))
    this.props = tools.map((_, i) => prop(a, i))
    this.allies = []
    const leg = a.run.leg
    if (!leg) {
      this.allies.push(
        neighbour(a, '老周', 2, -7.12, 3.27, 0x575142),
        neighbour(a, '小满', 1, 1.47, 9.36, 0xc95532, 0.68),
      )
    }
    if (leg === 1 && a.run.gave) this.allies.push(neighbour(a, '陈砚', 0, 1.95, 12.43, 0xb58529, 1, true))
    if (leg === 4 && !a.ride) this.allies.push(neighbour(a, '周岚', 1, 1.73, 9.65, 0x307b79))
    for (const ally of this.allies) {
      Object.assign(ally, {
        type: 'talk',
        label: ally.name,
        verb: '交谈',
        center: ally.actor.position,
        key: 'F',
        radius: 1.62,
      })
    }
    if (leg && !a.ride) {
      const [x, z] = [null, [-4, -24], [-7, 7], [-6, 6], [7, 12]][leg]
      const help = leg !== 3 && Math.random() < 0.5
      const event = fixture(a, [help ? 'rescue' : 'cache', x, z])
      if (help) event.person = neighbour(a, '受困邻居', 2, x + 0.65, z, 0x575d75)
      this.objects.push(event)
    }
  }
  reset() {
    const a = this.a
    this.a.soup = 0
    for (const ally of this.allies) {
      ally.actor.position.copy(ally.start)
      ally.cd = 0
      if (ally.name === '陈砚' && a.run.step >= 2) ally.actor.position.set(a.last.x, 0, a.last.z + 1.6)
    }
    for (const obj of this.objects) {
      if (obj.type === 'gate') this.open(obj)
      obj.active = false
      obj.timer = 0
      obj.done = false
      obj.root.visible = true
      obj.on.visible = false
      obj.off.visible = true
      obj.off.position.y = 0
      if (obj.type === 'hatch' && a.run.claimed & busUnlocked) this.pry(obj)
      if (['rescue', 'cache'].includes(obj.type)) {
        obj.timer = obj.type === 'cache' ? 45 : Infinity
        obj.done = !!(a.run.claimed & (1 << a.run.leg))
        obj.root.visible = !obj.done
        if (obj.person) obj.person.actor.visible = !obj.done
      }
    }
    for (const tool of this.props) {
      tool.root.visible = false
      if (tool.lamp) tool.lamp.intensity = 0
    }
  }
  removeBarrier(f) {
    const a = this.a,
      index = a.blocks.indexOf(f.block)
    if (index >= 0) {
      a.blocks.splice(index, 1)
      a.routes = new Routes(a)
    }
  }
  pry(f) {
    this.removeBarrier(f)
    f.done = true
    f.root.visible = false
  }
  open(f) {
    this.removeBarrier(f)
    f.active = false
    f.verb = specs.gate[1]
  }
  near(p) {
    const a = this.a
    return [...this.objects, ...this.allies]
      .filter(
        (f) =>
          f.label &&
          !f.done &&
          (!['board', 'wire'].includes(f.type) || a.ward?.prep > 0) &&
          range(p, f.center) < f.radius &&
          sameFloor(a, p, f.center) &&
          (f.block || clear(a.blocks, p, f.center)),
      )
      .sort((l, r) => range(l.center, p) - range(r.center, p))[0]
  }
  use(f, p) {
    const a = this.a,
      { run } = a
    if (f.done) return ''
    if (f.type === 'talk') {
      if (f.name === '老周' && a.ward?.prep) {
        const window = this.objects.find((o) => o.type === 'board' && !o.done)
        if (!window) return '老周：“两边都封上了。盯着走廊！”'
        this.use(window, p)
        return '老周：“' + (window.center.x < 0 ? '西' : '东') + '边这扇窗我替你钉上了，去守另一边！”'
      }
      const talk = {
        小满: '值班台上是妈妈的字。护士推车在左边门后，输液时慢一点。',
        老周: '记好了，先供暖，再病床，最后窗边。戴灯帽的陈砚才知道糖纸的事。',
        陈砚: '别停下！我能替你拦住一个。警车在公交出口左侧。',
        周岚: '守住车门就去开除雪车。绿色箭头指着能走的半边桥，别往水泥墩上撞。',
      }
      return f.name + '：“' + talk[f.name] + '”'
    }
    if (f.type === 'hatch') {
      if (!run.archives.includes(1)) {
        if (run.kit.parts < 1) return '缺零件。行车记录卡旁有一把撬棍。'
        run.kit.parts--
      }
      this.pry(f)
      run.claimed |= busUnlocked
      a.sound.bolt()
      a.save()
      return (run.archives.includes(1) ? '撬棍打开侧门' : '零件 −1 · 侧门已打开') + '，可从侧巷绕行'
    }
    if (f.type === 'gate') {
      if (f.active) {
        this.open(f)
        a.sound.releaseGate()
        return '气动门已打开'
      }
      if (
        [p, ...a.enemies.filter((e) => e.hp).map((e) => e.actor.position)].some(
          (q) => Math.abs(q.z - f.center.z) < 0.39,
        )
      )
        return '门口有阻挡，走过门框再关门'
      a.blocks.push(f.block)
      a.routes = new Routes(a)
      f.verb = '打开隔门'
      f.timer = 15
      a.sound.releaseGate()
    } else if (f.type === 'rescue' || f.type === 'cache') {
      if (f.type === 'rescue' && !run.stock.spend(1)) return '需要 1 件物资'
      if (f.type === 'rescue') run.world.event(run.leg, 'rescue')
      run.claimed |= 1 << run.leg
      run.kit.parts += 3
      run.stock.store('oil', 1)
      f.done = true
      f.root.visible = false
      if (f.person) f.person.actor.visible = false
      a.save()
      a.sound.collect()
      return '拿到花生油 ×1、零件 ×3'
    } else if (f.type === 'alarm') {
      f.timer = 10
      f.done = true
      run.world.event(run.leg, 'broadcast')
      this.call(f.center, 10, 27)
      a.sound.siren()
    } else if (f.type === 'electric') {
      f.timer = 6
      a.sound.spark()
      f.done = true
    } else if (f.type === 'drop') {
      f.timer = 0.68
      f.done = true
      a.sound.bolt()
    } else if (f.type === 'freeze') {
      f.timer = 5
      f.done = true
      a.sound.hiss(2300, 190, 1, 0.33, 0, true)
      for (const e of this.around(f.center, 6)) e.stop(5)
      a.particles.shatter(f.center, 0.43)
    } else if (f.type === 'oil' || f.type === 'board' || f.type === 'wire') {
      f.done = true
      a.sound.bolt()
    }
    f.active = true
    return {
      alarm: '车警报响了 · 10 秒',
      board: '已封窗，拦住这一侧的追兵',
      wire: '绊线就位',
      oil: '油渍已铺开 · 按 1 或 4 点燃',
      gate: '隔门关闭 15 秒',
      drop: '快离开橙圈！',
      freeze: '附近追兵冻结 5 秒',
      electric: '电流已接通 · 快离开水洼',
    }[f.type]
  }
  strike(p, dir, reach, heavy) {
    const f = this.objects.find(
      (f) =>
        !f.done &&
        ['alarm', 'electric', 'freeze', 'drop', ...(heavy ? ['oil'] : [])].includes(f.type) &&
        range(p, f.center) < reach + 0.5 &&
        sameFloor(this.a, p, f.center) &&
        clear(this.a.blocks, p, f.center) &&
        f.center.clone().sub(p).setY(0).normalize().dot(dir) > 0.38,
    )
    if (!f) return false
    this.a.tell(this.use(f, p))
    return true
  }
  around(pos, r) {
    return this.a.enemies.filter(
      (e) =>
        e.hp &&
        range(pos, e.actor.position) < r &&
        sameFloor(this.a, pos, e.actor.position) &&
        clear(this.a.blocks, pos, e.actor.position),
    )
  }
  melt(e) {
    if (!e.iced) return
    e.iced = false
    if (e.rig?.fx?.shell) e.rig.fx.shell.opacity = 0
    e.stop(2.4)
    this.a.particles.shatter(e.actor.position, 1.24)
  }
  call(pos, duration, radius) {
    for (const e of this.a.enemies)
      if (e.hp && range(pos, e.actor.position) < radius) e.listen(pos, duration, true)
  }
  throw(id, p, cam) {
    const a = this.a,
      tool = this.props[id]
    if (tool.root.visible) return '同类工具仍在生效'
    const dir = cam.getWorldDirection(new T.Vector3())
    const steps = id === 2 ? 0 : Math.round(T.MathUtils.clamp(64 + 80 * dir.y, 12, 64))
    dir.setY(0).normalize().multiplyScalar(0.14)
    const dest = p.clone()
    for (let j = 0; j < steps; j++) {
      const old = dest.clone()
      move(a, dest, dir)
      if (range(old, dest) < 0.139) break
    }
    if (id !== 2 && range(p, dest) < 0.75) return '前面有掩体，换个角度'
    if (!pay(a.run, id)) return '制作' + tools[id][0] + '需要 ' + tools[id][1] + ' 零件 · ' + tools[id][2]
    dest.y = groundY(a, dest.x, dest.z) + 0.025
    const flight = id === 2 ? 0 : 0.52
    Object.assign(tool, { age: -flight, dest, from: p.clone(), active: false })
    tool.root.position.copy(p)
    tool.root.visible = true
    tool.fx.visible = false
    a.save()
    a.sound.play('pack', 0.4, 1.13)
    return tools[id][0] + ' · ' + tools[id][2]
  }
  toolsTick(dt, p) {
    const a = this.a
    a.flareNear = a.fireNear = false
    for (const o of this.props) {
      const { root, fx, id, lamp, dest } = o
      if (!root.visible) continue
      const t = (o.age += dt)
      if (t < 0) {
        const v = 1 + t / 0.52
        root.position.lerpVectors(o.from, dest, v)
        root.position.y += 3.6 * v * (1 - v)
        root.rotation.z = v * Math.PI * 2
        continue
      }
      root.position.copy(dest)
      root.rotation.z = 0
      if (t >= [8, 10, 65, 15][id]) {
        root.visible = false
        if (lamp) lamp.intensity = 0
        continue
      }
      if (id === 1 && t < 3) continue
      if (!o.active) {
        o.active = true
        if (id === 1 || id === 3) a.run.world.noise(a.run.leg, id === 1 ? 38 : 17)
        fx.visible = true
        if (id === 0 || id === 3) {
          a.sound.hiss(850, 130, 0.76, 0.38, 0, true)
          for (const f of this.objects)
            if (
              f.type === 'oil' &&
              f.active &&
              range(f.center, dest) < 2.9 &&
              sameFloor(a, dest, f.center) &&
              clear(a.blocks, dest, f.center)
            ) {
              f.active = false
              f.root.visible = false
              for (const e of this.around(f.center, 5)) harm(a, e, 200)
              a.particles.shatter(f.center, 0.14)
              a.flash.position.copy(f.center)
              a.flash.intensity = 145
              a.sound.play('woodhit', 0.8, 0.41)
              a.tell('油桶爆燃')
            }
        }
      }
      if (lamp) lamp.intensity = (id ? 27 : 12) * (1 + 0.19 * Math.sin(t * 31))
      if (id === 0) {
        a.fireNear = range(dest, p) < 3.2 && sameFloor(a, dest, p) && clear(a.blocks, dest, p)
        fx.children.forEach((m, i) => {
          if (i) m.scale.y = 0.85 + Math.sin(t * 14 + i) * 0.36
        })
        for (const e of this.around(dest, 2.3)) {
          this.melt(e)
          harm(a, e, dt * 43)
        }
      } else if (id === 1) {
        fx.scale.setScalar(1 + (t % 1))
        if ((t - 3) % 1 < dt) {
          a.sound.lure(a.pan(dest))
          this.call(dest, 1.65, 19)
        }
      } else if (id === 2) {
        const target = this.around(dest, 0.93)[0]
        if (target) {
          harm(a, target, 33, 4)
          root.visible = false
          a.sound.bolt()
          a.tell('捕兽夹触发 · 定身 4 秒')
        }
      } else {
        a.flareNear = range(p, dest) < 10
        for (const e of this.around(dest, 6))
          if ([0, 1].includes(e.index) || e.faction === 'raider') e.stop(0.55)
      }
    }
  }
  tick(dt, p, pace) {
    const a = this.a
    for (const ally of this.allies) ally.tick(dt, p)
    for (const f of this.objects) {
      const q = f.center,
        d = range(q, p)
      f.on.visible = f.active
      f.off.visible = !f.active
      if (f.person && !f.done) f.person.tick(dt, p)
      if (f.type === 'cache' && !f.done) {
        f.timer = Math.max(0, f.timer - dt)
        if (!f.timer) {
          f.done = true
          f.root.visible = false
        }
      }
      if (f.type === 'ice') {
        if (
          !f.active &&
          ((d < 2.1 && sameFloor(a, q, p) && pace === 'run') ||
            this.around(q, 2.1).some((e) => e.index === 4))
        ) {
          f.active = true
          a.sound.play('woodhit', 0.59, 0.5)
          a.particles.shatter(q, 0)
        }
        if (f.active) {
          for (const e of this.around(q, 1.9)) harm(a, e, 210)
          if (d < 1.8 && sameFloor(a, q, p) && !a.hurt && pace !== 'quiet') {
            a.hurt = 1.64
            a.hearts--
            a.sound.wound()
            a.tell('冰面破裂 · 按住 C 轻走')
          }
        }
        continue
      }
      if (!f.active) continue
      if (f.type === 'wire') {
        const victims = this.around(q, 2.7).filter((e) => Math.abs(e.actor.position.z - q.z) < 0.87)
        if (victims.length) {
          for (const e of victims) harm(a, e, 45, 4)
          f.active = false
          a.sound.bolt()
        }
      }
      if (!f.timer) continue
      f.timer = Math.max(0, f.timer - dt)
      if (f.type === 'alarm') {
        a.siren.intensity = f.timer && Math.sin(15 * f.timer) > 0 ? 27 : 0
        if (f.timer % 1 < dt) {
          this.call(q, 1.6, 24)
          a.sound.lure(a.pan(q))
        }
      }
      if (f.type === 'electric') {
        for (const e of this.around(q, 2.16)) {
          this.melt(e)
          harm(a, e, dt * 52, 1)
        }
        if (d < 2.14 && sameFloor(a, q, p) && f.timer < 5.12 && !a.hurt) {
          a.hearts--
          a.hurt = 1.64
          a.sound.wound()
        }
      }
      if (f.type === 'drop') {
        f.off.visible = true
        f.off.position.y = -2.6 * (1 - f.timer / 0.68) ** 2
        if (!f.timer) {
          for (const e of this.around(q, 1.86)) harm(a, e, 200)
          if (d < 1.72 && sameFloor(a, q, p) && !a.hurt) {
            a.hearts--
            a.hurt = 1.64
            a.sound.wound()
          }
          a.particles.shatter(q, 0.15)
          f.root.visible = false
        }
      }
      if (!f.timer) {
        if (f.type === 'gate') this.open(f)
        f.active = false
      }
    }
    this.toolsTick(dt, p)
  }
}
