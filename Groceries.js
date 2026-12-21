import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { group, contact, mesh, plane, box, cylinder, rod, pbr, random, TAU } from './World.js'
import { texture, pack, items, cartonTop, cartonSide, text, rect } from './DecalTextureFactory.js'
import { grid } from './Fabrication.js'
import { finish } from './SurfaceLab.js'
import { assets } from './AssetRegistry.js'

export const size = {
  noodles: [0.565, 0.327, 0.384],
  water: [0.565, 0.327, 0.384],
  rice: [0.558, 0.243, 0.419],
  oil: [0.222, 0.376, 0.178],
  meat: [0.181, 0.108, 0.135],
}
const rng = random(407),
  geometries = new Map()
const red = pbr(0x8c1411, 0.46, 0.06)
function geometry(key, create) {
  if (!geometries.has(key)) geometries.set(key, create())
  return geometries.get(key)
}
function barcode(c, x, y, w, h, rand) {
  for (let i = 0; i < w - 3; i += 3 + rand() * 5) rect(c, x + i, y, 1 + rand() * 3, h, '#231b15')
  text(c, '6  951402   000350', x + w * 0.5, y + h + 13, 19, '#291e13', 600, 'center', w, 'monospace')
}
function wear(c, w, h, r) {
  // Compression lines, scuffs and exposed flutes at folded edges.
  for (let j = 0; j < 4; j++) {
    c.save()
    if (j === 1) {
      c.translate(w, 0)
      c.rotate(Math.PI / 2)
    }
    if (j === 2) {
      c.translate(w, h)
      c.rotate(Math.PI)
    }
    if (j === 3) {
      c.translate(0, h)
      c.rotate(-Math.PI / 2)
    }
    const length = j % 2 ? h : w
    const wash = c.createLinearGradient(0, 0, 0, 54)
    for (const [a, k] of [
      [0, '#1d0a05c2'],
      [0.06, '#27140b68'],
      [0.13, '#e4c4854c'],
      [0.2, '#24120a3c'],
      [1, '#25190400'],
    ])
      wash.addColorStop(a, k)
    rect(c, 0, 0, length, 54, wash)
    for (let i = 0; i < length * 0.85; i++) {
      const x = r() * length,
        scuff = Math.pow(r(), 6)
      rect(c, x, 0, r() * 9 + 0.5, r() * 5 + scuff * 12, r() > 0.18 ? '#c49865a8' : '#28130686')
    }
    for (let i = 0; i < 19; i++) {
      const x = r() * length,
        y = r() * 19,
        dx = (r() - 0.5) * 49,
        dy = r() ** 3 * 78
      for (let k = 0; k < 2; k++) {
        c.strokeStyle = k ? '#44200850' : '#ecc79967'
        c.lineWidth = 1.6 - k * 0.5
        c.beginPath()
        c.moveTo(x + k * 2, y)
        c.lineTo(x + dx * 0.3 + k * 2, y + dy * 0.42)
        c.lineTo(x + dx + k * 2, y + dy)
        c.stroke()
      }
    }
    c.restore()
  }
  for (let j = 0; j < w; j += 14) {
    const wave = c.createLinearGradient(j, 0, j + 14, 0)
    wave.addColorStop(0, '#24060212')
    wave.addColorStop(0.46, '#efd6b20d')
    wave.addColorStop(1, '#26060012')
    c.fillStyle = wave
    c.fillRect(j, 0, 14, h)
  }
  for (let i = 0; i < 4300; i++) {
    const x = r() * w,
      y = r() * h
    c.fillStyle = i % 2 ? '#e7d0973f' : '#180b072e'
    c.fillRect(x, y, 1 + r() ** 6 * 11, r() * 2.5)
  }
}
function cartonAtlas(kind) {
  return texture('six-sided-' + kind, 1728, 1832, (c, w, h, r) => {
    const kraft = '#b08b5d',
      ink = '#3c281b',
      dye = kind === 'water' ? '#174a60' : '#811b11'
    rect(c, 0, 0, w, h, kraft)
    function face(x, y, width, height, draw) {
      c.save()
      c.translate(x, y)
      c.beginPath()
      c.rect(0, 0, width, height)
      c.clip()
      draw()
      wear(c, width, height, r)
      c.restore()
    }
    face(0, 0, 1024, 576, () => {
      c.drawImage(pack(kind).image, 0, 24, 1024, 520)
      rect(c, 0, 24, 1024, 520, '#4823181c')
      rect(c, 0, 548, 1024, 4, dye)
      text(c, '↑  THIS SIDE UP     /     请 勿 重 压      •      防 潮', 36, 560, 14, ink, 700, 'left')
      text(c, 'L08  1402  B / 03', 984, 561, 16, ink, 600, 'right', 240, 'monospace')
      rect(c, 283, 47, 168, 46, '#44160769', 2)
      text(c, '整箱装  × 24', 367, 71, 25, '#e9cea2')
    })
    face(1024, 0, 704, 576, () => {
      rect(c, 0, 0, 704, 576, '#ac885d')
      rect(c, 0, 86, 704, 72, dye)
      text(c, items[kind][0], 37, 125, 47, '#e3c9a7', 800, 'left')
      text(c, '24 × 1', 660, 125, 46, '#e3c9a7', 900, 'right', 163, 'Arial')
      c.drawImage(cartonSide(kind).image, 38, 166, 584, 356, 41, 205, 423, 267)
      rect(c, 41, 205, 423, 267, '#976a304d')
      rect(c, 488, 207, 183, 115, '#d7c3a4')
      barcode(c, 500, 222, 160, 57, r)
      text(c, '↑↑   ☂', 574, 399, 62, ink, 700)
      text(c, '注意防潮  /  小心轻放', 578, 457, 17, ink)
      rect(c, 25, 502, 654, 3, ink)
      text(c, '生产批号    12  03  14    L 08     07:31', 38, 534, 24, ink, 600, 'left', 612, 'monospace')
      rect(c, 237, 27, 230, 48, '#614532', 24)
      rect(c, 241, 34, 222, 37, '#1b140e', 20)
      rect(c, 255, 55, 196, 14, '#4a3524', 7)
    })
    face(0, 576, 1024, 576, () => {
      rect(c, 0, 0, 1024, 576, '#ac8657')
      rect(c, 0, 42, 1024, 143, dye)
      text(c, items[kind][0], 54, 117, 83, '#e1c79b', 800, 'left')
      text(c, '24', 934, 114, 118, '#e1c79b', 900, 'right', 153, 'Impact,sans-serif')
      text(c, '品名　' + items[kind][0] + '    ' + items[kind][1], 53, 232, 36, ink, 800, 'left')
      text(c, '贮存条件　置于阴凉干燥处，避免阳光直射', 54, 291, 24, ink, 600, 'left')
      text(c, '箱体喷码　BJ 1402  /  12 03  •  08:47 B2', 54, 340, 23, ink, 600, 'left')
      rect(c, 48, 382, 927, 3, ink)
      text(c, '↑↑       ☂       ◇', 69, 467, 70, ink, 900, 'left')
      text(c, '封 口 处 请 勿 用 刀', 650, 466, 25, ink)
      rect(c, 672, 204, 302, 156, '#c6ae87')
      barcode(c, 696, 220, 257, 95, r)
      rect(c, 0, 536, 1024, 5, dye)
    })
    face(0, 1152, 1024, 680, () => {
      c.drawImage(cartonTop(kind).image, 0, 0, 1024, 680)
      rect(c, 0, 0, 1024, 680, '#4b291444')
      rect(c, 0, 336, 1024, 9, '#3b1e0f')
      rect(c, 0, 346, 1024, 2, '#e1b367')
      for (let i = 0; i < 15; i++) rect(c, 61 + i * 61, 68, 27, 12, '#e9c9928c')
    })
  })
}
// Edge-biased subdivisions keep the wide printed centre panels flat while
// allowing each corner to collapse independently without splitting the UV seam.
function cartonGeometry(seed, open) {
  return geometry('case' + seed + open, () => {
    const geo = new T.BoxGeometry(1, 1, 1, 12, 10, 10)
    const { position: p, uv } = geo.attributes
    const side = [1024, 0, 704, 576],
      top = [0, 1152, 1024, 680]
    const atlas = [side, side, top, top, [0, 0, 1024, 576], [0, 576, 1024, 576]]
    const rand = random(340 + seed * 83)
    const dents = Array.from({ length: 8 }, () => rand() ** 2)
    const min = new T.Vector3(-0.27, -0.1515, -0.1795),
      max = min.clone().negate()
    const pos = new T.Vector3(),
      inner = new T.Vector3(),
      norm = new T.Vector3()
    const shades = []
    // Compress vertices around bends, retaining flat stock between the bends.
    const spread = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t)
    for (let i = 0; i < p.count; i++) {
      const a = spread(p.getX(i) + 0.5) * 2 - 1,
        b = spread(p.getY(i) + 0.5) * 2 - 1,
        c = spread(p.getZ(i) + 0.5) * 2 - 1
      pos.set(a * 0.282, b * 0.1635, c * 0.1915)
      inner.copy(pos).clamp(min, max)
      norm.subVectors(pos, inner).normalize()
      pos.copy(inner).addScaledVector(norm, 0.012)
      const pressure =
        dents[(a > 0 ? 1 : 0) + (b > 0 ? 2 : 0) + (c > 0 ? 4 : 0)] * Math.pow(Math.abs(a * b * c), 4)
      const buckle = pressure * (0.62 + 0.38 * Math.cos(19 * b - 7 * c + seed))
      pos.x -= a * buckle * 0.029
      pos.z -= c * (pressure * 0.024 + 0.005 * Math.cos(22 * b + 4 * a + seed) * Math.pow(a, 6))
      pos.y -= b * buckle * 0.028
      if (b > 0.93) pos.y += 0.002 * Math.sin(a * 6 + seed) * c * c
      p.setXYZ(i, pos.x, pos.y, pos.z)
      const shade =
        1 - 0.34 * pressure - 0.29 * Math.pow(Math.abs(b), 14) - 0.125 * Math.pow(Math.abs(a * c), 9)
      shades.push(shade, shade, shade)
    }
    // Each of the six box faces has a different number of vertices.
    geo.groups.forEach(({ start, count }, face) => {
      const [x, y, w, h] = atlas[face]
      const used = new Set()
      for (let j = start; j < start + count; j++) {
        const i = geo.index.getX(j)
        if (used.has(i)) continue
        used.add(i)
        const u = spread(uv.getX(i)),
          v = spread(uv.getY(i))
        uv.setXY(i, (x + 3 + u * (w - 6)) / 1728, 1 - (y + 3 + (1 - v) * (h - 6)) / 1832)
      }
    })
    if (open) {
      const { start, count } = geo.groups[2]
      const indices = Array.from(geo.index.array)
      indices.splice(start, count)
      geo.clearGroups()
      geo.setIndex(indices)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
    geo.computeVertexNormals()
    return geo
  })
}

function unpacked(g) {
  const kraft = finish(0xb68a56, 'kraft', 0.95, 0, 1.04)
  const inside = finish(0x674327, 'kraft', 0.99)
  for (const s of [-1, 1]) {
    box(g, inside, 0.541, 0.304, 0.006, 0, 0.163, s * 0.181)
    box(g, inside, 0.006, 0.304, 0.366, s * 0.27, 0.163, 0)
  }
  const flap = (width, depth, x, z, angle, fold) => {
    const pivot = group(g, x, 0.321, z, angle)
    const lip = group(pivot)
    lip.rotation.x = fold
    const sheet = grid(24, 12, (u, v) => [
      (u - 0.5) * width,
      v * depth,
      0.012 * Math.sin(5 * u + v) * v + 0.007 * v * v + 0.006 * Math.sin(14 * u) * v * v,
    ])
    const liner = texture('unsealed', 768, 224, (c, w, h, r) => {
      rect(c, 0, 0, w, h, '#b69162')
      wear(c, w, h, r)
      for (let i = 0; i < 3200; i++)
        rect(c, r() * w, h - r() ** 2 * 25, r() * 7, r() * 3, i % 2 ? '#5029045a' : '#ebce9475')
      text(c, '开 口 处     ↑', 601, 172, 29, '#62361d')
      for (let i = 0; i < 33; i++) rect(c, r() * 164 + 111, 183 + r() * 23, r() * 19, r() * 20, '#e6c68a44')
    })
    const material = finish(liner, 'kraft', 0.87, 0, 1.27)
    material.side = T.DoubleSide
    mesh(lip, sheet, material)
    for (let i = 0; i < 24; i++) {
      const p = sheet.attributes.position
      const at = (k) => [p.getX(300 + k), p.getY(300 + k), p.getZ(300 + k)]
      rod(lip, i % 3 ? kraft : inside, 0.0028, at(i), at(i + 1), 0.0028, 5)
    }
    box(lip, kraft, width, 0.009, 0.01, 0, 0.002, 0)
    if (width > 0.5) box(lip, inside, 0.045, 0.006, 0.003, 0.097, 0.024, 0.005)
  }
  flap(0.55, 0.144, 0, 0.187, 0, 2.06)
  flap(0.55, 0.15, 0, -0.187, Math.PI, 0.46)
  flap(0.371, 0.139, -0.278, 0, -Math.PI / 2, 1.1)
  flap(0.371, 0.12, 0.278, 0, Math.PI / 2, 0.76)
  const map = texture('single-noodles', 512, 576, (ctx, w, h, r) => {
    rect(ctx, 0, 0, w, h, '#ae150c')
    ctx.drawImage(pack('noodles').image, 0, 95, 512, 380)
    text(ctx, '经典红烧   •   香辣浓汤', 256, 66, 29, '#ffcf6a')
    for (const y of [0, h - 40]) for (let x = 0; x < w; x += 4) rect(ctx, x, y, 2, 40, '#f38339')
    for (let i = 0; i < 750; i++) rect(ctx, r() * w, r() * h, r() * 3, 1, '#f3c38350')
  })
  const wrap = finish(map, 'lacquer', 0.39, 0.15, 0.71)
  wrap.side = T.DoubleSide
  const packet = geometry('sealed-pouch', () => {
    const pouch = grid(28, 20, (u, v) => {
      const a = Math.PI * (u - 0.5) * 2
      const seal = Math.min(1, Math.min(v, 1 - v) * 6)
      return [
        Math.sin(a) * 0.087 * (1.08 - 0.15 * seal),
        (v - 0.5) * 0.249 + 0.003 * Math.sin(15 * a) * v,
        0.036 * Math.cos(a) * seal + 0.004 * Math.sin(a * 7 + v * 9),
      ]
    })
    const uv = pouch.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + 0.5 * Math.sin(TAU * (uv.getX(i) - 0.5)))
    return pouch
  })
  const rand = random(37)
  for (let row = 0; row < 4; row++)
    for (let i = -1; i < 2; i++) {
      const bag = mesh(g, packet, wrap, i * 0.176, 0.283 + rand() * 0.05, (row - 1.5) * 0.083)
      bag.rotation.set(-0.24 + rand() * 0.22, rand() * 0.13, rand() * 0.16 - 0.08)
      bag.userData.tint = 0.8 + rand() * 0.27
    }
  const peeled = grid(4, 30, (u, v) => [
    (u - 0.5) * 0.045 - 0.165,
    0.251 + 0.045 * Math.sin(v * 3.79),
    0.306 + v * 0.067,
  ])
  const torn = finish(0xa88851, 'tape', 0.37, 0, 1.02)
  torn.side = T.DoubleSide
  mesh(g, peeled, torn)
}
function tape() {
  const map = texture('wrinkled-seal', 512, 128, (c, w, h, r) => {
    rect(c, 0, 0, w, h, '#caa76c')
    for (let i = 0; i < 400; i++)
      rect(c, w * r(), h * r(), r() * 152, 0.2 + r() * 2, i % 2 ? '#faeab745' : '#4c351327')
    for (let i = 0; i < 50; i++) rect(c, w * r(), r() * 12, 1 + r() * 2, r() * 80, '#ffdf9724')
    rect(c, 0, 0, w, 4, '#edd1a0')
    rect(c, 0, h - 3, w, 3, '#593a22')
  })
  const m = finish(map, 'tape', 0.34, 0.03, 0.6, 1, 0.25)
  m.transparent = true
  m.opacity = 0.39
  m.depthWrite = false
  return m
}
export function carton(g, kind, variant, open = false) {
  const paper = finish(cartonAtlas(kind), 'kraft', 0.96, 0, 0.63, 1.88, 2)
  paper.vertexColors = true
  const carton = mesh(g, cartonGeometry(Math.floor(variant * 6), open), paper, 0, 0.1635, 0)
  carton.userData.tint = 0.83 + rng() * 0.18
  if (open) return unpacked(g)
  const adhesive = tape()
  const seal = geometry('ripple', () =>
    grid(24, 6, (u, v) => [
      (u - 0.5) * 0.55,
      0.328 + 0.001 * Math.sin(61 * u + 7 * v),
      (0.5 - v) * 0.065 + 0.003 * Math.cos(u * 6),
    ]),
  )
  mesh(g, seal, adhesive).castShadow = false
  for (const s of [-1, 1])
    plane(g, adhesive, 0.064, 0.073, s * 0.2828, 0.286, 0, (s * Math.PI) / 2).rotation.z = s * 1.57
  g.rotation.z = (variant - 0.5) * 0.028
  g.rotation.y = (variant - 0.5) * 0.077
  if (variant < 0.26) {
    g.rotation.y = Math.PI
  } else if (variant > 0.71) {
    const strip = finish(0xbeaf87, 'sack', 0.71, 0, 0.55)
    for (const x of [-0.219, 0.219]) {
      box(g, strip, 0.012, 0.326, 0.388, x, 0.164, 0, 0.001)
    }
  }
  if (variant > 0.53 && variant < 0.82) {
    const tracking = texture('lot', 320, 192, (c, w, h, r) => {
      rect(c, 0, 0, w, h, '#cfbf9d')
      text(c, '惠万家   物流中心', 160, 31, 26, '#221b17')
      barcode(c, 21, 58, 276, 75, r)
    })
    plane(g, tracking, 0.103, 0.063, 0.193, 0.269, 0.1926).rotation.z = rng() * 0.21 - 0.09
  }
}
// The bag is sewn across both short ends. Sweep a flattened section along
// its length, pinching the ends to a hem and pulling wrinkles into the folds.
function sackGeometry(seed) {
  return geometry('sack' + seed, () => {
    const geo = new T.BufferGeometry(),
      p = [],
      uv = [],
      indices = [],
      colors = []
    const nx = 34,
      nt = 36
    const round = (n) => Math.sign(n) * Math.abs(n) ** 0.61
    for (let i = 0; i <= nx; i++) {
      const u = (i / nx) * 2 - 1
      const tension = Math.abs(u) ** 4
      const depth = 1 - 0.075 * tension
      const taper = 1 - 0.966 * Math.abs(u) ** 8
      for (let j = 0; j <= nt; j++) {
        const f = j / nt,
          angle = TAU * (f - 0.25)
        const a = round(Math.sin(angle)),
          b = round(Math.cos(angle))
        const fold = 0.009 * Math.sin(24 * u + 2.1 * a + seed) + 0.004 * Math.cos(43 * u + 2.5 * a - seed)
        const cloth = 0.003 * Math.cos(14 * b + u * 6 + seed) + 0.004 * Math.sin(7 * u + seed + 3 * b)
        const wrinkle = fold * (0.18 + tension * 1.11) + cloth
        const x = u * 0.276 + 0.004 * Math.sin(b * 7 + seed) * tension
        const y =
          a * (0.119 + wrinkle) * taper + 0.005 * tension * b + 0.004 * Math.sin(5 * b + seed) * tension
        const z = b * (0.199 * depth + wrinkle + 0.006 * Math.sin(5 * u + seed))
        p.push(x, Math.max(-0.121, y), z)
        uv.push(i / nx, f)
        const ao = 0.82 + 0.16 * (1 - tension) + 0.042 * a + wrinkle * 4
        colors.push(ao, ao, ao)
        if (i * j) {
          const k = i * (nt + 1) + j
          indices.push(k - nt - 2, k - nt - 1, k, k - nt - 2, k, k - 1)
        }
      }
    }
    for (const offset of [0, nx * (nt + 1)])
      for (let j = 1; j < nt; j++) indices.push(offset, offset + j, offset + j + 1)
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  })
}
function sack(g) {
  const label = texture('woven-rice-bag', 1024, 1728, (c, w, h, r) => {
    rect(c, 0, 0, w, h, '#c8bea0')
    rect(c, 82, 0, 860, h, '#d5d1c7')
    for (const x of [53, 938]) rect(c, x, 0, 33, h, '#174234')
    for (const base of [432, 1296]) {
      c.save()
      c.translate(w * 0.5, base)
      if (base < 500) c.rotate(Math.PI)
      rect(c, -408, -119, 816, 238, '#1d4633', 5)
      rect(c, -388, -107, 776, 4, '#c7a963')
      text(c, '东北长粒香大米', -77, -12, 91, '#ead59b', 900, 'center', 590, 'serif')
      text(c, '东 北 黑 土 地    /    一 级 粳 米', -79, 63, 24, '#ddd1a2', 600)
      rect(c, 247, -98, 132, 196, '#9e3720', 4)
      text(c, '10', 313, -19, 82, '#ecdfbf', 800, 'center', 106, 'Arial')
      text(c, '千 克', 313, 53, 31, '#ecdfbf')
      c.restore()
    }
    c.drawImage(pack('rice').image, 61, 625, 902, 470)
    for (const x of [28, 997]) {
      rect(c, x - 6, 0, 12, h, '#896f41')
      for (let y = 0; y < h; y += 17) rect(c, x - 4, y, 8, 13, '#e0c689')
    }
    for (let i = 0; i < 27000; i++)
      rect(c, r() * w, r() * h, 1 + r() * 6, 1.3, i % 2 ? '#271e0c27' : '#ece8df27')
  })
  const fabric = finish(label, 'sack', 0.87, 0, 1.07, 1.82, 3.32)
  fabric.vertexColors = true
  fabric.side = T.DoubleSide
  const m = mesh(g, sackGeometry(Math.floor(rng() * 4)), fabric, 0, 0.121, 0)
  m.userData.tint = 0.9 + rng() * 0.1
  g.rotation.y = (rng() - 0.5) * 0.133
  g.rotation.z = (rng() - 0.5) * 0.029
}
function oil(g) {
  const amber = texture('honey', 512, 512, (c, w, h, r) => {
    const band = c.createLinearGradient(0, 0, 0, h)
    for (const [t, k] of [
      [0, '#583006'],
      [0.075, '#d79932'],
      [0.14, '#f8b43a'],
      [0.25, '#8a4208'],
      [0.69, '#d37b0d'],
      [0.87, '#ffca47'],
      [1, '#512605'],
    ])
      band.addColorStop(t, k)
    rect(c, 0, 0, w, h, band)
    for (let j = 0; j < 26; j++) {
      const x = (j * w) / 26
      rect(c, x, 0, 3, h, '#59270639')
      rect(c, x + 4, 0, 2, h, '#fff0a452')
    }
    for (let i = 0; i < 380; i++) rect(c, r() * w, r() * h, 1, 1 + r() * 21, '#ffdd8d53')
  })
  const resin = finish(amber, 'lacquer', 0.255, 0.09, 0.33)
  const vessel = geometry('pet', () => {
    const profile = [
      [0.068, 0],
      [0.088, 0.008],
      [0.095, 0.02],
      [0.095, 0.032],
      [0.089, 0.039],
      [0.094, 0.045],
      [0.094, 0.057],
      [0.088, 0.064],
      [0.089, 0.19],
      [0.096, 0.2],
      [0.095, 0.211],
      [0.089, 0.217],
      [0.096, 0.224],
      [0.096, 0.238],
      [0.091, 0.251],
      [0.06, 0.278],
      [0.039, 0.286],
      [0.037, 0.313],
    ]
    const geo = new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      32,
    )
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, geo.attributes.position.getY(i) / 0.313)
    return geo
  })
  mesh(g, vessel, resin)
  const sleeve = geometry(
    'oil-label',
    () => new T.CylinderGeometry(0.0908, 0.0908, 0.123, 32, 1, true, -0.88, 1.76),
  )
  mesh(g, sleeve, finish(pack('oil'), 'lacquer', 0.58, 0, 0.47), 0, 0.13, 0)
  const cap = geometry('ribbed-cap', () => {
    const geo = new T.CylinderGeometry(0.042, 0.042, 0.03, 48),
      p = geo.attributes.position
    for (let i = 0; i < 98; i++)
      if ((i % 49) % 2) p.setXYZ(i, p.getX(i) * 0.943, p.getY(i), p.getZ(i) * 0.943)
    geo.computeVertexNormals()
    return geo
  })
  mesh(g, cap, red, 0, 0.319, 0)
  cylinder(g, red, 0.046, 0.008, 0, 0.296, 0, 0.046, 24)
  for (const s of [-1, 1]) rod(g, red, 0.008, [s * 0.046, 0.299, 0], [s * 0.056, 0.365, 0], 0.009, 8)
  box(g, red, 0.12, 0.018, 0.021, 0, 0.366, 0, 0.005)
  g.rotation.y = (rng() - 0.5) * 0.56
}
function tin(g) {
  const rim = finish(0xb6a684, 'brushed', 0.42, 0.82, 0.67)
  const paper = finish(pack('meat'), 'lacquer', 0.62, 0.12, 0.53)
  const seed = Math.floor(3 * rng())
  const shape = geometry('can' + seed, () => {
    const body = new RoundedBoxGeometry(0.176, 0.101, 0.134, 2, 0.018)
    const p = body.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      p.setZ(i, z * (1 - 0.068 * Math.exp(-((y * 46 - 1.5) ** 2) - (x * 14 + seed - 1) ** 2)))
    }
    return body
  })
  g.rotation.y = (rng() - 0.5) * 0.127
  mesh(g, shape, paper, 0, 0.052, 0).userData.tint = 0.84 + rng() * 0.17
  const lid = geometry('lid', () => new RoundedBoxGeometry(0.18, 0.036, 0.137, 1, 0.017).scale(1, 0.177, 1))
  for (const y of [0.004, 0.102]) mesh(g, lid, rim, 0, y, 0)
  const stamp = geometry('press', () =>
    new RoundedBoxGeometry(0.146, 0.018, 0.104, 1, 0.009).scale(1, 0.14, 1),
  )
  mesh(g, stamp, finish(0x887c5c, 'brushed', 0.34, 0.74), 0, 0.1056, 0)
  const pull = box(g, rim, 0.028, 0.003, 0.013, 0.035, 0.107, 0)
  pull.castShadow = false
  const tab = geometry('pull', () => new T.TorusGeometry(0.012, 0.0027, 4, 14).scale(1, 1.5, 1))
  mesh(g, tab, rim, 0.053, 0.107, 0).rotation.x = Math.PI / 2
}
export function product(parent, kind, x, y, z, open = false) {
  const g = group(parent, x + (rng() - 0.5) * 0.008, y, z + (rng() - 0.5) * 0.015, (rng() - 0.5) * 0.048)
  const variant = rng()
  if (kind === 'noodles') assets.place('noodles', g, size.noodles, (o) => carton(o, kind, variant, open))
  if (kind === 'water') carton(g, kind, variant)
  if (kind === 'rice') {
    sack(g)
    contact(g, 0.84, 0.61, 0, 0.002, 0, 0.92)
  }
  if (kind === 'oil') {
    oil(g)
    contact(g, 0.304, 0.294, 0, 0.002, 0, 0.86)
  }
  if (kind === 'meat') tin(g)
}
