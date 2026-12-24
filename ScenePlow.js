import * as T from 'three'
import { Plow, bridgeLength, roadblocks, snowBanks, lane } from './Plow.js'
import {
  group,
  box,
  plane,
  rod,
  ring,
  cylinder,
  ellipsoid,
  light,
  glow,
  pbr,
  random,
  batch,
  obstacle,
  disposeExclusive,
} from './World.js'
import { skyDome } from './SkyDome.js'
import { banner } from './DecalTextureFactory.js'
import { ParticleSystem } from './ParticleSystem.js'
import { marker } from './DepotHUD.js'

const steel = pbr(0x303f49, 0.55, 0.62),
  black = 0x171d23,
  paint = pbr(0xdb6921, 0.42, 0.36),
  snow = 0xc6dae1
const amber = glow(0xff8d23, 2.5),
  mint = glow(0x78ffe2, 2),
  white = glow(0xe7f3ff, 2.6)
const el = (id) => document.getElementById(id)
function board(g, x, y, z, w, head, sub, bg = '#143f42') {
  box(g, steel, w + 0.14, w * 0.25 + 0.14, 0.12, x, y, z - 0.09)
  plane(g, banner(head, sub, bg, '#fffaee'), w, w * 0.25, x, y, z)
}
function snowplough(a) {
  const rig = group(a.scene),
    g = group(rig),
    glass = pbr(0x234651, 0.13, 0.48)
  box(g, black, 2.32, 0.6, 4.54, 0, 0.79, 3.04, 0.08)
  box(g, paint, 2.48, 0.58, 4.63, 0, 1.18, 3.08, 0.09)
  box(g, steel, 2.25, 0.64, 1.44, 0, 1.7, 1.66, 0.07)
  box(g, paint, 2.28, 0.13, 1.58, 0, 2.04, 1.67, 0.04)
  box(g, glass, 2.24, 1.55, 2.05, 0, 2.25, 3.49, 0.11)
  box(g, paint, 2.43, 0.19, 2.23, 0, 3.11, 3.49, 0.045)
  box(g, snow, 2.38, 0.08, 2.18, 0, 3.23, 3.49, 0.03)
  box(g, paint, 2.24, 0.45, 2.12, 0, 1.64, 3.48, 0.03)
  board(g, 0, 1.19, 5.68, 1.58, '北岸  06', '桥 面 养 护', '#87371a')
  for (let j = -3; j <= 3; j++) box(g, black, 0.11, 0.42, 1.36, j * 0.23, 1.87, 4.92)
  // Rear glazing, wiper, work lamps and bumper stay in view from the chase camera.
  box(g, paint, 0.084, 1.19, 0.085, 0, 2.43, 4.52)
  rod(g, black, 0.021, [0.76, 1.89, 4.58], [0.37, 2.45, 4.58])
  rod(g, black, 0.027, [0.18, 2.37, 4.59], [0.64, 2.56, 4.59])
  box(g, steel, 2.93, 0.24, 0.32, 0, 0.68, 5.53, 0.04)
  a.rotors = []
  a.locks = []
  for (const s of [-1, 1]) {
    for (const z of [2.5, 4.51]) box(g, paint, 0.12, 1.55, 0.14, s * 1.088, 2.29, z)
    for (const z of [1.56, 4.53]) {
      const wheel = group(rig, s * 1.16, 0.67, z)
      rod(wheel, black, 0.63, [-0.29, 0, 0], [0.29, 0, 0])
      rod(wheel, steel, 0.41, [-0.32, 0, 0], [0.32, 0, 0])
      rod(wheel, paint, 0.23, [-0.34, 0, 0], [0.34, 0, 0])
      for (let j = 0; j < 15; j++) {
        const theta = (j * Math.PI * 2) / 15
        box(
          wheel,
          0x222b31,
          0.65,
          0.095,
          0.142,
          0,
          0.62 * Math.cos(theta),
          0.62 * Math.sin(theta),
        ).rotation.x = theta
      }
      a.rotors.push(wheel)
    }
    box(g, black, 0.38, 0.22, 0.16, 0.75 * s, 3.06, 4.61)
    box(g, white, 0.31, 0.12, 0.024, 0.75 * s, 3.06, 4.704)
    for (let j = 0; j < 3; j++)
      box(g, j % 2 ? white : amber, 0.16, 0.115, 0.018, (0.94 + 0.175 * j) * s, 0.68, 5.693)
    box(g, steel, 0.6, 0.1, 2.12, 1.25 * s, 0.75, 3.05)
    rod(g, steel, 0.04, [1.08 * s, 2.67, 2.62], [1.65 * s, 2.59, 2.81])
    box(g, black, 0.19, 0.48, 0.25, 1.62 * s, 2.51, 2.85, 0.05)
    cylinder(g, steel, 0.079, 2, 1.04 * s, 2.17, 4.87)
    box(g, white, 0.52, 0.24, 0.12, 0.74 * s, 1.64, 0.89)
    box(g, glow(0xe63417, 2), 0.31, 0.15, 0.1, 0.94 * s, 1.04, 5.43)
    cylinder(g, amber, 0.132, 0.2, s * 0.8, 3.39, 3.54)
    rod(g, steel, 0.12, [s * 0.78, 0.65, 1.16], [s * 1.59, 0.62, 0.38])
    const wing = group(g, s * 0.95, 0, 0.22, -s * 0.21)
    for (let j = 0; j < 5; j++)
      box(wing, paint, 1.98, 0.255, 0.09, 0, 0.18 + 0.237 * j, -0.042 * (j - 2) ** 2).rotation.x =
        (j - 2) * 0.36
    box(wing, steel, 2, 0.16, 0.19, 0, 0.082, -0.13)
    rod(wing, amber, 0.038, [-0.94, 1.24, -0.15], [0.94, 1.24, -0.15])
    rod(g, black, 0.032, [1.85 * s, 1.01, 0.4], [1.85 * s, 1.98, 0.4])
    cylinder(g, amber, 0.046, 0.34, 1.85 * s, 1.88, 0.4)
    const lock = group(rig, 1.68 * s, 0.94, 0.46)
    for (let j = -2; j <= 2; j++)
      cylinder(lock, 0x8edaf5, 0.13, 0.73 + 0.18 * Math.cos(j * 2), j * 0.11, 0, 0.12, 0.024, 5)
    box(lock, mint, 0.41, 0.08, 0.12, 0, 0.06, 0.26)
    a.locks.push(lock)
  }
  a.warning = light(rig, 0xff8414, 3, 4, 0, 3.77, 3.52)
  const head = new T.SpotLight(0xffe6aa, 165, 25, 0.58, 0.52, 1.34)
  head.position.set(0, 1.91, 0.62)
  head.target.position.set(0, 0, -11)
  rig.add(head, head.target)
  batch(g)
  return rig
}
function buildBridge(a) {
  const g = group(a.scene),
    r = random(601)
  box(g, 0x80939e, 15.8, 0.48, 216, 0, -0.24, -82)
  box(g, 0x244459, 170, 0.35, 290, 0, -10, -80)
  for (let j = 0; j < 25; j++) {
    const z = 11 - j * 8
    for (const side of [-1, 1]) {
      const x = side * 7.86
      box(g, 0x455667, 0.41, 1.08, 8, x, 0.54, z)
      box(g, snow, 0.45, 0.1, 8, x, 1.1, z)
      box(g, amber, 0.07, 0.14, 0.52, x - side * 0.22, 0.83, z)
      for (const d of [2.36, 4.83]) box(g, 0x617989, 0.5, 0.014, 8, side * d, 0.014, z)
      box(g, 0xf8cc74, 0.13, 0.012, 3.8, side * 0.15, 0.018, z)
      const b = group(g, (21 + r() * 20) * side, -10, z)
      const h = 8 + r() * 20
      box(b, 0x364d61, 8, h, 7, 0, h / 2, 0)
      for (let k = 0; k < 5; k++)
        box(b, r() > 0.6 ? amber : steel, 0.15, 0.84, 1.1, -4 * side, h - 2 - k * 2, (k % 2) * 3 - 1.5)
      box(g, steel, 0.56, 19, 0.68, x, -0.4, z)
      rod(g, steel, 0.21, [x, 1, z], [x, 8, z - 8])
      rod(g, steel, 0.19, [x, 8, z], [x, 1, z - 8])
      box(g, steel, 0.38, 0.39, 8, x, 8.52, z)
      if (j % 3 === 0) {
        box(g, white, 1.25, 0.15, 0.39, x - side * 1.1, 7.98, z)
        rod(g, steel, 0.16, [x, 5.14, z], [side * 4.61, 8.2, z])
      }
    }
    box(g, steel, 16.2, 0.46, 0.61, 0, 8.53, z)
  }
  for (const { at, side } of roadblocks) {
    for (let j = 0; j < 6; j++) {
      const x = -side * (0.65 + 1.28 * j)
      const barrier = group(g, x, 0, -at - 0.74)
      box(barrier, 0x67696c, 1.3, 1.57, 1.5, 0, 0.79, 0, 0.074)
      box(barrier, snow, 1.32, 0.11, 1.52, 0, 1.6, 0)
      for (let k = -1; k <= 1; k++)
        box(barrier, k ? 0x222b31 : amber, 0.23, 0.78, 0.042, k * 0.38, 0.92, 0.77).rotation.z = -0.42 * side
    }
    board(
      g,
      -side * 3.7,
      3.04,
      -at,
      5.65,
      '水 泥 路 障',
      side > 0 ? '向 右 绕 行   →' : '←   向 左 绕 行',
      '#812d21',
    )
    for (const x of [0.48, 6.94]) box(g, steel, 0.11, 3, 0.11, -side * x, 1.8, -at - 0.13)
    for (let j = 0; j < 5; j++)
      for (const k of [-1, 1])
        box(g, mint, 0.26, 0.026, 1.68, (lane + k * 0.65) * side, 0.036, 9 + j * 2.95 - at).rotation.y =
          -k * side * 0.91
  }
  a.banks = snowBanks.map((at, i) => {
    const drift = group(a.scene, 0, 0, -at)
    for (let j = 0; j < 25; j++)
      ellipsoid(
        drift,
        j % 2 ? snow : 0xabc3d1,
        0.82 + r() * 0.83,
        0.8 + r() * 0.78,
        0.86 + r(),
        j * 0.61 - 7.35,
        0,
        -r() * 1.08,
      )
    for (let k = -1; k < 2; k++) {
      box(drift, 0xb57c45, 3.2, 0.28, 0.14, k * 3.79, 1.43, 0.45).rotation.z = 0.06
      for (const x of [-1.06, 1.06]) box(drift, black, 0.12, 1.99, 0.13, k * 3.79 + x, 0.99, 0.4)
    }
    board(drift, 0, 2.38, 0.3, 4.5, '积雪   0' + (i + 1), '保持 16 km/h  以上', '#12565e')
    batch(drift)
    return drift
  })
  for (let i = 0; i < 4; i++) {
    const car = group(g, 0, 0, -bridgeLength - 10 - i * 12)
    box(car, 0x255252, 4.2, 3.7, 11.87, 0, 2.12, 0, 0.11)
    box(car, 0xc6cfc5, 4.23, 0.32, 11.89, 0, 1.66, 0)
    for (const s of [-1, 1]) {
      box(car, amber, 0.39, 0.29, 0.12, 1.49 * s, 1.02, 6)
      box(car, black, 0.97, 1.12, 0.12, 1.37 * s, 2.66, 5.95)
    }
    box(car, steel, 1.38, 2.97, 0.19, 0, 1.8, 5.98)
    board(car, 0, 3.66, 6.13, 2.23, '北岸 017', '引 导 车')
  }
  batch(g)
}
export class ScenePlow {
  constructor(env, run, sound, tell) {
    this.scene = new T.Scene()
    this.scene.environment = env
    this.scene.environmentIntensity = 0.32
    this.scene.fog = new T.FogExp2(0x647f98, 0.023)
    this.scene.background = new T.Color(0x849ab4)
    this.sky = skyDome(this.scene)
    this.particles = new ParticleSystem(this.scene)
    this.particles.snow()
    this.flakes = this.scene.children.at(-1)
    const sun = new T.DirectionalLight(0xffdbbe, 2.22)
    sun.position.set(-12, 25, 7)
    this.scene.add(sun, new T.HemisphereLight(0xbce5ff, 0xbcc4df, 1.2))
    this.sound = sound
    this.run = run
    this.tell = tell
    this.plow = new Plow()
    this.coldFactor = 1
    this.last = new T.Vector3()
    buildBridge(this)
    this.truck = snowplough(this)
    this.reset()
  }
  reset() {
    this.plow.reset()
    this.time = this.jolt = 0
    this.last.set(0, 1.58, 3)
    this.hearts = 4
    for (const bank of this.banks) bank.visible = true
    for (const lock of this.locks) lock.visible = false
  }
  interact(player) {
    const v = this.plow
    const result = v.interact(player)
    if (result === 'exit') {
      const z = -v.distance
      this.bounds = [-7.25, 7.25, z - 4.2, z + 9]
      this.blocks = []
      obstacle(this.blocks, v.x, z + 3.02, 2.87, 5)
      obstacle(this.blocks, v.x, z + 0.25, 3.97, 0.58)
      player.set(v.x + 2.54 * v.stepSide, 1.58, z + 3.8)
      this.sound.bolt()
    } else if (result === 'return') this.sound.relay(true)
    else if (!v.onFoot && !result) this.tell('通过绿色箭头一侧，保持 16 km/h 以上撞开雪堆')
    return result
  }
  update(dt, p, cam, keys) {
    const v = this.plow
    this.time += dt
    this.scene.fog.density = 0.018 + this.run.world.zones[4].snow * 0.00014
    const held = (code) => Number(keys.has(code))
    const event = v.step(dt, {
      gas: held('KeyW') - held('KeyS'),
      steer: held('KeyD') - held('KeyA'),
      brake: held('Space'),
    })
    const z = -v.distance
    if (event === 'smash' || event === 'crash') this.run.world.noise(4, event === 'crash' ? 30 : 12)
    if (event === 'smash') {
      this.banks[v.banks - 1].visible = false
      for (const dx of [-1.3, 0, 1.3]) this.particles.shatter(new T.Vector3(v.x + dx, 0, z), 1)
      this.jolt = 0.21
      this.sound.play('woodhit', 0.65, 0.7)
      this.sound.hiss(1900, 140, 0.91, 0.27, 0, true)
      if (v.locked) this.tell('铲刀结冰！按 F 下车，从两侧清理锁扣')
    } else if (event === 'slow') this.tell('速度不够，后退留出距离再加速')
    else if (event === 'crash') {
      this.jolt = 0.51
      this.sound.wound()
      this.tell('车体受损，往绿色箭头一侧绕行')
    } else if (event === 'arrive') this.sound.releaseGate()
    this.hearts = v.hull
    this.sky(this.time, 0.11 + (0.21 * v.distance) / bridgeLength)
    this.jolt = Math.max(0, this.jolt - dt)
    this.truck.position.set(v.x, 0, z)
    this.truck.rotation.y = -v.heading
    this.warning.intensity = 3 + 8 * (1 + Math.sin(this.time * 11))
    for (const wheel of this.rotors) wheel.rotation.x -= (dt * v.speed) / 0.67
    this.flakes.position.set(v.x, 2.4, z + 2)
    if (v.onFoot) {
      if (v.repair(p, held('KeyF'), dt)) {
        this.sound.bolt()
        this.particles.shatter(p, 0)
        this.tell(v.ice ? '锁扣已解冻，绕到铲刀另一侧' : '两处锁扣已解冻，返回驾驶室')
      }
    } else {
      cam.fov = 61
      cam.position.set(v.x * 0.72 + 0.74, 5.78 + this.jolt * Math.sin(65 * this.time), z + 10.66)
      cam.lookAt(v.x * 0.78 + v.heading * 2.6, 0.51, z - 3.92)
      cam.updateProjectionMatrix()
      if (v.mode === 'drive' && Math.floor(this.time * 5) !== Math.floor((this.time - dt) * 5)) {
        const rpm = Math.abs(v.speed) / 12
        const pitch = 46 + rpm * 36
        this.sound.tone(pitch, pitch * 0.97, 0.34, 0.048 + rpm * 0.042, 0, 'triangle', 0.045, 260)
        if (rpm > 0.03) this.sound.play('gear', 0.035, 0.33 + rpm * 0.24)
      }
    }
    cam.updateMatrixWorld()
    for (const [i, m] of this.locks.entries()) m.visible = !!(v.ice & (1 << i))
    this.hud(p, cam)
  }
  hud(p, cam) {
    const v = this.plow
    const { side, at } = v.next
    const prompt = v.near(p)
    let label = side
      ? side > 0
        ? '走右侧绿道'
        : '走左侧绿道'
      : at === bridgeLength
        ? '驶向引导车'
        : '提速撞开积雪'
    if (v.mode === 'frozen') label = '铲刀冻结 · F 下车除冰'
    if (v.mode === 'arrived') label = 'F 登上北岸 017'
    if (v.onFoot)
      label =
        prompt === 'cab'
          ? 'F 返回驾驶室'
          : prompt
            ? '按住 F 清理锁扣'
            : v.ice
              ? '靠近发亮的铲刀锁扣'
              : '回到驾驶室门边'
    el('objective').textContent = v.locked ? '解冻铲刀' : '为 017 清出通路'
    el('progress').textContent =
      '已清障 ' + v.banks + ' / 4　·　距列车 ' + Math.ceil(bridgeLength - v.distance) + ' m'
    el('health').textContent = '车体　' + '▰ '.repeat(v.hull) + '▱ '.repeat(4 - v.hull)
    el('deadline').textContent = v.onFoot ? '锁扣除冰' : '除雪车 06'
    el('time').textContent = v.onFoot
      ? 2 - this.locks.filter((m) => m.visible).length + ' / 2'
      : Math.round(v.speed * 3.6) + ' km/h'
    el('tactics').textContent = v.onFoot
      ? v.ice
        ? '松开 F 将中断除冰'
        : '靠近驾驶室门边上车'
      : v.mode === 'drive'
        ? side
          ? '避开水泥墩'
          : at === bridgeLength
            ? '前方为换乘点'
            : '撞雪速度 ≥ 16 km/h'
        : ''

    const node = el('assignment')
    node.hidden = false
    node.classList.toggle('warn', v.locked || v.rebound > 0)
    node.firstElementChild.textContent =
      v.locked || v.mode === 'arrived' ? label : label + '　' + Math.ceil(at - v.distance) + ' m'
    node.lastElementChild.style.transform =
      'scaleX(' + (v.onFoot && v.ice ? v.chip : v.distance / bridgeLength) + ')'
    const targets = v.onFoot ? (v.ice ? v.locks.filter((q) => v.ice & q.bit) : [v.cab]) : []
    for (const [i, id] of ['trail', 'aux'].entries()) {
      const q = targets[i]
      marker(id, cam, q ? { center: new T.Vector3(q.x, 1.25, q.z) } : null, null, q?.bit ? '锁扣' : '驾驶室')
    }
  }
  retire() {
    this.scene.traverse((m) => {
      if (m.isInstancedMesh) m.dispose()
    })
    disposeExclusive(this.scene)
  }
}
