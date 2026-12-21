import * as T from 'three'
import {
  group,
  box,
  rod,
  plane,
  mesh,
  pbr,
  contact,
  glow,
  light,
  obstacle,
  random,
  ellipsoid,
} from './World.js'
import { finish } from './SurfaceLab.js'
import { grid, tube } from './Fabrication.js'
import { rect, text, texture } from './DecalTextureFactory.js'
import { prop, paper, tracks } from './SetDressing.js'

const chrome = pbr(0xb5c2c4, 0.27, 0.8),
  dark = pbr(0x232b30, 0.63, 0.24),
  red = pbr(0xcc2213, 0.35, 0.15)

function trolley(parent, blocks, x, z, angle) {
  const g = group(parent, x, 0, z, angle)
  // Castor forks sit below the bottom tray. The wire basket tapers at the nose.
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      const wheel = group(g, s * 0.225, 0, d * 0.315, d * 0.28)
      rod(wheel, dark, 0.069, [-0.022, 0.071, 0], [0.022, 0.071, 0], 0.069, 20)
      rod(wheel, chrome, 0.036, [-0.025, 0.071, 0], [0.025, 0.071, 0], 0.036, 16)
      for (const r of [-1, 1]) rod(wheel, chrome, 0.012, [r * 0.027, 0.071, 0], [r * 0.027, 0.155, -0.043])
      box(wheel, dark, 0.077, 0.022, 0.092, 0, 0.157, -0.036)
    }
    rod(g, chrome, 0.019, [s * 0.225, 0.18, -0.416], [s * 0.225, 0.18, 0.406])
    rod(g, chrome, 0.015, [s * 0.225, 0.18, 0.36], [s * 0.21, 0.495, -0.366])
    tube(g, chrome, 0.017, [
      [s * 0.225, 0.18, 0.38],
      [s * 0.236, 0.415, 0.319],
      [s * 0.269, 0.912, 0.41],
      [s * 0.267, 0.983, 0.508],
    ])
    for (let i = 0; i <= 20; i++) {
      const k = i / 20
      rod(
        g,
        chrome,
        i % 5 ? 0.0036 : 0.006,
        [s * 0.21, 0.498, -0.37 + 0.67 * k],
        [s * (0.237 + k * 0.032), 0.917, -0.456 + 0.868 * k],
        undefined,
        6,
      )
    }
    for (let i = 0; i <= 5; i++) {
      const f = i / 5,
        a = 0.21 + 0.027 * f,
        b = 0.21 + 0.059 * f,
        y = 0.498 + 0.419 * f
      const front = -0.37 - 0.086 * f,
        back = 0.3 + 0.112 * f
      rod(g, chrome, i % 5 ? 0.004 : 0.009, [s * a, y, front], [s * b, y, back])
      if (s === 1) {
        rod(g, chrome, 0.006, [-a, y, front], [a, y, front])
        rod(g, chrome, 0.006, [-b, y, back], [b, y, back])
      }
    }
    box(g, red, 0.046, 0.129, 0.042, s * 0.234, 0.857, -0.44, 0.009).rotation.x = -0.203
    box(g, red, 0.063, 0.06, 0.076, s * 0.266, 0.982, 0.501, 0.015)
  }
  for (let i = -6; i <= 6; i++) {
    const u = i / 6
    rod(g, chrome, 0.005, [u * 0.21, 0.495, -0.37], [u * 0.21, 0.495, 0.3])
    rod(g, chrome, 0.005, [u * 0.21, 0.495, -0.37], [u * 0.237, 0.917, -0.456])
    rod(g, chrome, 0.005, [u * 0.21, 0.495, 0.3], [u * 0.269, 0.917, 0.412])
    rod(g, chrome, 0.006, [-0.225, 0.18, u * 0.39], [0.225, 0.18, u * 0.39])
  }
  rod(g, red, 0.023, [-0.26, 0.98, 0.51], [0.26, 0.98, 0.51], 0.023, 24)
  box(g, red, 0.406, 0.146, 0.037, 0, 0.81, 0.382, 0.014).rotation.x = 0.257
  const label = texture('cartAd', 512, 144, (c, w, h) => {
    rect(c, 0, 0, w, h, '#b22415')
    text(c, '惠万家   •   生活超市', 256, 72, 47, '#fff0d2')
  })
  plane(g, label, 0.372, 0.108, 0, 0.807, 0.403).rotation.x = 0.257
  contact(g, 1.04, 1.68, 0, 0.007, 0, 0.81)
  const food = prop(g, 'provisions', 0, 0.505, -0.082, 1.42, 1.08, false)
  if (food) food.rotation.z = 0.018
  prop(g, 'fruit', 0.099, 0.513, 0.191, 0.34, 1.15, false)
  obstacle(blocks, x, z, 0.625, 1.025, 0.17)
}

export function straps(g, width, height, depth, kind) {
  const band = finish(kind === 'water' ? 0x347f96 : 0xb69758, 'sack', 0.59, 0.11, 0.43, 1, 10)
  for (const x of [-width * 0.274, width * 0.346]) {
    const dz = depth / 2 + 0.007
    box(g, band, 0.033, 0.004, depth + 0.014, x, height - 0.001, 0)
    for (const s of [-1, 1]) {
      box(g, band, 0.033, height, 0.005, x, height / 2, s * dz)
      box(g, chrome, 0.041, 0.054, 0.011, x, 0.377, s * (dz + 0.006), 0.002)
      for (let i = 0; i < 3; i++) box(g, dark, 0.035, 0.004, 0.002, x, 0.361 + i * 0.016, s * (dz + 0.012))
    }
  }
  const label = texture('check-label', 432, 312, (c, w, h, r) => {
    rect(c, 0, 0, w, h, '#e8dfc6')
    rect(c, 10, 9, w - 20, 69, '#2c4944')
    text(c, '仓储物流   /   03', 216, 44, 43, '#fff9eb')
    text(c, '冷潮预警　优先配送', 216, 116, 35, '#8a1e0f')
    for (let i = 0; i < 90; i++) rect(c, 33 + i * 4, 161, 1 + r() * 3, 85, '#251d19')
    text(c, 'W－1 4 0 2  /  7 1 4 0 9', 216, 271, 26)
  })
  const tag = group(g, -width * 0.274, height * 0.595, depth / 2 + 0.017)
  tag.rotation.z = -0.127
  const sheet = grid(15, 9, (u, v) => [
    (u - 0.5) * 0.244,
    (v - 1) * 0.169,
    0.035 * (1 - v) ** 3 + 0.004 * Math.sin(u * 13 + v) * v,
  ])
  mesh(tag, sheet, finish(label, 'kraft', 0.85))
  box(tag, chrome, 0.045, 0.013, 0.013, 0, 0, 0.006)
}

function ventilation(g) {
  const casing = finish(0x667983, 'brushed', 0.52, 0.64, 0.6, 1, 4)
  for (const s of [-1, 1]) {
    const bay = group(g, s * 1, 3.9, 0)
    box(bay, casing, 0.576, 0.371, 14.89, 0, 0, 0)
    for (let k = -4; k <= 4; k++) {
      const z = k * 1.61
      box(bay, chrome, 0.602, 0.398, 0.028, 0, 0, z)
      for (const h of [-1, 1]) rod(bay, dark, 0.008, [h * 0.314, -0.21, z], [h * 0.314, 0.436, z])
      if (k % 2) continue
      box(bay, dark, 0.484, 0.048, 0.841, 0, -0.197, z + 0.71)
      for (let j = 0; j < 15; j++)
        box(bay, chrome, 0.467, 0.034, 0.018, 0, -0.222, z + 0.341 + j * 0.052).rotation.x = -0.57
    }
    for (const z of [-4.5, 0.41, 4.52]) {
      const cam = group(g, s * 2.75, 2.96, z, -s * 1.15)
      rod(cam, chrome, 0.029, [0, 0.51, 0], [0, 0.03, 0])
      const body = group(cam)
      body.rotation.x = 0.49
      box(body, 0xc0c4bf, 0.222, 0.191, 0.42, 0, 0, 0, 0.026)
      box(body, dark, 0.19, 0.153, 0.032, 0, 0, 0.211, 0.01)
      rod(body, chrome, 0.069, [0, 0, 0.226], [0, 0, 0.24], 0.069, 24)
      rod(body, dark, 0.055, [0, 0, 0.24], [0, 0, 0.254], 0.055, 24)
      ellipsoid(body, pbr(0x15293e, 0.1, 0.56), 0.038, 0.038, 0.018, 0, 0, 0.252)
      box(body, glow(0xff3925, 5), 0.01, 0.01, 0.009, 0.071, 0.046, 0.234)
    }
  }
}
export function aisleSign(number, label) {
  return texture('aisle' + number, 1024, 256, (c, w, h) => {
    rect(c, 0, 0, w, h, '#10383b')
    rect(c, 0, 0, 221, h, '#dc8b23')
    text(c, number, 111, 130, 161, '#fff4c8', 900)
    text(c, label, 526, 106, 101, '#fff6d4')
    text(c, '惠  万  家     /     生  活  超  市', 526, 202, 31, '#a9c6b9')
    text(c, '↑', 900, 110, 124, '#f1f5da')
  })
}
export function stockroom(g, scene, blocks) {
  ventilation(g)
  trolley(g, blocks, -2.209, 3.89, -0.129)
  trolley(g, blocks, 2.184, -1.79, Math.PI + 0.13)
  const rng = random(24)
  for (const [x, z] of [
    [2.18, 5.58],
    [-2.13, -5.8],
  ]) {
    const shelf = group(g, x, 0.008, z, x > 0 ? -0.46 : 0.3)
    for (let i = 0; i < 3; i++) prop(shelf, 'crate', 0, 0.291 * i, 0, Math.PI / 2 + i * 0.023, 1.12, i === 0)
    for (let j = 0; j < 5; j++)
      prop(shelf, 'fruit', (j - 2) * 0.075, 0.835, rng() * 0.15 - 0.065, j, 0.87, false)
    obstacle(blocks, x, z, 0.55, 0.54)
  }
  for (let i = 0; i < 12; i++)
    paper(
      g,
      rng() * 4.5 - 2.25,
      0.008 + i * 0.0003,
      i < 5 ? 4.59 + 0.54 * rng() : 1.71 - 0.57 * rng(),
      rng() * 6.2,
      true,
    )
  tracks(g, -1.69, 6.91, 0.005, 9, 0.408, -0.031, 0.32)
  tracks(g, 1.89, 0.97, 0.005, 13, 0.442, 0.026, 0.27)
  // Low shelves get their own small pools of light, with occasional dead sections.
  for (const s of [-1, 1]) {
    for (let k = -2; k <= 2; k++) {
      const z = 2.46 * k
      if (k * s === 1) continue
      for (let i of [1, 3])
        box(g, glow(0xf9e3a9, 2.7), 0.026, 0.015, 2.28, s * 2.651, 0.163 + 0.429 * i - 0.048, z + 1.23)
    }
  }
  light(scene, 0xffac65, 3.4, 4.2, -1.88, 2.55, 3.03)
  light(scene, 0x6cdeda, 4.1, 4.45, 1.35, 2.39, -5.77)
}
