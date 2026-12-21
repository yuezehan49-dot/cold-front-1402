import * as T from 'three'
import { TAU, group, mesh, ring, random, ellipsoid, rod } from './World.js'
import { rect, texture } from './DecalTextureFactory.js'
import { finish, clouds } from './SurfaceLab.js'

// A thin sheet of beef curled into a hollow spiral. The cut edge and the
// marbling follow the roll rather than being drawn across a flat end cap.
function marbling() {
  return texture('beef', 512, 512, (c, w, h, rng) => {
    const n = clouds(w, 172, 6, 0.74),
      img = c.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        const vein =
          Math.sin(x * 0.044 + n[i] * 4 + 0.7 * Math.sin(y * 0.023)) + 0.28 * Math.sin(x * 0.17 + y * 0.019)
        const fat = Math.max(0, Math.min(1, (vein - 0.4) * 3.6))
        const grain = n[i] * 106 + 22 * (rng() - 0.5)
        img.data[4 * i] = 136 + fat * 85 + grain
        img.data[4 * i + 1] = 35 + fat * 145 + grain
        img.data[4 * i + 2] = 39 + fat * 119 + grain * 0.81
        img.data[4 * i + 3] = 255
      }
    c.putImageData(img, 0, 0)
  })
}
function rollShape() {
  const pos = [],
    uv = [],
    idx = [],
    colors = []
  for (let i = 0; i <= 78; i++) {
    const angle = (i / 78) * TAU * 2.4
    for (let j = 0; j <= 9; j++) {
      const r = 0.01 + (0.024 * i) / 78 + 0.00135 * Math.sin(angle * 4 + j * 0.81)
      pos.push(
        Math.cos(angle) * r,
        Math.sin(angle) * r * 0.83,
        0.117 * (j / 9 - 0.5) + 0.002 * Math.cos(angle * 3 + j),
      )
      uv.push(i / 78, j / 9)
      const shade = 0.4 + (0.6 * i) / 78
      colors.push(shade, shade, shade)
      const k = i * 10 + j
      if (i * j) idx.push(k - 11, k - 1, k, k - 11, k, k - 10)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
function leafShape() {
  const geo = new T.PlaneGeometry(0.086, 0.148, 14, 12),
    p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / 0.043,
      y = p.getY(i) / 0.074
    const edge = Math.abs(x)
    p.setXYZ(
      i,
      x * 0.043 * (1 - 0.5 * y * y) * (0.93 + 0.1 * Math.cos(y * 15)),
      0.017 * edge ** 2 + y * 0.012 + 0.007 * edge * Math.sin(x * 7 + y * 12),
      -0.074 * y,
    )
  }
  geo.computeVertexNormals()
  return geo
}
export function platter(plate) {
  const rng = random(135),
    geo = rollShape()
  const beef = finish(marbling(), 'stone', 0.64, 0, 0.48)
  beef.side = T.DoubleSide
  beef.vertexColors = true
  for (let i = 0; i < 10; i++) {
    const high = i >= 6
    const root = group(
      plate,
      ((i % 3) - 1) * 0.069 + (high ? 0.02 : 0),
      high ? 0.119 : 0.068,
      ((Math.floor(i / 3) % 2) - 0.5) * 0.126,
      (rng() - 0.5) * 0.32,
    )
    const roll = mesh(root, geo, beef)
    roll.rotation.z = rng() * TAU
    roll.scale.z = 0.86 + rng() * 0.25
    ellipsoid(root, 0x4a1b14, 0.014, 0.014, 0.054, 0, 0, 0)
  }
  const leafMap = texture('lettuce', 256, 256, (c, w, h, r) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#35501b')
    g.addColorStop(0.69, '#78933e')
    g.addColorStop(1, '#bdc378')
    rect(c, 0, 0, w, h, g)
    for (let i = 0; i < 68; i++) {
      const y = i * 4
      c.beginPath()
      c.moveTo(128, y)
      c.lineTo(i % 2 ? 0 : w, y - 42 - r() * 23)
      c.strokeStyle = '#c8c27862'
      c.lineWidth = r() * 3
      c.stroke()
    }
    rect(c, 124, 0, 8, h, '#bad38285')
  })
  const leaf = finish(leafMap, 'sack', 0.75, 0, 0.5)
  leaf.side = T.DoubleSide
  const greens = leafShape()
  for (let i = 0; i < 25; i++) {
    const a = (TAU * i) / 25
    const l = mesh(plate, greens, leaf, Math.sin(a) * 0.148, 0.054 + rng() * 0.016, Math.cos(a) * 0.15)
    l.rotation.y = a + Math.PI + (rng() - 0.5) * 0.66
    l.rotation.z = (rng() - 0.5) * 0.65
    l.userData.tint = 0.56 + 0.41 * rng()
  }
}
export function chiliOil(bowl) {
  const rng = random(181)
  for (let j = 0; j < 110; j++) {
    const a = TAU * rng(),
      r = 0.09 * Math.sqrt(rng())
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r
    if (j % 5 === 0) ring(bowl, 0x79912b, 0.005, 0.0017, x, 0.085, z)
    else if (j % 3 === 0) rod(bowl, 0x822407, 0.002, [x, 0.084, z], [x + 0.004, 0.084, z + 0.006])
    else ellipsoid(bowl, 0xd9bf78, 0.0014, 0.0008, 0.0028, x, 0.085, z, 7).rotation.y = j
  }
}
