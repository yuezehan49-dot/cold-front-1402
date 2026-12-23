import { V, tau, mix, tint, weights, clamp, smooth, lerp, coal, rubber, gold, metal } from './pattern.mjs'
const { sin, cos, abs, exp } = Math
const cloth = [0x40556b, 0xdcd5bd, 0x263951, 0x26616a, 0xad542a, 0x252e38, 0x717868, 0x654334, 0x475762]
const tape = [0xd2a54a, 0xa69e8d, 0x9c8160, 0x67a2af, 0xbab9a2, 0xc1d65a, 0x525946, 0x7b634e, 0xb55636]
const pants = [0x273440, 0x4b4746, 0x29343e, 0x283737, 0x48453e, 0x242832, 0x616b5e, 0x3b3531, 0x3a403e]
const torso = [
  [938, 'Hips'],
  [1085, 'Spine'],
  [1190, 'Spine1'],
  [1320, 'Spine2'],
]
const spine = (y) => weights(torso, y)
export function tailor(g) {
  const id = g.id,
    big = g.heavy,
    low = id === 7,
    down = id === 1
  const W = [1, 0.88, 0.95, 0.91, 1.33, 1.02, 1, 0.96, 1.42][id]
  const hem = [833, 453, 591, 883, 789, 797, 844, 854, 736][id]
  const coat = cloth[id],
    band = tape[id]
  const fitted = [
    [hem, 0.87],
    [hem + 9, 0.99],
    [hem + 24, 1],
    [930, 0.98],
    [1023, 0.93],
    [1081, 0.9],
    [1101, 0.94],
    [1131, 0.91],
    [1177, 0.95],
    [1298, 1.02],
    [1370, 1.06],
    [1435, 1.12],
    [1470, 0.96],
    [1498, 0.61],
    [1507, 0.25],
  ]
  const collar = [
    [1438, 121, 102, -20],
    [1478, 119, 115, -18],
    [1519, 107, 103, -16],
    [1541, 99, 101, -14],
    [1547, 93, 92, -12],
    [1536, 78, 77, -12],
    [1516, 58, 60, -10],
  ]
  const profile = (y) => {
    const k = Math.max(
      1,
      fitted.findIndex(([h]) => h >= y),
    )
    const [a, v] = fitted[k - 1],
      [b, w] = fitted[k]
    const width = lerp(v, w, clamp((y - a) / (b - a), 0, 1))
    const flare = Math.max(0, (960 - y) * 0.00057)
    const loft = down ? 1 + 0.055 * cos(((y - 510) / 99) * tau) : 1
    return [
      (202 * W * width + flare * 256) * loft,
      (150 * width + flare * 195) * Math.sqrt(W) * loft,
      -9 + 7 * cos((y - 980) * 0.007),
    ]
  }
  const lines = new Set(fitted.map(([y]) => y))
  for (let y = hem + 42; y < 1440; y += 34) lines.add(y)
  if (down) for (let i = 0; i < 10; i++) lines.add(460 + i * 99)
  const hemWeights = (p, a) => {
    if (p.y > 902 || hem > 820) return spine(p.y)
    const influence = 0.94 * (1 - smooth(p.y, hem, 905))
    const side = smooth(sin(a), -0.48, 0.48)
    return { Hips: 1 - influence, LeftUpLeg: side * influence, RightUpLeg: (1 - side) * influence }
  }
  const wrinkle = (y, a) =>
    2.8 * cos(a * 7 + y * 0.032) +
    2.6 * sin(y * 0.073 + 2.8 * cos(a * 3)) +
    2.2 * sin(y * 0.045 + sin(a * 12)) +
    6 * sin(a * 11) * clamp((930 - y) / 230, 0, 1)
  const rings = [...lines].sort((a, b) => a - b).map((y) => [y, ...profile(y)])
  const wear = (p, a, j) => {
    if (j === 0) return rubber
    if (id === 5 && p.y > 1070 && p.y < 1440) return tint(band, 0.91)
    if (id === 0 && p.y > 1344) return tint(band, 0.86)
    return tint(coat, 0.91 + wrinkle(p.y, a) * 0.022 + sin(a * 9 + p.y * 0.05) * 0.044)
  }
  g.loft(hemWeights, rings, wear, {
    n: 30,
    alter(p, a, j) {
      const y = p.y,
        d = wrinkle(y, a)
      p.x += sin(a) * d
      p.z += cos(a) * d
      p.y += 5 * sin(a * 3 + y * 0.014) + sin(a * 7 - y * 0.028) * 2
      if (y < hem + 58 && (low || down || id === 8))
        p.y -= exp(-(y - hem) / 20) * (10 + 14 * sin(9 * a) + 9 * cos(5 * a))
      if (y > 1375) p.y -= 14 * sin(a) ** 2 * smooth(y, 1375, 1480)
    },
  })
  // Coherent trim follows the same shell and bone weights as the panels.
  const patch = (a0, a1, bottom, top, color, lift = 6, n = 8, m = 2, kind = 0) => {
    g.sheet(n, m, (u, v) => {
      const a = lerp(a0, a1, u),
        y = lerp(bottom, top, v)
      const [w, d, z] = profile(y),
        e = lift + wrinkle(y, a)
      const p = V((w + e) * sin(a), y + 3 * sin(3 * a + y * 0.014), z + (d + e) * cos(a))
      return [
        p,
        hemWeights(p, a),
        typeof color === 'function' ? color(u, v) : color,
        [0.02 + 0.8 * u, 0.06 + 0.27 * v],
        kind,
      ]
    })
  }
  if ([0, 4, 5, 8].includes(id)) {
    for (const y of id === 0 ? [1316] : id === 5 ? [1100, 1180] : [930, 1237]) {
      patch(-Math.PI, Math.PI, y - 10, y + 43, id === 4 ? 0x9f994a : band, 5, 36)
      patch(-Math.PI, Math.PI, y, y + 28, 0xc5cfbb, 8, 36, 2, 1)
    }
  }
  const lapel = id === 2 ? 0.2 : 0.054
  patch(-lapel, 0.068, hem + 24, 1470, tint(coat, 0.62), 10, 4, 26)
  patch(-0.015, 0.014, hem + 26, 1466, id === 2 ? 0x172632 : 0x8d8878, 14, 2, 26, 1)
  for (const side of [-1, 1]) {
    const a = side * 0.64
    if (id === 5 || id === 6) patch(a - 0.13, a + 0.13, 1170, 1460, id === 6 ? 0x373f33 : 0xb3beac, 12, 5, 11)
    if (!down && id !== 3) {
      const pocket = id === 2 ? 1001 : 1140
      patch(a - 0.31, a + 0.31, pocket, pocket + 120, tint(coat, 0.72), 16, 7, 6)
      patch(a - 0.33, a + 0.33, pocket + 85, pocket + 127, tint(coat, 1.18), 22, 7)
      patch(a - 0.33, a + 0.33, pocket + 86, pocket + 92, tint(coat, 0.48), 25, 7, 1)
    }
    if (id === 2)
      for (let y = 887; y <= 1380; y += 94) {
        const [w, d, z] = profile(y)
        g.oval(spine(y), [side * w * 0.23, y, z + d + 10], [7, 7, 5], gold, 7, 4, 1)
      }
  }
  g.loft((p) => mix('Spine2', 'Neck', smooth(p.y, 1450, 1540)), collar, tint(coat, 0.67), {
    n: 24,
    fold: 3,
    tilt: id === 2 ? 14 : 6,
    alter(p, a) {
      p.y -= Math.max(0, cos(a) * 0.99) ** 6 * (id === 2 ? 82 : 31)
      p.x *= big ? 1.17 : 0.91
    },
  })
  if (down) {
    // Small tufts of insulation follow the same thigh weights as the torn hem.
    for (let i = 0; i < 8; i++) {
      const a = -0.82 + i * 0.22,
        [w, d, z] = profile(hem + 12)
      const p = V(w * sin(a), hem + 9 + 9 * cos(i * 5), d * cos(a) + z)
      g.oval(hemWeights(p, a), p.toArray(), [13, 8 + (i % 3) * 3, 12], 0xc4bdac, 6, 3, 0)
    }
  }
  // A curved sewn-in patch follows the upper chest, including its skin weights.
  if (![1, 7, 8].includes(id))
    g.sheet(8, 3, (u, v) => {
      const a = (id === 2 ? -0.94 : 0.31) + u * 0.55,
        y = (id === 0 ? 1352 : 1287) + v * 44
      const [w, d, z] = profile(y)
      const lift = id === 2 ? 26 : 16
      return [
        V((w + lift) * sin(a), y, z + (d + lift) * cos(a)),
        spine(y),
        0xf4f0e8,
        [(2 + 113 * id + 109 * u) / 1024, (480 - 52 * v) / 1024],
        6,
      ]
    })
  // A rolled wool facing folds back from the opening of the railway greatcoat.
  if (id === 2 || id === 3 || id === 8) {
    for (const side of [-1, 1]) {
      g.sheet(
        6,
        10,
        (u, v) => {
          const y = lerp(id === 2 ? 1190 : 1300, 1475, v)
          const angle = side * (0.074 + 0.58 * v + (0.09 + 0.32 * v) * u)
          const [w, d, z] = profile(y)
          const puff = 10 + Math.sin(u * Math.PI) * 14
          return [
            V((w + puff) * sin(angle), y - 30 * u, z + (d + puff) * cos(angle)),
            spine(y),
            tint(id === 2 ? 0x465469 : coat, 0.86 + 0.3 * u),
            [0.1 + u * 0.19, 0.03 + v * 0.37],
          ]
        },
        side < 0,
      )
    }
  }
  // Inner neck stretches between the last parka seam and the skull.
  g.loft(
    (p) => mix('Neck', 'Head', smooth(p.y, 1500, 1605)),
    [
      [1450, 73, 72, -17],
      [1510, 78, 79, -14],
      [1565, 70, 72, -9],
      [1616, 64, 70, 0],
      [1650, 53, 62, 13],
    ],
    0x56464a,
    { n: 14, kind: 4 },
  )
  for (const sign of [-1, 1]) {
    const side = sign === 1 ? 'Left' : 'Right'
    sleeve(g, side, sign, coat, band)
    leg(g, side, sign, pants[id], band)
  }
}
function sleeve(g, side, s, coat, band) {
  const id = g.id,
    big = g.heavy
  const arm = side + 'Arm',
    elbow = side + 'ForeArm',
    hand = side + 'Hand',
    shoulder = side + 'Shoulder'
  const a = g.at(arm),
    b = g.at(elbow),
    c = g.at(hand)
  const w = big ? 1.28 : id === 1 ? 0.92 : 1
  const clip = (f) =>
    f < 0
      ? mix(shoulder, arm, smooth(f, -0.31, 0.14))
      : f < 0.7
        ? mix(shoulder, arm, smooth(f, -0.31, 0.14))
        : f < 1.6
          ? mix(arm, elbow, smooth(f, 0.76, 1.23))
          : mix(elbow, hand, smooth(f, 1.91, 2.08))
  const cuts = [
    [-0.36, 29],
    [-0.25, 73],
    [-0.12, 93],
    [0, 98],
    [0.11, 96],
    [0.22, 95],
    [0.31, 92],
    [0.45, 88],
    [0.5, 85],
    [0.54, 88],
    [0.68, 84],
    [0.77, 79],
    [0.82, 83],
    [0.89, 76],
    [0.97, 84],
    [1.02, 80],
    [1.09, 76],
    [1.14, 81],
    [1.25, 77],
    [1.39, 74],
    [1.5, 72],
    [1.56, 76],
    [1.63, 70],
    [1.69, 71],
    [1.78, 65],
    [1.84, 58],
    [1.88, 64],
    [1.97, 59],
    [1.99, 35],
  ]
  g.sheet(
    15,
    cuts.length - 1,
    (u, v, i, j) => {
      const [f, r] = cuts[j],
        t = tau * u
      const center = f < 1 ? a.clone().lerp(b, f) : b.clone().lerp(c, f - 1)
      const dr = 4 * sin(t * 4 + f * 19) + 3 * cos(f * 29 + sin(t * 6)) + 2 * cos(t * 7 - f * 7)
      const radius = (r + dr) * w
      const p = center.add(V(s * dr, cos(t) * radius * 0.98, s * sin(t) * radius))
      const stripe = [0, 4, 5, 8].includes(id) && ((f > 0.44 && f < 0.69) || (f > 1.55 && f < 1.7))
      const fabric = f > 1.83 ? rubber : stripe ? (j === 9 || j === 22 ? 0xc1c5bb : band) : coat
      return [p, clip(f), tint(fabric, 0.93 + 0.021 * dr + (r - 85) * 0.004)]
    },
    false,
    true,
  )
  if (id === 4 && s < 0) chain(g, elbow, b.clone().lerp(c, 0.54), 103, 1)
  const p = c.clone()
  g.oval(
    hand,
    [p.x + s * 45 * w, p.y, p.z + 4],
    [72 * w, 36 * w, 55 * w],
    id === 0 ? 0x745430 : rubber,
    12,
    7,
    6,
  )
  for (const finger of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) {
    const keys = [1, 2, 3, 4].map((k) => hand + finger + k)
    const path = keys.map((k) => g.at(k)),
      r = (finger === 'Pinky' ? 11.6 : 14) * w
    path[0].x -= s * 12
    const tip = path[3].clone().lerp(path[2], -0.19)
    const joints = [
      mix(hand, keys[0], 0.4),
      mix(keys[0], keys[1], 0.65),
      mix(keys[1], keys[2], 0.66),
      keys[2],
      keys[2],
    ]
    g.pipe(
      joints,
      [...path, tip],
      [r * 1.18, r, r * 0.91, r * 0.66, 0.1],
      (j) => (j >= 2 && id === 7 ? 0x502b2a : j > 2 ? 0x252425 : id === 0 ? 0x735536 : rubber),
      6,
      6,
    )
  }
}
function leg(g, side, s, col, band) {
  const id = g.id,
    big = g.heavy
  const hip = side + 'UpLeg',
    knee = side + 'Leg',
    foot = side + 'Foot',
    toe = side + 'ToeBase'
  const a = g.at(hip),
    b = g.at(knee),
    c = g.at(foot)
  const W = big ? 1.28 : id === 1 ? 0.83 : 1
  const limb = (y) =>
    weights(
      [
        [67, foot],
        [189, knee],
        [410, knee],
        [588, hip],
        [961, hip],
      ],
      y,
    )
  const low = id === 7
  const trousers = low
    ? [
        [650, 0.2],
        [655, 61],
        [682, 78],
        [701, 73],
        [721, 79],
        [783, 86],
        [843, 90],
        [915, 96],
        [964, 78],
      ]
    : [
        [126, 56],
        [182, 70],
        [241, 67],
        [305, 70],
        [328, 81],
        [349, 75],
        [397, 78],
        [421, 84],
        [438, 77],
        [462, 86],
        [484, 77],
        [506, 85],
        [532, 78],
        [574, 86],
        [633, 87],
        [656, 92],
        [704, 88],
        [771, 94],
        [838, 98],
        [897, 103],
        [940, 94],
        [976, 77],
      ]
  const axis = (y) =>
    y < 500 ? c.clone().lerp(b, (y - c.y) / (b.y - c.y)) : b.clone().lerp(a, (y - b.y) / (a.y - b.y))
  g.loft(
    (p) => limb(p.y),
    trousers.map(([y, r]) => {
      const factor = 1 - (id === 1 ? 0.62 * smooth(y, 401, 481) : id === 2 ? 0.39 * smooth(y, 531, 623) : 0)
      return [y, r * W * factor, r * W * 1.02 * factor, axis(y).z, axis(y).x]
    }),
    (p, a, j) => tint(low && j < 3 ? 0x3c2828 : col, 0.93 + 0.12 * sin(7 * a + p.y * 0.069)),
    { n: 14, fold: 4, tilt: s * 7 },
  )
  if (low) return
  const boot = [
    [1, 53, 145, 78],
    [10, 61, 153, 78],
    [27, 63, 153, 78],
    [32, 59, 146, 78],
    [45, 61, 145, 78],
    [60, 61, 136, 73],
    [74, 60, 119, 62],
    [90, 57, 89, 31],
    [119, 59, 69, 9],
    [149, 61, 67, 4],
    [166, 68, 73, 4],
    [185, 66, 71, 4],
    [219, 73, 74, 4],
    [233, 79, 79, 3],
    [247, 76, 78, 2],
    [251, 57, 67, 2],
  ]
  g.loft(
    (p) => mix(foot, toe, smooth(p.z, 60, 161) * (1 - smooth(p.y, 58, 114))),
    boot.map(([y, w, d, z]) => [y, w * W, d + (W - 1) * 58, z]),
    (p, a, j) => (j < 3 ? coal : j === 12 && id === 4 ? band : j < 8 ? 0x343238 : 0x454141),
    { offset: [c.x, 0, c.z], n: 14, shape: 0.71, fold: 1.5, kind: 6 },
  )
}
export function chain(g, bone, center, r, axis = 0) {
  const n = 14
  for (let j = 0; j < n; j++) {
    const path = []
    for (let i = 0; i <= 8; i++) {
      const t = (tau * i) / 8,
        a = ((j + 0.63 * cos(t)) * tau) / n
      const d = r + (j % 2 ? 9 : 2) * sin(t),
        x = sin(t) * (j % 2 ? 2 : 12)
      path.push(center.clone().add(axis === 1 ? V(x, cos(a) * d, sin(a) * d) : V(sin(a) * d, x, cos(a) * d)))
    }
    g.pipe(bone, path, 4.3, 0x8d6241, 4)
  }
}
