import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { assets } from './AssetRegistry.js'
import { mesh, box, rod, group, pbr, contact, random } from './World.js'
import { texture, rect, text } from './DecalTextureFactory.js'
import { grid } from './Fabrication.js'
import { clouds, finish } from './SurfaceLab.js'

function patrolPaint(patrol) {
  // Side graphic projected onto the original curved door skins.
  const map = texture('motor-pool-' + patrol, 2048, 768, (c, w, h, r) => {
    rect(c, 0, 0, w, h, patrol ? '#b8bdbe' : '#583a31')
    if (patrol) {
      rect(c, 0, 493, w, 51, '#1a3356')
      rect(c, 0, 481, w, 6, '#325378')
      text(c, '公 安', 1112, 416, 101, '#0f263d', 900, 'center', 259)
      text(c, '巡 逻   0 1 7', 1112, 518, 24, '#bccbca', 700)
      text(c, '110', 688, 421, 66, '#243652', 900, 'center', 240, 'Arial')
      for (let k = 0; k < 4; k++) rect(c, 770 + k * 21, 481, 14, 63, '#aab6be')
    }
    for (let j = 0; j < 4700; j++) {
      const x = r() * w,
        y = r() * h
      rect(c, x, y, r() * 3, r() ** 5 * 123, j % 3 ? '#150d0b14' : '#e7e8de17')
    }
    for (let j = 0; j < 13000; j++) {
      const x = r() * w,
        y = h - r() ** 2 * 363
      rect(c, x, y, 1 + r() * 8, r() * 5, '#30261e36')
    }
  })
  return finish(map, 'lacquer', 0.57, 0.26, 0.58, 3, 2)
}

// Expand quantized attributes into local metres before bending the body.
// The root of each original vehicle faces +Z, the road props face +X.
function panels(node, scale, patrol) {
  const src = node.geometry
  const geo = new T.BufferGeometry()
  geo.setIndex(src.index)
  for (const name of ['position', 'normal', 'uv']) {
    const a = src.attributes[name]
    if (!a) continue
    const out = new Float32Array(a.count * a.itemSize)
    for (let i = 0; i < a.count; i++)
      for (let j = 0; j < a.itemSize; j++) out[a.itemSize * i + j] = a.getComponent(i, j)
    geo.setAttribute(name, new T.BufferAttribute(out, a.itemSize))
  }
  const mat = new T.Matrix4().makeRotationY(Math.PI / 2).scale(new T.Vector3(scale, scale, scale))
  geo.applyMatrix4(mat.multiply(node.matrixWorld))
  const { position: p, normal: n } = geo.attributes
  const paint = node.material.name.startsWith('Paint')
  const glass = node.material.name.startsWith('Glass')
  const plate = node.material.name === 'Plate'
  const uv = paint || glass || plate ? new T.BufferAttribute(new Float32Array(p.count * 2), 2) : null
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (paint) uv.setXY(i, 0.5 + (z >= 0 ? x : -x) / 4.68, y / 1.42)
    if (plate)
      uv.setXY(
        i,
        0.5 - (Math.sign(x) * z) / 0.45,
        0.5 + (y - (x > 0 ? (patrol ? 0.359 : 0.463) : patrol ? 0.692 : 0.786)) / 0.108,
      )
    if (glass) {
      const screen = Math.abs(n.getX(i)) > 0.28
      uv.setXY(
        i,
        screen ? 0.5 + z / 1.38 : 0.5 + x / 2.65,
        (y - (patrol ? 0.84 : 0.968)) / (patrol ? 0.39 : 0.585),
      )
    }
    // Depress the impact corner and buckle the hood in the same space
    // as the grille, headlight shells, window seams and trim.
    const f = T.MathUtils.smoothstep(x, 1.36, 2.17) * T.MathUtils.smoothstep(y, 0.13, 0.78)
    const crumple = f * (0.55 + 0.45 * Math.sin(z * 3 + 0.1))
    const dent = 0.038 * Math.exp(-((x + 0.7) ** 2 + (y - 0.52) ** 2) * 24) * Math.sign(z)
    p.setXYZ(
      i,
      x - 0.194 * crumple,
      y - crumple * (0.125 + 0.04 * Math.sin(14 * x + 9 * z)),
      z - dent - 0.043 * crumple,
    )
  }
  if (uv) geo.setAttribute('uv', uv)
  return geo
}

// Orthographically rasterise body triangles onto a small height field. Snow
// can settle on the actual bonnet, boot and roof without masking the windows.
function accumulation(parent, parts, snow, patrol) {
  const nx = 240,
    nz = 105,
    stride = nx + 1
  const heights = new Float32Array(stride * (nz + 1))
  const half = 2.38,
    side = 1.12
  for (const geom of parts) {
    const pos = geom.attributes.position,
      idx = geom.index.array
    const point = (k) => [
      ((pos.getX(k) / half + 1) * nx) / 2,
      ((1 - pos.getZ(k) / side) * nz) / 2,
      pos.getY(k),
    ]
    for (let j = 0; j < idx.length; j += 3) {
      const ia = idx[j],
        ib = idx[j + 1],
        ic = idx[j + 2]
      if (Math.max(pos.getY(ia), pos.getY(ib), pos.getY(ic)) < 0.56) continue
      const [a, b, h] = point(ia),
        [x, y, k] = point(ib),
        [w, z, l] = point(ic)
      const det = (x - a) * (z - b) - (w - a) * (y - b)
      if (Math.abs(det) < 1e-6) continue
      const x0 = Math.max(0, Math.ceil(Math.min(a, x, w))),
        x1 = Math.min(nx, Math.max(a, x, w))
      const z0 = Math.max(0, Math.ceil(Math.min(y, b, z))),
        z1 = Math.min(nz, Math.max(y, b, z))
      for (let v = z0; v <= z1; v++)
        for (let u = x0; u <= x1; u++) {
          const s = ((u - a) * (z - b) - (v - b) * (w - a)) / det,
            t = ((x - a) * (v - b) - (u - a) * (y - b)) / det
          if (s < -0.001 || t < -0.001 || s + t > 1.001) continue
          const i = v * stride + u
          heights[i] = Math.max(heights[i], h + (k - h) * s + (l - h) * t)
        }
    }
  }
  const noise = clouds(256, patrol ? 512 : 778, 8, 0.57),
    cover = new Float32Array(heights.length)
  for (let j = 1; j < nz; j++)
    for (let i = 1; i < nx; i++) {
      const id = i + j * stride,
        h = heights[id]
      if (h < (patrol ? 0.58 : 0.69)) continue
      const slope = Math.hypot(
        heights[id - 1] - heights[id + 1],
        heights[id - stride] - heights[id + stride],
      )
      const x = ((i / nx) * 2 - 1) * half,
        z = (1 - (2 * j) / nz) * side
      const irregular = noise[i + j * 256]
      const drift = 0.038 + irregular * 0.116
      const opening =
        T.MathUtils.smoothstep(x + irregular * 0.38, 0, 0.12) *
        (1 - T.MathUtils.smoothstep(x - 0.11 * z * z + irregular * 0.28, 0.545, 0.74))
      const exposedGlass =
        opening * (1 - T.MathUtils.smoothstep(Math.abs(z) + irregular * 0.31, 0.51, 0.64))
      const steep = T.MathUtils.smoothstep(slope, 0.009, 0.035)
      cover[id] = drift * (1 - steep) * (1 - exposedGlass)
    }
  // Taper the snow into bare metal at panel boundaries.
  const raw = cover.slice()
  for (let j = 1; j < nz; j++)
    for (let i = 1; i < nx; i++) {
      const k = i + j * stride
      cover[k] = raw[k] * 0.55 + 0.1125 * (raw[k - 1] + raw[k + 1] + raw[k - stride] + raw[k + stride])
    }
  const cap = grid(nx, nz, (u, v, i, j) => {
    const id = i + stride * j
    return [(u * 2 - 1) * half, heights[id] + (cover[id] > 0.005 ? cover[id] : -0.007), (1 - v * 2) * side]
  })
  const idx = cap.index.array,
    faces = []
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i],
      b = idx[i + 1],
      c = idx[i + 2]
    if (
      cover[a] + cover[b] + cover[c] > 0.031 &&
      Math.max(heights[a], heights[b], heights[c]) - Math.min(heights[a], heights[b], heights[c]) < 0.051
    )
      faces.push(a, b, c)
  }
  cap.setIndex(faces)
  cap.computeVertexNormals()
  mesh(parent, cap, snow)
  return heights[Math.round(((1 - 0.34 / half) * nx) / 2) + Math.floor(nz / 2) * stride]
}

export function parkedCar(parent, patrol, snow, metal, brokenGlass) {
  const car = assets.instance(patrol ? 'patrol' : 'wreck')
  if (!car) return null
  car.scene.updateMatrixWorld(true)
  const paint = patrolPaint(patrol)
  const plate = texture('plate-' + patrol, 768, 184, (c, w, h) => {
    const ink = patrol ? '#1d2632' : '#c1c7c9'
    rect(c, 0, 0, w, h, patrol ? '#babdba' : '#264775')
    c.strokeStyle = ink
    c.lineWidth = 8
    c.strokeRect(12, 12, w - 24, h - 24)
    text(c, patrol ? '滨 A·3017 警' : '滨 A·2618K', 384, 96, 115, ink, 800, 'center', 681)
  })
  const glass = brokenGlass.clone()
  glass.roughness = 0.348
  glass.metalness = 0.31
  glass.side = T.DoubleSide
  glass.map = brokenGlass.map
  glass.color.setScalar(1.75)
  const underSnow = [],
    bins = new Map()
  const rng = random(patrol ? 771 : 351)
  car.scene.traverse((node) => {
    if (!node.isMesh) return
    const name = node.material.name,
      geometry = panels(node, patrol ? 0.867 : 0.88, patrol)
    let mat = node.material
    if (name.startsWith('Paint')) {
      mat = paint
      underSnow.push(geometry)
    } else if (name.startsWith('Glass')) {
      mat = glass
      underSnow.push(geometry)
    } else if (name === 'Plate') {
      mat = finish(plate, 'brushed', 0.53, 0.26)
    } else if (mat.emissive.getHex() !== 0 || /^LED|^Lamp|Screens/.test(name)) {
      mat = mat.clone()
      mat.emissiveIntensity = name === 'LED_Red' ? 0.15 : 0
    }
    // Combine repeated tyres, trim and small mechanical parts. Keep all
    // textured parts on their own original material, including upholstery.
    const key = mat.uuid
    if (!bins.has(key)) bins.set(key, { mat, parts: [] })
    bins.get(key).parts.push(geometry)
  })
  for (const { parts, mat } of bins.values()) {
    const geom = parts.length === 1 ? parts[0] : mergeGeometries(parts)
    const obj = mesh(parent, geom, mat)
    obj.castShadow = obj.receiveShadow = false
  }
  const roof = accumulation(parent, underSnow, snow, patrol)
  for (const sign of [-1, 1])
    for (const x of [-1.3, 1.29]) {
      const pile = grid(32, 18, (u, v) => {
        const mound = Math.sin(u * Math.PI) * Math.sin(v * Math.PI)
        return [
          (u - 0.5) * 1.67,
          (0.225 + 0.069 * Math.sin(u * 9 + sign) + 0.064 * Math.cos(v * 11)) * mound -
            0.05 +
            0.032 * rng(),
          (0.5 - v) * 1.02,
        ]
      })
      mesh(parent, pile, snow, x, 0.007, 0.825 * sign)
      contact(parent, 1.35, 0.69, x, 0.055, 0.793 * sign, 0.91)
    }
  if (!patrol) return parent
  const bar = group(parent, -0.34, roof + 0.086, 0)
  const rubber = pbr(0x191d21, 0.46, 0.24)
  box(bar, rubber, 0.247, 0.044, 1.126, 0, -0.027, 0, 0.018)
  box(bar, metal, 0.224, 0.061, 0.354, 0, 0.024, 0, 0.012)
  box(bar, metal, 0.198, 0.015, 1.073, 0, 0.065, 0, 0.007)
  for (const s of [-1, 1]) {
    box(bar, rubber, 0.138, 0.136, 0.052, 0, -0.089, 0.472 * s, 0.01)
    for (let j = 0; j < 8; j++) {
      const x = -0.78 + rng() * 0.914
      rod(
        parent,
        snow,
        0.001,
        [x, roof - 0.032, 0.566 * s],
        [x, roof - 0.061 - rng() * 0.068, 0.587 * s],
        0.008,
        6,
      )
    }
  }
  return bar
}
