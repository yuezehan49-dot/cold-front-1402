import { MeshoptSimplifier } from 'meshoptimizer'
import { V, tau, tint, mix, smooth, clamp, coal, rubber, gold, metal } from './pattern.mjs'
const { sin, cos, abs, exp, PI } = Math
const gauss = (x, y) => exp(-x * x - y * y)
const head = 'Head'
const profiles = [
  // Temple span, height, cheeks, bridge, chin, eyelid slant, deviation.
  [1.06, 1, 4, 6, 0.95, 0.16, 1],
  [0.96, 0.94, 3, 9, 0.76, 0.17, -1],
  [0.99, 1.07, 11, 5, 0.86, -0.07, 3],
  [0.98, 0.98, 10, 8, 0.82, 0.2, -3],
  [1.19, 1.13, 1, 5, 1.15, -0.21, 2],
  [1.05, 1.02, 7, 8, 1.06, 0.07, -4],
  [1.02, 1.03, 5, 8, 0.97, -0.05, 1],
  [1.07, 1.02, 13, 6, 0.82, -0.19, 4],
  [1.22, 1.12, 9, 9, 1.2, -0.17, -6],
]
export function portrait(g, source, budget) {
  const id = g.id,
    [w, h, hollow, nose, chin, slant, dev] = profiles[id]
  const p = source.getAttribute('POSITION').getArray(),
    uv = source.getAttribute('TEXCOORD_0').getArray()
  const src = source.getIndices().getArray()
  const crop = [],
    pts = [],
    info = []
  for (let i = 0; i < p.length; i += 3) {
    const x = (p[i] + 0.057) * 48,
      y = (p[i + 1] - 1.59) * 51,
      z = (p[i + 2] - 1.88) * 49
    const side = Math.sign(x),
      dx = abs(x) - 32
    const front = smooth(z, -39, -10)
    const cheek = gauss((abs(x) - 53) / 19, (y + 43) / 20) * front
    const bridge = gauss(x / 13, (y + 24) / 17) * front
    const brow = gauss(dx / 23, (y - 12 - dx * slant) / 8) * front
    const eye = gauss(dx / 16, (y - dx * slant) / 8) * front
    const orbit = gauss(dx / 23, (y + 3 - dx * slant) / 15) * front
    const jaw = (1 - smooth(y, -82, -30)) * smooth(z, -74, -14)
    const lip = y + 58 + abs(x) * 0.095 + side * id * 0.46
    const mouth = gauss(x / 25, lip / 6) * front
    const X = x * (1 + (chin - 1) * jaw) - side * cheek * hollow * 0.57 + dev * bridge
    const Y =
      y +
      87 +
      brow * (slant * dx - 2) +
      eye * (dx * slant) +
      mouth * side * 3 +
      (id === 7 ? side * jaw * 5 : 0)
    const Z =
      z +
      97 -
      bridge * nose -
      9 * eye +
      2 * brow -
      cheek * hollow -
      mouth * 8 +
      4 * gauss(dx / 16, (y + 21) / 12) * front
    pts.push(X * w, Y * h, Z * h)
    const bruise = front * gauss((x - (id % 2 ? 39 : -42)) / 17, (y + 31 + sin(x * 0.16) * 4) / 26)
    const skin = tint(
      [0xc8c3c6, 0xe2dddc, 0xd6d1c9, 0xbbcdd6, 0xc2b9b5, 0xcec1bd, 0xc7c6c4, 0xc9bcb2, 0x92acbd][id],
    )
    skin.multiplyScalar(
      clamp(1 - 1.16 * orbit - 0.94 * mouth - 0.3 * bruise - 0.17 * cheek - 0.2 * bridge, 0.036, 1),
    )
    skin.lerp(tint(0x351524), 0.62 * bruise)
    skin.multiplyScalar(1 - 0.4 * smooth(y, 5, 53))
    info.push({
      skin,
      jaw: front * (1 - smooth(lip, -5, 1)) * jaw * 0.37,
      cut: y < -111 || (z < -63 && y < -76) || (abs(x) > 71 && y < -57) || (id !== 3 && y > 96),
    })
  }
  for (let i = 0; i < src.length; i += 3) {
    const a = src[i],
      b = src[i + 1],
      c = src[i + 2]
    if (!info[a].cut && !info[b].cut && !info[c].cut) crop.push(a, b, c)
  }
  const [faces] = MeshoptSimplifier.simplify(
    Uint32Array.from(crop),
    Float32Array.from(pts),
    3,
    budget * 3,
    1,
    ['Prune'],
  )
  const remap = new Map()
  for (const i of faces) {
    if (!remap.has(i)) {
      const { skin, jaw } = info[i]
      const world = V()
        .fromArray(pts, i * 3)
        .add(g.head)
      remap.set(
        i,
        g.vertex(world, mix(head, 'Jaw', jaw), skin, [uv[2 * i], 0.501 + uv[2 * i + 1] * 0.498], 4),
      )
    }
    g.index.push(remap.get(i))
  }
  // A recessed, tapered slit behind overhanging brows. No floating eyeballs.
  for (const s of [-1, 1]) {
    if (id === 6 || (id === 3 && s > 0)) continue
    g.sheet(
      10,
      4,
      (u, v) => {
        const dx = (u - 0.5) * 25,
          arc = sin(u * PI),
          dy = (v - 0.5) * 7.6 * arc
        const iris = gauss((dx + 1) / 3.2, dy / 3.8)
        return [
          g.head
            .clone()
            .add(V((32 + dx) * s * w, (87 + dy + slant * dx) * h, (93 - abs(dx) * 0.24 + arc) * h)),
          head,
          tint(
            id === 3 ? 0xbba593 : 0x9da8a4,
            (0.16 + 0.54 * arc) * (0.92 - 0.63 * iris) * (0.4 + 0.6 * sin(v * PI)),
          ),
          null,
          5,
        ]
      },
      s < 0,
    )
  }
  headwear(g, w, h)
}
function headwear(g, w, h) {
  const id = g.id
  const H = (x, y, z) => [x * w, y * h, z * h]
  const base = g.head.toArray()
  const loc = (...p) =>
    g.head
      .clone()
      .add(V(...H(...p)))
      .toArray()
  const rings = (r, color, opts = {}) =>
    g.loft(
      head,
      r.map(([y, x, z, d = 0, c = 0]) => [y * h, x * w, z * h, d * h, c * w]),
      color,
      { n: 22, offset: base, fold: 1.5, ...opts },
    )
  const line = (p, r, c, n = 6, k = 1) =>
    g.pipe(
      head,
      p.map((t) => loc(...t)),
      r,
      c,
      n,
      k,
    )
  const oval = (p, r, c, n = 10, m = 6, k = 6, rot) => g.oval(head, loc(...p), H(...r), c, n, m, k, rot)
  const fur = [0x423e36, 0x1a181b, 0x273746, 0x18383f, 0x3c3028, 0x1e292f, 0x394436, 0x5d5349, 0x30383b][id]
  const helmet = [4, 5, 6, 8].includes(id),
    rail = id === 2,
    hair = id === 1
  const top = hair ? 0x19171a : helmet ? [0, 0, 0, 0, 0x653725, 0xd1a43c, 0x555c4d, 0, 0x413835][id] : fur
  // Brim dips at the back, with room for the ears. All layers deform with the skull.
  const alter = (p, a, j) => {
    p.y -= Math.min(1, (1 - cos(a)) * 1.3) * (hair ? 147 : helmet ? 45 : 62) * Math.max(0, 1 - j * 0.19)
    if (rail) p.y += 12 * sin(a)
    if (id === 7) p.x -= Math.max(0, p.y - 146) * 0.23
  }
  const crown = rail
    ? [
        [99, 88, 112],
        [107, 91, 116],
        [132, 95, 119],
        [149, 99, 124],
        [168, 109, 135],
        [178, 110, 135],
        [185, 101, 127],
        [188, 48, 61],
        [189, 1, 1],
      ]
    : helmet
      ? [
          [78, 89, 107],
          [90, 99, 121],
          [111, 105, 130],
          [142, 104, 128],
          [169, 96, 116],
          [190, 81, 98],
          [205, 60, 73],
          [214, 33, 43],
          [217, 1, 1],
        ]
      : [
          [110, 88, 113],
          [116, 94, 121],
          [137, 94, 120],
          [157, 93, 117],
          [180, 86, 108],
          [198, 73, 91],
          [216, 50, 65],
          [224, 31, 40],
          [228, 1, 1],
        ]
  const fit = (p, a, j) => {
    if (helmet) {
      p.y += (id === 6 ? 6 : 17) * cos(a) * Math.max(0, 1 - j * 0.24)
      if (id === 4) p.y -= 8
      if (id === 6) p.x *= 1.04
    } else alter(p, a, j)
  }
  rings(crown, top, { alter: fit, fold: helmet ? 0.45 : rail ? 0.4 : 1.9, kind: helmet ? 6 : 0 })
  if (!hair && !helmet) {
    rings(
      [
        [104, 89, 115],
        [110, 98, 127],
        [125, 97, 126],
        [137, 94, 122],
        [142, 89, 115],
      ],
      id === 7 ? 0x867965 : rail ? 0x202127 : 0x413e39,
      { alter: (p, a, j) => alter(p, a, j * 0.24), kind: rail ? 6 : 0, fold: rail ? 0.5 : 1.3 },
    )
  }
  if (helmet) {
    const lip = id === 4 ? 27 : id === 6 ? 6 : 14
    rings(
      [
        [88, 101, 128],
        [93, 102 + lip, 129 + lip],
        [100, 104 + lip, 130 + lip],
        [108, 102, 126],
      ],
      id === 6 ? 0x292e2c : top,
      { fold: 0.16, kind: 6, alter: (p, a, j) => fit(p, a, 1) },
    )
    rings(
      [
        [125, 106, 132],
        [137, 106, 131],
        [140, 103, 127],
      ],
      id === 5 ? 0xdfd8b4 : id === 4 ? 0xc39743 : rubber,
      { fold: 0.14, kind: 6, alter: (p, a) => fit(p, a, 3) },
    )
  }
  if (rail || id === 5) {
    g.sheet(
      16,
      3,
      (u, v) => {
        const a = (u - 0.5) * 2.95,
          r = cos(a) * v * (rail ? 49 : 39)
        return [
          loc((96 + r * 0.4) * sin(a), 113 - r * 0.36 + (rail ? 11 : 3) * sin(a), cos(a) * (121 + r)),
          head,
          rail ? 0x242327 : top,
          null,
          6,
        ]
      },
      true,
    )
  }
  if (id === 0 || id === 5 || id === 7 || id === 6 || id === 3 || id === 8) {
    for (const s of [-1, 1]) {
      oval([s * 83, 80, -5], [16, 58, 49], fur, 10, 6, 0, [0.12, 0, s * 0.05])
    }
  }
  if (id === 0) {
    oval([0, 142, 112], [72, 35, 21], 0x695c45, 14, 6, 0)
    line(
      [
        [0, 145, 105],
        [0, 145, 132],
        [0, 145, 151],
        [0, 145, 157],
      ],
      [24, 27, 24, 21],
      (j) => (j >= 2 ? gold : coal),
      14,
    )
    oval([0, 145, 155], [18, 18, 6], 0xffcb7c, 14, 4, 2)
  }
  if (id === 0 || hair || id === 7 || id === 8) {
    const wrap = id === 7 ? 0x8c8170 : hair ? 0x6d3a39 : 0x545353
    rings(
      [
        [-65, 61, 54, 19],
        [-38, 77, 79, 23],
        [-22, 83, 89, 29],
        [0, 90, 101, 23],
        [28, 88, 108, 22],
        [44, 83, 95, 24],
        [51, 79, 93, 23],
        [46, 71, 86, 20],
      ],
      wrap,
      {
        tilt: hair ? -8 : 9,
        fold: 2.4,
        alter(p, a, j) {
          p.y += sin(a * 2 + j * 0.83) * 5 + (id === 7 ? -22 : 3)
        },
      },
    )
  }
  if (hair) {
    // Broad tapered locks pressed into the hair mass, split into fine ends.
    for (let k = 0; k < 29; k++) {
      const start = (tau * k) / 29
      const end = cos(start) > 0.6 ? 61 + 31 * sin(k * 5) : -84 + 53 * cos(k * 4)
      g.sheet(
        3,
        6,
        (u, v) => {
          const a = start + (u - 0.5) * 0.37 * (1 - 0.69 * v) + 0.41 * v + 0.098 * sin(v * 5 + k)
          const r = 0.87 + 0.2 * sin(PI * v) + 0.06 * sin(k * 13) + 0.045 * sin(u * PI)
          const y = 181 + (end - 181) * v - 8 * u * v
          const front = cos(a) > 0 ? 119 : 106
          return [
            loc(91 * r * sin(a), y, front * r * cos(a) + 9 * v),
            head,
            tint(0x29272b, 0.63 + 0.47 * sin(k + u * PI)),
            [0.2 + 0.054 * u, 0.05 + 0.36 * v],
            0,
          ]
        },
        true,
      )
    }
  }
  if (rail) {
    oval([0, 150, 127], [10, 12, 4], gold, 8, 4, 1)
    const rim = []
    for (let i = 0; i <= 16; i++)
      rim.push([-36 + 26 * cos((tau * i) / 16), 85 + 18 * sin((tau * i) / 16), 108 + cos((tau * i) / 16) * 5])
    line(rim, 1.7, gold, 4)
    line(
      [
        [-9, 87, 113],
        [0, 91, 117],
        [13, 86, 110],
      ],
      2,
      gold,
      5,
    )
    line(
      [
        [-62, 85, 103],
        [-86, 89, 44],
        [-83, 80, 3],
      ],
      1.7,
      gold,
      4,
    )
    line(
      [
        [-52, 96, 107],
        [-39, 83, 110],
        [-42, 79, 110],
        [-33, 69, 110],
      ],
      0.8,
      0x9fb0af,
      4,
    )
  }
  if (id === 6 || id === 4) {
    rings(
      [
        [-23, 60, 67, 18],
        [9, 80, 80, 21],
        [39, 78, 76, 18],
        [51, 73, 72, 12],
      ],
      coal,
      { n: 14, kind: 6 },
    )
    const glass = id === 6
    if (glass) {
      for (const s of [-1, 1]) {
        oval([s * 41, 84, 85], [48, 31, 34], coal, 14, 6, 6, [0, s * 0.33, 0])
        oval([s * 41, 84, 91], [42, 25, 33], 0x485859, 14, 7, 3, [0, s * 0.33, 0])
        line(
          [
            [s * 77, 83, 77],
            [s * 94, 81, 22],
            [s * 95, 84, -48],
            [s * 72, 85, -84],
          ],
          9,
          coal,
          6,
          6,
        )
      }
      line(
        [
          [-22, 104, 126],
          [-33, 88, 127],
          [-30, 84, 127],
          [-45, 64, 116],
        ],
        0.9,
        0xafced1,
        4,
      )
    }
    rings(
      [
        [-24, 38, 41, 63],
        [-10, 61, 58, 65],
        [18, 72, 66, 68],
        [40, 64, 59, 76],
        [60, 36, 37, 85],
        [72, 14, 17, 99],
        [75, 5, 6, 94],
      ],
      0x343b39,
      { n: 16, kind: 6, fold: 0.35 },
    )
    for (const s of [-1, 1]) {
      line(
        [
          [s * 48, 26, 109],
          [s * 72, 42, 74],
          [s * 87, 62, 32],
          [s * 88, 74, -39],
        ],
        6,
        coal,
        6,
        6,
      )
      line(
        [
          [s * 41, 2, 96],
          [s * 58, 4, 121],
          [s * 63, 4, 128],
          [s * 66, 5, 133],
        ],
        [25, 29, 30, 23],
        (j) => (j > 1 ? metal : rubber),
        12,
        6,
      )
      oval([s * 66, 5, 130], [22, 23, 7], 0x212525, 10, 4, 6, [0, s * 0.62, 0])
    }
    oval([0, 24, 132], [21, 22, 10], 0x14191b)
    for (let j = -2; j <= 2; j++)
      line(
        [
          [-13, 24 + j * 5, 141],
          [13, 24 + j * 5, 141],
        ],
        1.4,
        metal,
        4,
      )
  }
  if (id === 5)
    line(
      [
        [-9, 26, 91],
        [-11, 24, 118],
        [-12, 20, 136],
        [-12, 19, 138],
      ],
      [5, 5, 10, 0.7],
      gold,
      9,
    )
  if (id === 3 || id === 8) {
    g.ice = true
    g.sheet(13, 11, (u, v) => {
      const a = (u - 0.5) * (id === 8 ? 2.5 : 1.47) + (id === 8 ? 0 : 0.67)
      const y = -3 + v * 136 + sin(a * 13) * 8
      const puff = 1 + sin(u * 44 + v * 38) * 0.028 + 0.022 * cos(v * 28 + u * 19) - 0.06 * (1 - v) ** 4
      return [
        loc(105 * sin(a) * puff, y, 134 * cos(a) * puff),
        head,
        tint(0x73b6cf, 0.76 + 0.22 * cos(u * 21 + v * 71)),
        null,
        3,
      ]
    })
    g.ice = false
  }
}
