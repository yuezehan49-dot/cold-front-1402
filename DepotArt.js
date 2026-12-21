import { prop } from './SetDressing.js'
import { substation, benchDetail, instruments, insulatedGrip } from './PlantRoom.js'
import * as T from 'three'
import { floorReflection } from './FloorReflection.js'
import {
  box,
  plane,
  group,
  rod,
  cylinder,
  light,
  contact,
  batch,
  pbr,
  glow,
  random,
  obstacle,
} from './World.js'
import { text, rect, texture, PAPER } from './DecalTextureFactory.js'
import { enamel, stud, tube } from './Fabrication.js'
import { finish, clouds, timber } from './SurfaceLab.js'
import { dampWall } from './Tenement.js'
import { assets } from './AssetRegistry.js'
import { product } from './Groceries.js'
import { halo } from './DepotEffects.js'

const gun = pbr(0x29323a, 0.41, 0.64),
  bright = pbr(0xb3b1a6, 0.32, 0.79),
  rubber = 0x161c1d
const ochre = () => enamel(0xd38725, 0.36, 1.3),
  iron = () => enamel(0x516467, 0.41, 1.15)

function plaque(g, label, w, h, x, y, z, bg = '#1f333b', ink = PAPER, lit = false, angle = 0) {
  const map = texture('sign' + label + bg + ink, 1024, 256, (c, w, h, r) => {
    rect(c, 0, 0, w, h, bg)
    c.strokeStyle = ink
    c.lineWidth = 3
    c.strokeRect(9, 9, w - 18, h - 18)
    text(c, label, w / 2, 133, 152, ink, 800, 'center', 905)
    for (let j = 0; j < 4800; j++)
      rect(c, r() * w, r() * h, r() * 6, r() * 4, j % 2 ? '#38250a54' : '#b2afb031')
    for (const x of [24, 1000]) for (const y of [23, 233]) rect(c, x - 6, y - 6, 12, 12, '#353537', 6)
  })
  const mat = lit
    ? new T.MeshBasicMaterial({ map, color: new T.Color(1.34, 1.34, 1.34) })
    : finish(map, 'brushed', 0.58, 0.11)
  const board = group(g, x, y, z, angle)
  box(board, gun, w + 0.025, h + 0.025, 0.033, 0, 0, -0.02, 0.006)
  plane(board, mat, w, h, 0, 0, 0)
  return board
}

function hazard(g, w, x, y, z, h = 0.105) {
  const map = texture('B1-hazard', 1024, 64, (c, w, h, r) => {
    rect(c, 0, 0, w, h, '#201e1b')
    c.transform(1, 0, -0.58, 1, 0, 0)
    for (let i = 0; i < 11; i++) rect(c, i * 102.4, 0, 51.2, 64, '#edab36')
    for (let j = 0; j < 5400; j++) rect(c, r() * 1110, r() * h, r() * 5, r() * 2, '#27211ba0')
  })
  plane(g, map, w, h, x, y, z)
}

function warehouseFloor(scene) {
  const map = texture('wet-concrete', 1024, 1024, (c, w, h, r) => {
    const noise = clouds(w, 912, 5, 0.56),
      grain = clouds(w, 585, 31, 0.69)
    const im = c.createImageData(w, h)
    for (let i = 0; i < noise.length; i++) {
      const n = 79 + noise[i] * 64 + grain[i] * 62 + (r() - 0.5) * 29
      im.data.set([n, n * 1.04, n * 1.02, 255], i * 4)
    }
    c.putImageData(im, 0, 0)
    for (let i = 0; i < w; i += 512) {
      rect(c, i, 0, 4, h, '#1514149c')
      rect(c, 0, i, w, 4, '#1a16169c')
      rect(c, i + 4, 0, 2, h, '#b7b0a638')
      rect(c, 0, i + 4, w, 2, '#b7b0a636')
    }
    for (let k = 0; k < 520; k++) rect(c, r() * w, r() * h, 1 + r() * 47, 1, '#16161064')
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(2, 3)
  plane(scene, finish(map, 'stone', 0.53, 0.16, 0.85, 5, 7), 10, 14.8, 0, 0, -1.05, 0, -Math.PI / 2)
  return floorReflection(scene, 10, 14.8, -1.05, true)
}

function stripedPost(g, x, z) {
  box(g, iron(), 0.33, 3.52, 0.35, x, 1.76, z, 0.024)
  box(g, gun, 0.416, 0.17, 0.423, x, 0.088, z, 0.012)
  for (let i = 0; i < 5; i++)
    box(g, i % 2 ? rubber : ochre(), 0.354, 0.177, 0.368, x, 0.288 + 0.176 * i, z, 0.006)
}

function luminaire(g, x, z, w, color, angle = 0) {
  const lamp = group(g, x, 3.045, z, angle)
  box(lamp, gun, w + 0.17, 0.098, 0.249, 0, 0.045, 0, 0.02)
  for (const s of [-1, 1]) {
    rod(lamp, gun, 0.01, [w * 0.38 * s, 0.088, 0], [w * 0.38 * s, 0.64, 0])
    rod(lamp, glow(color, 4.9), 0.037, [-w * 0.49, -0.023, s * 0.06], [w * 0.49, -0.023, s * 0.06])
    box(lamp, gun, 0.052, 0.068, 0.234, (s * w) / 2, -0.02, 0)
  }
}

function racks(g, x, z, angle) {
  const frame = group(g, x, 0, z, angle),
    wood = timber('pale')
  for (const x of [-1.14, 1.14])
    for (const z of [-0.32, 0.32]) {
      box(frame, iron(), 0.063, 2.58, 0.066, x, 1.29, z)
      for (let i = 0; i < 24; i++) box(frame, rubber, 0.025, 0.046, 0.007, x, 0.11 + i * 0.102, z + 0.033)
    }
  for (let i = 0; i < 4; i++) {
    const y = 0.16 + i * 0.713
    box(frame, wood, 2.28, 0.065, 0.7, 0, y, 0)
    box(frame, ochre(), 2.38, 0.09, 0.045, 0, y - 0.04, 0.341)
    for (let j = 0; j < 3; j++) {
      if ((i + j) % 5 === 3) continue
      const pack = group(frame, 0.668 * (j - 1), y + 0.305, 0)
      box(pack, enamel(0x7a6042, 0.02), 0.631, 0.529, 0.535, 0, 0, 0, 0.011)
      for (const s of [-1, 1]) box(pack, gun, 0.029, 0.534, 0.546, s * 0.207, 0, 0)
      if (j === 1) plaque(pack, '封  存', 0.222, 0.093, 0, 0.039, 0.272, '#998764', '#211f1c')
    }
  }
}

export function buildDepot(area) {
  const { scene, blocks, fx } = area
  const g = group(scene),
    rnd = random(49)
  scene.background = new T.Color(0x0e212a)
  scene.fog = new T.FogExp2(0x153341, 0.064)
  scene.userData.night = true
  scene.environmentIntensity = 0.102
  area.mirror = warehouseFloor(scene)
  const wall = dampWall()
  box(g, wall, 10, 3.8, 0.15, 0, 1.9, 6.36)
  box(g, wall, 10, 3.8, 0.15, 0, 1.9, -8.35)
  box(g, wall, 10, 0.12, 14.8, 0, 3.72, -1)
  for (const side of [-1, 1]) {
    box(g, wall, 0.18, 3.8, 14.8, side * 4.99, 1.9, -1)
    box(g, wall, 3.03, 3.8, 0.24, side * 3.467, 1.9, -4.68)
    box(g, iron(), 0.22, 0.195, 14.7, side * 4.8, 0.1, -1)
    box(g, ochre(), 0.066, 0.004, 10.45, side * 1.136, 0.005, 0.755)
    for (let i = 0; i < 11; i++) box(g, ochre(), 0.118, 0.004, 0.381, side * 1.28, 0.006, -4.24 + i)
    stripedPost(g, side * 2.02, -4.46)
    stripedPost(g, side * 4.42, 1.24)
    for (let j = 0; j < 3; j++) {
      const x = side * (3.43 + j * 0.344),
        y = 3.201 + j * 0.063
      const pipe = j === 1 ? enamel(0x823629, 0.49) : iron()
      rod(g, pipe, 0.125, [x, y, -8.2], [x, y, 6.25], 0.125, 24)
      for (let k = 0; k < 6; k++) rod(g, bright, 0.145, [x, y, k * 2.4 - 6.4], [x, y, k * 2.4 - 6.34])
    }
    for (const z of [-3.1, 0.1, 3.3]) {
      box(g, gun, 1.69, 0.065, 0.086, side * 3.62, 3.04, z)
      for (const dx of [-0.72, 0.72])
        rod(g, bright, 0.009, [side * 3.62 + dx, 3, z], [side * 3.62 + dx, 3.71, z])
    }
    for (let i = 0; i < 4; i++)
      tube(g, rubber, 0.013 + i * 0.003, [
        [side * 4.85, 3.55, i * 0.11],
        [side * 3.2, 2.99 - i * 0.065, -0.61],
        [side * 2.13, 3.35, -1.36],
        [side * 0.322, 3.58, -2.6],
      ])
    racks(g, side * 4.41, 3.28, (-side * Math.PI) / 2)
    obstacle(blocks, side * 4.43, 3.28, 1, 2.5)
    obstacle(blocks, side * 4.42, 1.24, 0.39, 0.4)
  }
  for (let j = 0; j < 5; j++) box(g, wall, 9.82, 0.36, 0.267, 0, 3.55, 5.1 - j * 2.91)
  substation(g, scene, blocks)
  for (let j = 0; j < 4; j++) {
    const tread = group(g, 0, 0.009, 4.97 - j * 0.78)
    for (const s of [-1, 1]) box(tread, ochre(), 0.334, 0.002, 0.09, s * 0.132, 0, 0).rotation.y = -s * 0.59
  }
  // Drum geometry is shared across all storage bays.
  for (const [x, z] of [
    [-4, -3.8],
    [-3.87, -3.08],
    [-4.2, 0.46],
    [-3.55, 0.39],
    [4.19, -3.72],
    [3.43, -3.81],
    [2.88, 5.56],
    [3.56, 5.39],
    [-3.61, 5.69],
  ]) {
    const drum = group(g, x, 0.008, z, rnd() * 6.28)
    const model = assets.instance('barrel')
    if (model) drum.add(model.scene)
    else cylinder(drum, iron(), 0.32, 0.93, 0, 0.465, 0)
    contact(drum, 1.29, 1.14, 0, 0.007, 0, 0.92)
    obstacle(blocks, x, z, 0.66, 0.66)
  }
  // A three-metre steel grille separates the loading bay from the cold dock.
  box(g, iron(), 4.2, 0.895, 0.42, 0, 3.237, -4.59)
  plaque(g, 'B1   /   冷链中转仓', 3.65, 0.55, 0, 3.17, -4.36, '#152830', '#b4eaff', true)
  plaque(g, '严禁通行', 1.35, 0.424, -3.33, 2.21, -4.55, '#8b2419', PAPER)
  plaque(g, '配 电 间   ↓', 1.51, 0.442, 3.407, 2.46, -4.55, '#132129', '#efc779', true)
  const gate = (area.gate = group(scene, 0, 0, -4.49))
  for (let i = -13; i <= 13; i++) box(gate, iron(), 0.024, 2.86, 0.041, i * 0.142, 1.43, 0)
  for (let j = 0; j < 6; j++) box(gate, gun, 3.87, 0.054, 0.075, 0, 0.18 + j * 0.51, 0.008)
  hazard(gate, 3.91, 0, 0.192, 0.05, 0.154)
  batch(gate)
  for (const s of [-1, 1]) {
    box(g, gun, 0.086, 2.87, 0.136, s * 1.88, 1.436, -4.407)
    box(g, glow(0xff3513, 5), 0.083, 0.628, 0.092, s * 1.83, 2.29, -4.357, 0.016)
    halo(scene, fx.flare, 0xff4218, s * 1.82, 2.287, -4.23, 2.66, 1.04)
  }
  // Freight lift and its physical return point.
  const lift = group(g, 0, 0, 6.226, Math.PI)
  box(lift, gun, 3.31, 3.08, 0.24, 0, 1.54, 0, 0.038)
  for (const s of [-1, 1]) {
    box(lift, iron(), 1.34, 2.58, 0.12, s * 0.681, 1.3, 0.11, 0.021)
    box(lift, bright, 0.045, 2.58, 0.025, s * 0.059, 1.3, 0.181)
    box(lift, glow(0x8afae1, 2.97), 0.048, 2.64, 0.056, s * 1.42, 1.351, 0.133)
    for (let j = 0; j < 5; j++) box(lift, gun, 0.68, 0.024, 0.011, s * 0.73, 2.153 + 0.046 * j, 0.178)
  }
  hazard(lift, 2.81, 0, 0.12, 0.185, 0.173)
  plaque(lift, '↑  货 梯   /   14 F', 2.54, 0.367, 0, 2.819, 0.147, '#143d34', '#9bffda', true)
  plaque(lift, '限载  1200 kg', 0.823, 0.228, 0.741, 1.497, 0.185)
  plaque(lift, '←   出  口', 1.54, 0.412, 2.798, 2.13, 0, '#143d34', '#9bffda', true)
  box(lift, gun, 0.218, 0.365, 0.12, 1.531, 1.274, 0.201, 0.02)
  rod(lift, glow(0x64ffca, 2.9), 0.067, [1.53, 1.3, 0.262], [1.53, 1.3, 0.274])
  // Cable trays meet at the junction. Their leading edges catch the running lights.
  box(g, gun, 0.8, 0.22, 0.68, 0, 3.46, -2.59, 0.026)
  for (const s of [-1, 1]) {
    const c = group(g, s * 4.813, 1.6, -1.43, (-s * Math.PI) / 2)
    plaque(c, s < 0 ? 'B1   /   备件区' : 'B1   /   配电区', 2.16, 0.49, 0, 0.2, 0, '#a69370', '#211d13')
    hazard(c, 2.14, 0, -0.21, 0)
  }
  batch(g)
  luminaire(scene, 0, 1.78, 2.37, 0xb4e4ff)
  luminaire(scene, 0, -6.85, 2.76, 0x77ccfa)
  luminaire(scene, 0, 5.66, 1.42, 0x7effd5)
  luminaire(scene, -2.72, -0.48, 1.345, 0xffb951, Math.PI / 2)
  scene.add(new T.HemisphereLight(0xb8d4f7, 0x512b1d, 0.305))
  const key = new T.SpotLight(0xb0daff, 17, 9, 1.12, 0.72, 1.75)
  key.position.set(0.08, 3, 1.77)
  key.target.position.set(0, 0, 0.095)
  key.castShadow = true
  key.shadow.bias = -0.00035
  key.shadow.normalBias = 0.009
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.autoUpdate = false
  key.shadow.needsUpdate = true
  scene.add(key, key.target)
  area.shadow = key.shadow
  light(scene, 0x9acffe, 12.4, 5.8, 0, 2.63, -6.43)
  light(scene, 0x63fbd4, 3.17, 4.32, 0.04, 2.48, 5.25)
  light(scene, 0xffa144, 7.6, 4.96, -2.23, 2.197, 0.53)
  area.alarm = light(scene, 0xff3316, 3.15, 5.7, 0, 2.29, -3.75)
  area.service = light(scene, 0x83bfff, 4.25, 5.28, 2.37, 2.46, 0.18)
  const torch = (area.torch = new T.SpotLight(0xfff1cb, 6.4, 8, 0.477, 0.8, 1.66))
  scene.add(torch, torch.target)
}

function workbench(g, w, h = 0.81, d = 0.86) {
  const wood = timber()
  for (const s of [-1, 1]) {
    for (const k of [-1, 1])
      box(g, gun, 0.075, h, 0.075, s * (w / 2 - 0.09), h / 2, k * (d / 2 - 0.092), 0.008)
    box(g, iron(), w, 0.093, 0.065, 0, h - 0.072, s * (d / 2 - 0.053))
  }
  box(g, wood, w, 0.068, d, 0, h - 0.034, 0, 0.013)
  box(g, iron(), w, 0.063, d - 0.11, 0, 0.158, 0)
  contact(g, w * 1.65, 1.41, 0, 0.007, 0, 0.81)
}

function caseBody(g, w, h, d, paint) {
  box(g, paint, w, h, d, 0, h * 0.5, 0, 0.037)
  box(g, gun, w + 0.012, 0.029, d + 0.012, 0, h * 0.72, 0, 0.011)
  for (const s of [-1, 1]) {
    for (const j of [-1, 1])
      box(g, rubber, 0.056, h + 0.009, 0.058, s * (w * 0.5 - 0.036), h * 0.5, j * (d * 0.5 - 0.037), 0.012)
    box(g, bright, 0.063, 0.096, 0.026, s * w * 0.308, h * 0.676, d * 0.5, 0.008)
    box(g, gun, 0.042, 0.032, 0.019, s * w * 0.308, h * 0.68, d * 0.5 + 0.014, 0.003)
  }
  tube(
    g,
    rubber,
    0.019,
    [
      [-w * 0.15, h, 0],
      [-w * 0.128, h + 0.068, 0],
      [w * 0.128, h + 0.068, 0],
      [w * 0.15, h, 0],
    ],
    12,
  )
}

export function supplies(area) {
  const { scene, blocks } = area
  const bench = group(scene, -1.945, 0, 0.15, 0.186)
  workbench(bench, 1.915, 0.891)
  benchDetail(bench)
  hazard(bench, 1.94, 0, 0.79, 0.414)
  plaque(bench, '电工备件   /   07', 1.016, 0.227, 0, 0.587, 0.432, '#353732', '#ffdf89')
  const fuse = group(bench, 0, 0.895, 0)
  caseBody(fuse, 0.754, 0.423, 0.492, ochre())
  plaque(fuse, '备用电芯', 0.407, 0.135, 0, 0.171, 0.256, '#362b1d', '#ffdb81', true)
  for (let k = 0; k < 3; k++)
    rod(bench, bright, 0.044, [-0.741, 0.952, k * 0.164 - 0.168], [-0.465, 0.952, k * 0.164 - 0.168])
  for (const x of [-0.711, -0.284, 0.168, 0.646]) box(bench, rubber, 0.394, 0.332, 0.61, x, 0.361, 0, 0.014)
  halo(fuse, area.fx.flare, 0xffb53f, 0, 0.425, 0.077, 1.46, 0.592).material.opacity = 0.52
  obstacle(blocks, -1.945, 0.15, 1.939, 1.051)
  area.target('cell', fuse, 0, 0.245, 0, 0.826, 0.535, 0.544, '备用电芯', 'F', '收取电芯')
  const meds = group(scene, -2.645, 0, -3.76, 0.239)
  workbench(meds, 1.41)
  plaque(meds, '12 F   医务室', 1.17, 0.234, 0, 0.616, 0.442, '#7e201b', PAPER, true)
  obstacle(blocks, -2.645, -3.76, 1.45, 1.125)
  const kit = group(meds, 0, 0.814, 0)
  caseBody(kit, 0.714, 0.441, 0.443, enamel(0xa53124, 0.21, 0.8))
  for (const [w, h] of [
    [0.18, 0.052],
    [0.052, 0.18],
  ])
    box(kit, glow(0xffe9cd, 1.42), w, h, 0.008, 0, 0.161, 0.229)
  area.target('aid', kit, 0, 0.241, 0, 0.822, 0.549, 0.59, '冷藏急救箱', 'F', '收取急救箱')
  for (const s of [-1, 1]) {
    const position = group(scene, s * 2.514, 0, 2.716, -s * 0.28),
      kind = s < 0 ? 'water' : 'noodles'
    for (let j = 0; j < 4; j++) box(position, timber(), 0.117, 0.096, 1.026, (j - 1.5) * 0.397, 0.053, 0)
    for (let k = 0; k < 7; k++) box(position, timber(), 1.419, 0.05, 0.122, 0, 0.123, (k - 3) * 0.15)
    contact(position, 2.29, 1.8, 0, 0.009, 0, 0.84)
    const load = group(position, 0, 0.151, 0)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++)
        product(load, kind, (j - 0.5) * 0.586, i * 0.33, i % 2 === 0 ? 0.073 : 0.037)
    batch(load)
    plaque(position, '储 备   /   0' + (s < 0 ? 1 : 2), 0.69, 0.134, 0, 0.104, 0.52)
    obstacle(blocks, s * 2.514, 2.716, 1.48, 1.245)
    area.target(
      kind,
      load,
      0,
      0.485,
      0.037,
      1.23,
      1.017,
      0.527,
      s < 0 ? '饮用水 × 6' : '红烧牛肉面 × 6',
      'F',
      '收入无限空间',
    )
  }
}

const circuits = ['供暖', '水泵', '货梯']
export function switchboard(area) {
  const g = group(area.scene, 2.864, 0, -1.367, -0.426)
  const staticParts = group(g)
  const paint = enamel(0x536861, 0.4, 1.285)
  box(staticParts, paint, 2.34, 2.39, 0.587, 0, 1.202, 0, 0.046)
  box(staticParts, gun, 2.384, 0.125, 0.709, 0, 0.069, 0, 0.018)
  for (const y of [0.443, 1.54, 2.22]) box(staticParts, gun, 2.321, 0.026, 0.062, 0, y, 0.294)
  for (const x of [-1.1, -0.25, 1.096]) {
    box(staticParts, iron(), 0.036, 2.31, 0.045, x, 1.182, 0.306)
    for (const y of [0.195, 0.712, 1.926, 2.291]) stud(staticParts, rubber, bright, x, y, 0.339)
  }
  area.needles = instruments(g, staticParts)
  for (const x of [-0.82, -0.62, 0.65, 0.85])
    tube(staticParts, gun, 0.053, [
      [x, 2.345, 0],
      [x, 2.62, 0],
      [x - 0.24, 2.84, -0.05],
      [x - 0.5, 3.616, -0.14],
    ])
  plaque(staticParts, 'B1   应 急 供 电', 2.051, 0.337, 0, 2.014, 0.351, '#11222e', '#d6f2ff', true)
  plaque(
    staticParts,
    '送电顺序     2  →  1  →  3',
    1.209,
    0.181,
    0.418,
    1.711,
    0.355,
    '#dbb359',
    '#231e19',
    true,
  )
  hazard(staticParts, 2.227, 0, 0.23, 0.361, 0.118)
  contact(staticParts, 3.84, 1.734, 0, 0.006, 0, 0.87)
  // The imported switchgear is a separate prop beside the interactive controls.
  const model = assets.instance('junction')
  if (model) {
    model.scene.position.set(-0.66, 1.373, 0.394)
    model.scene.scale.setScalar(1.69)
    g.add(model.scene)
  } else box(g, iron(), 0.61, 0.856, 0.216, -0.66, 1.374, 0.384, 0.028)
  plaque(g, '电芯接口', 0.575, 0.138, -0.66, 0.762, 0.377, '#142628', '#b0edeb', true)
  const cell = group(g, -0.66, 0.545, 0.385)
  box(cell, ochre(), 0.548, 0.199, 0.219, 0, 0, 0, 0.019)
  for (let i = 0; i < 7; i++) box(cell, glow(0x83ffcb, 2.1), 0.038, 0.065, 0.007, (i - 3) * 0.066, 0, 0.112)
  cell.visible = false
  area.inserted = cell
  area.target('panel', g, 0, 1.266, 0.476, 2.264, 1.672, 0.526, '应急配电柜', 'F', '装入电芯')
  area.switches = circuits.map((name, i) => {
    const x = 0.414 + 0.426 * (i - 1)
    const device = group(g, x, 1.29, 0.356)
    box(device, gun, 0.379, 0.619, 0.087, 0, 0, 0, 0.017)
    box(device, rubber, 0.127, 0.291, 0.02, 0, -0.011, 0.042, 0.01)
    plaque(device, i + 1 + '  ' + name, 0.353, 0.108, 0, 0.238, 0.062, '#bfbfb3', '#111419', true)
    const led = box(device, glow(0xff4723, 2.5), 0.18, 0.029, 0.011, 0, -0.249, 0.051, 0.005)
    const lever = group(device, 0, 0, 0.054)
    for (const s of [-1, 1]) rod(lever, bright, 0.016, [s * 0.065, 0, 0], [s * 0.065, 0, 0.179])
    rod(lever, ochre(), 0.054, [-0.142, 0, 0.18], [0.142, 0, 0.18])
    insulatedGrip(lever)
    lever.rotation.x = 0.81
    area.target('switch' + i, device, 0, 0, 0.117, 0.407, 0.67, 0.278, i + 1 + ' 号 · ' + name, 'F', '合闸')
    return { led, lever }
  })
  area.sparkPoint = g.localToWorld(new T.Vector3(-0.438, 1.563, 0.523))
  batch(staticParts)
  obstacle(area.blocks, 2.864, -1.367, 2.43, 1.51)
  // v2.0 B1 industrial PBR set dressing: glowing fire barrel stove, handtruck, storage cart, security cameras, megaphone & ammo case
  prop(area.scene, 'stove', -3.65, 0, 1.45, 0.4, 1.02)
  box(area.scene, glow(0xff6b24, 3.2), 0.28, 0.12, 0.28, -3.65, 0.78, 1.45, 0.03)
  light(area.scene, 0xff7b33, 5.2, 6.2, -3.65, 1.12, 1.45)
  prop(area.scene, 'handtruck', 3.72, 0, 1.35, -0.82, 0.95)
  prop(area.scene, 'cart', -3.65, 0, -2.55, 0.28, 0.65)
  prop(area.scene, 'cam', 2.4, 3.28, -2.35, -2.4, 1.05, false)
  prop(area.scene, 'cam', -2.4, 3.28, -2.35, 2.4, 1.05, false)
  prop(area.scene, 'megaphone', -2.45, 0.96, -1.15, 0.65, 1.15)
  prop(area.scene, 'ammoBox', -2.05, 0.96, -1.35, -0.2, 1.65)
}
