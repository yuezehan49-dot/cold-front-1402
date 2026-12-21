import { slush, checkpoint } from './StormFront.js'
import * as T from 'three'
import { group, mesh, box, plane, rod, random, pbr, light, glow, contact, batch, TAU } from './World.js'
import { parkedCar } from './WinterVehicles.js'
import { grid, enamel, tube } from './Fabrication.js'
import { finish, clouds } from './SurfaceLab.js'
import { texture, text, rect } from './DecalTextureFactory.js'

// Salt, windblown rime and two distinct impact cones in the laminated glass.
export function windshield() {
  const map = texture('broken-glass', 768, 384, (c, w, h, r) => {
    const f = clouds(w, 97, 9, 0.66)
    const pix = c.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = x + w * y,
          edge = Math.min(y, h - y, x, w - x)
        const ice = Math.max(0, 1 - edge / 48 + f[i] * 2)
        const value = 14 + f[i] * 58 + ice * 63 + r() * 8
        pix.data[i * 4] = value
        pix.data[i * 4 + 1] = value + 14
        pix.data[i * 4 + 2] = value + 23
        pix.data[i * 4 + 3] = 255
      }
    c.putImageData(pix, 0, 0)
    function branch(x, y, a, len, depth) {
      const dx = x + Math.cos(a) * len,
        dy = y + Math.sin(a) * len
      c.lineWidth = depth * 0.36
      c.strokeStyle = depth > 5 ? '#cfdae6ca' : '#9ebccd82'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(dx, dy)
      c.stroke()
      if (depth <= 1) return
      branch(dx, dy, a + r() - 0.5, len * (0.58 + r() * 0.74), depth - 1)
      if (r() < 0.39) branch(dx, dy, a + r() * 2 - 1, len * 0.45, depth - 1)
    }
    for (const [x, y, size] of [
      [489, 204, 32],
      [181, 311, 21],
    ]) {
      for (let j = 0; j < 22; j++) branch(x, y, r() * TAU, r() * size, 7)
      for (let j = 0; j < 300; j++)
        rect(c, x + (r() - 0.5) * 29, y + (r() - 0.5) * 34, r() * 3, r() * 3, '#dde4ed8a')
    }
  })
  return finish(map, 'lacquer', 0.39, 0.18, 0.8)
}

function wreck(g, snow, metal, rng, patrol) {
  const paint = enamel(patrol ? 0xb3c5ce : 0x6a4843, 0.29, 1.62)
  const black = pbr(0x111b24, 0.76),
    rubber = pbr(0x0a0e11, 0.94)
  const glass = finish(0x142331, 'lacquer', 0.24, 0.49, 0.49)
  const rim = finish(0x818c94, 'brushed', 0.42, 0.65)
  // Longitudinal cross sections define the narrowed nose and collapsed bonnet.
  const stations = [
    [-2, 0.63, 0.69],
    [-1.87, 0.788, 0.83],
    [-1.34, 0.823, 0.862],
    [-0.56, 0.82, 0.843],
    [0.91, 0.811, 0.823],
    [1.37, 0.79, 0.765],
    [1.66, 0.746, 0.719],
    [1.93, 0.649, 0.551],
  ]
  const profile = [
    [0.2, 0],
    [0.2, 0.9],
    [0.26, 1],
    [0.52, 1.012],
    [0.9, 1],
    [1, 0.923],
    [1.046, 0.62],
    [1.069, 0],
  ]
  for (const s of [-1, 1]) {
    const shell = grid(stations.length - 1, profile.length - 1, (u, v, i, j) => {
      const [x, w, h] = stations[i],
        [t, k] = profile[j]
      return [x - (i > 5 && s > 0 ? 0.088 * k : 0), t * h, k * w]
    })
    // Both sides share an outward surface normal even at the torn front fender.
    const half = mesh(g, shell, paint)
    if (s < 0) half.scale.z = -1
    for (const x of [-1.306, 1.236]) {
      const axle = group(g, x, 0.298, s * 0.78)
      const wheel = (mat, r, z, d, n = 30) => rod(axle, mat, r, [0, 0, s * z], [0, 0, s * (z + d)], r, n)
      wheel(black, 0.361, -0.046, 0.062)
      wheel(rubber, 0.314, -0.069, 0.176)
      wheel(rim, 0.193, 0.107, 0.013)
      wheel(black, 0.149, 0.119, 0.011)
      wheel(rim, 0.078, 0.13, 0.017)
      for (let j = 0; j < 6; j++) {
        const angle = (j * TAU) / 6
        rod(
          axle,
          rim,
          0.031,
          [0, 0, s * 0.133],
          [0.172 * Math.sin(angle), 0.172 * Math.cos(angle), s * 0.131],
          0.022,
          6,
        )
      }
      const packed = grid(28, 18, (u, v) => {
        const drape = Math.sin(Math.PI * u) * Math.sin(Math.PI * v)
        const drift = (0.275 + 0.06 * Math.sin(11 * u) + 0.046 * Math.sin(13 * v)) * drape
        return [1.44 * (u - 0.5), drift - 0.092 + rng() * 0.048, (0.5 - v) * 1.13]
      })
      mesh(g, packed, snow, x, 0.009, s * 0.91)
      const arch = []
      for (let i = 0; i <= 10; i++) {
        const a = (i * Math.PI) / 10
        arch.push([x + 0.371 * Math.cos(a), 0.291 + 0.373 * Math.sin(a), s * (0.84 - 0.023 * Math.cos(a))])
      }
      tube(g, black, 0.018, arch, 21)
      tube(g, snow, 0.014, arch.slice(2, 8), 12)
    }
    // Quarter glass, B pillars, rubber window gaskets and door seams.
    const windows = [
      [
        [-1.47, 0.867],
        [-0.403, 0.867],
        [-0.395, 1.311],
        [-0.925, 1.298],
      ],
      [
        [-0.325, 0.861],
        [1.012, 0.832],
        [0.416, 1.306],
        [-0.336, 1.31],
      ],
    ]
    const glassPoint = ([x, y]) => [x, y, s * (0.78 - (y - 0.83) * 0.38)]
    for (const corners of windows) {
      const pts = corners.map(glassPoint)
      const surface = grid(
        1,
        1,
        (u, v, i, j) => pts[j === 0 ? (s === 1 ? i : 1 - i) : s === 1 ? 3 - i : 2 + i],
      )
      mesh(g, surface, glass)
      pts.forEach((a, i) => rod(g, i === 0 ? rim : metal, 0.027, a, pts[(i + 1) % 4]))
      for (let k = 0; k < 4; k++) {
        const x = corners[0][0] + rng() * 0.45
        rod(g, snow, 0.014, [x, 0.879, s * 0.783], [x + 0.085, 0.879, s * 0.783])
      }
    }
    for (const x of [-0.982, -0.219]) {
      box(g, black, 0.151, 0.028, 0.036, x, 0.739, s * 0.816, 0.009)
      box(g, rim, 0.109, 0.028, 0.028, x, 0.741, s * 0.837, 0.009)
    }
    for (const x of [-0.37, 0.875]) rod(g, black, 0.006, [x, 0.251, s * 0.834], [x + 0.026, 0.832, s * 0.818])
    box(g, black, 1.803, 0.085, 0.024, -0.04, 0.385, s * 0.836, 0.009)
    box(g, metal, 1.82, 0.053, 0.069, -0.041, 0.221, s * 0.793, 0.015)
    for (let i = 0; i < 20; i++) {
      const x = -0.88 + i * 0.064
      const z = s * (0.618 + rng() * 0.025)
      rod(g, snow, 0.002, [x, 1.353, z], [x - 0.014, 1.33 - rng() ** 2 * 0.161, z + s * 0.016], 0.012, 5)
    }
    box(g, metal, 0.156, 0.084, 0.211, 0.873, 0.904, s * 0.869, 0.034)
    box(g, snow, 0.15, 0.042, 0.205, 0.87, 0.952, s * 0.871, 0.017)
    if (patrol) {
      const badge = texture('patrol', 512, 176, (c, w, h) => {
        rect(c, 0, 0, w, h, '#a6bac0')
        text(c, '公   安', 250, 99, 140, '#142334')
      })
      plane(g, badge, 0.579, 0.204, 0.207, 0.604, s * 0.839, s > 0 ? 0 : Math.PI)
    }
  }
  const rear = group(g, -1.93, 0.455, 0, -Math.PI / 2)
  box(rear, paint, 1.409, 0.53, 0.184, 0, -0.008, -0.031, 0.059)
  box(rear, metal, 1.516, 0.15, 0.236, 0, -0.184, -0.054, 0.052)
  box(rear, black, 0.632, 0.191, 0.027, 0, 0.006, 0.066, 0.013)
  box(rear, 0x384c5c, 0.381, 0.096, 0.031, 0, 0.022, 0.088, 0.006).rotation.z = -0.079
  box(rear, snow, 1.315, 0.061, 0.132, 0, 0.274, 0.006, 0.028)
  const front = group(g, 1.869, 0.475, 0, Math.PI / 2)
  front.rotation.z = -0.065
  box(front, paint, 1.364, 0.41, 0.184, 0, -0.067, -0.045, 0.039)
  box(front, metal, 1.418, 0.153, 0.182, 0, -0.182, 0.012, 0.051)
  box(front, rubber, 1.28, 0.062, 0.096, 0, -0.235, 0.083, 0.022).rotation.z = 0.078
  box(front, rubber, 0.691, 0.185, 0.112, 0, 0.018, 0.042, 0.039)
  for (let k = -2; k <= 2; k++) box(front, rim, 0.596, 0.011, 0.018, 0, k * 0.027 + 0.025, 0.102)
  box(front, 0x244074, 0.378, 0.091, 0.027, -0.064, -0.095, 0.099, 0.009).rotation.z = 0.08
  for (const s of [-1, 1]) {
    box(front, s > 0 ? glass : rim, 0.285, 0.126, 0.078, s * 0.511, 0.056, 0.062, 0.034)
    for (let i = 0; i < 2; i++)
      rod(
        front,
        i === 0 ? rim : black,
        0.044,
        [s * (0.447 + 0.116 * i), 0.042, 0.096],
        [s * (0.447 + 0.116 * i), 0.042, 0.104],
        0.051,
        12,
      )
    box(front, snow, 0.291, 0.042, 0.087, s * 0.512, 0.128, 0.066, 0.017)
    box(front, rim, 0.251, 0.017, 0.04, s * 0.512, 0.092, 0.103)
    box(g, 0x84211d, 0.158, 0.123, 0.41, -1.922, 0.584, s * 0.476, 0.046)
  }
  // Curved frost-streaked windscreen with branching cracks and wipers.
  for (const side of [-1, 1]) {
    const at = (u, v) => {
      const k = (u - 0.5) * 2
      return [
        side * (1.062 - 0.636 * v + 0.054 * (1 - k * k)) + (side < 0 ? -0.465 : 0),
        0.834 + 0.49 * v,
        -k * side * (0.76 - 0.163 * v),
      ]
    }
    mesh(g, grid(19, 4, at), windshield())
    for (let i = 0; i < 14; i++) {
      const a = (i * TAU) / 14
      let last = at(0.65, 0.47)
      for (let j = 1; j < 6; j++) {
        const next = at(
          0.65 + Math.sin(a) * (0.033 * j + rng() * 0.018),
          0.47 + Math.cos(a) * (0.079 * j + rng() * 0.026),
        )
        rod(g, rim, 0.003, last, next, 0.002, 4)
        last = next
      }
    }
    for (const x of [0.09, 0.46]) rod(g, black, 0.013, at(x, 0.063), at(x + 0.36, 0.18))
  }
  box(g, paint, 1.426, 0.092, 1.239, -0.25, 1.323, 0, 0.043)
  for (const [x, y, w, d, tilt] of [
    [-0.25, 1.37, 1.499, 1.31, 0],
    [1.433, 0.782, 0.922, 1.523, -0.269],
    [-1.73, 0.849, 0.623, 1.441, 0.096],
  ]) {
    const drift = grid(22, 28, (u, v) => {
      const cap = Math.pow(Math.max(0, Math.sin(Math.PI * u) * Math.sin(Math.PI * v)), 0.32)
      const sag = x > 1 ? -0.092 * u ** 3 - 0.03 * Math.sin(8 * v) * u : 0
      return [
        (u - 0.5) * w + 0.013 * Math.cos(26 * v),
        sag + cap * 0.124 - 0.043 + 0.022 * rng(),
        (0.5 - v) * d + 0.013 * Math.sin(11 * u),
      ]
    })
    mesh(g, drift, snow, x, y, 0).rotation.z = tilt
  }
  if (patrol) {
    box(g, black, 0.278, 0.059, 1.15, -0.34, 1.485, 0, 0.023)
    box(g, rim, 0.238, 0.084, 0.36, -0.34, 1.546, 0, 0.012)
  }
}

export function frozenRoad(scene) {
  const g = group(scene, 0, -0.638, -6.67),
    rng = random(492)
  const metal = enamel(0x434a50, 0.44, 1.54)
  const snow = finish(0xc6d8e3, 'stone', 0.97, 0, 1.53, 4, 4),
    concrete = enamel(0x787575, 0.04, 1.67)
  const rust = enamel(0x703f26, 0.52, 1.61)
  g.name = 'exterior'
  const drift = clouds(128, 81, 6, 0.67)
  const bank = grid(127, 127, (u, v, i, j) => {
    const x = (u - 0.5) * 18,
      z = (0.5 - v) * 5.2
    const track = Math.exp(-Math.pow((Math.abs(z - 0.15 * x) - 0.65) * 6, 2))
    return [
      x,
      drift[i + j * 128] * (0.33 + Math.abs(z) * 0.41) + 0.31 * v ** 6 + 0.21 * (1 - v) ** 9 - 0.063 * track,
      z,
    ]
  })
  box(g, concrete, 18, 0.764, 5.15, 0, -0.655, 0)
  slush(bank)
  const surface = snow.clone()
  surface.onBeforeCompile = snow.onBeforeCompile
  surface.vertexColors = true
  mesh(g, bank, surface)
  checkpoint(g, snow)
  // Close the exposed snowpack over the broken edge, including views
  // down from the sill. The top row shares every point with the road.
  const edge = bank.attributes.position
  const lip = grid(127, 7, (u, v, i) => [
    edge.getX(i),
    T.MathUtils.lerp(-0.36, edge.getY(i), v),
    edge.getZ(i) + (1 - v) * 0.065 + Math.sin(v * Math.PI) * (0.081 + 0.04 * Math.cos(u * 133)),
  ])
  mesh(g, lip, snow)
  const car = group(g, -0.147, 0.018, 0.215, -0.591)
  car.rotation.z = -0.045
  let beacon = parkedCar(car, true, snow, metal, windshield())
  if (!beacon) {
    wreck(car, snow, metal, rng, true)
    beacon = group(car, -0.34, 1.55, 0)
  }
  contact(car, 5.62, 2.87, 0, 0.086, 0, 0.96)
  const other = group(g, 4.659, -0.079, -0.754, 0.43)
  other.rotation.z = 0.049
  if (!parkedCar(other, false, snow, metal, windshield())) wreck(other, snow, metal, rng, false)
  // Broken overpass, hanging cables and twisted reinforcing bar.
  for (const x of [-5.6, -4, -2.88, 2.732, 4.02, 5.3]) {
    const slab = group(g, x, 0.15, 1.31 + rng() * 0.32, rng() - 0.5)
    slab.rotation.z = (rng() - 0.5) * 0.68
    box(slab, concrete, 1.31, 0.48, 0.428, 0, 0, 0, 0.021)
    mesh(
      slab,
      grid(22, 8, (u, v) => [
        (u - 0.5) * 1.36,
        0.223 + 0.078 * Math.sin(Math.PI * v) + rng() * 0.038,
        (0.5 - v) * 0.512,
      ]),
      snow,
    )
    for (let k = 0; k < 4; k++) {
      const pos = 0.56 * rng() - 0.1,
        h = 0.45 + rng() * 0.47
      tube(
        slab,
        rust,
        0.012,
        [
          [pos, 0.16, 0],
          [pos + 0.063, 0.379, 0.06],
          [pos + 0.03 + rng() * 0.15, h, rng() * 0.2],
          [pos + 0.395, h - 0.04, 0.089],
        ],
        8,
      )
    }
  }
  const rock = new T.DodecahedronGeometry(0.16, 1)
  const p = rock.attributes.position
  for (let i = 0; i < p.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(p, i)
    v.multiplyScalar(1 + 0.21 * Math.sin(v.x * 21) * Math.cos(v.z * 36) + 0.09 * Math.sin(v.y * 62))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  rock.computeVertexNormals()
  for (let i = 0; i < 112; i++) {
    const x = (rng() - 0.5) * 14,
      z = rng() * 4 - 1.93
    if (Math.abs(x) < 2 && Math.abs(z) < 1) continue
    const b = mesh(g, rock, i % 3 ? snow : concrete, x, 0.042, z)
    b.rotation.set(rng(), rng(), rng())
    b.scale.set(1 + rng() * 1.8, rng(), 0.5 + rng())
  }
  for (const h of [0.36, 0.653]) {
    tube(
      g,
      metal,
      0.033,
      [
        [-8, h, -1.66],
        [-3, h, -1.75],
        [-0.64, h - 0.336, -1.49],
        [0.154, h + 0.033, -1.56],
        [6, h, -1.76],
      ],
      40,
    )
  }
  for (let x = -7; x < 7; x += 1.29) rod(g, metal, 0.041, [x, 0, -1.66], [x + 0.08, 0.709, -1.66])
  const pole = group(g, -2.17, 0, -0.986)
  pole.rotation.z = 0.115
  cylinderPole(pole, metal)
  tube(g, metal, 0.018, [
    [-7, 5.37, -1.8],
    [-3.026, 3.96, -0.94],
    [-0.26, 2.719, -1.36],
    [4.36, 3.93, -1.67],
  ])
  tube(g, metal, 0.012, [
    [-3.027, 3.95, -0.95],
    [-2.55, 2.69, -0.69],
    [-2.7, 2.14, -0.832],
    [-2.58, 1.753, -0.749],
  ])
  light(g, 0x91c8fc, 22, 6.88, -0.236, 3.82, 1.685)
  light(g, 0xffa050, 5.3, 4.8, -1.952, 3.18, -0.96)
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = false
  })
  batch(g)
  return beacon
}
function cylinderPole(pole, metal) {
  rod(pole, metal, 0.049, [0, 0, 0], [0, 3.987, 0], 0.085)
  rod(pole, metal, 0.121, [0, 0, 0], [0, 1.094, 0])
  tube(pole, metal, 0.04, [
    [0, 3.086, 0],
    [0.052, 3.362, 0],
    [0.32, 3.441, 0],
    [0.898, 3.46, 0],
  ])
  box(pole, metal, 0.563, 0.11, 0.208, 0.904, 3.451, 0, 0.048)
  box(pole, glow(0xffb05d, 3.22), 0.489, 0.035, 0.17, 0.904, 3.387, 0, 0.016)
  for (const y of [1.03, 1.25, 1.47]) rod(pole, 0xd0a84b, 0.084, [0, y, 0], [0, y + 0.09, 0])
}
