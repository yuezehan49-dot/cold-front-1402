import * as T from 'three'
import { group, box, plane, rod, cylinder, ring, batch, TAU, glow } from './World.js'
import { finish } from './SurfaceLab.js'
import { texture, text, rect } from './DecalTextureFactory.js'
import { enamel, stud, tube } from './Fabrication.js'

export function bulkhead(armor) {
  const frame = group(armor),
    bolts = []
  const gun = enamel(0x43494a, 0.55, 1.25),
    plate = enamel(0x637175, 0.52, 1.47),
    dark = enamel(0x212426, 0.35, 0.75),
    red = enamel(0x9b361e, 0.35, 1.46),
    steel = finish(0xb3b9b9, 'brushed', 0.31, 0.83, 0.76),
    brass = finish(0xbd9051, 'brushed', 0.46, 0.58)
  const bolt = (x, y, z, r) => stud(frame, dark, steel, x, y, z, r)
  const stripe = texture('safety-band', 512, 76, (c, w, h, r) => {
    rect(c, 0, 0, w, h, '#211e1b')
    c.transform(1, 0, -0.64, 1, 0, 0)
    for (let i = 0; i < 10; i++) rect(c, i * 64, 0, 32, h, '#da9f3d')
    for (let i = 0; i < 2600; i++) rect(c, r() * 590, r() * h, 1 + r() * 5, r() * 3, '#4c4743b3')
  })
  const stencil = texture('stamp-1402', 768, 224, (c, w, h, r) => {
    text(c, '1402', 188, 122, 164, '#d4c9ac', 900, 'center', 340, 'Arial')
    rect(c, 384, 38, 4, 152, '#d4c9ac')
    text(c, '防 爆 钢 门', 573, 85, 51, '#d4c9ac', 800, 'center', 298)
    text(c, 'TYPE  B   /   04-17', 573, 151, 31, '#d4c9ac', 700, 'center', 310, 'monospace')
    for (let i = 0; i < 1020; i++) c.clearRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 2)
  })
  const label = new T.MeshStandardMaterial({ map: stencil, alphaTest: 0.5, roughness: 0.83 })
  for (const s of [-1, 1]) {
    box(frame, gun, 1.42, 2.344, 0.09, 0, 1.18, 0.158 + s * 0.048, 0.013)
    box(frame, plate, 0.124, 2.394, 0.143, s * 0.654, 1.204, 0.258, 0.011)
    box(frame, dark, 0.032, 2.39, 0.045, s * 0.74, 1.2, 0.24, 0.006)
    for (let i = 0; i < 12; i++) bolt(s * 0.65, 0.112 + i * 0.194, 0.329, 0.019)
    for (const y of [0.31, 1.15, 1.992]) {
      const hinge = group(frame, s * 0.71, y, 0.337)
      cylinder(hinge, steel, 0.038, 0.264, 0, 0, 0)
      for (const side of [-1, 1]) cylinder(hinge, gun, 0.053, 0.08, 0, side * 0.076, 0)
      cylinder(hinge, brass, 0.046, 0.009, 0, 0, 0)
      box(hinge, gun, 0.136, 0.163, 0.045, -s * 0.061, 0, -0.031, 0.009)
    }
  }
  for (const y of [0.302, 1.16, 2.018]) {
    const h = y === 1.16 ? 0.936 : 0.47
    box(frame, dark, 1.182, h, 0.032, 0, y, 0.264, 0.011)
    box(frame, plate, 1.129, h - 0.054, 0.044, 0, y, 0.286, 0.019)
    box(frame, gun, 1.014, h - 0.149, 0.018, 0, y, 0.309, 0.009)
    for (const x of [-0.534, 0.534]) for (const s of [-1, 1]) bolt(x, y + s * (h / 2 - 0.076), 0.309)
  }
  plane(frame, label, 0.68, 0.2, 0, 2.017, 0.32)
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      const arm = group(frame, s * 0.322, 1.16 + k * 0.248, 0.335)
      arm.rotation.z = k * s * 0.568
      box(arm, plate, 0.51, 0.084, 0.056, 0, 0, 0, 0.012)
      box(arm, gun, 0.413, 0.029, 0.026, 0, 0, 0.025, 0.006)
      stud(arm, dark, steel, s * 0.22, 0, 0.029)
    }
    if (s > 0)
      for (let i = 0; i < 3; i++) box(frame, plate, 0.873, 0.027, 0.031, 0, 0.195 + i * 0.083, 0.325, 0.008)
    tube(frame, dark, 0.011, [
      [s * 0.478, 0.62, 0.372],
      [s * 0.525, 0.853, 0.37],
      [s * 0.552, 1.37, 0.334],
      [s * 0.421, 1.7, 0.37],
    ])
  }
  // Hydraulic cylinders and receivers stay fixed. The chromed rods move independently.
  for (const y of [0.604, 1.72]) {
    box(frame, dark, 1.428, 0.208, 0.086, 0, y, 0.339, 0.012)
    for (const s of [-1, 1]) {
      for (const x of [0.738, 0.306]) {
        box(frame, gun, 0.144, 0.258, 0.168, s * x, y, 0.427, 0.018)
        box(frame, plate, 0.118, 0.143, 0.05, s * x, y, 0.5, 0.014)
        for (const k of [-1, 1]) bolt(s * x, y + 0.095 * k, 0.511, 0.017)
      }
      plane(frame, stripe, 0.24, 0.037, s * 0.518, y + 0.079, 0.384)
      const shaft = (g, m, r, a, b) => rod(g, m, r, [s * a, 0, 0], [s * b, 0, 0], r, 28)
      const joint = group(frame, 0, y, 0.445)
      shaft(joint, gun, 0.079, 0.014, 0.28)
      for (const x of [0.074, 0.192, 0.372, 0.66]) shaft(joint, brass, 0.069, x, x + 0.021)
      const pivot = group(armor, 0, y, 0.445)
      shaft(pivot, steel, 0.05, 0.134, 0.631)
      for (const d of [0.503, 0.522, 0.598]) shaft(pivot, d === 0.598 ? brass : dark, 0.051, d, d + 0.009)
      batch(pivot)
      bolts.push([pivot, s])
    }
    box(frame, plate, 0.128, 0.194, 0.204, 0, y, 0.441, 0.021)
    bolt(0, y, 0.544, 0.034)
  }
  const wheel = group(armor, 0, 1.16, 0.48)
  const disc = (m, r, z, d) => rod(frame, m, r, [0, 1.16, z], [0, 1.16, z + d], r, 56)
  disc(dark, 0.264, 0.318, 0.052)
  disc(plate, 0.23, 0.366, 0.025)
  disc(gun, 0.173, 0.391, 0.016)
  disc(steel, 0.079, 0.401, 0.096)
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    bolt(0.201 * Math.sin(a), 1.16 + 0.201 * Math.cos(a), 0.392, 0.013)
    if (i % 3 === 0)
      rod(wheel, red, 0.019, [0, 0, 0], [0.247 * Math.sin(a), 0.247 * Math.cos(a), 0.034], 0.032)
  }
  ring(wheel, red, 0.244, 0.023, 0, 0, 0.034).rotation.x = 0
  rod(wheel, red, 0.071, [0, 0, -0.01], [0, 0, 0.055], 0.079, 32)
  stud(wheel, dark, steel, 0, 0, 0.055, 0.034)
  rod(wheel, dark, 0.023, [0.244, 0, 0.034], [0.244, 0, 0.122])
  box(frame, dark, 0.17, 0.218, 0.064, -0.408, 1.16, 0.356, 0.017)
  const lock = texture('secured', 384, 144, (c, w, h) => {
    rect(c, 0, 0, w, h, '#062424')
    text(c, '已锁定', 192, 76, 84, '#77efcf')
  })
  plane(frame, new T.MeshBasicMaterial({ map: lock }), 0.142, 0.055, -0.408, 1.184, 0.39)
  for (let i = 0; i < 5; i++)
    box(frame, glow(0x7df2d9, 1.5), 0.017, 0.007, 0.006, -0.46 + i * 0.026, 1.115, 0.39)
  batch(frame)
  batch(wheel)
  return { bolts, wheel }
}
