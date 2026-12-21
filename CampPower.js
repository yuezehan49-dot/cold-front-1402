import * as T from 'three'
import { box, group, rod, plane, ring, glow, mesh, contact, ellipsoid, pbr, random } from './World.js'
import { enamel, stud, grid } from './Fabrication.js'
import { finish } from './SurfaceLab.js'
import { texture, text, rect, PAPER } from './DecalTextureFactory.js'

function lcd() {
  const map = texture('station-controller', 896, 374, (c, w, h) => {
    rect(c, 0, 0, w, h, '#03141b')
    const ink = '#96e6f5'
    c.lineWidth = 12
    c.strokeStyle = '#4bbbc5'
    c.beginPath()
    c.arc(221, 190, 164, 0.71 * Math.PI, 2.29 * Math.PI)
    c.stroke()
    for (let i = 0; i < 25; i++) {
      c.save()
      c.translate(221, 190)
      c.rotate(i * 0.2 - 2.4)
      rect(c, -4, -145, 8, 17, ink)
      c.restore()
    }
    text(c, '100%', 219, 196, 105, ink, 800, 'center', 246, 'Arial')
    text(c, '剩余电量', 222, 319, 36, ink, 600)
    for (const [y, name, power] of [
      [86, '输入', '0000'],
      [210, '输出', '1680'],
    ]) {
      text(c, name, 490, y, 36, ink)
      text(c, power + ' W', 690, y, 79, ink, 700, 'center', 291, 'monospace')
    }
    rect(c, 444, 147, 403, 3, '#196c7d')
    text(c, 'AC   220 V     50 Hz', 646, 319, 38, '#68cea4', 700)
  })
  return new T.MeshBasicMaterial({ map, color: new T.Color(1.28, 1.49, 1.58) })
}

export function powerStation(g) {
  const orange = enamel(0xc95b20, 0.15, 0.65),
    shell = enamel(0x393b3a, 0.2, 0.62),
    rubber = finish(0x222527, 'stone', 0.82, 0.01, 0.72),
    voidMat = pbr(0x060707, 0.96),
    steel = finish(0x989795, 'brushed', 0.34, 0.72),
    alloy = enamel(0x626669, 0.46, 0.71)
  box(g, rubber, 0.416, 0.313, 0.276, 0, 0.18, 0, 0.026)
  box(g, shell, 0.367, 0.054, 0.259, 0, 0.319, 0, 0.021)
  for (const s of [-1, 1]) {
    const x = s * 0.179
    box(g, orange, 0.066, 0.306, 0.292, x, 0.18, 0, 0.019)
    box(g, rubber, 0.082, 0.047, 0.297, x, 0.024, 0, 0.011)
    box(g, rubber, 0.072, 0.052, 0.299, x, 0.316, 0, 0.013)
    for (const y of [0.057, 0.273, 0.318]) stud(g, voidMat, steel, x, y, 0.15, 0.0064)
    box(g, orange, 0.049, 0.114, 0.066, s * 0.153, 0.361, 0, 0.015)
    box(g, shell, 0.053, 0.052, 0.085, s * 0.153, 0.34, 0, 0.011)
    // Deep ventilation slots with angled fins in the side and front recesses.
    box(g, voidMat, 0.007, 0.188, 0.205, s * 0.211, 0.17, 0, 0.003)
    for (let i = -6; i <= 6; i++) {
      box(g, alloy, 0.008, 0.164, 0.005, s * 0.215, 0.17, i * 0.014).rotation.y = 0.25
      box(g, rubber, 0.032, 0.004, 0.009, x, i * 0.013 + 0.167, 0.148, 0.0018).rotation.x = 0.48
    }
    box(g, voidMat, 0.036, 0.175, 0.004, x, 0.167, 0.146, 0.002)
    for (const z of [-0.118, 0.118]) box(g, shell, 0.018, 0.25, 0.019, s * 0.21, 0.18, z, 0.006)
    for (let i = 0; i < 3; i++)
      box(g, rubber, 0.024, 0.005, 0.174, s * (0.112 - i * 0.022), 0.345, 0, 0.002)
  }
  rod(g, orange, 0.029, [-0.166, 0.401, 0], [0.166, 0.401, 0], 0.029, 24)
  rod(g, rubber, 0.032, [-0.116, 0.401, 0], [0.116, 0.401, 0], 0.032, 24)
  for (let i = -9; i <= 9; i++)
    rod(g, shell, 0.033, [0.011 * i, 0.401, 0], [0.011 * i + 0.004, 0.401, 0], 0.033, 24)
  box(g, alloy, 0.292, 0.274, 0.019, 0, 0.176, 0.141, 0.009)
  box(g, shell, 0.286, 0.264, 0.018, 0, 0.176, 0.146, 0.009)
  for (const x of [-0.13, 0.13])
    for (const y of [0.058, 0.294]) stud(g, voidMat, steel, x, y, 0.155, 0.0048)
  box(g, voidMat, 0.197, 0.091, 0.013, 0, 0.239, 0.156, 0.006)
  plane(g, lcd(), 0.182, 0.077, 0, 0.239, 0.163)
  const plate = texture('power-plate', 896, 120, (c, w, h) => {
    rect(c, 0, 0, w, h, '#24282a')
    text(c, '远山  /  P2400', 32, 64, 69, PAPER, 700, 'left', 465)
    text(c, 'LiFePO₄   2048 Wh', 854, 65, 39, '#df985a', 700, 'right', 335)
  })
  plane(g, plate, 0.22, 0.03, 0, 0.065, 0.156)
  for (const s of [-1, 1]) {
    const port = group(g, s * 0.067, 0.13, 0.157)
    box(port, rubber, 0.106, 0.089, 0.016, 0, 0, 0, 0.009)
    box(port, voidMat, 0.092, 0.075, 0.009, 0, 0, 0.01, 0.004)
    box(port, alloy, 0.083, 0.067, 0.009, 0, 0, 0.013, 0.004)
    box(port, voidMat, 0.008, 0.021, 0.004, 0, 0.014, 0.018)
    for (const d of [-1, 1])
      box(port, voidMat, 0.008, 0.02, 0.004, d * 0.019, -0.011, 0.018).rotation.z = d * 0.5
    rod(g, voidMat, 0.019, [s * 0.118, 0.239, 0.153], [s * 0.118, 0.239, 0.167], 0.019, 24)
    rod(g, shell, 0.015, [s * 0.118, 0.239, 0.164], [s * 0.118, 0.239, 0.17], 0.015, 24)
    ring(g, s === 1 ? glow(0x68cba7, 1.25) : orange, 0.012, 0.0016, s * 0.118, 0.239, 0.17).rotation.x = 0
  }
  rod(g, rubber, 0.032, [-0.067, 0.13, 0.176], [-0.067, 0.13, 0.22], 0.035, 28)
  for (let i = 0; i < 6; i++)
    rod(g, shell, 0.014, [-0.067, 0.13, 0.22 + i * 0.006], [-0.067, 0.13, 0.224 + i * 0.006], 0.014, 20)
}

// Creased cotton serving cloth, used seasoning sachet, water rings and stray garnish.
export function placeSetting(table) {
  const rand = random(77)
  const stripe = texture('cotton-check', 512, 512, (c, w, h, r) => {
    rect(c, 0, 0, w, h, '#b6a788')
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 512; j += 102) {
        rect(c, j, 0, 36, 512, '#541e1988')
        rect(c, j + 42, 0, 5, 512, '#552023aa')
        rect(c, j + 56, 0, 3, 512, '#552023aa')
      }
      c.transform(0, 1, 1, 0, 0, 0)
    }
    for (let i = 0; i < 39000; i++) rect(c, r() * w, r() * h, 2, 3, '#331b0d2d')
  })
  const towel = group(table, -0.806, 0.002, 0.045, -0.155)
  const cloth = grid(55, 62, (u, v) => {
    const x = u - 0.5,
      z = 0.5 - v
    const f = Math.max(0, Math.abs(x) * 2 - 0.61) + Math.pow(1 - v, 7)
    return [
      x * 0.51 + 0.009 * Math.sin(10 * v + u),
      0.001 + f * (0.009 + 0.007 * Math.sin(33 * u + v * 3) + 0.002 * Math.cos(77 * v)),
      z * 0.74 + 0.007 * Math.sin(u * 9),
    ]
  })
  mesh(towel, cloth, finish(stripe, 'sack', 0.94, 0, 1.12, 2, 3))
  const wrap = texture('spice-bag', 512, 768, (c, w, h, r) => {
    rect(c, 0, 0, w, h, '#a91c0c')
    for (const y of [0, 700]) {
      rect(c, 0, y, w, 68, '#a47e41')
      for (let x = 0; x < w; x += 6) rect(c, x, y, 2, 68, '#5a350e8f')
    }
    rect(c, 22, 96, 468, 582, '#ecb95e', 44)
    rect(c, 30, 104, 452, 566, '#791508', 40)
    text(c, '老灶坊', 256, 184, 72, '#e9b769')
    text(c, '香辣', 256, 334, 186, '#f5d184', 900, 'center', 410, 'STKaiti')
    text(c, '火锅蘸料', 256, 483, 92, '#ebcb8a')
    text(c, '川味  ·  净含量 60g', 256, 604, 36, '#edd9ad')
  })
  const pkt = group(table, -0.759, 0.011, 0.241, 0.39)
  mesh(
    pkt,
    grid(32, 38, (u, v) => {
      const p = Math.sin(u * Math.PI) * Math.sin(v * Math.PI)
      return [
        (u - 0.5) * 0.143,
        0.007 + p * (0.014 + 0.004 * Math.sin(u * 17 + v * 15)) + 0.002 * Math.sin(36 * u + 4 * v),
        (0.5 - v) * 0.2 + 0.012 * Math.max(0, u - 0.62) * Math.cos(65 * u),
      ]
    }),
    finish(wrap, 'lacquer', 0.38, 0.36, 0.98),
  )
  contact(pkt, 0.234, 0.286, 0, 0.002, 0, 0.82)
  const spoon = group(table, -0.935, 0.025, 0.171, -0.34),
    chrome = finish(0xbcbfc1, 'brushed', 0.23, 0.85)
  mesh(
    spoon,
    grid(36, 12, (u, v) => [
      0.032 * v * Math.sin(6.283 * u),
      0.014 * v * v,
      -0.049 * v * Math.cos(6.283 * u),
    ]),
    chrome,
  ).rotation.z = -0.16
  rod(spoon, chrome, 0.008, [0, 0.01, 0.045], [0, 0.004, 0.194], 0.005, 12).scale.x *= 1.5
  const rest = group(table, 0.457, 0.011, 0.165, -0.34)
  box(rest, pbr(0x37515a, 0.25), 0.092, 0.022, 0.026, 0, 0, 0, 0.009)
  for (let i = 0; i < 2; i++)
    rod(table, 0x532615, 0.006, [0.406 + i * 0.024, 0.037, 0.047], [0.53 + i * 0.024, 0.007, 0.432], 0.003)
  const ringMap = texture('condensation', 256, 256, (c, w, h, r) => {
    for (let i = 0; i < 1440; i++) {
      const a = r() * Math.PI * 2,
        l = 94 + 8 * r() + Math.sin(4 * a) * 3
      rect(c, 128 + Math.sin(a) * l, 128 + Math.cos(a) * l, 3, 3, '#50271446')
    }
  })
  const wet = new T.MeshStandardMaterial({
    map: ringMap,
    transparent: true,
    depthWrite: false,
    roughness: 0.14,
  })
  for (const [x, z] of [
    [-0.4, 0.303],
    [0.74, 0.282],
  ])
    plane(table, wet, 0.15, 0.15, x, 0.002, z, 0, -Math.PI / 2)
  const oil = pbr(0x8d330e, 0.18),
    leaf = pbr(0x475321, 0.57)
  for (let i = 0; i < 42; i++) {
    const x = rand() - 0.5,
      z = rand() - 0.5
    ellipsoid(
      table,
      i % 4 ? oil : leaf,
      0.002 + rand() * 0.005,
      0.0017,
      0.002 + rand() * 0.006,
      0.72 + x * 0.32,
      0.003,
      0.287 + z * 0.294,
      8,
    )
  }
}
