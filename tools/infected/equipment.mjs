import { V, tau, coal, rubber, gold, metal, tint } from './pattern.mjs'
const { sin, cos } = Math
const back = 'Spine2'
export function equip(g) {
  const id = g.id
  if (id === 2 || id === 5) {
    // Broken dispatch receiver sits in the breast pocket.
    const x = id === 5 ? -111 : 132
    g.loft(
      back,
      [
        [1258, 27, 15],
        [1278, 33, 18],
        [1362, 33, 18],
        [1366, 31, 13],
        [1367, 1, 1],
      ],
      coal,
      { n: 10, shape: 0.35, kind: 6, offset: [x, 0, 116] },
    )
    g.pipe(
      back,
      [
        [x + 16, 1360, 116],
        [x + 17, 1414, 114],
        [x + 21, 1419, 114],
      ],
      [5, 3, 1],
      rubber,
    )
    for (let i = 0; i < 4; i++)
      g.pipe(
        back,
        [
          [x - 19, 1325 + i * 6, 134],
          [x + 18, 1325 + i * 6, 134],
        ],
        1.6,
        metal,
        4,
      )
    if (id === 2) {
      const joint = 'RightHand'
      const p = g.at(joint).add(V(-78, -18, 0))
      g.pipe(
        joint,
        [
          [0, -36, -115],
          [0, -25, -88],
          [0, 18, 205],
          [2, 20, 216],
        ].map((a) => V(...a).add(p)),
        [1, 9, 8, 1],
        0x744632,
        8,
        0,
      )
      // The arm points along -X in bind pose. Fold the frozen flag away
      // from the coat and keep its top seam on the broken pole.
      g.sheet(7, 8, (u, v) => [
        V(
          -u * (231 + 12 * sin(21 * v) - 48 * v),
          -2 + 19 * v + u * (63 + 12 * sin(u * 5 + v * 11)),
          81 + v * 120 + u * 28 + 9 * sin(u * 5),
        ).add(p),
        joint,
        tint(0xcd3929, 0.86 + sin(v * 17 + u * 6) * 0.23),
      ])
    }
  }
  if (id === 3 || id === 8) {
    g.ice = true
    const boss = id === 8
    const patch = (joint, c, ext, rows, cols) => {
      g.sheet(cols, rows, (u, v) => {
        const a = (u - 0.5) * 3.28,
          b = (v - 0.5) * 2.56
        const d = 1 + 0.037 * sin(u * 58 + v * 32) + 0.028 * sin(v * 47 + u * 32)
        return [
          V(
            ext[0] * sin(a) * (boss ? 0.76 + 0.24 * cos(b) : cos(b)) * d,
            ext[1] * sin(b) * d,
            ext[2] * cos(a) * (boss ? 0.78 + 0.22 * cos(b) : cos(b)) * d,
          ).add(c),
          joint,
          tint(0x679eb4, 0.85 + 0.21 * sin(u * 72 + v * 61)),
          null,
          3,
        ]
      })
    }
    patch('LeftArm', g.at('LeftArm').add(V(42, 32, -9)), boss ? [192, 168, 182] : [162, 132, 138], 10, 16)
    if (boss) patch(back, V(0, 1260, 10), [337, 381, 246], 11, 16)
    g.ice = false
  }
  if (id !== 8) return
  // BX-17: curved housing, vents, double speaker cones and a hot pilot lamp.
  g.loft(
    back,
    [
      [1090, 162, 89],
      [1110, 201, 112],
      [1440, 201, 112],
      [1468, 193, 105],
      [1478, 8, 6],
    ],
    0x51423a,
    { offset: [0, 0, -229], shape: 0.27, n: 18, kind: 1 },
  )
  for (const s of [-1, 1]) {
    const x = 101 * s
    g.pipe(
      back,
      [
        [x, 1411, -238],
        [x, 1523, -242],
        [x, 1580, -248],
      ],
      [32, 34, 29],
      0x62594b,
      10,
    )
    const horn = (z) => [x, 1578, -252 + z]
    g.pipe(
      back,
      [horn(-33), horn(-75), horn(-135), horn(-144), horn(-146), horn(-82), horn(-78)],
      [32, 43, 98, 99, 86, 31, 1],
      (j) => (j < 4 ? 0x978674 : 0x272524),
      16,
    )
    g.pipe(
      back,
      [
        [x, 1291, -336],
        [x, 1291, -345],
        [x, 1291, -352],
        [x, 1291, -358],
      ],
      [87, 84, 75, 1],
      (j) => (j === 1 ? metal : coal),
      14,
    )
    for (let j = -3; j <= 3; j++)
      g.pipe(
        back,
        [
          [x - 62, 1291 + j * 17, -361],
          [x + 62, 1291 + j * 17, -361],
        ],
        4,
        0x755946,
        4,
      )
    g.pipe(
      back,
      [
        [s * 157, 1083, -224],
        [s * 154, 1099, -352],
        [s * 158, 1470, -349],
        [s * 156, 1491, -241],
        [s * 134, 1534, -61],
        [s * 146, 1456, 89],
        [s * 142, 1166, 129],
      ],
      17,
      0x443730,
      7,
      6,
    )
    g.oval(back, [s * 171, 1507, -153], [24, 39, 24], 0xff230d, 10, 5, 2)
  }
  g.sheet(
    8,
    2,
    (u, v) => [
      [-65 + u * 130, 1124 + v * 57, -357],
      back,
      0xffffff,
      [(906 + 109 * (1 - u)) / 1024, (480 - 52 * v) / 1024],
      6,
    ],
    true,
  )
  for (const s of [-1, 1])
    g.pipe(
      back,
      [
        [s * 185, 1132, -349],
        [s * 58, 1300, -371],
        [-s * 186, 1448, -349],
      ],
      8,
      metal,
    )
  g.oval(back, [0, 1398, -353], [43, 44, 20], 0xff230d, 12, 6, 2)
}
