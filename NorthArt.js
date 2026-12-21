import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  group,
  mesh,
  box,
  plane,
  obstacle,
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
  const tex = texture('powder', 1024, 1024, (c, w, h, r) => {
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
  for (let s of [-1, 1])
    for (let i = 0; i < 64; i++) {
      const z = i * 0.51 - 16
      const x = s * (1.11 + 0.37 * Math.sin(0.15 * z))
      const track = box(g, 0x929ea8, 0.125, 0.006, 0.27, x + Math.sin(12 * i) * 0.14, 0.002, z, 0.002)
      track.rotation.y = 0.17 * Math.sin(i * 0.7)
      track.visible = i % 2 === (s === 1 ? 0 : 1)
    }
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
function skyline(scene, g, level) {
  for (let s of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      const b = group(scene, (level === 3 ? 24 : 16) * s, level === 3 ? -12 : -0.4, i * 13)
      assets.place(i % 2 ? 'hospital' : 'apartment', b, [12, 25, 12], () =>
        box(b, 0x455865, 11, 18, 11, 0, 9, 0),
      )
      for (let j = 0; j < 9; j++) box(g, 0x27363e, 0.48, 2.4, 0.48, s * 10, 1.19, i * 13 + j * 1.5)
    }
    const block = group(scene, 9 * s, level === 3 ? -19 : 0, -30)
    assets.place('tower', block, [14, 37, 15], () => {})
    for (const z of [-15, -5, 5, 15]) {
      const post = group(g, s * 9, 0, z)
      cylinder(post, metal, 0.081, 6.1, 0, 3.05, 0)
      box(post, metal, 2.51, 0.1, 0.12, -1 * s, 6.05, 0)
      box(post, amber, 1.05, 0.088, 0.36, -2 * s, 5.96, 0)
    }
    for (let i = 0; i < 3; i++) box(g, metal, 0.082, 0.09, 34, s * 9.93, 0.37 + 0.38 * i, 0)
    for (let i = 0; i < 13; i++) box(g, metal, 0.09, 1.2, 0.09, s * 9.93, 0.6, i * 2.8 - 16.8)
    for (const z of [-16, 16])
      for (let j = 0; j < 8; j++) box(g, 0x62717c, 1.25, 0.78, 0.5, s * (0.52 + j * 1.27), 0.38, z)
  }
  if (level === 4) train(g)
  if (level === 1) {
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const base = group(g, s * 9.57, 0, -12 + i * 6.2, Math.PI * 0.5)
        prop(base, 'barrier', 0, 0, 0, 0, 1.03)
        if (i % 2) prop(base, 'refuse', 0, 0.028, -s * 0.46, 0.43, 1.32)
      }
  }
}
function indoors(scene, g, level) {
  const hospital = !level
  const floor = surface('tiles').clone()
  floor.wrapS = floor.wrapT = T.RepeatWrapping
  floor.repeat.set(6, 10)
  plane(g, finish(floor, 'stone', 0.44, 0.1, 0.6, 8, 11), 22, 36, 0, 0, 0, 0, -Math.PI / 2)
  const paint = enamel(hospital ? 0x406061 : 0x433e38)
  const plaster = finish(surface('wall'), 'stone', 0.89, 0, 0.89, 8, 2)
  const height = hospital ? 3.7 : 6.3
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
function waypoint(g, item, index, level) {
  const { x, z, name } = item
  const node = group(g, x, 0, z, x > 0 ? -Math.PI / 2 : x < 0 ? Math.PI / 2 : 0)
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
    sign(node, 0.97, 0, 0.981, 0, name, 'F  /  补给 +6', 0, '#855222')
  } else {
    box(node, coat, 1.43, 1.028, 0.798, 0, 0.527, 0, 0.028)
    box(node, metal, 1.488, 0.067, 0.897, 0, 1.059, 0, 0.013)
    for (let i = 0; i < 3; i++) {
      box(node, coat, 1.33, 0.285, 0.048, 0, 0.212 + 0.312 * i, 0.418, 0.01)
      box(node, metal, 0.32, 0.044, 0.056, 0, 0.264 + 0.312 * i, 0.471, 0.009)
    }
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
    box(node, iron, 0.037, 1.09, 0.037, -0.68, 1.62, -0.328)
    sign(
      node,
      1.54,
      0,
      1.973,
      index === 0 && level === 4 ? 0.278 : -0.307,
      name,
      String(index + 1).padStart(2, '0') + '    /    ' + item.verb,
    )
  }
  contact(node, 3.1, 2.3, 0, 0.014, 0, 0.8)
}
export function buildNorth(area, level) {
  const { scene, run, blocks } = area
  const g = group(scene),
    rnd = random(78 + level)
  const outside = [1, 3, 4].includes(level)
  const sky = [0x637481, 0x708ea2, 0x3d3430, 0x324667, 0xb19883][level]
  scene.background = new T.Color(sky)
  scene.environmentIntensity = outside ? 0.18 : 0.13
  scene.fog = new T.FogExp2(sky, outside ? 0.043 : 0.029)
  scene.userData.night = true
  if (outside) {
    snowField(g, level === 3)
    skyline(scene, g, level)
    area.particles.snow()
    scene.children.find((o) => o.isPoints).position.z = 16
    area.particles.snow()
  } else indoors(scene, g, level)
  scene.add(new T.HemisphereLight(outside ? 0xc9dcff : 0xc0dffe, 0x675043, outside ? 1.27 : 0.73))
  const sun = new T.DirectionalLight(
    outside ? (level === 4 ? 0xffc086 : 0xb4d7ff) : 0xe4efff,
    outside ? 2.39 : 1.51,
  )
  sun.position.set(-8, 14, 4)
  sun.castShadow = outside
  Object.assign(sun.shadow.camera, { left: -18, right: 18, bottom: -19, top: 19, near: 0.2, far: 48 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.normalBias = 0.028
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  scene.add(sun)
  for (const s of [-1, 1]) {
    for (const [k, z] of [-9, 0, 9].entries()) {
      const x = s * (level === 2 ? 3.9 : 4.24)
      const zone = group(g, x, 0, z)
      if (level === 0) {
        zone.rotation.y = (s * k - 1) * 0.018
        ward(zone)
      }
      if (level === 1) {
        const patrol = (s === 1) !== (k === 1)
        const car = group(zone, 0, 0, 0, Math.PI * 0.5 * s + (rnd() - 0.5) * 0.31)
        const bar = parkedCar(car, patrol, finish(0xb9cedc, 'stone', 0.97, 0, 0.94), metal, windshield())
        if (bar && patrol) {
          for (const side of [-1, 1])
            box(
              bar,
              glow(side === 1 ? 0xe53221 : 0x3271ef, 2),
              0.213,
              0.065,
              0.329,
              0,
              0.019,
              0.338 * side,
              0.018,
            )
        }
      }
      if (level === 2) pump(zone)
      if (level === 3) {
        if ((s === 1 && k === 0) || (s === -1 && k === 2)) tower(zone, s)
        else {
          box(zone, enamel(0x596068), 2.51, 1.71, 4.38, 0, 0.855, 0, 0.05)
          for (let j = 0; j < 24; j++) box(zone, iron, 2.54, 0.044, 4.399, 0, 0.17 + j * 0.058, 0)
          box(zone, 0xcbd8dd, 2.57, 0.095, 4.45, 0, 1.746, 0, 0.045)
        }
      }
      if (level === 4) {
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
      obstacle(blocks, x, z, 2.94, 4.83, 0.29)
      contact(zone, 5.63, 7.75, 0, 0.019, 0, 0.84)
    }
  }
  for (let i = 0; i < 26; i++) paper(g, (rnd() - 0.5) * 17, 0.018, rnd() * 30 - 15, rnd() * 6)
  for (let j = 0; j < 4; j++)
    light(
      scene,
      j % 2 === 0 ? 0xffa05e : 0x93deff,
      outside ? 37 : 24,
      9,
      (j % 2 ? 1 : -1) * 2.3,
      2.99,
      11 - j * 7.65,
    )
  const y = level === 0 ? 2.938 : 4.47
  for (const x of [-3.17, 3.17]) box(g, iron, 0.116, y + 0.83, 0.13, x, (y + 0.83) / 2, -12.8)
  sign(
    g,
    6.42,
    0,
    y,
    -12.8,
    run.map.place,
    'NORTH LINE    /    DAY ' + run.map.day + '    /    ' + run.map.title,
  )
  // Street lamps & environmental props for outdoor/station districts
  if (outside) {
    for (const s of [-1, 1]) {
      for (const lz of [-11, 2, 12.5]) {
        const lp = prop(g, 'lampPost', s * 8.4, 0, lz, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1.05)
        if (lp && lz === 2) light(g, level === 4 ? 0xffb86c : 0x9fd8ff, 9.5, 9.5, s * 7.85, 3.65, lz)
      }
    }
  } else {
    prop(g, 'handtruck', -6.8, 0, 11.2, 0.42, 0.92)
    prop(g, 'cart', 6.9, 0, -11.4, -0.35, 0.68)
  }
  // Security cameras mounted on the district gate frame
  for (const sx of [-3.05, 3.05]) {
    prop(g, 'cam', sx, y - 0.35, -12.45, sx > 0 ? -0.45 : 0.45, 1.15, false)
  }
  // Warmth heat-source fire barrels (barrel_stove.glb) with glowing embers
  area.heaters = []
  const stoveCoords = [
    [-2.4, 6.2],
    [2.4, -6.5],
  ]
  for (const [hx, hz] of stoveCoords) {
    const hGroup = group(g, hx, 0, hz)
    prop(hGroup, 'stove', 0, 0, 0, hx * 0.7, 1.05)
    const ember = box(hGroup, glow(0xff6b24, 3.8), 0.32, 0.14, 0.32, 0, 0.78, 0, 0.04)
    const fireLight = light(scene, 0xff7b33, 6.5, 7.2, hx, 1.15, hz)
    obstacle(blocks, hx, hz, 0.72, 0.72, 0.25)
    area.heaters.push({ x: hx, z: hz, light: fireLight, ember })
  }
  const arch = run.map.archive
  const points = [
    ...run.map.steps,
    { x: run.map.cache[0], z: run.map.cache[1], name: '遗失的信' },
    { x: arch.pos[0], z: arch.pos[1], name: arch.name },
  ]
  area.points = points.map((item, i) => {
    // Valve hits and remote locks use their real pump and tower geometry.
    // Radio briefings no longer need a row of dummy cabinets.
    const remote = (level === 2 && [1, 2].includes(i)) || (level === 3 && [1, 2].includes(i))
    if (!remote) waypoint(g, item, i, level)
    if (!remote) obstacle(blocks, item.x, item.z, item.x ? 0.84 : 1.46, item.x ? 1.46 : 0.84, 0.31)
    const hit = box(
      scene,
      iron,
      item.x ? 0.844 : 1.48,
      i >= 6 ? 1.19 : 2.22,
      item.x ? 1.48 : 0.844,
      item.x,
      i >= 6 ? 0.6 : 1.11,
      item.z,
    )
    hit.visible = false
    return {
      hit,
      center: hit.position,
      label: item.name,
      verb: i === 6 ? '取信和补给' : i === 7 ? '收取残卷档案' : item.verb,
      key: 'F',
      index: i,
    }
  })
  area.dust = motes(scene, 0, 1.68, 0, 14, 3, 30, 0xffdda0, 146)
  area.beacon = light(scene, 0x62f2ff, 6, 4, 0, 0, 0)
  area.torch = new T.SpotLight(0xffefd1, 8.6, 10, 0.55, 0.75, 1.17)
  scene.add(area.torch, area.torch.target)
  area.flash = light(scene, 0xffb764, 0, 10, 0, 0, 0)
  batch(g)
  if (level === 4) {
    const crate = assets.loaded.get('crate')?.scene.getObjectByProperty('isMesh', true)
    if (crate) area.crateDetail = platformCrates(g, crate.geometry)
  }
  scene.updateMatrixWorld()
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
