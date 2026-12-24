import { riverCrossing, loadCar, frostedGlass } from './Shore.js'
import { skyDome } from './SkyDome.js'
import { floorPlan, towerX } from './District.js'
import { floorReflection } from './FloorReflection.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  groundY,
  group,
  mesh,
  box,
  plane,
  random,
  pbr,
  rod,
  ring,
  light,
  glow,
  batch,
  cylinder,
  contact,
  ellipsoid,
} from './World.js'
import { texture, rect, text, banner, surface } from './DecalTextureFactory.js'
import { enamel, tube, grid } from './Fabrication.js'
import { finish, clouds } from './SurfaceLab.js'
import { prop, paper, motes } from './SetDressing.js'
import { parkedCar } from './WinterVehicles.js'
import { windshield } from './FrozenRoad.js'
import { assets } from './AssetRegistry.js'

const metal = pbr(0x535962, 0.46, 0.75),
  iron = pbr(0x23282a, 0.65, 0.42),
  reflect = glow(0xd6fbff, 2.7),
  amber = glow(0xffa351, 2.9),
  blue = glow(0x5dddec, 2.1)
const sign = (g, w, x, y, z, label, sub = '', angle = 0, bg = '#12303c') => {
  const map = banner(label, sub, bg, '#fff4d8')
  const mat = pbr(map)
  mat.emissiveMap = map
  mat.emissive.setScalar(0.53)
  const holder = group(g, x, y, z, angle)
  box(holder, iron, w + 0.05, w / 4 + 0.04, 0.045, 0, 0, -0.03)
  plane(holder, mat, w, w / 4, 0, 0, 0)
}
function snowField(g, edge) {
  const tex = texture(edge ? 'platform-powder' : 'powder', 1024, 1024, (c, w, h, r) => {
    const a = clouds(w, 103, 8, 0.65),
      im = c.createImageData(w, h)
    for (let i = 0; i < a.length; i++) {
      const v = a[i] * 120 + r() * 33
      for (let j = 0; j < 3; j++) im.data[4 * i + j] = 163 + v + j * 15
      im.data[4 * i + 3] = 255
    }
    c.putImageData(im, 0, 0)
    if (!edge) for (let j = 0; j < 680; j++) rect(c, r() * w, r() * h, r() * 3, 7, '#495c6542')
  })
  const mat = finish(tex, 'stone', 0.96, 0, 1.23, 6, 9)
  const ground = grid(96, 128, (u, v) => {
    const x = u * 26 - 13,
      z = 20 - v * 40
    const ridge = Math.max(0, Math.abs(x) - 8.7) ** 1.3
    return [x, -0.031 + Math.sin(4 * u + v * 40) * 0.02 + ridge * (0.11 + 0.063 * Math.cos(z)), z]
  })
  mesh(g, ground, mat)
}
function ward(g) {
  const frame = enamel(0xc0cdc8),
    salmon = finish(0x507270, 'sack', 0.87, 0, 0.8, 2, 5)
  for (let s of [-1, 1]) {
    const bed = group(g, 0, 0, s * 1.37)
    box(bed, frame, 2.23, 0.09, 1.17, 0, 0.49, 0, 0.04)
    box(bed, 0xc2c3ac, 2.18, 0.17, 1.08, 0, 0.62, 0, 0.07)
    box(bed, salmon, 1.488, 0.19, 1.129, 0.321, 0.752, 0, 0.091)
    box(bed, 0xe1d8c0, 0.469, 0.184, 0.79, -0.786, 0.748, -0.025, 0.086).rotation.z = -0.148
    for (let k of [-1, 1]) {
      for (let h of [-1, 1]) {
        box(bed, metal, 0.047, 0.96, 0.047, k * 1.08, 0.555, h * 0.491)
        rod(bed, iron, 0.091, [k * 1.08, 0.093, h * 0.49], [k * 1.08, 0.093, h * 0.56])
      }
      for (let j = 0; j < 3; j++) box(bed, frame, 0.046, 0.047, 1.052, k * 1.08, 0.849 + j * 0.093, 0)
    }
    rod(bed, metal, 0.014, [-0.91, 0.51, -0.512], [-0.91, 2.043, -0.512])
    box(bed, metal, 0.379, 0.019, 0.024, -0.91, 2.04, -0.512)
    box(bed, 0xcadad7, 0.127, 0.216, 0.064, -0.77, 1.9, -0.512, 0.026)
    tube(bed, 0x718483, 0.005, [
      [-0.77, 1.81, -0.511],
      [-0.81, 1.071, -0.552],
      [-0.38, 0.88, 0],
    ])
  }
  const curtain = grid(90, 9, (u, v) => [
    (u - 0.5) * 2.8,
    0.27 + 2.13 * v,
    0.075 * Math.sin(u * 91) + 0.04 * Math.cos(v * 3 + u * 27),
  ])
  const mat = finish(0x59878a, 'sack', 0.9, 0, 0.72, 4, 3)
  mat.side = T.DoubleSide
  mesh(g, curtain, mat)
  box(g, metal, 3, 0.05, 0.08, 0, 2.44, 0)
  for (const s of [-1, 1]) rod(g, metal, 0.02, [s * 1.39, 0, 0], [s * 1.39, 2.46, 0])
}
function pump(g) {
  for (let s of [-1, 1]) {
    const m = group(g, 0, 0, s * 1.22)
    cylinder(m, enamel(s === 1 ? 0x916239 : 0x416669), 0.895, 4.62, 0, 2.31, 0)
    for (let j = 0; j < 7; j++) ring(m, metal, 0.9, 0.04, 0, j * 0.7 + 0.12, 0)
    for (let k of [-1, 1]) {
      rod(m, iron, 0.158, [k * 0.768, 1.33, 0], [k * 1.31, 1.33, 0])
      const wheel = group(m, k * 1.32, 1.33, 0, Math.PI * 0.5)
      ring(wheel, enamel(0xa53218), 0.316, 0.042, 0, 0, 0).rotation.x = 0
      for (let i = 0; i < 3; i++)
        box(wheel, 0xad3d23, 0.627, 0.028, 0.027, 0, 0, 0).rotation.z = (i * Math.PI) / 3
    }
  }
  for (let i = 0; i < 4; i++)
    rod(g, metal, 0.096, [-1.02 + i * 0.197, 4.48, -2.4], [-1.02 + i * 0.197, 4.48, 2.4])
}
function tower(g, face) {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const a = x * 1.12,
        b = z * 1.13
      rod(g, metal, 0.084, [a, 0, b], [a, 17, b])
      for (let i = 0; i < 7; i++) {
        const y = i * 2.4
        rod(g, metal, 0.036, [a, y, b], [-a, y + 2.4, b])
        rod(g, metal, 0.036, [a, y, b], [a, y + 2.4, -b])
        box(g, i % 2 ? 0xa1422e : 0x919694, 2.42, 0.12, 0.12, 0, y, b)
      }
    }
  for (let i = 0; i < 3; i++) {
    const disk = group(
      g,
      0,
      3 + i * 4,
      (i % 2 ? -1.4 : 1.4) * face,
      (i % 2 ? -1 : 1) * face < 0 ? Math.PI : 0,
    )
    disk.rotation.x = -0.3
    ellipsoid(disk, enamel(0xcfd6d8), 1.16, 1.16, 0.25, 0, 0, 0)
    rod(disk, metal, 0.046, [0, 0, 0], [0, 0, 1])
    box(disk, iron, 0.25, 0.18, 0.32, 0, 0, 0.97)
  }
  box(g, glow(0xff2416, 5), 0.3, 0.38, 0.3, 0, 16.98, 0)
  prop(g, 'generator', 0, 0.005, 0, 0, 2)
}
function train(g) {
  const paint = enamel(0x28505c)
  for (let s of [-1, 1]) {
    const car = group(g, 5.15 * s, 0, -14.9)
    box(car, paint, 8.83, 3.2, 2.5, 0, 2.05, 0, 0.244)
    box(car, 0xb7c5c4, 8.92, 0.158, 2.59, 0, 3.66, 0, 0.075)
    box(car, 0xb94c1e, 8.78, 0.21, 2.54, 0, 1.53, 0)
    for (let i = -3; i <= 3; i++) {
      const x = i * 1.18
      box(car, iron, 1.058, 1.19, 0.05, x, 2.391, 1.27, 0.025)
      box(car, i % 3 ? glow(0xffac58, 1.23) : 0x192f3a, 0.978, 1.036, 0.028, x, 2.4, 1.305, 0.013)
      box(car, metal, 0.043, 1.032, 0.044, x, 2.4, 1.32)
      rod(car, iron, 0.4, [x, 0.41, 0.81], [x, 0.41, 1.01])
    }
    sign(car, 2.27, 0, 0.978, 1.29, '北岸  017', '末班车   /   NORTH TERMINAL')
  }
}
function indoors(scene, g, level) {
  const hospital = !level
  const floor = surface(hospital ? 'tiles' : 'wall').clone()
  floor.wrapS = floor.wrapT = T.RepeatWrapping
  floor.repeat.set(6, 10)
  const mat = finish(floor, 'stone', hospital ? 0.7 : 0.49, 0.09, 1.2, 7, 11)
  mat.color.set(hospital ? 0xc3ad86 : 0x433a36)
  plane(g, mat, 22, 36, 0, 0, 0, 0, -Math.PI / 2)
  const paint = enamel(hospital ? 0x406061 : 0x433e38)
  const plaster = finish(surface('wall'), 'stone', 0.89, 0, 0.89, 8, 2)
  const height = hospital ? 3.7 : 10.2
  box(g, iron, 21, height * 0.05, 34, 0, height, 0)
  for (const s of [-1, 1]) {
    box(g, plaster, 0.31, height, 34, s * 10.31, height * 0.5, 0)
    box(g, plaster, 21, height, 0.31, 0, height * 0.5, s * 16.69)
    box(g, paint, 0.25, 1.2, 34, s * 10.13, 0.6, 0)
    box(g, paint, 21, 1.2, 0.31, 0, 0.6, s * 16.6)
    for (let j = 0; j < 7; j++) {
      const z = j * 5 - 15
      box(g, metal, 0.63, height, 0.362, s * 9.98, height * 0.5, z)
      box(g, metal, 20, 0.25, 0.29, 0, height - 0.162, z)
      if (hospital) {
        box(g, glow(0x8dceee, 1.47), 0.046, 1.566, 3.8, s * 10.125, 2.25, z + 2.4)
        for (let i = 0; i < 5; i++) box(g, metal, 0.061, 1.61, 0.063, s * 10.089, 2.25, z + 0.5 + i * 0.95)
      }
      box(g, metal, 2.3, 0.116, 0.57, 3 * s, height - 0.31, z)
      box(g, hospital ? reflect : amber, 2.16, 0.066, 0.29, 3 * s, height - 0.39, z)
    }
    for (let i = 0; i < 4; i++)
      rod(
        g,
        i === 1 ? paint : metal,
        hospital ? 0.063 : 0.18,
        [s * (1.15 + 0.41 * i), height - 0.33, -17],
        [s * (1.15 + 0.41 * i), height - 0.33, 17],
      )
    for (let j = 0; j < 62; j++)
      box(g, hospital ? 0x407a74 : 0xee8b1e, 0.103, 0.007, 0.38, s * 1.39, 0.01, -16 + j * 0.53)
  }
  for (let i = -1; i <= 1; i++) {
    box(g, paint, 3.34, 2.75, 0.28, i * 6, 1.375, -16.334)
    box(g, iron, 0.052, 2.72, 0.038, i * 6, 1.36, -16.175)
    for (let s of [-1, 1]) box(g, 0x091115, 0.68, 0.57, 0.048, i * 6 + s * 0.74, 1.68, -16.17)
  }
}
function fitting(g, item, index, level, h) {
  const { x, z, name } = item
  const node = group(g, x, h, z, x > 0 ? -Math.PI / 2 : x < 0 ? Math.PI / 2 : 0)
  const coat = enamel([0x476c69, 0xb06522, 0x823f22, 0x4a5869, 0x29515d][level])
  const supply = index === 6
  if (supply) {
    const pallet = prop(node, 'pallet', 0, 0.016, 0, 0.093, 0.55, false)
    if (pallet) {
      pallet.scale.y = 0.41
      pallet.traverse((m) => {
        if (m.isMesh) m.material = finish(0x956849, 'timber', 0.94, 0, 1.3)
      })
    }
    prop(node, 'crate', 0, 0.105, 0, 0, 1.34)
    prop(node, 'provisions', -0.04, 0.47, -0.047, 0, 1.15)
    prop(node, 'tins', 0.034, 0.47, 0.15, 0.08, 1.69)
    box(node, amber, 0.587, 0.042, 0.45, 0, 0.441, 0)
  } else if (index === 7) {
    prop(node, 'tools', 0, 0.01, 0, 0.3, 1.18)
    box(node, glow(0x4ac6ac, 1.2), 0.4, 0.03, 0.26, 0, 0.29, 0)
    paper(node, 0, 0.31, 0, 0.25)
  } else if (index === 5) {
    if (level === 4) {
      for (const x of [-0.75, 0.75]) box(node, amber, 0.055, 2.55, 0.055, x, 1.29, 0.12)
      box(node, metal, 1.55, 0.11, 1.5, 0, 0.08, 0.22)
    } else {
      box(node, iron, 2.47, 2.89, 0.3, 0, 1.445, 0)
      for (const s of [-1, 1]) {
        box(node, coat, 1.15, 2.52, 0.07, 0.59 * s, 1.29, 0.16)
        box(node, blue, 0.81, 0.27, 0.06, 0.59 * s, 1.78, 0.2)
        box(node, metal, 0.71, 0.08, 0.12, 0.56 * s, 1, 0.27)
      }
      sign(node, 1.36, 0, 2.51, 0.22, name, 'EXIT  /  北岸')
    }
  } else if (level === 0 && index === 4) {
    box(node, iron, 1.86, 2.84, 0.18, 0, 1.42, 0)
    box(node, coat, 1.62, 2.65, 0.13, 0, 1.33, 0.11)
    ring(node, amber, 0.076, 0.012, 0, 1.56, 0.2).rotation.x = 0
    box(node, metal, 0.28, 0.04, 0.15, 0.49, 1, 0.22)
    sign(node, 0.75, 0, 2.18, 0.2, '1204', '隔离观察')
  } else if (level === 0 && index === 2) {
    box(node, 0xaec9be, 0.61, 1.42, 0.44, 0, 0.71, 0, 0.04)
    rod(node, metal, 0.018, [0, 1.4, 0], [0, 2.24, 0])
    box(node, 0xdadcca, 0.16, 0.34, 0.08, 0.084, 1.95, 0, 0.03)
    box(node, blue, 0.32, 0.18, 0.08, 0, 1.25, 0.23)
  } else if (level === 1 && index === 0) {
    box(node, coat, 2.4, 1.14, 1.54, 0, 0.57, 0)
    for (const x of [-1.1, 1.1]) for (const z of [-0.67, 0.67]) box(node, metal, 0.08, 2.64, 0.08, x, 1.32, z)
    box(node, coat, 2.8, 0.23, 1.96, 0, 2.65, 0)
    sign(node, 2, 0, 2.54, 0.99, '南街检查站', '封 路  /  禁 止 通 行', 0, '#762c21')
    prop(node, 'transceiver', 0, 1.14, 0.33, 0, 1.46)
    for (let j = 0; j < 9; j++)
      box(node, j % 2 ? 0xd5c8ac : 0x9b251b, 0.36, 0.11, 0.07, 1.38 + j * 0.36, 1, 0)
  } else if (level === 1 && index === 4) {
    cylinder(node, iron, 0.13, 8, 0, 4, 0)
    for (let i = 0; i < 4; i++) prop(node, 'megaphone', 0, 5 + i * 0.6, 0, i * 1.6, 2.8)
    box(node, coat, 0.65, 0.9, 0.41, 0, 1.26, 0, 0.036)
    sign(node, 0.62, 0, 1.46, 0.22, 'BX-17', '中继电源', 0, '#802a20')
    box(node, amber, 0.16, 0.1, 0.05, 0, 1.13, 0.24)
  } else if (level === 4 && [1, 2].includes(index)) {
    cylinder(node, iron, 0.52, 0.57, 0, 0.285, 0)
    cylinder(node, metal, 0.24, 1.03, 0, 0.75, 0)
    box(node, coat, 0.88, 0.18, 0.71, 0, 1.28, 0)
    rod(node, amber, 0.045, [0, 0.89, 0], [0.56, 1.19, 0.39])
  } else {
    box(node, metal, 1.49, 0.088, 0.82, 0, 1.047, 0)
    for (const x of [-0.63, 0.63]) for (const z of [-0.31, 0.31]) box(node, coat, 0.057, 1, 0.057, x, 0.5, z)
    if (item.decision || item.puzzle) box(node, coat, 1.21, 1, 0.57, 0, 0.5, 0)
    if (index === 0 && level === 4) {
      const frame = enamel(0x23414a)
      for (let j = -8; j <= 8; j++)
        if (Math.abs(j) > 3) box(node, frame, 0.021, 1.17, 0.03, j * 0.08, 1.68, 0.227)
      box(node, frame, 1.436, 0.077, 0.069, 0, 2.24, 0.227)
      box(node, frame, 1.446, 0.139, 0.941, 0, 2.326, 0)
      box(node, amber, 1.123, 0.028, 0.224, 0, 2.248, 0)
      box(node, iron, 0.412, 0.19, 0.26, 0, 1.19, 0.11, 0.017)
      for (let j = 0; j < 3; j++)
        box(node, 0xdcc997, 0.31, 0.014, 0.174, 0.348, 1.104 + j * 0.015, 0.139).rotation.y = 0.13 * j
    } else if (index === 0 && level === 0) {
      for (let i = 0; i < 6; i++) {
        box(
          node,
          i % 2 ? 0xd1cebc : 0xb59d7c,
          0.329,
          0.032,
          0.229,
          -0.39,
          1.103 + i * 0.034,
          0.042,
          0.004,
        ).rotation.y = 0.4 * Math.sin(i * 9)
      }
      paper(node, 0.045, 1.104, 0.18, 0.12)
      prop(node, 'deskLamp', 0.41, 1.093, -0.09, -0.65, 0.72, false)
      light(node, 0xffba63, 2.2, 1.8, 0.244, 1.48, 0.027)
    } else if (level === 0 && index === 1) {
      prop(node, 'medkit', -0.19, 1.093, 0, 0.09, 1.57)
      prop(node, 'torch', 0.408, 1.093, 0.127, -0.32, 1.91)
      prop(node, 'cart', 1.38, 0.01, -0.15, 0.28, 0.62)
      paper(node, -0.19, 1.1, 0.261, 0.27)
    } else if ((level === 1 && [2, 3].includes(index)) || (level === 3 && [3, 4].includes(index))) {
      prop(node, 'transceiver', -0.17, 1.093, 0.025, 0, 1.38)
      prop(node, 'megaphone', 0.42, 1.093, -0.08, -0.45, 1.25)
      paper(node, 0.43, 1.1, 0.123, 0.07)
    } else if (level === 2 && index === 2) {
      prop(node, 'tools', -0.23, 1.093, -0.107, 0, 1.13)
      const tool = prop(node, 'wrench', 0.52, 1.128, 0.223, 0.065, 1.56, false)
      if (tool) tool.rotation.z = Math.PI / 2
      prop(node, 'torch', 0.48, 1.093, -0.103, 0.23, 1.53)
    } else if (level === 2 && (index === 1 || index === 3)) {
      const wheel = group(node, 0, 1.441, 0.183)
      box(node, iron, 1.32, 0.72, 0.301, 0, 1.44, -0.091, 0.028)
      for (let i = -1; i <= 1; i++) {
        const x = 0.405 * i
        rod(wheel, metal, 0.034, [x, 0, -0.31], [x, 0, 0.01])
        const wheelMat = enamel([0xb44423, 0x1f6793, 0xc7bb9e][i + 1])
        ring(wheel, wheelMat, 0.167, 0.021, x, 0, 0).rotation.x = 0
        for (let j = 0; j < 3; j++)
          box(wheel, wheelMat, 0.308, 0.019, 0.018, x, 0, 0).rotation.z = (j * Math.PI) / 3
      }
    } else if (level === 3 && index < 3) {
      prop(node, 'tools', -0.243, 1.093, 0, -0.215, 0.94)
      const mast = group(node, 0.417, 1.09, -0.152)
      rod(mast, metal, 0.024, [0, 0, 0], [0, 2.48, 0])
      for (let j = 0; j < 9; j++) box(mast, metal, 1.03 - j * 0.079, 0.021, 0.021, 0, 1.18 + j * 0.14, 0)
      box(mast, amber, 0.043, 0.09, 0.042, 0, 2.52, 0)
    } else if (item.puzzle || item.decision) {
      box(node, iron, 1.23, 0.66, 0.41, 0, 1.428, -0.056, 0.026)
      for (let i = -1; i <= 1; i++) {
        box(node, blue, 0.21, 0.131, 0.046, 0.343 * i, 1.577, 0.161)
        rod(node, metal, 0.072, [0.343 * i, 1.3, 0.16], [0.343 * i, 1.3, 0.24])
      }
    } else {
      prop(
        node,
        item.loot ? 'provisions' : index % 2 || index === 0 ? 'tools' : 'fuel',
        -0.26,
        1.092,
        -0.063,
        0,
        0.95,
      )
      if (index === 0) prop(node, 'flask', 0.396, 1.093, -0.134, 0.25, 1.17)
      paper(node, 0.29, 1.096, 0.131, 0.06)
    }
  }
  contact(node, 3.1, 2.3, 0, 0.014, 0, 0.8)
}
export { northPoints } from './District.js'
function platform(zone, s, k) {
  const concrete = finish(0x63686c, 'stone', 0.88, 0.04, 0.72, 2, 3)
  const curb = enamel(0xc8962c, 0.22, 0.9)
  const roofMat = enamel(0x3a434b, 0.58, 1.1)
  // Textured concrete railway platform with yellow tactile safety curb
  box(zone, concrete, 2.52, 0.48, 4.42, 0, 0.24, 0, 0.03)
  box(zone, curb, 2.58, 0.075, 4.48, 0, 0.5, 0, 0.015)
  box(zone, 0xcfdce3, 2.38, 0.035, 4.24, 0, 0.542, 0, 0.01)
  for (let j = 0; j < 3; j++) {
    prop(zone, j === 1 ? 'crate' : 'barrel', 0.542, 0.556, -1.38 + j * 1.37, 0.1, 1.18)
    prop(zone, j % 2 ? 'barrel' : 'crate', -0.581, 0.556, -1.38 + j * 1.37, 0.15, 1.34)
  }
  if (k === 0) prop(zone, 'handtruck', -s * 0.88, 0.556, 1.68, s * 0.55, 0.85)
  if (k === 2) prop(zone, 'cart', s * 0.1, 0.556, -1.55, 0.12, 0.58)
  // Flanged steel H-beam column + concrete plinth + 4 diagonal knee-braces
  box(zone, concrete, 0.62, 0.42, 0.62, 0, 0.74, 0, 0.02)
  box(zone, iron, 0.36, 5.4, 0.12, 0, 3.25, 0)
  for (const fz of [-0.14, 0.14]) box(zone, metal, 0.38, 5.4, 0.055, 0, 3.25, fz)
  for (const sx of [-1, 1]) {
    rod(zone, metal, 0.045, [0, 4.65, 0], [sx * 1.95, 5.88, 0])
    rod(zone, iron, 0.035, [0, 4.95, 0], [0, 5.88, sx * 1.85])
  }
  // Trussed canopy roof with corrugated fascia ribs & hanging station luminaire
  box(zone, roofMat, 8.1, 0.18, 6.8, 0, 6.02, 0, 0.02)
  box(zone, iron, 8.2, 0.32, 0.12, 0, 5.96, 3.4)
  box(zone, iron, 8.2, 0.32, 0.12, 0, 5.96, -3.4)
  for (let rib = -3; rib <= 3; rib++) {
    box(zone, metal, 8.0, 0.14, 0.08, 0, 5.86, rib * 1.05)
  }
  for (const lx of [-1.8, 1.8]) {
    box(zone, iron, 0.24, 0.09, 3.4, lx, 5.74, 0)
    box(zone, amber, 0.14, 0.045, 3.2, lx, 5.69, 0)
  }
}
// A single distant shipping-crate batch avoids drawing 19 detailed interiors
// during the platform fight. Preserve the full prop within examination range.
let distantCrate
export function platformCrates(root, geometry) {
  const near = root.children.find((m) => m.isInstancedMesh && m.geometry === geometry)
  if (!near) return
  if (!distantCrate) {
    const parts = []
    const part = (w, h, d, x, y, z) => parts.push(new T.BoxGeometry(w, h, d).translate(x, y, z))
    part(1.37, 0.075, 1.94, 0, -0.601, 0)
    for (const side of [-1, 1]) {
      part(0.075, 1.18, 1.94, 0.658 * side, 0, 0)
      part(1.34, 1.18, 0.072, 0, 0, 0.925 * side)
      for (const y of [0.59, 0.41, -0.46]) {
        part(0.106, 0.088, 1.99, 0.677 * side, y, 0)
        part(1.4, 0.088, 0.104, 0, y, 0.947 * side)
      }
      for (const z of [-0.88, -0.38, 0.38, 0.88]) part(0.075, 1.06, 0.052, 0.69 * side, 0, z)
    }
    distantCrate = mergeGeometries(parts)
  }
  const far = new T.InstancedMesh(distantCrate, pbr(0x71282b, 0.76), near.count)
  far.receiveShadow = far.castShadow = true
  root.add(far)
  const all = Array.from({ length: near.count }, (_, i) => {
    const m = new T.Matrix4()
    near.getMatrixAt(i, m)
    return { m, pos: new T.Vector3().setFromMatrixPosition(m), full: false }
  })
  const last = new T.Vector3(Infinity, 0, 0)
  // The batch is small and its contents change. Avoid stale aggregate bounds.
  near.frustumCulled = far.frustumCulled = false
  return (player) => {
    if (last.distanceToSquared(player) < 0.12) return
    last.copy(player)
    near.count = far.count = 0
    for (const obj of all) {
      obj.full = player.distanceToSquared(obj.pos) < (obj.full ? 39 : 29)
      const dst = obj.full ? near : far
      dst.setMatrixAt(dst.count++, obj.m)
    }
    near.instanceMatrix.needsUpdate = far.instanceMatrix.needsUpdate = true
  }
}

// Each district is drawn from its navigable footprint. Animated parts stay
// outside of the static instance batch, notably the dishes and the bridge.
function rail(g, x, z, y, end, endY, side) {
  const n = Math.ceil(Math.abs(end - z) / 2)
  for (let i = 0; i <= n; i++) {
    const h = y + ((endY - y) * i) / n
    box(g, metal, 0.067, 1.1, 0.067, x, h + 0.54, z + ((end - z) * i) / n)
  }
  for (const h of [0.55, 1.04]) rod(g, h > 1 ? side : metal, 0.039, [x, y + h, z], [x, endY + h, end])
}
function deck(g, x, z1, z2, h1, h2, w) {
  const slope = group(g, x, (h1 + h2) / 2, (z1 + z2) / 2)
  slope.rotation.x = -Math.atan2(h2 - h1, z2 - z1)
  const len = Math.hypot(h2 - h1, z2 - z1)
  box(slope, finish(0x46545b, 'stone', 0.55, 0.41, 1.4), w, 0.17, len, 0, -0.089, 0)
  for (let i = 0; i < len; i += 0.18) box(slope, metal, w, 0.015, 0.025, 0, 0.003, i - len / 2)
  for (const s of [-1, 1]) {
    box(slope, 0xd3933b, 0.115, 0.02, len, s * (w * 0.5 - 0.21), 0.01, 0)
    box(slope, iron, 0.17, 0.42, len, s * (w * 0.5 - 0.1), -0.24, 0)
  }
}
function outside(a, g, level) {
  const r = random(701 + level)
  a.sky = skyDome(a.scene, level === 3)
  if (!a.ride) {
    a.flurries = []
    for (let i = 0; i < 2; i++) {
      a.particles.snow()
      a.flurries.push(a.scene.children.at(-1))
    }
    if (level === 4) a.particles.groundFog()
  }
  for (let i = 0; i < (level === 1 ? 21 : 13); i++) {
    const s = i % 2 ? 1 : -1
    const b = group(
      g,
      s * (20 + r() * 14),
      level === 3 ? -16 : level === 4 ? -6 : -1,
      17 - Math.floor(i / 2) * 13 - r() * 6,
      (r() - 0.5) * 0.47,
    )
    const h = 15 + r() * 24
    box(b, i % 2 ? 0x425461 : 0x47555a, 10, h, 10, 0, h / 2, 0)
    for (let j = 1; j < h / 3; j++)
      for (let k = 0; k < 5; k++)
        box(b, r() < 0.055 ? amber : iron, 0.054, 1.3, 1.03, -s * 5, j * 3, k * 1.77 - 3.6)
  }
  if (level === 4 && !a.ride) {
    snowField(g, true)
    train(g)
    for (let s of [-1, 1]) {
      rail(g, s * 9.8, -16, 0, 16, 0, metal)
      const b = group(g, 17 * s, -2, -15, s * 0.32)
      assets.place(s === 1 ? 'tower' : 'apartment', b, [10, 31, 10], () => {})
    }
  }
}
function southStreet(a, g) {
  const shop = ['惠民大药房', '五金机电', '烟酒副食', '早点 · 馄饨', '兴隆粮油', '南街修车铺', '热水供应']
  const rng = random(317)
  for (let i = 0; i < 3; i++) {
    const tile = group(g, 0, 0, -5 - i * 41)
    tile.scale.z = 1.026
    snowField(tile, false)
  }
  for (let i = 0; i < 11; i++) {
    const z = 11 - i * 11.2
    const beam = group(g, Math.sin(i * 0.7) * 2, 0, z)
    box(beam, 0x3d484d, 10, 0.83, 11.25, 0, 8.32, 0)
    for (let k = -2; k <= 2; k++) box(beam, iron, 0.42, 0.8, 11.22, k * 2, 7.54, 0)
    for (const s of [-1, 1]) {
      const t = group(g, s * 10.86, 0, z, (-s * Math.PI) / 2)
      const bg = ['#194a43', '#972f24', '#574323', '#863326'][(i + (s + 1)) % 4]
      box(t, 0x544e49, 11.24, 7, 0.7, 0, 3.5, -0.41)
      for (let j = 0; j < 3; j++) {
        box(t, iron, 3.49, 3, 0.21, 3.63 * (j - 1), 1.5, 0)
        for (let k = 0; k < 19; k++) box(t, metal, 3.44, 0.024, 0.052, 3.63 * (j - 1), k * 0.155 + 0.16, 0.12)
      }
      sign(
        t,
        6.8,
        0,
        3.8,
        0.14,
        shop[(i + (s + 1) * 2) % 7],
        '南 街   ·   ' + (172 - i * 2 + s) + ' 号',
        0,
        bg,
      )
      box(t, i % 4 ? amber : blue, 6.8, 0.04, 0.15, 0, 2.98, 0.23)
      for (let j = 0; j < 4; j++)
        box(t, j === 2 && i % 3 === 0 ? amber : iron, 2.05, 1.32, 0.13, j * 2.6 - 3.93, 5.86, 0)
      for (let k = 0; k < 4; k++)
        ellipsoid(t, 0xaec1ce, 2.3, 0.46 + rng() * 0.69, 1.08, k * 3 - 4.5, 0.13, 0.47)
    }
  }
  const bus = group(g, 5, 0, -29)
  box(bus, 0x497377, 3.4, 0.28, 10.46, 0, 3, 0, 0.086)
  for (const s of [-1, 1]) {
    for (const z of s < 0 ? [0] : [-3.1, 3.1]) {
      box(bus, 0x386460, 0.12, 1.17, z ? 3.8 : 10, s * 1.44, 0.59, z)
      box(bus, 0xd2a63a, 0.12, 0.16, z ? 3.8 : 10, s * 1.44, 0.89, z)
    }
    for (let j = -4; j <= 4; j++) {
      if (s > 0 && Math.abs(j) < 2) continue
      box(bus, metal, 0.1, 1.88, 0.078, s * 1.47, 2, j)
      box(bus, 0x914432, 0.39, 0.57, 0.12, s * 1.24, 0.8, j)
      if (j % 2) rod(bus, metal, 0.024, [s * 0.95, 2.85, j], [s * 0.95, 0.02, j])
    }
    for (let j of [-3.1, 3.1]) rod(bus, iron, 0.51, [s * 1.64, 0.47, j], [s * 1.94, 0.47, j])
  }
  sign(bus, 2.51, 0, 2.67, 5.19, '17 路  ·  北岸总站', '南 街 高 架     /     末 班')
  const car = group(g, 5, 0, -42)
  box(car, 0xd9d8c9, 2.54, 2.39, 5.25, 0, 1.5, 0, 0.18)
  box(car, 0x923127, 2.56, 0.26, 5.27, 0, 1.21, 0)
  box(car, 0x272f36, 2.23, 0.86, 0.08, 0, 1.98, 2.61)
  sign(car, 1.52, 0, 0.92, 2.66, '急救  017', '北 岸  医 疗', 0, '#85292a')
  for (let s of [-1, 1]) {
    box(car, s > 0 ? blue : amber, 0.7, 0.18, 0.19, s * 0.48, 2.78, 1.8)
    box(car, 0xb61e17, 0.05, 0.23, 0.89, s * 1.28, 1.97, 0)
    box(car, 0xb61e17, 0.05, 0.87, 0.23, s * 1.28, 1.97, 0)
    for (let z of [-1.66, 1.66]) rod(car, iron, 0.5, [s, 0.47, z], [s * 1.38, 0.47, z])
  }
  a.headlights = new T.MeshBasicMaterial({ color: 0xffffde })
  for (const { x, z, type, angle } of a.solids) {
    if (type === 'pillar') {
      box(g, 0x50595e, 1.36, 7.9, 1.9, x, 3.96, z)
      box(g, metal, 6, 0.74, 2.06, x, 7.16, z)
      for (let i = 0; i < 7; i++) box(g, i % 2 ? iron : 0xa3752b, 1.39, 0.19, 1.94, x, 0.26 + i * 0.19, z)
    }
    if (type === 'snowbank')
      for (let j = 0; j < 16; j++)
        ellipsoid(
          g,
          0x99b5c6,
          3.15,
          1 + rng() * 1.6,
          2.64,
          x + Math.sin(j * 3) * 1.62,
          0.31,
          z + j * 0.69 - 5,
        )
    if (type === 'cover')
      for (let i = -1; i <= 1; i++) box(g, 0x725441, 1.03, 1.24, 0.78, x + i * 1.09, 0.62, z, 0.034)
    if (type === 'alarm' || type === 'wreck') {
      const node = group(g, x, 0, z, angle)
      parkedCar(
        group(node, 0, 0, 0, Math.PI / 2),
        type === 'alarm',
        finish(0xb9cedc, 'stone', 0.97, 0, 0.94),
        metal,
        windshield(),
      )
      for (let s of [-1, 1]) box(node, a.headlights, 0.44, 0.16, 0.12, s * 0.69, 0.71, 2.39, 0.033)
      if (type === 'alarm') {
        a.siren = light(a.scene, 0xff4826, 0, 9, x, 2, z)
        sign(node, 1.25, 0, 1, 2.48, '车载警报', 'F  /  引开守卫', 0, '#802b19')
      }
    }
  }
}
function hospital(a, g) {
  for (const { type, x, z, w, d } of a.solids) {
    if (type === 'ward') {
      ward(group(g, x, 0, z, (x + z) * 0.003))
      continue
    }
    box(g, finish(0xb0a894, 'stone', 0.9), w, 3.65, d, x, 1.83, z)
    box(g, enamel(0x36615b), w + 0.035, 1.18, d + 0.035, x, 0.59, z)
    box(g, metal, w + 0.053, 0.053, d + 0.053, x, 1.19, z)
  }
  for (const [x, z, name] of [
    [-5.6, 7.5, '12F 护理站'],
    [4, 7.5, '隔离病区'],
    [-2, -10.84, '消防连廊'],
    [6, -4.36, '1204 观察哨'],
  ])
    sign(g, 2.12, x, 2.52, z, name, '滨 江 雅 苑 · 十 二 楼')
  for (let i = 0; i < 5; i++)
    box(g, 0x977755, 1.9, 0.022, 1.35, -1 + Math.sin(i), 0.012, 6.6 - i * 2.95).rotation.y = i * 0.36
  for (let i = 0; i < 9; i++) paper(g, -6.7 + i * 0.6, 0.028, 8.6 + Math.sin(4 * i), i)
  const art = texture('ward-drawing', 512, 384, (ctx, w, h) => {
    rect(ctx, 0, 0, w, h, '#e6dcbf')
    text(ctx, '妈妈和我的小船', 245, 72, 37, '#ae3424', 700)
    ctx.strokeStyle = '#b03a27'
    ctx.lineWidth = 7
    for (const [x, y, size] of [
      [199, 161, 37],
      [292, 206, 26],
    ]) {
      ctx.beginPath()
      ctx.arc(x, y, size, 0, Math.PI * 2)
      ctx.moveTo(x, y + size)
      ctx.lineTo(x, 281)
      ctx.moveTo(x - 51, y + size + 15)
      ctx.lineTo(x + 51, y + size + 36)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(61, 269)
    ctx.lineTo(432, 284)
    ctx.lineTo(342, 347)
    ctx.lineTo(149, 331)
    ctx.closePath()
    ctx.stroke()
  })
  plane(g, art, 1.49, 1.12, 1.83, 1.92, 7.41)
  prop(g, 'cart', -7, 0.01, 5, 0.28, 0.72)
  light(g, 0xff9a39, 9, 5, 1.3, 2, 8.7)
}
function heatStation(a, g) {
  a.mirror = floorReflection(a.scene, 17, 11.5, 10, true)
  deck(g, 0, -4, 4, 3, 0, 5.6)
  deck(g, 0, -8, -4, 3, 3, 20)
  deck(g, 0, -12, -8, 5, 3, 5.6)
  deck(g, 0, -16, -12, 5, 5, 20)
  sign(g, 3.3, 0, 7.62, -16.1, '三层  ·  备用机组', '供 热 调 度  /  03')
  for (const side of [-1, 1]) {
    rail(g, 2.63 * side, -12, 5, -8, 3, 0xd89947)
    for (const center of [4.68, 8.06]) {
      const tank = group(g, side * center, 3, -10)
      cylinder(tank, enamel(0x315459), 1.64, 4.7, 0, 2.35, 0)
      for (const y of [0.2, 1.9, 3.8, 4.52]) ring(tank, metal, 1.65, 0.05, 0, y, 0)
      tube(tank, 0xd99440, 0.1, [
        [0, 6, 0],
        [0, 4, 1.82],
        [0, 0, 1.82],
      ])
    }
  }
  for (const s of [-1, 1]) {
    const x = 6 * s
    rail(g, 2.63 * s, -4, 3, 4, 0, 0xd89947)
    cylinder(g, enamel(s === 1 ? 0x713c21 : 0x305257), 3, 8.86, x, 4.43, 0)
    for (let k = 0; k < 8; k++) ring(g, metal, 3, 0.067, x, k * 1.2 + 0.25, 0)
    for (let i = 0; i < 3; i++) {
      const co = [0x9b3018, 0x254678, 0xbaada1][i]
      tube(g, co, 0.15, [
        [x + s * i * 0.48, 0.7, 3.3],
        [x + s * i * 0.48, 7, 3.3],
        [x + s * i * 0.48, 7, 6],
        [x + s * i * 0.48, 9, 6],
      ])
    }
    box(g, amber, 2.56, 0.34, 0.31, x, 1.2, 3)
    light(g, 0xf15d25, 28, 7, x, 2.4, 3.71)
    sign(g, 2.15, x, 4.46, 3.08, s === 1 ? '回流 B' : '泄压 A', '滨 江 供 热 站', 0, '#6a2516')
  }
  for (const { type, x, z } of a.solids) if (type === 'pump') pump(group(g, x, groundY(a, x, z), z))
}
function aerial(a, g) {
  for (const [i, x] of towerX.entries()) {
    const top = groundY(a, x, -12),
      bottom = groundY(a, x, 12)
    deck(g, x, -12, 12, top, bottom, 5)
    deck(g, x, -16, -12, top, top, 5)
    deck(g, x, 12, 16, bottom, bottom, 5)
    for (const s of [-1, 1]) {
      const col = 0xb64924
      rail(g, x + s * 2.4, -12, top, 12, bottom, col)
      for (let z of [-12, 0, 12]) {
        const h = groundY(a, x, z)
        rod(g, metal, 0.15, [x + s * 2.32, -21, z], [x + s * 2.32, h + 0.5, z])
        box(g, amber, 0.14, 0.18, 0.16, x + s * 2.32, h + 0.57, z)
      }
    }
    for (let z of [-15.86, 15.86])
      rod(g, metal, 0.06, [x - 2.5, groundY(a, x, z) + 1, z], [x + 2.5, groundY(a, x, z) + 1, z])
    sign(g, 1.92, x, top + 1.51, -15.65, i % 2 ? '↑  上行' : '上行  →', Math.round(top) + ' M   /   北岸')
  }
  a.dishes = []
  for (const [x, h, z] of [
    [-7.5, 7.5, -15],
    [-2.5, 15, 15],
  ]) {
    tower(group(g, x, h - 14, z), -Math.sign(z))
    const dish = group(a.scene, x, h + 2.68, z)
    const shade = enamel(0x8dabb7)
    ellipsoid(dish, shade, 1.25, 1.23, 0.27, 0, 0, 0)
    rod(dish, metal, 0.058, [0, 0, -0.81], [0, 0, 0.81])
    for (const s of [-1, 1]) box(dish, blue, 0.18, 0.18, 0.18, 0, 0, s * 0.81)
    a.dishes.push(dish)
  }
  const peak = group(g, 12, 16, 13)
  tower(peak, -1)
  box(g, glow(0xe73025, 4), 0.64, 0.45, 0.64, 12, 33, 13)
}

function express(a, g) {
  riverCrossing(a, g)
  const glass = frostedGlass()
  const shell = enamel(0x24514f),
    velvet = finish(0x803831, 'sack', 0.88)
  for (let i = 0; i < 4; i++) {
    const car = group(g, 0, 0, 10 - i * 12)
    box(car, finish(0x36383b, 'stone', 0.56), 3.84, 0.12, 12, 0, -0.06, 0)
    box(car, 0xb8b49c, 3.86, 0.16, 12, 0, 2.82, 0)
    for (const s of [-1, 1]) {
      loadCar(car, s, i)
      if (!i || i === 3) plane(car, glass, 1.68, 1.12, 1.763 * s, 1.61, 2.69, (-s * Math.PI) / 2)
      box(car, shell, 0.16, 1, 12, 1.86 * s, 0.5, 0)
      box(car, 0xb8b49c, 0.16, 0.57, 12, 1.86 * s, 2.53, 0)
      box(car, metal, 0.47, 0.09, 11.8, 1.57 * s, 2.19, 0)
      for (let j = -3; j <= 3; j++) {
        box(car, shell, 0.18, 1.39, 0.21, 1.86 * s, 1.62, j * 1.8)
        box(car, 0xc2af7e, 0.21, 0.064, 1.82, 1.86 * s, 1.03, j * 1.8)
        if (Math.abs(j) < 3 && (i === 0 || i === 3)) {
          box(car, velvet, 0.73, 0.82, 0.11, s * 1.42, 0.76, j * 1.64, 0.05)
          box(car, velvet, 0.73, 0.24, 1.19, s * 1.42, 0.42, j * 1.64, 0.1)
          rod(car, metal, 0.028, [s * 1.07, 0.1, j * 1.64], [s * 1.07, 1.22, j * 1.64])
        }
      }
    }
    for (let j of [-4, 0, 4]) box(car, i % 2 ? amber : reflect, 0.26, 0.05, 2.28, 0, 2.72, j)
    for (const x of [-1.36, 1.36]) box(car, shell, 0.86, 2.79, 0.29, x, 1.39, -6)
    box(car, shell, 2, 0.44, 0.27, 0, 2.55, -6)
    sign(
      car,
      1.53,
      0,
      2.51,
      -5.84,
      ['04 客车', '03 冷藏车', '02 设备车', '司机室'][i],
      '北 岸 0 1 7   /   前 进',
    )
    light(g, i % 2 ? 0xffaf72 : 0x97dfff, 12, 7, 0, 2.45, 10 - i * 12)
  }
  box(g, shell, 3.74, 2.75, 0.12, 0, 1.38, 16)
  box(g, metal, 2.8, 1.26, 1.2, 0, 0.63, -31.28)
  prop(g, 'transceiver', -0.54, 1.27, -31.08, 0, 1.22)
  for (let i = 0; i < 8; i++) box(g, i % 3 ? amber : blue, 0.055, 0.023, 0.145, i * 0.12, 1.27, -30.84)
  if (!a.cab && !a.roof) {
    // The crushed equipment bay blocks the passage. A fixed ladder leads up.
    box(g, iron, 3.66, 2.8, 0.23, 0, 1.4, -14.78)
    for (const s of [-1, 1]) {
      box(g, 0xd99a35, 0.072, 2.75, 0.078, 0.46 * s, 1.4, -14.12)
      box(g, amber, 0.13, 2.68, 0.12, 0.76 * s, 1.4, -14.54)
    }
    for (let i = 0; i < 9; i++) box(g, metal, 0.94, 0.048, 0.08, 0, 0.24 + i * 0.31, -14.12)
    sign(g, 1.39, 0, 2.31, -14.03, '上车顶 ↑', '应 急 通 道')
  }
  if (a.roof) {
    for (let j = 0; j < 4; j++) {
      const z = 10 - j * 12
      box(g, 0x436263, 3.77, 0.052, 11.94, 0, 2.904, z)
      for (let k = 0; k < 28; k++) box(g, metal, 3.63, 0.022, 0.058, 0, 2.941, z + 5.85 - k * 0.43)
      for (const side of [-1, 1]) {
        box(g, 0xeab549, 0.13, 0.026, 11.8, 1.64 * side, 2.947, z)
        for (let k = 0; k < 6; k++) box(g, amber, 0.07, 0.04, 0.21, side * 1.85, 2.95, z + 5 - k * 2)
      }
    }
    for (const { x, z } of a.solids) {
      box(g, iron, 0.89, 0.72, 1.62, x, 3.29, z, 0.055)
      for (let j = -3; j <= 3; j++) box(g, metal, 0.8, 0.029, 0.087, x, 3.661, z + j * 0.19)
      box(g, amber, 0.67, 0.066, 0.03, x, 3.41, z + 0.81)
    }
    for (const z of [-12.9, -29.85]) {
      box(g, iron, 1.38, 0.1, 1.38, 0, 2.99, z)
      box(g, metal, 1.19, 0.09, 1.19, 0, 3.06, z)
      for (const s of [-1, 1]) box(g, blue, 0.06, 0.04, 1.17, s * 0.57, 3.12, z)
      ring(g, amber, 0.21, 0.029, 0, 3.14, z)
    }
    sign(g, 1.72, 0, 3.75, -31.38, '司机室 ↓', '北 岸  0 1 7')
    a.socks = []
    for (const z of [-16, -21, -27, -30]) {
      rod(g, metal, 0.031, [-1.9, 2.94, z], [-1.9, 4.12, z])
      const wind = group(a.scene, -1.9, 4.11, z)
      for (let j = 0; j < 5; j++)
        box(wind, j % 2 ? 0xffeedb : 0xef3d24, 0.18, 0.22 - j * 0.022, 0.032, 0.17 * j + 0.09, 0, 0)
      a.socks.push(wind)
    }
  }
  const bridge = group(a.scene)
  for (let j = 0; j < 17; j++) {
    const section = group(bridge, 0, 0, 21 - j * 6)
    for (const s of [-1, 1]) {
      const x = s * 3.6
      box(section, iron, 0.22, 10, 0.26, x, 2.5, 0)
      rod(section, metal, 0.13, [x, -1, 0], [x, 7.5, -6])
      box(section, amber, 0.19, 0.3, 0.24, s * 3.4, 2.6, 0)
    }
    box(section, iron, 7.62, 0.25, 0.24, 0, 7.53, 0)
  }
  batch(bridge)
  a.bridge = bridge
}
export function buildNorth(area, level) {
  const { scene, run } = area
  area.ride = run.ride
  Object.assign(area, floorPlan(run))
  const g = group(scene),
    outsideArea = [1, 3, 4].includes(level)
  const sky = [0x716654, 0x77909e, 0x473935, 0x314866, 0x928580][level]
  scene.background = new T.Color(sky)
  scene.environmentIntensity = outsideArea ? 0.19 : 0.15
  scene.fog = new T.FogExp2(sky, outsideArea ? 0.039 : 0.027)
  scene.userData.night = true
  if (outsideArea) outside(area, g, level)
  else indoors(scene, g, level)
  scene.add(new T.HemisphereLight(outsideArea ? 0xc9dcff : 0xfbe7c9, 0x675043, outsideArea ? 0.66 : 0.71))
  const sun = (area.sun = new T.DirectionalLight(
    level === 4 ? 0xffc086 : level === 0 ? 0xffefdb : 0xc2dcff,
    outsideArea ? 1.91 : 1.28,
  ))
  sun.position.set(-8, 14, 4)
  sun.castShadow = outsideArea && !area.ride
  Object.assign(sun.shadow.camera, { left: -23, right: 23, bottom: -22, top: 22, near: 0.2, far: 63 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.normalBias = 0.028
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  scene.add(sun, sun.target)
  if (level === 0) hospital(area, g)
  if (level === 1) southStreet(area, g)
  if (level === 2) heatStation(area, g)
  if (level === 3) aerial(area, g)
  if (level === 4) {
    if (area.ride) express(area, g)
    else
      for (const { type, x, z, angle } of area.solids)
        if (type === 'platform') platform(group(g, x, 0, z), Math.sign(x), angle % 3)
  }
  if (!area.ride) {
    for (let j = 0; j < 4; j++) {
      const x = (j % 2 ? 1 : -1) * 2.3,
        z = 11 - j * (level === 1 ? 34 : 7.65)
      light(scene, j % 2 ? 0x96dcff : 0xffad6a, outsideArea ? 23 : 16, 9, x, groundY(area, x, z) + 2.9, z)
    }
    if (level !== 1 && level !== 3)
      sign(
        g,
        4.1,
        0,
        level === 0 ? 2.92 : 5.26,
        level === 4 ? -13.44 : -16.05,
        run.map.place,
        '北岸来信   /   ' + run.map.title,
      )
  }
  area.heaters = area.heaters.map(([x, z]) => {
    const y = groundY(area, x, z)
    const h = group(g, x, y, z)
    prop(h, 'stove', 0, 0, 0, x * 0.7, 1.05)
    const ember = box(h, glow(0xff6b24, 3.8), 0.32, 0.14, 0.32, 0, 0.78, 0, 0.04)
    const fireLight = light(scene, 0xff7b33, 6.5, 7.2, x, y + 1.15, z)
    return { x, y, z, light: fireLight, ember }
  })
  area.points = area.locations.map((item, i) => {
    const { x, z, solid } = item,
      h = groundY(area, x, z)
    if (solid) fitting(g, item, i, level, h)
    const hit = box(scene, iron, 0.86, i >= 6 ? 0.68 : 1.6, 0.86, x, h + (i >= 6 ? 0.36 : 1), z)
    hit.visible = false
    return {
      hit,
      center: hit.position,
      label:
        area.ride && i === 5 ? (area.cab ? '司机室电台' : area.roof ? '司机室天窗' : '检修梯') : item.name,
      verb: item.verb,
      key: 'F',
      index: i,
    }
  })
  area.dust = motes(scene, 0, 1.68, 0, 14, 3, 30, 0xffdda0, 146)
  area.beacon = light(scene, 0x62f2ff, 3.5, 3, 0, 0, 0)
  area.torch = new T.SpotLight(0xffefd1, 8.6, 10, 0.55, 0.75, 1.17)
  scene.add(area.torch, area.torch.target)
  area.flash = light(scene, 0xffb764, 0, 10, 0, 0, 0)
  batch(g)
  if (level === 4 && !area.ride) {
    const crate = assets.loaded.get('crate')?.scene.getObjectByProperty('isMesh', true)
    if (crate) area.crateDetail = platformCrates(g, crate.geometry)
  }
  scene.updateMatrixWorld()
}

export function weather(area, p, dt) {
  const {
    scene,
    time: t,
    run: { leg },
    ride,
  } = area
  if (!area.sky) return
  const dawn = area.cab ? 1 : ride ? T.MathUtils.smoothstep(15 - p.z, 3, 46) : leg === 4 ? 0.09 : 0
  area.sky(t, dawn)
  if (ride) {
    area.crossing(t, dawn, p.z)
    scene.fog.density = 0.038 - 0.024 * dawn
    area.bridge.position.z = (t * 18) % 6
    if (Math.floor(t * 3) !== Math.floor((t - dt) * 3)) area.sound.play('woodhit', 0.055, 0.49)
    scene.fog.color.setRGB(0.17 + 0.51 * dawn, 0.18 + 0.17 * dawn, 0.2)
    area.sun.intensity = 1.55 + 1.74 * dawn
    return
  }
  const front = area.run.world.zones[leg].snow / 100
  scene.fog.density = 0.024 + 0.031 * front
  area.sun.intensity = (leg === 4 ? 1.55 : 1.91) * (1.18 - front * 0.46)
  area.flurries.forEach((obj, i) => obj.position.set(p.x, p.y, p.z + 3 + i * 17))
  if (leg === 1) {
    const pulse = t % 7
    area.headlights.color.setScalar(pulse < 0.49 ? 6 : 0.33)
    if (pulse < 0.49) area.sun.intensity = 4.3
    if (pulse < dt) area.sound.relay(false)
  }
  if (leg === 3) {
    const storm = T.MathUtils.smoothstep(t % 23, 14, 16) * (1 - T.MathUtils.smoothstep(t % 23, 20, 22))
    area.whiteout = storm * (0.56 + 0.44 * front) * (area.flareNear ? 0.09 : 1)
    scene.fog.density += area.whiteout * 0.55
    scene.fog.color.setRGB(0.035 + 0.44 * storm, 0.068 + 0.53 * storm, 0.12 + 0.59 * storm)
  }
  const s = area.sun
  if (Math.abs(p.z - s.target.position.z) > 8 || Math.abs(p.y - s.target.position.y) > 6) {
    s.target.position.copy(p)
    s.position.copy(p).add(new T.Vector3(-12, 24, 6))
    s.shadow.needsUpdate = true
  }
}
