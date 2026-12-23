import { aisleSign, stockroom, straps } from './MarketDetails.js'
import { motes, prop } from './SetDressing.js'
import * as T from 'three'
import { floorReflection } from './FloorReflection.js'
import {
  group,
  pbr,
  plane,
  box,
  cylinder,
  rod,
  glow,
  light,
  contact,
  obstacle,
  batch,
  random,
} from './World.js'
import { items, pack, banner, shelfTag, notice, surface, sign, burst } from './DecalTextureFactory.js'
import { product, size } from './Groceries.js'
import { enamel, stud, tube } from './Fabrication.js'
import { finish, timber } from './SurfaceLab.js'

const steel = pbr(0x6f787d, 0.35, 0.66),
  black = pbr(0x232930, 0.5, 0.4)
const red = pbr(0xaa1007, 0.43, 0.24)
const hidden = new T.Matrix4().makeScale(0, 0, 0)

function polishedTiles(parent) {
  const tiles = surface('tiles')
  tiles.wrapS = tiles.wrapT = T.RepeatWrapping
  tiles.repeat.set(2, 4.4)
  plane(parent, finish(tiles, 'stone', 0.51, 0.02, 0.45, 2.4, 5.6), 7.2, 15.4, 0, 0, 0, 0, -Math.PI / 2)
  return floorReflection(parent, 7.2, 15.4, 0, false)
}
export class SceneSupermarket {
  constructor(env) {
    const scene = (this.scene = new T.Scene())
    scene.background = new T.Color(0x9cbbc5)
    scene.fog = new T.FogExp2(0x71949b, 0.027)
    scene.environment = env
    scene.environmentIntensity = 0.221
    this.bounds = [-2.43, 2.43, -6.57, 7.1]
    this.blocks = []
    this.targets = []
    this.static = group(scene)
    this.floor = polishedTiles(scene)
    this.architecture()
    this.shelves()
    this.pallet('noodles', 3.28, 4, 4, 4)
    this.pallet('rice', -0.3, 4, 5, 4)
    this.pallet('water', -3.9, 4, 4, 3)
    stockroom(this.static, scene, this.blocks)
    const locker = group(scene, 0.04, 0, -6.91)
    box(locker, enamel(0x477288), 1.48, 2.06, 0.53, 0, 1.03, 0, 0.05)
    for (const side of [-1, 1]) {
      box(locker, 0x19333c, 0.65, 1.37, 0.09, 0.34 * side, 1.02, 0.29)
      box(locker, steel, 0.047, 0.43, 0.09, 0.12 * side, 1.11, 0.36)
    }
    plane(locker, banner('应急冷藏柜', '封锁倒计时  45 秒', '#852b21', '#fff2d7'), 1.27, 0.31, 0, 1.84, 0.29)
    this.coldLamp = box(locker, glow(0x83eaff, 3), 1.25, 0.04, 0.08, 0, 1.63, 0.39)
    const hit = box(locker, black, 1.56, 2, 0.72, 0, 1, 0)
    hit.visible = false
    this.cold = {
      hit,
      kind: 'cold',
      key: 'F',
      label: '应急冷藏柜',
      verb: '取花生油与 3 个零件',
      group: locker,
    }
    this.targets.push(this.cold)
    obstacle(this.blocks, 0.04, -6.91, 1.46, 0.58)
    // v2.0 PBR props: checkout counter + cash register, hand truck, warehouse cart, security cameras, manager lockbox
    const counter = group(this.static, 2.08, 0, 5.75, -Math.PI / 2)
    box(counter, enamel(0x2d353b, 0.35, 0.8), 1.56, 0.92, 0.64, 0, 0.46, 0, 0.02)
    box(counter, timber(), 1.62, 0.05, 0.7, 0, 0.94, 0, 0.01)
    prop(counter, 'register', 0.17, 0.965, 0, 0.12, 0.82)
    const lockbox = group(scene, 2.04, 0.965, 5.32, -0.22)
    prop(lockbox, 'ammoBox', 0, 0, 0, 0, 1.85)
    const lockHit = box(lockbox, black, 0.2, 0.35, 0.51, 0, 0.175, 0)
    lockHit.visible = false
    this.targets.push({
      hit: lockHit,
      label: '经理室应急锁箱',
      key: 'F',
      verb: '取出值班日志与应急包',
      kind: 'marketLog',
      group: lockbox,
    })
    obstacle(this.blocks, 2.08, 5.75, 0.78, 1.68)
    prop(scene, 'handtruck', -2.08, 0, 1.35, 0.55, 0.92)
    prop(scene, 'cart', 2.02, 0, -5.65, -0.35, 0.64)
    prop(scene, 'cam', -3.22, 3.62, 6.2, 0.75, 1.15, false)
    prop(scene, 'cam', 3.22, 3.62, -5.8, -2.35, 1.15, false)
    this.dust = motes(scene, 0, 1.86, 3.98, 4.9, 3, 3.1, 0xffdfab, 47)
    batch(this.static)
    scene.add(new T.HemisphereLight(0xcbdef5, 0x998879, 0.47))
    const sun = new T.DirectionalLight(0xd2ebff, 1.17)
    sun.position.set(-1.56, 3.54, 1.06)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 9, bottom: -9, near: 0.02, far: 26 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = 0.013
    sun.shadow.bias = -0.00017
    sun.shadow.autoUpdate = false
    sun.shadow.needsUpdate = true
    this.sun = sun
    scene.add(sun)
    for (const z of [-5, -0.3, 4.05]) light(scene, 0xd8edff, 7.17, 5.5, 0.83, 3.29, z)
    const key = (this.key = new T.SpotLight(0xffe4c8, 14.8, 7, 1.04, 0.88, 1.95))
    key.position.set(-1.75, 3.5, 5.93)
    key.target.position.set(0.02, 0.6, 3.95)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.normalBias = 0.006
    key.shadow.bias = -0.00016
    key.shadow.autoUpdate = false
    key.shadow.needsUpdate = true
    scene.add(key, key.target)
    scene.updateMatrixWorld()
  }
  architecture() {
    const g = this.static
    const ceiling = pbr(0x69757c, 0.81),
      metal = pbr(0x82909b, 0.36, 0.62)
    box(g, ceiling, 7.2, 0.1, 15.3, 0, 4.4, 0).castShadow = false
    for (let s of [-1, 1]) {
      box(g, 0x829398, 0.11, 4.4, 15.3, 3.49 * s, 2.2, 0)
      box(g, 0xb4bcb9, 7.1, 4.4, 0.1, 0, 2.2, s * 7.53)
      box(g, red, 7.1, 0.24, 0.04, 0, 2.84, s * 7.44)
      for (const x of [-2.2, 2.2]) {
        box(g, 0x939fa3, 0.46, 4.4, 0.57, x, 2.2, s * 7.29)
        for (let j = 0; j < 4; j++) box(g, red, 0.48, 0.09, 0.59, x, 0.3 + j * 0.17, s * 7.29)
      }
      const end = group(g, 0, 1.69, s * 7.39, s === 1 ? Math.PI : 0)
      box(end, black, 3.87, 2.57, 0.16, 0, 0, 0)
      plane(end, banner('惠万家  生活超市', 'HUIWANJIA     •     SUPERMARKET'), 3.78, 0.96, 0, 0.69, 0.084)
      for (let i = 0; i < 3; i++)
        plane(end, sign(['noodles', 'rice', 'water'][i]), 1.19, 0.87, (i - 1) * 1.24, -0.35, 0.085)
      plane(end, banner('全场特惠     限时抢购', '', '#f6b619', '#bb1005'), 3.74, 0.35, 0, -1.02, 0.085)
      box(g, black, 4.41, 0.39, 0.13, 0, 0.195, s * 7.11)
    }
    for (let i = 0; i < 14; i++) box(g, steel, 0.04, 0.05, 15, i * 0.52 - 3.38, 4.33, 0)
    for (let i = 0; i < 17; i++) box(g, metal, 7, 0.18, 0.075, 0, 4.18, i * 0.92 - 7.4)
    for (const x of [-2.52, -0.42, 2.51]) {
      rod(g, x === -0.42 ? red : metal, 0.061, [x, 4, -7.5], [x, 4, 7.5])
      for (let z = -7; z < 7.5; z += 1.4) rod(g, black, 0.075, [x, 4, z], [x, 4, z + 0.045])
    }
    for (const x of [-1.96, 0, 1.96]) {
      for (let i = 0; i < 5; i++) {
        const z = (i - 2) * 3
        for (const d of [-1, 1]) rod(g, black, 0.009, [x, 3.68, z + d], [x, 4.33, z + d])
        box(g, metal, 0.31, 0.085, 2.78, x, 3.71, z)
        for (const d of [-1, 1]) box(g, glow(0xe3fbff, 6), 0.081, 0.048, 2.64, x + d * 0.069, 3.651, z)
      }
    }
    for (const z of [-4.6, 0.23, 4.48]) {
      const y = 2.98
      for (const x of [-0.88, 0.88]) rod(g, black, 0.01, [x, 3.98, z], [x, 3.14, z])
      const board = group(g, 0, y, z)
      box(board, black, 2.18, 0.57, 0.07, 0, 0, 0)
      for (const s of [-1, 1]) {
        const b = group(board, 0, 0, s * 0.038, s > 0 ? 0 : Math.PI)
        plane(
          b,
          z > 2
            ? aisleSign('03', '粮油速食')
            : z > 0
              ? aisleSign('04', '米面杂粮')
              : aisleSign('05', '酒水饮料'),
          2.12,
          0.52,
          0,
          0,
          0,
        )
      }
    }
    for (let s of [-1, 1]) {
      for (let z = -5.8; z < 6; z += 3.05) {
        const b = group(g, 2.52 * s, 2.94, z, -s * 0.4)
        const offer = z < -3 ? 'water' : z < 2 ? 'rice' : 'noodles'
        for (const x of [-0.18, 0.18]) rod(b, black, 0.006, [x, 0.49, 0], [x, 1.35, 0])
        box(b, red, 0.51, 0.982, 0.022, 0, 0, 0)
        for (const d of [-1, 1]) {
          const sheet = group(b, 0, 0, d * 0.014, d > 0 ? 0 : Math.PI)
          plane(sheet, sign(offer), 0.476, 0.333, 0, 0.29, 0)
          plane(sheet, pack(offer), 0.475, 0.335, 0, -0.068, 0)
          plane(sheet, banner('限时抢购'), 0.48, 0.184, 0, -0.351, 0)
        }
      }
    }
  }
  // One ray target per visible shelf row or full central display.
  stock(parent, kind, x, y, z, cols, deep, levels) {
    const [w, h, d] = size[kind],
      pitch = w + 0.009
    const W = pitch * cols,
      H = (h + 0.004) * levels,
      D = (d + 0.008) * deep
    const g = group(parent, x, y, z)
    const target = {
      kind,
      items: cols * deep * levels,
      instances: [],
      key: 'F',
      label: items[kind][0],
      verb: '收入无限空间',
    }
    g.userData.pickup = target
    if (levels >= 4) straps(g, W, H, D, kind)
    for (let row = 0; row < levels; row++)
      for (let k = 0; k < deep; k++)
        for (let i = 0; i < cols; i++) {
          product(
            g,
            kind,
            (i - (cols - 1) / 2) * pitch,
            row * (h + 0.004),
            (k - (deep - 1) / 2) * (d + 0.008),
            kind === 'noodles' && levels > 1 && row === levels - 1 && k === deep - 1 && i === 0,
          )
        }
    const hit = box(g, black, W + 0.012, H + 0.015, D + 0.018, 0, H / 2, 0)
    hit.visible = false
    hit.updateWorldMatrix(true, false)
    this.scene.attach(hit) // keep the proxy separate from the instanced meshes
    target.hit = hit
    target.collect = () => {
      for (const [mesh, i] of target.instances) {
        mesh.setMatrixAt(i, hidden)
        mesh.instanceMatrix.needsUpdate = true
      }
      g.visible = false
      this.floor.invalidate()
      hit.removeFromParent()
      this.targets.splice(this.targets.indexOf(target), 1)
      this.sun.shadow.needsUpdate = this.key.shadow.needsUpdate = true
    }
    this.targets.push(target)
  }
  shelves() {
    const g = this.static,
      painted = enamel(0x75828b, 0.51, 0.86),
      kinds = ['noodles', 'water', 'oil', 'rice', 'meat']
    for (const s of [-1, 1]) {
      const rack = group(g, s * 3.038, 0, 0, (-s * Math.PI) / 2)
      box(rack, black, 14.88, 2.35, 0.04, 0, 1.18, -0.32)
      box(rack, black, 14.88, 0.147, 0.73, 0, 0.072, 0)
      contact(rack, 21, 1.81, 0, 0.006, 0.35, 0.85)
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 2.46
        for (const z of [-0.31, 0.33]) {
          box(rack, painted, 0.061, 2.38, 0.06, x, 1.19, z, 0.004)
          if (z > 0) {
            box(rack, painted, 0.123, 0.211, 0.096, x, 0.12, z, 0.009)
            for (let level = 0; level < 6; level++) {
              const y = 0.151 + level * 0.429
              box(rack, painted, 0.105, 0.094, 0.047, x, y, 0.393, 0.005)
              for (const s of [-1, 1]) stud(rack, black, steel, x + 0.026 * s, y, 0.417, 0.009)
            }
          }
          for (let k = 0; k < 30; k++) box(rack, black, 0.017, 0.039, 0.004, x, 0.1 + k * 0.076, z + 0.031)
        }
        if (i === 1 || i === 5) {
          box(rack, red, 0.47, 0.393, 0.037, x, 1.56, 0.408)
          plane(rack, notice('limit'), 0.454, 0.373, x, 1.56, 0.429)
        }
      }
      for (let j = 0; j <= 5; j++) {
        const y = 0.164 + j * 0.429
        box(rack, steel, 14.83, 0.038, 0.721, 0, y, 0)
        box(rack, black, 14.83, 0.063, 0.028, 0, y - 0.011, 0.374)
        box(rack, red, 14.83, 0.015, 0.01, 0, y + 0.013, 0.393)
        if (j === 5) continue
        for (let i = 0; i < 6; i++) {
          const x = (i - 2.5) * 2.46,
            kind = kinds[(i * 2 + (s > 0 ? 2 : 0) + Math.floor(j / 2)) % kinds.length]
          const cols = kind === 'oil' ? 10 : kind === 'meat' ? 12 : 4
          this.stock(
            rack,
            kind,
            x,
            y + 0.022,
            kind === 'oil' || kind === 'meat' ? 0.13 : 0.122,
            cols,
            kind === 'oil' || kind === 'meat' ? 2 : 1,
            kind === 'meat' ? 3 : 1,
          )
          for (let k = 0; k < 4; k++)
            plane(rack, shelfTag(kind), 0.162, 0.066, x - 0.91 + k * 0.61, y - 0.01, 0.398)
        }
      }
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 2.46
        plane(
          rack,
          banner(['米 面 粮 油', '日 常 储 备', '美 味 速 食'][i % 3], '', i % 2 ? '#ad130b' : '#0d4650'),
          2.42,
          0.297,
          x,
          2.48,
          0.35,
        )
        box(rack, black, 2.45, 0.32, 0.16, x, 2.48, 0.265)
        box(rack, glow(0xffedbf, 3), 2.38, 0.023, 0.027, x, 2.316, 0.357)
      }
    }
  }
  pallet(kind, z, cols, levels, deep) {
    const g = group(this.static, 0, 0, z),
      plank = timber('sawn')
    const d = deep * (size[kind][2] + 0.008) + 0.09
    contact(g, 5.7, d * 2.51, 0, 0.012, 0, 0.96)
    for (let i = -1; i <= 1; i++) contact(g, 2.24, d * 1.93, i * 0.78, 0.009, 0, 0.94)
    for (let i = -1; i <= 1; i++) {
      box(g, plank, 0.168, 0.131, d, i * 1.004, 0.07, 0)
      box(g, plank, 2.386, 0.028, 0.17, 0, 0.022, i * (d / 2 - 0.09))
    }
    const rng = random(372 + cols * levels)
    for (let i = 0; i < 11; i++) {
      const x = i * 0.216 - 1.08
      const board = box(g, plank, 0.203, 0.056, d, x, 0.162, (rng() - 0.5) * 0.021, 0.0035)
      board.rotation.y = (rng() - 0.5) * 0.009
      board.userData.tint = 0.62 + rng() * 0.49
      for (const s of [-1, 1]) {
        const edge = group(g, x, 0.163, board.position.z + s * (d * 0.5 + 0.001), s < 0 ? Math.PI : 0)
        for (let k = 0; k < 3; k++) {
          const len = rng() * 0.064
          rod(
            edge,
            k % 2 ? 0x563420 : 0x886244,
            0.0009,
            [-0.097, -0.02 + k * 0.016, 0],
            [-0.097 + len, -0.016 + k * 0.018, 0],
            0.0021,
            4,
          )
        }
      }
    }
    const strap = finish(0x989776, 'sack', 0.68, 0.11)
    if (kind === 'noodles') {
      tube(g, strap, 0.005, [
        [-0.93, 0.146, d / 2],
        [-0.87, 0.01, d / 2 + 0.15],
        [-0.657, 0.011, d / 2 + 0.22],
        [-0.517, 0.012, d / 2 + 0.128],
        [-0.57, 0.024, d / 2 - 0.08],
      ])
      for (let i = 0; i < 16; i++) {
        const splinter = box(
          g,
          plank,
          0.012 + rng() * 0.069,
          0.003,
          0.009,
          rng() * 2.43 - 1.25,
          0.006,
          d / 2 + rng() * 0.28,
        )
        splinter.rotation.y = rng() * 3.14
      }
    }
    for (let j = 0; j < 11; j++)
      for (const k of [-1, 1]) {
        cylinder(g, steel, 0.008, 0.003, 0.216 * j - 1.08, 0.191, k * (d * 0.5 - 0.044), 0.008, 10)
      }
    this.stock(g, kind, 0, 0.194, 0, cols, deep, levels)
    obstacle(this.blocks, 0, z, 2.4, d)
    const stand = group(g, 0, 0, -0.04, -0.125)
    const y = kind === 'water' ? 1.79 : 2.02
    for (const x of [-0.457, 0.457]) {
      cylinder(stand, steel, 0.022, y - 0.41, x, y / 2 - 0.045, 0)
      cylinder(stand, black, 0.033, 0.061, x, y - 0.381, 0)
    }
    const billboard = group(stand, 0, y, 0)
    billboard.rotation.z = 0.012
    box(billboard, black, 1.146, 0.754, 0.047, 0, 0, 0, 0.016)
    for (const s of [-1, 1]) {
      const side = group(billboard, 0, 0, s * 0.025, s > 0 ? 0 : Math.PI)
      plane(side, finish(sign(kind), 'kraft', 0.93, 0, 0.33, 2, 1), 1.115, 0.714, 0, 0, 0)
      const star = new T.MeshStandardMaterial({ map: burst(), roughness: 0.87, alphaTest: 0.4 })
      for (const x of [-0.451, 0.451]) {
        box(side, steel, 0.069, 0.035, 0.027, x, -0.355, 0.012, 0.004)
        rod(side, black, 0.008, [x, -0.355, 0.026], [x, -0.355, 0.032], 0.008, 6)
      }
      plane(side, star, 0.455, 0.455, 0.558, 0.309, 0.008)
    }
  }
}
