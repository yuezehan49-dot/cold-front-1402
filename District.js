import { obstacle } from './World.js'

// Static solids are shared by rendering, navigation, cover and the radar.
// Dimensions are the visible footprint. Movement adds a shoulder margin.
const rooms = [
  [-6.7, 7.3, 6.6, 0.18],
  [4.3, 7.3, 11.4, 0.18],
  [-3.4, 3.9, 0.18, 6.8],
  [-3.4, -6, 0.18, 7],
  [3, 2, 0.18, 8.6],
  [3, -7.7, 0.18, 5.2],
  [-7, -9.5, 6, 0.18],
  [7.5, -4.5, 5, 0.18],
  [-0.4, -11, 6, 0.18],
]
export const towerX = [-7.5, -2.5, 2.5, 7.5]
export function layout(leg, ride = false, crossing = '') {
  const a = {
    bounds: [-9.55, 9.55, -15.42, 15.57],
    spawn: [0, 14.68],
    blocks: [],
    solids: [],
    ramps: [],
    paths: [],
    heaters: [],
    fixtures: [],
  }
  function solid(type, x, z, w, d, angle = 0) {
    a.solids.push({ type, x, z, w, d, angle })
    obstacle(a.blocks, x, z, w, d, 0.24)
  }
  if (crossing === 'roof') {
    a.roof = true
    a.bounds = [-1.73, 1.73, -31.3, -9.8]
    a.spawn = [0, -12.9]
    a.zones = [[-1.94, 1.94, -32, -9, 2.9]]
    for (const [x, z] of [
      [1.28, -17.2],
      [-1.28, -23.2],
      [1.28, -27.4],
    ])
      solid('fan', x, z, 0.89, 1.62)
    a.fixtures = [
      ['freeze', -1.41, -17.6],
      ['freeze', 1.37, -24.8],
    ]
    a.paths = [
      [
        [0.04, -29],
        [0, -21],
      ],
      [
        [-0.67, -18.8],
        [0.3, -12],
      ],
      [
        [0.52, -22.8],
        [0, -16],
      ],
    ]
  } else if (crossing === 'cab') {
    a.cab = true
    a.bounds = [-1.5, 1.5, -30.4, -20.5]
    a.spawn = [0, -25.5]
    for (const x of [-1.39, 1.39]) solid('seats', x, -26, 0.76, 7.8)
  } else if (ride) {
    a.bounds = [-1.5, 1.5, -14.35, 15.6]
    for (const z of [4, -8]) {
      for (const x of [-1.31, 1.31]) solid('partition', x, z, 0.8, 0.3)
      a.fixtures.push(['gate', 0, z])
    }
    for (let i = 0; i < 3; i++) {
      for (const x of [-1.39, 1.39]) solid('seats', x, 10 - i * 12, 0.76, 7.8)
      if (i < 2) a.fixtures.push(['freeze', 0.68, 5.66 - i * 12])
    }
    a.paths = [
      [
        [0, 1],
        [0, 6],
      ],
      [
        [0, -5],
        [0, -2],
      ],
      [
        [0, -10],
        [0, -11],
      ],
      [
        [0, -13],
        [0, -9],
      ],
    ]
  } else if (leg === 0) {
    for (const r of rooms) solid('wall', ...r)
    solid('ward', 5.5, 2.35, 2.65, 4.6)
    solid('ward', -5.9, -5.65, 2.75, 4.85)
    solid('ward', -5.3, 11.8, 2.7, 4.9)
    solid('ward', 4.3, 11.4, 2.7, 4.9)
    solid('screen', 7.8, -10.5, 4.2, 0.22)
    a.heaters = [
      [-7, 1.4],
      [5.3, -6.7],
    ]
    a.paths = [-8, -4, 1.6, 5, 8].map((x) => [
      [x, -14],
      [x, -12],
    ])
    a.fixtures = [
      ['board', -4.5, -10.7],
      ['board', 4.6, -10.7],
      ['wire', 0, -7.1],
    ]
  } else if (leg === 1) {
    a.bounds = [-10, 10, -105, 15.6]
    // Overlapping segments leave a clear transition at each bend.
    const bends = [
      [-10, 10, -7, 15.6],
      [-1, 10, -20, -7],
      [-10, 10, -48, -20],
      [-10, 1, -60, -48],
      [-10, 10, -79, -60],
      [-1, 10, -88, -79],
      [-10, 10, -105, -88],
    ]
    a.zones = bends.map((b) => [...b, 0])
    for (const [l, r, f, t] of bends) {
      if (l === -1) solid('snowbank', -5.6, (t + f) / 2, 8.8, t - f)
      if (r === 1) solid('snowbank', 5.6, (t + f) / 2, 8.8, t - f)
    }
    for (const [x, z] of [
      [-4, 1],
      [8, -8],
      [1, -24],
      [-7, -37],
      [7, -46],
      [-7, -53],
      [-1, -71],
      [8, -78],
      [1, -96],
    ])
      solid('pillar', x, z, 1.36, 1.9)
    for (const [x, z, r] of [
      [4, -4, 0.1],
      [2, -18, -0.12],
      [-5, -29, 0.08],
      [6, -66, -0.16],
      [5, -84, 0.1],
      [-5, -99, 0.1],
    ])
      solid('wreck', x, z, 2.3, 4.9, r)
    solid('alarm', -2, -36, 2.15, 4.9)
    solid('ambulance', 5, -42, 2.62, 5.27)
    solid('busSide', 3.45, -29, 0.21, 10.2)
    for (const z of [-32.15, -25.85]) solid('busSide', 6.55, z, 0.21, 3.9)
    a.busDoor = [6.15, 6.93, -30.26, -27.74]
    a.blocks.push(a.busDoor)
    for (const [x, z] of [
      [1, -40],
      [-6, -43],
      [-5, -66],
      [6, -93],
    ])
      solid('cover', x, z, 3.2, 0.8)
    a.heaters = [
      [7, 4],
      [-7, -23],
      [6, -47],
      [-7, -62],
      [8, -97],
    ]
    a.fixtures = [
      ['hatch', 6.55, -29],
      ['alarm', -2, -33.25],
      ['oil', 0.6, -36.8],
      ['oil', -2, -60],
      ['ice', 3, -74],
      ['drop', 6, -26],
    ]
    a.paths = [
      [
        [2, -26],
        [-2, -23],
        [1, -31],
      ],
      [
        [-6, -34],
        [-7, -27],
        [-4, -26],
      ],
      [
        [5, -32],
        [5, -29],
      ],
      [
        [-4, -45],
        [1, -44],
        [3, -40],
      ],
      [
        [0, -43],
        [1, -45],
        [-5, -46],
      ],
    ]
  } else if (leg === 2) {
    a.zones = [
      [-10, 10, 4, 16, 0],
      [-10, 10, -8, -4, 3],
      [-10, 10, -16, -12, 5],
      [-2.65, 2.65, -4, 4, 0],
      [-2.65, 2.65, -12, -8, 3],
    ]
    a.ramps = [
      [-2.65, 2.65, -4, 4, 3, 0],
      [-2.65, 2.65, -12, -8, 5, 3],
    ]
    for (const x of [-6.38, 6.38]) solid('tank', x, -10, 7.2, 3.8)
    for (const x of [-6.38, 6.38]) solid('boiler', x, 0, 7.2, 7.64)
    solid('pump', -4.6, 10, 2.8, 5)
    a.heaters = [
      [6, 6],
      [-5, -13.55],
    ]
    a.fixtures = [
      ['electric', 3, 6.1],
      ['oil', -4, -6],
      ['drop', -1, -9],
    ]
    a.paths = [
      [
        [1, 6.4],
        [0, 12],
        [4, 7],
      ],
      [
        [-1, -10],
        [1, -10],
        [0, -5],
      ],
      [
        [0, -6],
        [0, -2],
        [0, -9],
      ],
    ]
  } else if (leg === 3) {
    a.spawn = [-7.5, 14.68]
    a.zones = []
    towerX.forEach((x, i) => {
      const lo = i * 7.5,
        hi = lo + 7.5,
        top = i % 2 ? lo : hi,
        bottom = i % 2 ? hi : lo
      a.zones.push(
        [x - 2.5, x + 2.5, -16, -12, top],
        [x - 2.5, x + 2.5, 12, 16, bottom],
        [x - 2.5, x + 2.5, -12, 12, 0],
      )
      a.ramps.push([x - 2.5, x + 2.5, -12, 12, top, bottom])
      if (i > 0) solid('rail', x - 2.5, i % 2 ? 2 : -2, 0.13, 27.5)
      a.paths.push([
        [x, -7],
        [x, 7],
      ])
    })
    a.heaters = [
      [-9, -11],
      [-4, 11],
      [4, -10],
      [9, 9],
    ]
    a.fixtures = [
      ['oil', -6, -5],
      ['drop', 2.5, 1],
    ]
  } else {
    for (const [i, [x, z]] of [
      [-4.4, -7],
      [4, -9.1],
      [-5, 0.4],
      [4.55, 1.8],
      [-4.25, 8.45],
      [4.85, 10.3],
    ].entries())
      solid('platform', x, z, 2.94, 4.83, i)
    solid('train', 0, -15, 20, 2.5)
    a.heaters = [
      [-2.4, 6.2],
      [2.4, -6.5],
    ]
    a.fixtures = [
      ['oil', -1, -8],
      ['oil', 6, 4.7],
      ['ice', -5, 4.4],
      ['drop', 0, 3],
    ]
    a.paths = [
      [
        [0, -5],
        [0, 6],
      ],
      [
        [7, -4],
        [7, 3],
      ],
      [
        [-7, -4],
        [-7, -1],
      ],
      [
        [1, -11],
        [-2, -11],
      ],
      [
        [2, 6],
        [0, 3],
      ],
    ]
  }
  return a
}
export const trainPoints = [
  [0, 10],
  [0, 4],
  [0, -8],
  [0, -10],
  [0, -12],
  [0, -13.88],
  [-0.85, 13],
  [0.85, -10.4],
]
const cabPoints = [
  [0, -26],
  [0, -26],
  [0, -26],
  [0, -26],
  [0, -26],
  [0, -30],
  [-0.69, -22.5],
  [0.69, -27],
]
export function northPoints({ steps, cache, archive }) {
  return [
    ...steps,
    { x: cache[0], z: cache[1], name: '遗失的信', verb: '取信和补给' },
    { x: archive.pos[0], z: archive.pos[1], name: archive.name, verb: '收取残卷档案' },
  ]
}

// Keep the physical footprints in the same plan as the art and mission targets.
export function floorPlan({ leg, ride, crossing, map }) {
  const a = layout(leg, ride, crossing)
  for (const [x, z] of a.heaters) obstacle(a.blocks, x, z, 0.72, 0.72, 0.25)
  a.locations = northPoints(map).map((item, i) => {
    const [x, z] = a.roof ? [0, -29.85] : a.cab ? cabPoints[i] : ride ? trainPoints[i] : [item.x, item.z]
    const remote = ([1, 2, 3].includes(leg) && [1, 2].includes(i)) || ([3, 4].includes(leg) && i === 3)
    const solid = ride ? !a.roof && i >= 6 : !remote
    if (solid && !ride) obstacle(a.blocks, x, z, x ? 0.86 : 1.5, x ? 1.45 : 0.86, 0.26)
    return { ...item, x, z, solid }
  })
  return a
}

// Resuming halfway along the bridge should not restart a timed run at the far end.
export function checkpoint({ leg, step }, spawn) {
  if (leg === 1) {
    if (step >= 5) return [3, -92]
    if (step >= 4) return [-4.6, -62]
    if (step >= 2) return [3, -37]
  }
  if (leg === 3) {
    if (step === 5) return [4, -13.6]
    if (step >= 3) return [1.8, 13.7]
    if (step === 2) return [-2.5, -13.7]
  }
  if (leg === 2 && step >= 3) return [0, -5]
  return spawn
}
