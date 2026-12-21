import * as T from 'three'
import {
  group,
  box,
  plane,
  rod,
  cylinder,
  ring,
  ellipsoid,
  mesh,
  glow,
  light,
  contact,
  pbr,
  random,
  TAU,
} from './World.js'
import { timber, finish } from './SurfaceLab.js'
import { tube, grid } from './Fabrication.js'
import { rect, text, texture } from './DecalTextureFactory.js'
import { prop } from './SetDressing.js'

const black = pbr(0x19232b, 0.44, 0.41),
  brass = pbr(0xb88143, 0.34, 0.73),
  silver = pbr(0xc8c3b7, 0.27, 0.77)
const ceramic = pbr(0xe7d4ad, 0.23)
const amber = glow(0xffae51, 5.1),
  cyan = glow(0x58ddea, 3.4)

function wallMap(g) {
  const board = group(g, -2.937, 1.784, 0.267, Math.PI / 2)
  const plan = texture('route-plan', 1024, 672, (c, w, h, r) => {
    rect(c, 0, 0, w, h, '#d4c9ac')
    for (let i = 0; i < 18; i++)
      for (let j = 0; j < 12; j++) {
        const x = i * 66,
          y = j * 59
        rect(c, x, y, 58, 52, '#9aa28d')
        rect(c, x + 6, y + 3, 12 + r() * 28, 14, '#777769')
        rect(c, x + 9, y + 19, 20 + r() * 21, 22, '#898473')
      }
    c.beginPath()
    c.moveTo(0, 620)
    c.bezierCurveTo(300, 390, 680, 564, 1024, 0)
    c.lineWidth = 83
    c.strokeStyle = '#61888c'
    c.stroke()
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = '#c6b689'
      c.lineWidth = 10
      c.beginPath()
      c.moveTo(100 + i * 310, 0)
      c.lineTo(239 + i * 310, 672)
      c.stroke()
    }
    rect(c, 0, 0, 396, 86, '#24383f')
    text(c, '滨江新区  /  疏散路线', 198, 42, 35, '#ffebc9')
    c.strokeStyle = '#ab2b17'
    c.lineWidth = 8
    c.setLineDash([16, 6])
    c.beginPath()
    c.moveTo(234, 243)
    c.lineTo(514, 201)
    c.lineTo(574, 479)
    c.lineTo(874, 456)
    c.stroke()
    c.setLineDash([])
    for (const [x, y, label] of [
      [234, 243, '1402'],
      [874, 456, '安置点'],
    ]) {
      c.beginPath()
      c.arc(x, y, 29, 0, TAU)
      c.stroke()
      text(c, label, x, y - 60, 35, '#761410')
    }
    for (let i = 0; i < 8000; i++) rect(c, r() * w, r() * h, 3, 2, '#60271825')
  })
  box(board, timber(), 1.776, 1.226, 0.061, 0, 0, 0, 0.016)
  plane(board, finish(plan, 'kraft', 0.9), 1.69, 1.13, 0, 0, 0.032)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) ellipsoid(board, brass, 0.016, 0.016, 0.017, s * 0.822, t * 0.54, 0.037)
  box(board, black, 1.61, 0.051, 0.113, 0, 0.612, 0.084)
  box(board, cyan, 1.53, 0.008, 0.035, 0, 0.584, 0.11)
  light(board, 0x65ccff, 1.05, 1.72, 0, 0.453, 0.335)
}

function backup(g) {
  // A shallow battery-backed radio in a bent steel enclosure.
  box(g, black, 0.277, 0.176, 0.128, 0, 0.09, 0, 0.017)
  box(g, 0x3c4b4b, 0.265, 0.162, 0.015, 0, 0.09, 0.061, 0.009)
  const dial = texture('broadcast', 384, 128, (c, w, h) => {
    rect(c, 0, 0, w, h, '#112828')
    text(c, 'FM  87.6', 170, 68, 74, '#8df4cd', 600, 'center', 275, 'monospace')
    for (let i = 0; i < 4; i++) rect(c, 314 + 12 * i, 93 - 15 * i, 8, 12 + 15 * i, '#ace999')
  })
  plane(g, new T.MeshBasicMaterial({ map: dial }), 0.104, 0.037, 0.066, 0.136, 0.071)
  for (let i = 0; i < 12; i++) box(g, black, 0.116, 0.006, 0.005, -0.061, 0.03 + i * 0.011, 0.069)
  for (let i = 0; i < 2; i++) {
    const x = 0.036 + i * 0.055
    rod(g, black, 0.024, [x, 0.068, 0.07], [x, 0.068, 0.086])
    rod(g, silver, 0.018, [x, 0.068, 0.086], [x, 0.068, 0.089])
    box(g, black, 0.003, 0.015, 0.002, x, 0.077, 0.09)
  }
  rod(g, silver, 0.003, [-0.088, 0.172, -0.021], [-0.173, 0.395, -0.021])
  rod(g, silver, 0.0016, [-0.173, 0.395, -0.021], [-0.258, 0.619, -0.021])
  contact(g, 0.42, 0.25, 0, 0.002, 0)
}

function cabinets(g) {
  const shelf = group(g, 2.805, 0, -1.51, -Math.PI / 2)
  const wood = timber()
  for (const x of [-0.572, 0.572]) {
    box(shelf, black, 0.041, 2.97, 0.055, x, 1.52, -0.113)
    for (let j = 0; j < 5; j++) {
      const y = 0.36 + j * 0.504
      box(shelf, brass, 0.039, 0.045, 0.344, x, y - 0.047, 0.014)
      rod(shelf, black, 0.011, [x, y - 0.224, -0.108], [x, y - 0.068, 0.16])
    }
  }
  for (let j = 0; j < 5; j++) box(shelf, wood, 1.239, 0.051, 0.38, 0, 0.36 + j * 0.504, 0, 0.008)
  prop(shelf, 'provisions', 0.21, 1.899, 0, -0.04, 1.28)
  prop(shelf, 'provisions', -0.23, 1.395, 0, 0.01, 1.24)
  prop(shelf, 'flask', -0.369, 1.899, 0.014, 0.18, 1.06)
  prop(shelf, 'medkit', -0.29, 0.388, 0, 0.017, 1)
  prop(shelf, 'provisions', 0.26, 0.388, 0.015, 0.054, 0.86)
  const spines = [0x622d18, 0xa67d39, 0x374846, 0x5a5343, 0x1e3a47]
  const r = random(50)
  for (let j = 0; j < 12; j++) {
    const b = group(shelf, -0.498 + j * 0.067, 0.892, 0.042),
      h = 0.235 + r() * 0.13
    box(b, spines[j % 5], 0.063, h, 0.21, 0, h / 2, 0, 0.005)
    for (const y of [0.032, h - 0.032]) box(b, brass, 0.055, 0.004, 0.003, 0, y, 0.106)
  }
  for (let i = 0; i < 3; i++) {
    const pot = group(shelf, 0.114 + i * 0.16, 1.395, 0.035)
    cylinder(pot, ceramic, 0.064, 0.131, 0, 0.066, 0, 0.052)
    cylinder(pot, timber(), 0.071, 0.023, 0, 0.14, 0)
    ring(pot, brass, 0.064, 0.004, 0, 0.123, 0)
  }
  box(shelf, amber, 1.119, 0.012, 0.014, 0, 2.344, 0.139)
  box(shelf, amber, 1.119, 0.012, 0.014, 0, 1.338, 0.139)
}

function festoon(g) {
  const rand = random(187),
    cord = 0x291e19
  for (const [x0, x1, sag] of [
    [-2.88, -1.12, 0.293],
    [-1.12, 1.12, 0.206],
    [1.12, 2.88, 0.339],
  ]) {
    const at = (t) => [
      x0 + (x1 - x0) * t,
      2.424 - 4 * sag * t * (1 - t),
      -2.23 + 0.092 * Math.sin(t * Math.PI),
    ]
    tube(
      g,
      cord,
      0.005,
      Array.from({ length: 9 }, (_, i) => at(i / 8)),
      30,
    )
    for (let i = 0; i < 7; i++) {
      const socket = group(g, ...at((i + 0.5) / 7))
      socket.rotation.z = (rand() - 0.5) * 0.41
      const len = 0.04 + rand() * 0.08
      cylinder(socket, cord, 0.003, len, 0, -len / 2, 0, 0.003, 6)
      cylinder(socket, brass, 0.019, 0.033, 0, -len, 0, 0.019, 10)
      ellipsoid(
        socket,
        rand() > 0.15 ? amber : glow(0xffcf83, 1.38),
        0.023,
        0.034,
        0.023,
        0,
        -len - 0.041,
        0,
        10,
      )
    }
  }
}
export function apartment(g, blocks) {
  wallMap(g)
  cabinets(g)
  blocks.push([2.357, 3, -2.385, -0.678])
  festoon(g)
  // Copper heater against the sill, in the shadow below the desk.
  const rad = group(g, 0.436, 0.099, -2.171)
  for (let i = 0; i < 16; i++) {
    const x = (i - 7.5) * 0.068
    box(rad, 0x8e8980, 0.046, 0.518, 0.143, x, 0.272, 0, 0.019)
    for (const y of [0.065, 0.47]) rod(rad, brass, 0.024, [x - 0.035, y, 0], [x + 0.035, y, 0])
  }
  tube(rad, brass, 0.019, [
    [0.527, 0.47, 0],
    [0.687, 0.47, 0],
    [0.697, 0.065, 0],
    [0.715, -0.091, 0],
  ])
}

export function deskProps(g) {
  prop(g, 'provisions', -0.41, 0.006, -0.245, -0.045, 0.88)
  for (const x of [-0.78, 0.78]) {
    const boxG = group(g, x, 0, 0.069)
    for (const y of [0.101, 0.244]) {
      const r = ring(boxG, silver, 0.053, 0.003, 0, y, 0)
      r.rotation.x = 0
      ellipsoid(boxG, black, 0.028, 0.028, 0.011, 0, y, 0)
    }
  }
  for (let i = 0; i < 3; i++)
    tube(g, black, 0.006, [
      [0.341 + i * 0.066, 0.07, -0.18],
      [0.438 + i * 0.046, 0.014, -0.324],
      [0.49 + i * 0.041, -0.047, -0.43],
      [0.513 + i * 0.041, -0.68, -0.465],
    ])
  box(g, cyan, 0.85, 0.012, 0.015, 0, 0.026, -0.36)
}

export function dinnerProps(g) {
  prop(g, 'flask', -0.99, 0.006, -0.321, 0.27, 1.3)
  prop(g, 'fruit', -0.418, 0.005, -0.222, -0.186, 1.3)
  prop(g, 'fruit', -0.519, 0.005, -0.324, 1.53, 1.18)
  backup(group(g, 0.349, 0.002, -0.405, -0.304))
  // Woven runner with folded hems and a short overhang at the front edge.
  const runner = texture('runner', 512, 768, (c, w, h, r) => {
    rect(c, 0, 0, w, h, '#213938')
    for (let i = 0; i < w; i += 4) rect(c, i, 0, 1, h, '#afc9ad35')
    for (let j = 0; j < h; j += 4) rect(c, 0, j, w, 1, '#18100d56')
    for (let i of [8, 22, 48, 460, 486, 500]) rect(c, i, 0, 4, h, '#bc9560')
    for (let i = 0; i < 24; i++)
      for (const x of [36, 476]) {
        c.save()
        c.translate(x, i * 32)
        c.rotate(Math.PI / 4)
        rect(c, -6, -6, 12, 12, '#b47440')
        c.restore()
      }
    for (let j = 0; j < 13000; j++) rect(c, r() * w, r() * h, 2, 3, '#ecd8c11d')
  })
  const shape = grid(44, 78, (u, v) => {
    const d = v * 1.174 - 0.147
    const hang = Math.max(0, -d)
    return [
      (u - 0.5) * 0.617 - 0.033,
      0.0018 - hang + 0.003 * Math.sin(u * 29 + v * 6) * Math.max(0, 1 - 7 * v),
      0.524 - Math.max(d, 0) + Math.min(0.012, hang) * (0.726 + 0.34 * Math.sin(29 * u)),
    ]
  })
  mesh(g, shape, finish(runner, 'sack', 0.93, 0, 0.75, 2, 4))
  // Enamel cup and a folded handle on the quieter side of the cooker.
  const mug = group(g, 0.342, 0.004, 0.343, -0.24)
  const bowl = new T.LatheGeometry(
    [
      [0.001, 0],
      [0.045, 0],
      [0.052, 0.008],
      [0.054, 0.106],
      [0.05, 0.107],
      [0.047, 0.009],
      [0.001, 0.006],
    ].map((v) => new T.Vector2(...v)),
    36,
  )
  mesh(mug, bowl, ceramic)
  ring(mug, black, 0.052, 0.0035, 0, 0.106, 0)
  ring(mug, black, 0.031, 0.007, 0.058, 0.059, 0).rotation.x = 0
  cylinder(mug, 0x471d09, 0.048, 0.001, 0, 0.084, 0)
  contact(mug, 0.191, 0.182, 0, 0.002, 0)
}

// Warm carved door in its normal state, with the chain attached only until
// the player bolts on the armoured door. The intercom stays on the wall.
export function entryHardware(plain, door) {
  const face = group(plain, 0, 0, 0.231)
  for (const y of [0.58, 1.73]) {
    for (const s of [-1, 1]) {
      box(face, brass, 0.995, 0.006, 0.006, 0, y + s * 0.388, 0)
      box(face, brass, 0.006, 0.773, 0.006, 0.495 * s, y, 0)
    }
  }
  for (const y of [0.29, 1.129, 2.02]) {
    cylinder(plain, brass, 0.021, 0.139, 0.675, y, 0.186)
    cylinder(plain, black, 0.023, 0.012, 0.675, y, 0.186)
  }
  rod(face, brass, 0.026, [-0.494, 1.042, 0.003], [-0.494, 1.042, 0.036], 0.026, 20)
  box(face, black, 0.005, 0.023, 0.004, -0.494, 1.042, 0.036)
  ring(face, brass, 0.034, 0.007, 0, 1.53, 0.005).rotation.x = 0
  const plate = texture('flat1402', 512, 144, (c, w, h) => {
    rect(c, 0, 0, w, h, '#162b32')
    c.strokeStyle = '#d6b581'
    c.lineWidth = 4
    c.strokeRect(10, 10, w - 20, h - 20)
    text(c, '1 4 0 2', 256, 77, 105, '#f3cd89', 700, 'center', 410, 'Georgia')
  })
  plane(face, plate, 0.346, 0.097, 0, 1.919, 0.004)
  box(face, brass, 0.236, 0.049, 0.012, -0.43, 1.363, 0.007, 0.005)
  box(face, black, 0.196, 0.015, 0.009, -0.43, 1.363, 0.014, 0.004)
  box(plain, brass, 0.066, 0.127, 0.136, -0.706, 1.412, 0.178, 0.011)
  for (let i = 0; i <= 14; i++) {
    const f = i / 14
    const chain = ring(
      face,
      brass,
      0.013,
      0.0037,
      -0.704 + 0.21 * f,
      1.412 - 0.049 * f - 0.131 * 4 * f * (1 - f),
      0.023,
    )
    chain.rotation.x = i % 2 === 0 ? 0.28 : 1.24
  }
  const panel = group(door, 1.133, 1.462, 0.048)
  box(panel, black, 0.333, 0.47, 0.088, 0, 0, 0, 0.019)
  box(panel, 0x716c5f, 0.306, 0.445, 0.034, 0, 0, 0.043, 0.008)
  const status = texture('intercom', 384, 198, (c, w, h) => {
    rect(c, 0, 0, w, h, '#08262a')
    text(c, '滨江雅苑', w / 2, 55, 48, '#a4dbdf', 700)
    text(c, '门禁  ·  离线', w / 2, 138, 54, '#ffab5a', 700)
  })
  plane(panel, new T.MeshBasicMaterial({ map: status }), 0.265, 0.133, 0, 0.11, 0.061)
  for (let i = 0; i < 8; i++) box(panel, black, 0.154, 0.007, 0.007, -0.04, -0.026 - i * 0.018, 0.064)
  rod(panel, black, 0.032, [0.093, -0.118, 0.061], [0.093, -0.118, 0.075])
  rod(panel, amber, 0.011, [0.093, -0.118, 0.075], [0.093, -0.118, 0.077])
  tube(panel, black, 0.012, [
    [0, -0.21, 0],
    [0, -0.384, 0],
    [0.081, -0.519, 0],
    [0.081, -1.39, 0],
  ])
}
