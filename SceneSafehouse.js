import { windowIce, spindrift } from './StormFront.js'
import * as T from 'three'
import { apartment, deskProps, dinnerProps, entryHardware } from './ApartmentDetails.js'
import { motes, prop } from './SetDressing.js'
import {
  group,
  mesh,
  box,
  plane,
  cylinder,
  rod,
  ring,
  ellipsoid,
  light,
  pbr,
  glow,
  contact,
  obstacle,
  batch,
  random,
} from './World.js'
import { texture, text, rect, surface, notice } from './DecalTextureFactory.js'
import { ParticleSystem } from './ParticleSystem.js'
import { Surveillance } from './Surveillance.js'
import { bulkhead } from './Bulkhead.js'
import { meal } from './Tabletop.js'
import { timber, finish } from './SurfaceLab.js'
import { frozenRoad } from './FrozenRoad.js'
import { city, glazing } from './Winter.js'
import { carton } from './Groceries.js'

const black = pbr(0x171b20, 0.53, 0.4),
  chrome = pbr(0xaaaaa5, 0.31, 0.81),
  steel = pbr(0x50585e, 0.47, 0.75)
const rng = random(4)
function table(parent, x, z, w, d) {
  const g = group(parent, x, 0.78, z)
  box(g, timber(), w, 0.081, d, 0, -0.04, 0, 0.015)
  for (const sign of [-1, 1]) {
    for (const f of [-1, 1])
      box(g, black, 0.062, 0.718, 0.064, sign * (w / 2 - 0.127), -0.421, f * (d / 2 - 0.092))
    box(g, black, 0.064, 0.061, d - 0.105, sign * (w / 2 - 0.127), -0.749, 0)
  }
  contact(g, w * 1.64, d * 1.94, 0, -0.77, 0, 0.87)
  return g
}
export class SceneSafehouse {
  constructor(env, sound, feedback, shake) {
    this.audio = sound
    this.feedback = feedback
    this.shake = shake
    const scene = (this.scene = new T.Scene())
    scene.environment = env
    scene.environmentIntensity = 0.097
    scene.userData.night = true
    scene.background = new T.Color(0x374f66)
    scene.fog = new T.FogExp2(0x415a6a, 0.059)
    this.bounds = [-2.74, 2.62, -2.14, 2.22]
    this.blocks = []
    this.targets = []
    this.particles = new ParticleSystem(scene)
    this.surveillance = new Surveillance()
    this.shell()
    this.dust = motes(scene, 1.24, 1.36, -0.98, 2.48, 2.28, 1.32, 0xffc583, 72)
    this.lighting()
    this.dinner()
    this.door()
    this.desk()
    scene.updateMatrixWorld()
  }
  target(parent, x, y, z, w, h, d, label, verb, act) {
    const hit = box(parent, black, w, h, d, x, y, z)
    hit.visible = false
    this.targets.push({
      hit,
      label,
      key: 'F',
      verb,
      act: (silent = false) => {
        act(silent)
        if (label !== '楼道监控' && label !== '1402 短波电台')
          this.targets = this.targets.filter((t) => t.hit !== hit)
      },
    })
  }
  shell() {
    const scene = this.scene,
      g = group(scene)
    const floor = surface('wood').clone()
    floor.wrapS = floor.wrapT = T.RepeatWrapping
    floor.repeat.set(2.15, 3.1)
    plane(g, finish(floor, 'timber', 0.58, 0, 0.67, 3, 4), 6, 5, 0, 0, 0, 0, -Math.PI / 2)
    const plaster = finish(surface('wall'), 'stone', 0.95, 0, 0.86, 4, 2)
    box(g, plaster, 6, 0.15, 5, 0, 3.08, 0)
    box(g, plaster, 6, 3, 0.15, 0, 1.5, 2.56)
    box(g, black, 6, 0.12, 0.04, 0, 0.06, 2.46)
    for (const s of [-1, 1]) {
      box(g, plaster, 0.15, 3, 5, s * 3.06, 1.5, 0)
      box(g, black, 0.052, 0.131, 5, s * 2.97, 0.066, 0)
      box(g, black, 6, 0.22, 0.2, 0, s > 0 ? 2.89 : 0.11, -2.43)
      box(g, steel, 6, 0.041, 0.283, 0, s > 0 ? 2.78 : 0.24, -2.39)
      box(g, black, 0.062, 2.7, 0.14, s * 1.12, 1.51, -2.43)
      box(g, steel, 0.031, 2.7, 0.027, s * 1.12, 1.51, -2.347)
      for (let j = 0; j < 13; j++) {
        cylinder(
          g,
          finish(j % 2 ? 0x423735 : 0x524238, 'sack', 0.97, 0, 0.57, 1, 4),
          0.079,
          2.96,
          s * (2.43 + j * 0.045),
          1.52,
          -2.19 + Math.sin(j * 2) * 0.049,
          0.094,
          14,
        )
      }
    }
    box(g, black, 5.84, 0.039, 0.096, 0, 2.287, -2.46)
    windowIce(g)
    glazing(scene)
    const rug = texture('rug', 1024, 768, (c, w, h, r) => {
      rect(c, 0, 0, w, h, '#523127')
      for (let j = 0; j < 3; j++) {
        const off = 21 + j * 14
        c.strokeStyle = j % 2 ? '#743522' : '#bc8756'
        c.lineWidth = 6
        c.strokeRect(off, off, w - 2 * off, h - 2 * off)
      }
      for (let i = 0; i < 48000; i++) rect(c, r() * w, r() * h, 2, 6, r() > 0.5 ? '#e8b27a24' : '#15080233')
    })
    plane(g, rug, 3.5, 2.39, 0, 0.005, 0.37, 0, -Math.PI / 2)
    // Cushioned sofa, a low bookcase, and food stacked by the window.
    const sofa = group(g, -2.47, 0.034, 0.94, Math.PI / 2)
    const cloth = finish(0x655144, 'sack', 0.95, 0, 0.71, 2, 1)
    box(sofa, cloth, 2.27, 0.296, 0.921, 0, 0.155, 0, 0.104)
    box(sofa, cloth, 2.27, 0.884, 0.26, 0, 0.511, -0.371, 0.098)
    for (let i = -1; i <= 1; i++) {
      box(sofa, finish(0x9d7354, 'sack', 0.99, 0, 0.65), 0.62, 0.182, 0.751, i * 0.626, 0.373, 0.071, 0.065)
      box(
        sofa,
        finish(0x886246, 'sack', 0.99, 0, 0.65),
        0.62,
        0.59,
        0.232,
        i * 0.626,
        0.656,
        -0.181,
        0.089,
      ).rotation.x = -0.184
      if (i) box(sofa, cloth, 0.193, 0.537, 0.92, i * 1.037, 0.394, 0.01, 0.063)
    }
    box(sofa, 0x986532, 0.462, 0.454, 0.143, -0.56, 0.696, 0.114, 0.071).rotation.z = -0.29
    obstacle(this.blocks, -2.47, 0.94, 1, 2.3)
    const pantry = group(g, 1.18, 0, 2.19, Math.PI)
    // The exported shelving is in decimetres. Match the five steel decks
    // before filling them so the cans, torch and cartons sit on the metal.
    for (const s of [-1, 1]) {
      const bay = group(pantry, 0.712 * s, 0, 0)
      const stand = prop(bay, 'rack', 0, 0, 0, 0, 0.1, false)
      if (stand) stand.scale.x = 0.128
      else {
        for (const x of [-0.67, 0.67]) box(bay, steel, 0.04, 2.14, 0.47, x, 1.07, 0)
        for (const h of [0.114, 0.621, 1.127, 1.634, 2.14])
          box(bay, steel, 1.37, 0.028, 0.49, 0, h - 0.014, 0)
      }
      for (const y of [0.114, 0.621])
        for (const col of [-1, 1]) {
          const pile = group(bay, col * 0.314, y, 0.01, (rng() - 0.5) * 0.12)
          carton(pile, col === s ? 'noodles' : 'water', rng())
        }
      contact(bay, 2.22, 0.97, 0, 0.01, 0, 0.84)
      box(bay, glow(0xffcb89, 2.1), 1.27, 0.009, 0.024, 0, 1.595, 0.165)
      if (s < 0) {
        for (const dx of [-0.41, -0.09, 0.22]) prop(bay, 'tins', dx, 1.127, 0.14, 0.05, 1.82)
        prop(bay, 'provisions', -0.16, 1.127, -0.081, 0, 1.12)
        prop(bay, 'flask', 0.476, 1.127, 0.011, -0.22, 1.25)
        prop(bay, 'crate', -0.335, 1.634, 0, Math.PI / 2, 1.19)
        carton(group(bay, 0.233, 1.634, 0), 'noodles', rng())
      } else {
        prop(bay, 'medkit', -0.226, 1.127, 0.012, -0.09, 1.08)
        prop(bay, 'medkit', -0.25, 1.233, 0.009, 0.073)
        prop(bay, 'torch', 0.334, 1.127, 0.082, -0.32, 1.6)
        prop(bay, 'pry', 0.53, 1.127, 0, 0.1, 0.805, false)
        prop(bay, 'provisions', -0.33, 1.634, 0, -0.025, 1)
        carton(group(bay, 0.284, 1.634, 0.004), 'water', rng())
      }
    }
    prop(pantry, 'cageLamp', 0, 2.29, -0.228, 0, 1, false)
    light(pantry, 0xffb171, 2.46, 2.6, 0, 2.5, 0.16)
    obstacle(this.blocks, 1.18, 2.24, 2.87, 0.53)
    apartment(g, this.blocks)
    batch(g)
    city(scene)
    this.wind = spindrift(scene)
    this.particles.snow()
  }
  lighting() {
    const scene = this.scene
    scene.add(new T.HemisphereLight(0x829eb8, 0x503827, 0.2))
    const lamp = group(scene, 1.956, 0, -1.47)
    cylinder(lamp, black, 0.231, 0.046, 0, 0.023, 0)
    cylinder(lamp, finish(0x857155, 'brushed', 0.39, 0.84), 0.018, 1.78, 0, 0.912, 0)
    const linen = texture('lamp-linen', 1024, 512, (c, w, h, r) => {
      const gradient = c.createLinearGradient(0, 0, 0, h)
      for (const [f, color] of [
        [0, '#6d2d0c'],
        [0.034, '#a44c18'],
        [0.19, '#db772d'],
        [0.58, '#ffbc65'],
        [0.9, '#fc923e'],
        [1, '#ac4712'],
      ])
        gradient.addColorStop(f, color)
      rect(c, 0, 0, w, h, gradient)
      for (let x = 0; x < w; x++) {
        const alpha = 0.065 + 0.045 * Math.sin((x * Math.PI) / 16) + r() * 0.11
        rect(c, x, 0, 1, h, 'rgba(65,28,9,' + alpha + ')')
      }
      for (let y = 0; y < h; y += 2) rect(c, 0, y, w, 1, '#fff1a72d')
      for (let j = 0; j < 7000; j++) rect(c, r() * w, r() * h, 1 + r() * 5, 1, '#6b310f33')
    })
    const shade = new T.MeshBasicMaterial({
      map: linen,
      color: new T.Color(3.02, 2.44, 2.16),
      side: T.DoubleSide,
    })
    mesh(lamp, new T.CylinderGeometry(0.249, 0.352, 0.46, 72, 1, true), shade, 0, 1.704, 0)
    ellipsoid(lamp, glow(0xffb462, 5), 0.06, 0.083, 0.06, 0, 1.689, 0)
    for (const y of [1.48, 1.928])
      ring(lamp, pbr(0x58341c, 0.62, 0.49), y > 1.8 ? 0.253 : 0.352, 0.009, 0, y, 0)
    obstacle(this.blocks, 1.956, -1.47, 0.45, 0.45)
    light(lamp, 0xff942e, 4.68, 3.7, 0, 1.604, 0)
    const pool = new T.SpotLight(0xffac57, 5.74, 4, 0.98, 0.53, 1.8)
    pool.position.set(1.95, 1.48, -1.47)
    pool.target.position.set(2.32, 0, -1.35)
    scene.add(pool, pool.target)
    // Warm raking key over the dinner, cool window backlight and local bounce.
    this.ember = light(scene, 0xff963d, 0.64, 2.28, -0.093, 1.28, 0.31)
    const task = new T.SpotLight(0xffc282, 9.7, 4.8, 0.892, 0.85, 2)
    task.position.set(0.957, 2.08, -0.3)
    task.target.position.set(-0.086, 0.77, 0.31)
    task.castShadow = true
    task.shadow.radius = 14
    task.shadow.mapSize.set(1536, 1536)
    task.shadow.bias = -0.00018
    task.shadow.normalBias = 0.0021
    task.shadow.autoUpdate = false
    task.shadow.needsUpdate = true
    scene.add(task, task.target)
    const blue = new T.SpotLight(0x87c1f5, 10.55, 6.3, 1.16, 0.67, 1.91)
    blue.position.set(-1.42, 2.45, -2.236)
    blue.target.position.set(0.22, 0.44, 0.48)
    blue.castShadow = true
    blue.shadow.radius = 10
    blue.shadow.mapSize.set(1024, 1024)
    blue.shadow.normalBias = 0.005
    blue.shadow.bias = -0.00023
    blue.shadow.autoUpdate = false
    blue.shadow.needsUpdate = true
    this.shadows = [task.shadow, blue.shadow]
    scene.add(blue, blue.target)
    light(scene, 0x4fddff, 1.04, 2.02, -1.26, 1.286, -1.3)
    light(scene, 0xffb368, 2.57, 3.6, 0.46, 1.88, 1.67)
    const car = frozenRoad(scene)
    this.strobes = []
    for (const [i, x] of [-1.37, 0.648].entries()) {
      const color = i ? 0x135bff : 0xff130b
      const flasher = light(scene, color, 0.1, 4.94, x, 0.31, -2.72)
      const z = i ? -0.37 : 0.37
      const dot = box(car, new T.MeshBasicMaterial({ color }), 0.223, 0.073, 0.373, 0, 0.025, z, 0.022)
      const flash = light(car, color, 0.15, 2.88, 0, 0.205, z)
      const halo = new T.Sprite(
        new T.SpriteMaterial({
          map: texture('halo', 128, 128, (c, w, h) => {
            const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64)
            gr.addColorStop(0, '#d8deeb')
            gr.addColorStop(0.26, '#c7dbf55c')
            gr.addColorStop(1, '#bddaf100')
            rect(c, 0, 0, w, h, gr)
          }),
          color,
          depthWrite: false,
          transparent: true,
          blending: T.AdditiveBlending,
        }),
      )
      halo.position.set(0.07, 0.052, z + 0.064)
      halo.scale.setScalar(1.48)
      car.add(halo)
      this.strobes.push({ flasher, flash, dot, halo, color: new T.Color(color) })
    }
  }
  dinner() {
    const g = table(this.scene, 0.04, 0.302, 2.245, 1.05)
    // v2.0 PBR dining chairs around the hotpot table & entry security camera
    prop(this.scene, 'chair', -0.58, 0, 1.08, 2.92, 0.96)
    prop(this.scene, 'chair', 0.62, 0, -0.44, -0.24, 0.96)
    prop(this.scene, 'cam', 2.84, 2.52, -0.78, -2.25, 0.92, false)
    obstacle(this.blocks, 0.04, 0.302, 2.245, 1.05)
    dinnerProps(g)
    const mealSet = meal(g)
    this.particles.steam(0.004, 0.99, 0.337)
    this.particles.bubbles(0.004, 0.98, 0.337)
    this.target(g, -0.425, 0.094, 0.283, 0.143, 0.201, 0.14, '冰可乐', '拉开拉环', (silent) => {
      this.drank = true
      if (!silent) this.audio.openCan()
      mealSet.open()
      if (!silent) this.feedback('呲——　拉环落在了桌上')
    })
  }
  door() {
    const door = group(this.scene, 2.975, 0, 0.038, -Math.PI / 2)
    box(door, black, 1.525, 2.435, 0.161, 0, 1.215, 0.038, 0.016)
    const plain = group(door),
      armor = group(door)
    box(plain, pbr(0x6a3d24, 0.42, 0.38), 1.34, 2.32, 0.13, 0, 1.16, 0.12, 0.015)
    for (const y of [0.58, 1.73]) {
      box(plain, 0x452319, 1.148, 0.923, 0.055, 0, y, 0.182, 0.019)
      box(plain, timber(), 1.055, 0.836, 0.055, 0, y, 0.201, 0.017)
    }
    box(plain, chrome, 0.09, 0.309, 0.06, -0.494, 1.085, 0.211, 0.019)
    box(plain, chrome, 0.227, 0.043, 0.048, -0.431, 1.142, 0.269, 0.017)
    ellipsoid(plain, chrome, 0.029, 0.029, 0.019, 0, 1.53, 0.235)
    const assembly = bulkhead(armor)
    this.bolts = assembly.bolts
    this.wheel = assembly.wheel
    light(door, 0x96cafe, 1.51, 2.74, 0.934, 2.46, 1.032)
    entryHardware(plain, door)
    batch(plain)
    armor.visible = false
    this.target(door, 0, 1.21, 0.181, 1.463, 2.38, 0.283, '入户防盗门', '加固并落锁', (silent) => {
      this.secured = true
      this.boltTime = 0
      this.shadows.forEach((s) => (s.needsUpdate = true))
      plain.visible = false
      armor.visible = true
      if (silent) {
        this.boltTime = 0.556
        return
      }
      this.audio.bolt()
      this.shake(0.052)
      this.feedback('双层防爆钢板　/　已落锁')
    })
  }
  desk() {
    const desk = table(this.scene, -1.365, -1.628, 1.86, 0.794)
    desk.rotation.y = 0.266
    obstacle(this.blocks, -1.365, -1.628, 1.915, 1.127)
    const monitor = (this.monitor = group(desk, 0, 0.501, -0.047))
    box(monitor, black, 1.154, 0.686, 0.061, 0, 0, 0, 0.019)
    box(monitor, black, 0.085, 0.234, 0.092, 0, -0.383, -0.061)
    box(monitor, black, 0.45, 0.026, 0.286, 0, -0.487, 0, 0.011)
    plane(monitor, this.surveillance.material, 1.097, 0.617, 0, 0.011, 0.032)
    ellipsoid(monitor, glow(0x6fffd3, 1.41), 0.006, 0.004, 0.004, 0.538, -0.322, 0.032)
    plane(monitor, notice('note'), 0.217, 0.178, 0.531, -0.355, 0.039).rotation.z = -0.114
    box(desk, black, 0.576, 0.033, 0.151, -0.072, 0.026, 0.237, 0.011)
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 4; j++) {
        box(desk, 0x464344, 0.029, 0.013, 0.027, -0.321 + i * 0.033, 0.048, 0.189 + j * 0.032)
      }
    ellipsoid(desk, black, 0.043, 0.028, 0.072, 0.376, 0.029, 0.231)
    for (const x of [-0.78, 0.78]) {
      box(desk, black, 0.16, 0.327, 0.186, x, 0.171, -0.04, 0.018)
      for (const y of [0.101, 0.244]) rod(desk, steel, 0.052, [x, y, 0.053], [x, y, 0.066], 0.064, 24)
    }
    deskProps(desk)
    batch(desk)
    // v2.0 articulated desk lamp & interactive shortwave radio tuner on the monitor desk
    prop(desk, 'deskLamp', 0.68, 0.01, -0.22, -0.85, 0.68, false)
    light(desk, 0xffc682, 1.9, 2.4, 0.52, 0.52, -0.14)
    // Leave the speaker behind the radio and keep the Morse key on the desk.
    prop(desk, 'transceiver', -0.655, 0.002, 0.233, 0, 0.74)
    this.target(desk, -0.655, 0.12, 0.233, 0.39, 0.24, 0.32, '1402 短波电台', '扫描应急频段', () => {})
    this.target(monitor, 0, 0, 0.015, 1.18, 0.714, 0.094, '楼道监控', '查看 CAM-01', () => {
      this.watched = this.browsing = true
      this.inspect = false
    })
  }
  nightCall() {
    this.surveillance.startAt = 23 * 3600 + 40 * 60 - Math.floor(this.surveillance.elapsed)
    this.surveillance.lastSecond = -1
    this.target(this.scene, 0.389, 0.881, -0.103, 0.31, 0.21, 0.19, '收音机', '接听 FM 87.6', () => {})
    this.transmission = light(this.scene, 0x63ffbd, 0.27, 0.58, 0.45, 0.92, 0.012)
  }
  finishCall() {
    this.targets = this.targets.filter((t) => t.label !== '收音机')
    this.scene.remove(this.transmission)
    this.transmission = null
  }
  dawn(ending) {
    this.ending = ending
    // Direct chapter start bypasses the prologue. Restore the same sealed room silently.
    for (const target of this.targets) if (['冰可乐', '入户防盗门'].includes(target.label)) target.act(true)
    this.watched = true
    this.surveillance.quiet = ending === '回声'
    if (ending !== '独守') {
      // The child sends a handwritten note and a soda-tab ring back in the lift.
      const gift = group(this.scene, 0.42, 0.788, 0.668, -0.26)
      plane(gift, notice('gift'), 0.228, 0.163, 0, 0, 0, 0, -Math.PI / 2)
      const band = group(gift, 0.069, 0.004, 0.049, 0.45)
      ring(band, chrome, 0.012, 0.0035, 0, 0, 0)
      ring(band, chrome, 0.008, 0.003, 0, 0, -0.018)
      for (let i = -2; i <= 2; i++)
        ring(band, 0xa71b14, 0.004, 0.0015, i * 0.0026, 0, 0.011).rotation.y = Math.PI / 2
      this.target(gift, 0, 0.019, 0, 0.238, 0.044, 0.173, '小满的拉环戒指', '收进衣袋', () => {
        gift.visible = false
        this.audio.collect(1)
        this.feedback('拉环戒指　/　这一枚刚好合手。')
      })
      this.scene.updateMatrixWorld()
    }
    this.scene.fog.color.setHex(0xa4a4a7)
    this.scene.environmentIntensity = 0.19
    this.scene.userData.dawn.value = 1
    const day = new T.DirectionalLight(0xffcd8b, 1.67)
    this.surveillance.startAt = 6 * 3600 + 12 * 60 - Math.floor(this.surveillance.elapsed)
    this.surveillance.lastSecond = -1
    day.position.set(-3.2, 2.9, -6)
    day.target.position.set(0.1, 0.88, 0)
    this.scene.add(day.target)
    day.castShadow = true
    Object.assign(day.shadow.camera, { left: -5, right: 5, bottom: -4, top: 4, near: 0.1, far: 17 })
    day.shadow.camera.updateProjectionMatrix()
    day.shadow.mapSize.set(1536, 1536)
    day.shadow.normalBias = 0.006
    day.shadow.bias = -0.00024
    day.shadow.autoUpdate = false
    day.shadow.needsUpdate = true
    this.scene.add(day)
    this.scene.traverse((m) => {
      if (m.isPoints && m.geometry.attributes.seed) m.visible = false
    })
  }
  monitorView(cam) {
    const distance = 0.72
    cam.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.421, 0.658 / cam.aspect) / distance))
    this.monitor.localToWorld(cam.position.set(0, 0, distance + 0.032))
    this.monitor.getWorldQuaternion(cam.quaternion)
  }
  update(dt, t, player, gl) {
    if (this.transmission) this.transmission.intensity = 0.12 + 0.25 * Math.pow(Math.cos(t * 3), 4)
    this.surveillance.update(
      dt,
      gl,
      () => {
        this.audio.impact(this.secured)
        this.audio.voice('hunt', 0, this.browsing ? 3 : 7, -0.25, !this.browsing)
        this.shake(this.secured ? 0.014 : 0.028)
      },
      this.browsing && this.inspect,
      this.browsing,
    )
    this.wind(t)
    this.audio.boil(Math.hypot(player.x, player.z - 0.31))
    this.ember.intensity = 0.52 + 0.036 * Math.sin(t * 8)
    this.strobes.forEach(({ flasher, flash, dot, halo, color }, i) => {
      const pulse = this.ending ? 0 : Math.pow(Math.max(0, Math.sin(t * 4.7 + Math.PI * i)), 4)
      flasher.intensity = pulse * 2.97
      flash.intensity = pulse * 3.8
      halo.material.opacity = pulse * 0.89
      dot.material.color.copy(color).multiplyScalar(0.53 + pulse * 29)
    })
    if (this.secured && this.boltTime < 0.57) {
      this.boltTime += dt
      this.wheel.rotation.z = -1.98 * T.MathUtils.smoothstep(this.boltTime, 0, 0.515)
      for (const [b, s] of this.bolts) {
        const f = T.MathUtils.smoothstep(this.boltTime, s > 0 ? 0.24 : 0.032, s > 0 ? 0.49 : 0.26)
        b.position.x = s * 0.167 * f
      }
      if (Math.abs(this.boltTime - 0.474) < dt * 0.56) this.shake(0.032)
    }
  }
}
