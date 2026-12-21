import * as T from 'three'
import {
  group,
  rod,
  box,
  ring,
  cylinder,
  plane,
  contact,
  pbr,
  glow,
  random,
  TAU,
  light,
  obstacle,
  batch,
} from './World.js'
import { enamel, stud, tube } from './Fabrication.js'
import { finish } from './SurfaceLab.js'
import { texture, rect, text } from './DecalTextureFactory.js'
import { prop, paper, tracks } from './SetDressing.js'

const iron = pbr(0x303539, 0.52, 0.69),
  chrome = pbr(0xa9a9a1, 0.33, 0.78),
  brass = pbr(0xae7840, 0.35, 0.67)
const insulation = pbr(0x171816, 0.79, 0.08)
const blue = pbr(0x1b485f, 0.37, 0.19),
  orange = pbr(0x9c370e, 0.49, 0.09)
function meterDial() {
  const map = texture('volt-dial', 384, 384, (c, w, h, r) => {
    c.translate(192, 192)
    c.beginPath()
    c.arc(0, 0, 190, 0, TAU)
    c.fillStyle = '#e9d7ac'
    c.fill()
    for (let k = 0; k <= 50; k++) {
      const a = (k - 25) * 0.085
      c.save()
      c.rotate(a)
      rect(c, -2, -174, 4, k % 5 === 0 ? 28 : 14, k >= 46 ? '#ab351c' : '#14201d')
      c.restore()
      if (k % 10 === 0) text(c, String(k * 5), 118 * Math.sin(a), -118 * Math.cos(a), 24, '#24221d')
    }
    text(c, 'V', 0, -58, 40, '#302625')
    text(c, '交流电压', 0, 78, 25, '#24201c')
    text(c, 'AC   0 － 250', 0, 119, 21, '#34302d')
    for (let j = 0; j < 4000; j++) rect(c, 384 * r() - 192, 384 * r() - 192, 3, 4, '#321a0d17')
  })
  return new T.MeshBasicMaterial({ map, alphaTest: 0.4, color: 0xffe2a2 })
}

export function instruments(parent, board) {
  const dial = meterDial()
  const needles = []
  for (let i = 0; i < 3; i++) {
    const x = 0.414 + 0.426 * (i - 1)
    const g = group(board, x, 0.69, 0.347)
    box(g, iron, 0.359, 0.328, 0.071, 0, 0, 0, 0.021)
    for (const s of [-1, 1])
      for (const d of [-1, 1]) stud(g, insulation, chrome, 0.144 * s, 0.127 * d, 0.036, 0.009)
    rod(g, insulation, 0.147, [0, 0, 0.032], [0, 0, 0.062], 0.149, 40)
    ring(g, brass, 0.132, 0.011, 0, 0, 0.062).rotation.x = 0
    plane(g, dial, 0.254, 0.254, 0, 0, 0.065)
    const dialHand = group(parent, x, 0.69, 0.418)
    rod(g, iron, 0.018, [0, 0, 0.069], [0, 0, 0.078])
    box(dialHand, 0xa32812, 0.008, 0.127, 0.004, 0, 0.044, 0)
    dialHand.rotation.z = 2.12
    needles.push(dialHand)
    for (const sign of [-1, 1]) {
      rod(board, brass, 0.018, [x + sign * 0.104, 0.458, 0.349], [x + sign * 0.104, 0.458, 0.388])
      tube(
        board,
        sign < 0 ? insulation : orange,
        0.009,
        [
          [x + sign * 0.104, 0.458, 0.388],
          [x + sign * 0.105, 0.422, 0.442],
          [x + sign * 0.129, 0.375, 0.412],
          [x + sign * 0.159, 0.379, 0.296],
        ],
        10,
      )
    }
  }
  for (const x of [-1.155, 1.155]) {
    for (let j = 0; j < 5; j++) {
      const y = 0.167 + j * 0.509
      box(board, iron, 0.049, 0.206, 0.073, x, y, 0.279, 0.006)
      rod(board, brass, 0.014, [x, y - 0.072, 0.329], [x, y + 0.072, 0.329])
    }
  }
  for (let j = 0; j < 6; j++) {
    const s = j - 2.5
    tube(board, [blue, orange, insulation][j % 3], 0.012, [
      [-0.934 + s * 0.031, 0.958, 0.362],
      [-0.93 + s * 0.031, 0.863, 0.425],
      [-1 + s * 0.018, 0.716, 0.482],
      [-0.931 + s * 0.015, 0.496, 0.44],
      [-0.804 + s * 0.016, 0.501, 0.331],
    ])
  }
  return needles
}

export function insulatedGrip(lever) {
  for (let i = 0; i < 14; i++)
    rod(lever, insulation, 0.055, [i * 0.018 - 0.124, 0, 0.18], [i * 0.018 - 0.119, 0, 0.18], 0.055, 16)
  for (const s of [-1, 1]) {
    rod(lever, iron, 0.059, [s * 0.127, 0, 0.18], [s * 0.146, 0, 0.18], 0.059, 24)
    rod(lever, chrome, 0.027, [s * 0.146, 0, 0.18], [s * 0.15, 0, 0.18], 0.027, 6)
    rod(lever, brass, 0.038, [s * 0.057, 0, 0], [s * 0.088, 0, 0])
  }
}

function valve(g, x, y, z, paint) {
  const v = group(g, x, y, z)
  rod(v, iron, 0.142, [0, 0, -0.232], [0, 0, 0.006], 0.151, 24)
  rod(v, brass, 0.066, [0, 0, 0], [0, 0, 0.104])
  ring(v, paint, 0.237, 0.024, 0, 0, 0.113).rotation.x = 0
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8,
      c = Math.cos(a),
      s = Math.sin(a)
    stud(v, insulation, chrome, 0.116 * c, 0.116 * s, 0.006, 0.012)
    if (i % 2 === 0) rod(v, paint, 0.022, [0, 0, 0.114], [0.235 * c, 0.235 * s, 0.114], 0.014)
  }
  rod(v, paint, 0.063, [0, 0, 0.072], [0, 0, 0.158])
  stud(v, iron, chrome, 0, 0, 0.157, 0.026)
}
function distribution(g, side) {
  const red = enamel(0x8e311d, 0.5, 1.9),
    gray = enamel(0x506566, 0.51, 1.75)
  const duct = group(g, 4.692 * side, 0, -1.021, (-side * Math.PI) / 2)
  for (const s of [-1, 1]) {
    const x = s * 1.485
    const paint = s > 0 ? red : gray
    rod(duct, paint, 0.115, [x, 0.075, 0], [x, 3.47, 0], 0.115, 26)
    for (const h of [0.25, 0.862, 1.303, 2.334, 2.44, 2.943]) {
      cylinder(duct, iron, 0.153, 0.063, x, h, 0, 0.153, 24)
      cylinder(duct, chrome, 0.156, 0.011, x, h - 0.016, 0, 0.156, 24)
      for (let k = 0; k < 5; k++)
        cylinder(
          duct,
          brass,
          0.014,
          0.086,
          x + 0.135 * Math.cos(k * 0.69),
          h,
          0.135 * Math.sin(k * 0.69),
          0.014,
          6,
        )
    }
    valve(duct, x, 1.075, 0.221, red)
    tube(duct, paint, 0.092, [
      [x, 3.227, 0],
      [x, 3.361, 0],
      [x, 3.446, 0.216],
      [x, 3.43, 0.656],
    ])
  }
  for (let j = 0; j < 3; j++) {
    const y = 2.47 + j * 0.135
    rod(duct, j === 1 ? red : gray, 0.051, [-2.92, y, -0.099], [2.58, y, -0.099], 0.051, 16)
    for (const x of [-1, 0.49, 1]) box(duct, iron, 0.053, 0.126, 0.14, x, y, -0.085)
  }
  for (let i = 0; i < 3; i++)
    tube(
      duct,
      insulation,
      0.018,
      [
        [-1.31, 2.92, 0.065],
        [-1.223, 2.164 - i * 0.097, 0.039],
        [-0.291, 2.164 + i * 0.032, 0.036],
        [1.318, 2.325, 0.012],
        [1.4, 2.93, 0.028],
      ],
      26,
    )
}
function worklight(g, x, y, z) {
  const bulb = group(g, x, y, z)
  const cage = enamel(0xa66314, 0.35, 1.46)
  cylinder(bulb, glow(0xff9e32, 6), 0.053, 0.223, 0, 0, 0)
  for (let j = 0; j < 8; j++) {
    const a = (TAU * j) / 8
    cylinder(bulb, iron, 0.006, 0.23, 0.076 * Math.cos(a), 0, 0.076 * Math.sin(a), 0.006, 6)
  }
  for (const s of [-1, 1]) {
    cylinder(bulb, cage, 0.093, 0.05, 0, s * 0.125, 0)
    ring(bulb, iron, 0.079, 0.005, 0, s * 0.038, 0)
  }
  rod(bulb, iron, 0.017, [0, 0.153, 0], [0, 0.29, 0])
}
export function substation(g, scene, blocks) {
  const rand = random(391)
  const teal = enamel(0x305052, 0.5, 1.29)
  for (const s of [-1, 1]) {
    distribution(g, s)
    const bay = group(g, s * 3.39, 0, -4.426)
    for (let i = -1; i < 2; i++) {
      box(bay, iron, 0.63, 1.398, 0.169, 0.679 * i, 0.786, 0, 0.012)
      box(bay, teal, 0.572, 1.292, 0.053, 0.679 * i, 0.786, 0.099, 0.009)
      for (let k = 0; k < 9; k++) box(bay, iron, 0.414, 0.018, 0.025, 0.679 * i, 1.078 + 0.032 * k, 0.136)
      box(bay, chrome, 0.037, 0.184, 0.034, 0.679 * i - 0.192, 0.712, 0.143, 0.004)
    }
    box(bay, iron, 2.16, 0.087, 0.231, 0, 1.492, 0)
    for (const x of [-1.17, 1.16]) rod(bay, iron, 0.039, [x, 0.06, 0], [x, 3.58, 0])
    worklight(bay, -s * 0.929, 2.741, 0.11)
    const drain = group(g, s * 1.51, 0, 0.44)
    for (const z of [-3.27, -1.81, -0.35, 1.11, 2.57, 4.03]) {
      box(drain, insulation, 0.175, 0.003, 1.424, 0, 0.004, z)
      for (let k = 0; k < 29; k++) box(drain, iron, 0.164, 0.006, 0.029, 0, 0.007, z - 0.668 + k * 0.048)
      for (const x of [-0.083, 0.083]) box(drain, brass, 0.008, 0.006, 1.423, x, 0.006, z)
    }
    // Banks of emitters in a rail, joined to the top truss by pull chains.
    for (const x of [-0.6, 0, 0.6]) {
      const a = x + s * 2.56
      box(g, iron, 0.497, 0.095, 0.273, a, 2.934, 1.64)
      for (let k = 0; k < 6; k++) box(g, chrome, 0.027, 0.107, 0.244, a + 0.074 * k - 0.187, 2.93, 1.64)
    }
    for (let k = 0; k < 13; k++) {
      const link = ring(g, iron, 0.046, 0.009, s * 2.07, 3.37 - 0.061 * k, 1.625)
      link.rotation.set(0, (k % 2) * 1.571, 0)
    }
  }
  const motor = group(g, 3.094, 0.008, 0.529, -0.42)
  box(motor, iron, 1.287, 0.139, 0.818, 0, 0.071, 0, 0.017)
  prop(motor, 'generator', 0, 0.14, 0, 0, 1.42)
  contact(motor, 2.28, 1.53, 0, 0.008, 0)
  obstacle(blocks, 3.094, 0.529, 1.47, 1.097)
  prop(g, 'fuel', 3.976, 0.012, 0.547, -0.92, 1.13)
  for (let j = 0; j < 4; j++)
    tube(g, [insulation, orange, insulation, blue][j], 0.016, [
      [3.91 + j * 0.03, 0.091, -0.883],
      [3.943 + j * 0.04, 0.025, -0.464],
      [3.721 + j * 0.06, 0.038, -0.273],
      [3.316 + j * 0.067, 0.021, -0.069],
      [3.377 + j * 0.04, 0.268, 0.245],
    ])
  light(scene, 0xff8b3c, 3.21, 3.75, 3.92, 1.74, 0.46)
  const cable = group(g, -3.205, 0.013, 1.248)
  for (let k = 0; k < 5; k++)
    ring(
      cable,
      k === 4 ? orange : insulation,
      0.292 + 0.014 * rand(),
      0.017,
      0.027 * rand(),
      0.018 + k * 0.033,
      0,
    )
  for (let j = 0; j < 6; j++)
    tube(
      g,
      j === 1 ? orange : insulation,
      0.017,
      [
        [-4.21, 3.26, 0.06 + j * 0.044],
        [-3.3, 2.714 - j * 0.048, 0.184],
        [-2.11, 2.82 - j * 0.043, 0.442],
        [-1.25, 3.031, 1.489],
        [-0.72, 3.57, 1.85],
      ],
      28,
    )
  for (let j = 0; j < 9; j++)
    paper(g, rand() * 4.8 - 2.35, 0.012 + j * 0.0006, rand() * 7 - 3.62, rand() * TAU)
  tracks(g, 0.212, 5.26, 0.013, 15, 0.582, -0.066, 0.55)
  tracks(g, -1.125, -3.38, 0.013, 11, 0.5, Math.PI + 0.11, 0.38)
}

export function benchDetail(g) {
  const details = group(g)
  prop(details, 'tools', 0.673, 0.893, -0.062, -0.08, 1.113)
  for (let j = 0; j < 3; j++) {
    const z = j * 0.164 - 0.168
    for (const x of [-0.689, -0.528])
      rod(details, brass, 0.049, [x, 0.952, z], [x + 0.026, 0.952, z], 0.049, 18)
  }
  for (const x of [-0.71, -0.282, 0.168, 0.65]) {
    box(details, chrome, 0.165, 0.067, 0.012, x, 0.359, 0.311, 0.004)
    box(details, iron, 0.132, 0.04, 0.013, x, 0.361, 0.315)
    for (const s of [-1, 1]) stud(details, insulation, brass, x + s * 0.107, 0.359, 0.313, 0.011)
  }
  batch(details)
}

// Keep moving blades outside the static batch. The protective grille and pipe
// work stay fixed when the transfer switch restores power to the compressors.
export function coldDock(scene) {
  const wall = group(scene, 0, 0, -8.118)
  const blueSteel = enamel(0x52666c, 0.39, 1.82)
  const rotors = []
  for (const side of [-1, 1]) {
    const pod = group(wall, side * 0.939, 1.953, 0)
    box(pod, blueSteel, 1.815, 1.824, 0.262, 0, 0, 0, 0.054)
    rod(pod, insulation, 0.817, [0, 0, 0.121], [0, 0, 0.166], 0.82, 52)
    ring(pod, chrome, 0.802, 0.028, 0, 0, 0.261).rotation.x = 0
    const blade = group(scene, side * 0.939, 1.953, -7.911)
    const fan = finish(0x597585, 'brushed', 0.67, 0.37)
    for (let i = 0; i < 7; i++) {
      const mount = group(blade)
      mount.rotation.z = (i * TAU) / 7
      box(mount, fan, 0.223, 0.672, 0.029, 0.077, 0.42, 0, 0.014).rotation.z = -0.159
    }
    batch(blade)
    rotors.push(blade)
    rod(pod, iron, 0.151, [0, 0, 0.159], [0, 0, 0.321], 0.175, 24)
    stud(pod, insulation, brass, 0, 0, 0.321, 0.076)
    for (let i = 1; i <= 7; i++) ring(pod, iron, 0.1 * i, 0.009, 0, 0, 0.269).rotation.x = 0
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10
      rod(pod, chrome, 0.011, [0, 0, 0.27], [0.795 * Math.cos(a), 0.795 * Math.sin(a), 0.27])
    }
    for (const s of [-1, 1])
      for (const t of [-1, 1]) stud(pod, iron, chrome, s * 0.804, t * 0.796, 0.137, 0.026)
    if (side === 1)
      for (const y of [0.43, 0.656]) {
        rod(wall, blueSteel, 0.083, [-1.916, y, 0.122], [1.916, y, 0.122], 0.083, 22)
        for (const sign of [-1, 1])
          for (const i of [0, 1, 2])
            rod(
              wall,
              chrome,
              0.104,
              [sign * (0.39 + i * 0.7), y, 0.122],
              [sign * (0.435 + i * 0.7), y, 0.122],
            )
      }
    rod(wall, iron, 0.117, [side * 2.184, 0.06, 0.21], [side * 2.184, 3.67, 0.21])
    box(wall, glow(0x75ccee, 3.72), 0.033, 1.55, 0.03, side * 1.966, 1.93, 0.184)
  }
  batch(wall)
  let velocity = 0
  return (dt, active) => {
    velocity = T.MathUtils.damp(velocity, active ? 5.3 : 0, 1.1, dt)
    rotors[0].rotation.z += velocity * dt
    rotors[1].rotation.z -= velocity * dt * 0.91
  }
}
