import { grid } from './Fabrication.js'
import * as T from 'three'
import {
  group,
  box,
  mesh,
  ellipsoid,
  cylinder,
  plane,
  ring,
  rod,
  pbr,
  contact,
  random,
  batch,
  TAU,
} from './World.js'
import { powerStation, placeSetting } from './CampPower.js'
import { finish } from './SurfaceLab.js'
import { platter, chiliOil } from './Food.js'
import { assets } from './AssetRegistry.js'
import { texture, text, rect, broth, cola } from './DecalTextureFactory.js'

const black = finish(0x252629, 'stone', 0.76, 0.15, 0.64, 2, 1),
  steel = finish(0xbcbab4, 'brushed', 0.34, 0.9, 0.58)
const green = finish(0x1c4638, 'stone', 0.62, 0.24, 0.56),
  porcelain = pbr(0xd5c7aa, 0.25),
  rng = random(49)
function display(label, small) {
  const map = texture(label + small, 512, 224, (c, w, h) => {
    rect(c, 0, 0, w, h, '#011420')
    text(c, label, 256, 95, 139, '#9ae9fd', 700, 'center', 487, 'monospace')
    text(c, small, 256, 190, 36, '#5acedc', 600, 'center', 467)
  })
  return new T.MeshBasicMaterial({ map })
}
function pot(g) {
  cylinder(g, black, 0.224, 0.041, 0, 0.025, 0, 0.214, 64)
  cylinder(g, green, 0.26, 0.147, 0, 0.106, 0, 0.226, 64)
  ring(g, steel, 0.231, 0.005, 0, 0.051, 0)
  ring(g, green, 0.255, 0.012, 0, 0.179, 0)
  for (const s of [-1, 1]) {
    const handle = group(g, 0.295 * s, 0.148, 0)
    box(handle, green, 0.061, 0.034, 0.185, 0.028 * s, 0, 0, 0.013)
    for (const d of [-1, 1]) box(handle, steel, 0.061, 0.028, 0.036, -0.014 * s, 0, d * 0.064, 0.008)
    box(handle, black, 0.084, 0.023, 0.021, 0, 0.011, 0.063, 0.006)
  }
  ring(g, steel, 0.256, 0.009, 0, 0.202, 0)
  ring(g, steel, 0.248, 0.012, 0, 0.192, 0)
  const soup = mesh(g, new T.CircleGeometry(0.247, 96), finish(broth(), 'soup', 0.25, 0, 1.6), 0, 0.195, 0)
  soup.rotation.x = -Math.PI / 2
  const divider = new T.Shape()
  divider.moveTo(0, 0.245)
  divider.bezierCurveTo(0.201, 0.062, -0.201, -0.062, 0, -0.245)
  divider.lineTo(0.009, -0.245)
  divider.bezierCurveTo(-0.192, -0.062, 0.21, 0.062, 0.009, 0.245)
  divider.closePath()
  const wall = mesh(
    g,
    new T.ExtrudeGeometry(divider, { depth: 0.021, bevelEnabled: false, curveSegments: 64 }),
    steel,
    0,
    0.191,
    0,
  )
  wall.rotation.x = -Math.PI / 2
  for (let j = 0; j < 60; j++) {
    const a = TAU * rng(),
      r = 0.087 + rng() * 0.136,
      x = r * Math.cos(a),
      z = r * Math.sin(a)
    if (Math.abs(x) < 0.06) continue
    if (x < 0) {
      const chili = ellipsoid(g, j % 4 ? 0x9b1005 : 0x701609, 0.009, 0.008, 0.029, x, 0.198, z, 10)
      chili.rotation.y = rng() * TAU
    } else if (j % 3 === 0) {
      box(g, 0xecc485, 0.038, 0.023, 0.039, x, 0.196, z, 0.005).rotation.y = a
    } else {
      ellipsoid(g, 0x8d5e32, 0.016, 0.013, 0.018, x, 0.199, z)
      rod(g, 0xd4b483, 0.0015, [x - 0.009, 0.209, z], [x + 0.009, 0.209, z])
      rod(g, 0xd4b483, 0.0015, [x, 0.21, z - 0.009], [x, 0.21, z + 0.009])
    }
    for (let k = 0; k < 2; k++)
      ring(g, k ? 0x6e9422 : 0x9db435, 0.005, 0.002, x + rng() * 0.017, 0.203, z + rng() * 0.016)
  }
  // Curl the leafy tops up out of the broth, with the stems below the surface.
  const leaf = finish(0x639022, 'soup', 0.41, 0, 0.7)
  leaf.side = T.DoubleSide
  const blade = grid(6, 9, (u, v) => {
    const t = u * 2 - 1
    return [
      t * (0.004 + 0.019 * Math.sin(v * 3.12) ** 0.71),
      0.016 * Math.sin(2.91 * v) + 0.006 * Math.abs(t) + v * 0.013 + 0.004 * Math.cos(v * 17) * t * t,
      -v * 0.078,
    ]
  })
  for (const [x, z, a] of [
    [0.096, 0.128, 0.36],
    [0.091, -0.02, -0.52],
    [-0.122, 0.11, -0.35],
  ]) {
    for (let i = -2; i <= 2; i++) {
      const plant = group(g, x, 0.189, z, a + i * 0.322)
      mesh(plant, blade).userData.tint = 1.1 + i * 0.16
      rod(plant, 0xb5c75b, 0.0025, [0, 0.003, 0], [0, 0.021, -0.054], 0.0038, 6)
    }
  }
  box(g, black, 0.156, 0.077, 0.035, 0, 0.099, 0.236, 0.011)
  plane(g, display('98°C', '●   微   沸'), 0.108, 0.05, 0, 0.102, 0.254)
  for (const s of [-1, 1]) ellipsoid(g, steel, 0.011, 0.011, 0.006, 0.066 * s, 0.098, 0.253)
}
export function meal(table) {
  const potRoot = assets.place('hotpot', table, [0.697, 0.225, 0.53], pot)
  potRoot.position.set(-0.036, 0, 0.035)
  contact(table, 0.96, 0.85, -0.036, 0.003, 0.04, 0.92)
  const station = assets.place('power', table, [0.436, 0.43, 0.296], powerStation)
  station.position.set(0.776, 0, -0.138)
  station.rotation.y = -0.31
  contact(table, 0.84, 0.59, 0.77, 0.002, -0.14, 0.92)
  const cord = new T.CatmullRomCurve3([
    new T.Vector3(0.16, 0.073, -0.116),
    new T.Vector3(0.38, 0.016, -0.218),
    new T.Vector3(0.471, 0.009, -0.072),
    new T.Vector3(0.493, 0.011, 0.117),
    new T.Vector3(0.567, 0.025, 0.18),
    new T.Vector3(0.611, 0.109, 0.135),
    new T.Vector3(0.637, 0.13, 0.078),
  ])
  mesh(table, new T.TubeGeometry(cord, 38, 0.008, 9), black)
  const can = group(table, -0.425, 0, 0.283, 1.99)
  cylinder(can, finish(cola(), 'lacquer', 0.38, 0.22, 0.47), 0.049, 0.145, 0, 0.087, 0, 0.049, 48)
  for (const s of [-1, 1]) {
    cylinder(
      can,
      pbr(0xa91107, 0.24, 0.54),
      s > 0 ? 0.043 : 0.049,
      0.014,
      0,
      0.087 + s * 0.079,
      0,
      s > 0 ? 0.049 : 0.043,
      48,
    )
    ring(can, steel, 0.042, 0.0026, 0, 0.088 + s * 0.086, 0)
  }
  cylinder(can, steel, 0.041, 0.005, 0, 0.172, 0)
  const hole = ellipsoid(can, black, 0.012, 0.001, 0.015, 0, 0.175, 0.017)
  hole.visible = false
  const tab = ring(can, steel, 0.009, 0.003, 0, 0.177, -0.007)
  tab.scale.y = 1.48
  for (let j = 0; j < 67; j++) {
    const a = rng() * TAU
    ellipsoid(
      can,
      pbr(0x9e776a, 0.1, 0.62),
      0.0015,
      0.0025,
      0.0015,
      0.049 * Math.sin(a),
      0.02 + rng() * 0.129,
      0.049 * Math.cos(a),
      6,
    )
  }
  contact(table, 0.25, 0.24, -0.425, 0.003, 0.283, 0.96)
  const plate = group(table, -0.719, 0, -0.12)
  cylinder(plate, porcelain, 0.214, 0.034, 0, 0.021, 0, 0.16, 56)
  ring(plate, porcelain, 0.209, 0.009, 0, 0.041, 0)
  platter(plate)
  contact(table, 0.73, 0.61, -0.719, 0.002, -0.12)
  placeSetting(table)
  const bowl = group(table, 0.766, 0, 0.279)
  cylinder(bowl, porcelain, 0.11, 0.078, 0, 0.043, 0, 0.056)
  ring(bowl, porcelain, 0.108, 0.005, 0, 0.079, 0)
  cylinder(bowl, 0x572318, 0.096, 0.004, 0, 0.082, 0)
  chiliOil(bowl)
  contact(table, 0.48, 0.47, 0.766, 0.003, 0.279, 0.98)
  batch(table)
  return {
    open() {
      hole.visible = true
      tab.rotation.x = 0.87
      tab.position.y += 0.009
    },
  }
}
