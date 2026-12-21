import * as T from 'three'
import { mesh, rod } from './World.js'
import { texture } from './DecalTextureFactory.js'
import { finish, clouds } from './SurfaceLab.js'

// Parametric surface with continuous UVs. Winding follows dP/du cross dP/dv.
export function grid(nx, ny, point) {
  const positions = [],
    uv = [],
    indices = []
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / ny,
        k = j * (nx + 1) + i
      positions.push(...point(u, v, i, j))
      uv.push(u, v)
      if (i < nx && j < ny) indices.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function tube(parent, material, r, points, segments = 18) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  return mesh(parent, new T.TubeGeometry(path, segments, r, 8), material)
}

// Fractured paint, dark oxide and bare metal following the bevel UVs.
// The roughness field underneath stays independent of the paint colour.
export function enamel(color, metal = 0.38, wear = 1) {
  const map = texture('enamel' + color + '/' + wear, 512, 512, (c, w, h, r) => {
    const a = clouds(w, 133, 5, 0.66),
      b = clouds(w, 431, 64, 0.61)
    const im = c.createImageData(w, h),
      rgb = [color >> 16, (color >> 8) & 255, color & 255]
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = x + y * w,
          n = a[i] * 0.65 + b[i] * 0.5 + (r() - 0.5) * 0.13
        const edge = Math.min(x, y, w - 1 - x, h - 1 - y)
        const chip = n + 0.34 / (1 + edge / (4 * wear)) + 0.027 * wear
        const base = chip > 0.4 ? [187, 176, 149] : chip > 0.34 ? [104, 71, 47] : rgb
        for (let k = 0; k < 3; k++) im.data[i * 4 + k] = base[k] * (0.96 + n * 0.84) + b[i] * 28
        im.data[i * 4 + 3] = 255
      }
    c.putImageData(im, 0, 0)
    for (let i = 0; i < 165 * wear; i++) {
      const x = r() * w,
        y = r() * h
      c.strokeStyle = i % 3 ? '#e7d7af59' : '#15120db0'
      c.lineWidth = r() * 1.05 + 0.28
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - 0.5) * 76, y + r() * 18)
      c.stroke()
    }
  })
  return finish(map, 'stone', 0.63, metal, 0.73)
}

export function stud(g, washer, metal, x, y, z, r = 0.015) {
  rod(g, washer, r * 1.38, [x, y, z], [x, y, z + r * 0.23], r * 1.38, 16)
  rod(g, metal, r, [x, y, z + r * 0.2], [x, y, z + r * 0.82], r, 6)
  rod(g, washer, r * 0.41, [x, y, z + r * 0.81], [x, y, z + r * 0.85], r * 0.41, 6)
}
