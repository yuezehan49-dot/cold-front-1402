// Tailoring coordinates are millimetres in an upright 1.80 m fitting pose.
// Weights are specified per seam, never inferred from nearest spatial joints.
import * as T from 'three'
const { sin, cos, PI, pow, abs } = Math
export const V = (...p) => new T.Vector3(...p)
export const tau = PI * 2
export const { clamp, lerp, smoothstep: smooth } = T.MathUtils
export const mix = (a, b, t) => (a === b ? a : { [a]: 1 - t, [b]: t })
export const tint = (hex, brightness = 1) => new T.Color(hex).multiplyScalar(brightness)
const point = (p) => (p.isVector3 ? p : V(...p))
export const metal = 0x777573,
  coal = 0x27292b,
  rubber = 0x35383b,
  gold = 0xbb9252
export function weights(stages, h) {
  for (let i = 1; i < stages.length; i++) {
    const [hi, b] = stages[i],
      [lo, a] = stages[i - 1]
    if (h <= hi) return mix(a, b, smooth(h, lo, hi))
  }
  return stages.at(-1)[1]
}
export class Pattern {
  constructor(joints, id) {
    this.id = id
    this.bones = new Map(joints.map((n, i) => [n.getName().split(':').pop(), i]))
    const joint = (k) => point(joints[this.bones.get(k)].getWorldTranslation())
    this.scale = (joint('Head').y - joint('Hips').y) / 614
    this.origin = joint('Hips').y - 970 * this.scale
    this.at = (k) =>
      joint(k)
        .sub(V(0, this.origin, 0))
        .divideScalar(this.scale)
    this.heavy = id === 4 || id === 8
    this.head = this.at('Head')
    this.positions = []
    this.index = []
    this.uv = []
    this.colors = []
    this.joints = []
    this.weights = []
    this.surface = []
    this.seams = []
    this.shell = []
    this.detail = 0 // 0 fabric, 1 metal, 2 lamp, 3 glass, 4 skin, 5 eyes, 6 rubber
  }
  vertex(p, bone, color, uv = [0.5, 0.492], kind = this.detail) {
    const index = this.colors.length / 3
    const v = point(p).multiplyScalar(this.scale)
    this.positions.push(v.x, v.y + this.origin, v.z)
    const c = color.isColor ? color : tint(color)
    this.colors.push(c.r, c.g, c.b)
    this.uv.push(...uv)
    this.surface.push(kind)
    const entries = Object.entries(typeof bone === 'string' ? { [bone]: 1 } : bone)
    for (let i = 0; i < 4; i++) {
      const [name, w] = entries[i] || ['Hips', 0]
      if (!this.bones.has(name)) throw Error('missing ' + name)
      this.joints.push(this.bones.get(name))
      this.weights.push(w)
    }
    return index
  }
  sheet(cols, rows, fn, reverse = false, close = false) {
    const offset = this.colors.length / 3,
      stride = cols + 1
    const out = this.ice ? this.shell : this.index
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const [p, bone, color, uv, kind = this.detail] = fn(i / cols, j / rows, i, j)
        const t = this.vertex(
          p,
          bone,
          color,
          uv || (kind === 0 ? [0.003 + (0.994 * i) / cols, 0.005 + (0.394 * j) / rows] : undefined),
          kind,
        )
        if (i && j) {
          const a = t - stride - 1,
            b = t - stride,
            c = t - 1
          if (reverse) out.push(a, t, b, a, c, t)
          else out.push(a, b, t, a, t, c)
        }
      }
      if (close) this.seams.push([offset + j * stride, offset + j * stride + cols])
    }
  }
  // A closed section follows the clothing pattern from hem to crown.
  loft(
    bone,
    rings,
    color,
    { n = 20, fold = 0, offset = [0, 0, 0], tilt = 0, shape = 1, alter, kind = this.detail } = {},
  ) {
    this.sheet(
      n,
      rings.length - 1,
      (u, v, i, j) => {
        const [y, w, d, z = 0, x = 0] = rings[j],
          a = (u - 0.5) * tau
        const rounded = (x) => Math.sign(x) * pow(abs(x), shape)
        const crease = fold * (sin(a * 7 + v * 9) + 0.55 * cos(a * 11 - v * 14) + 0.45 * sin(a * 3 + v * 18))
        const p = V(
          x + rounded(sin(a)) * (w + crease),
          y + tilt * sin(a) + crease * 0.56,
          z + rounded(cos(a)) * (d + crease),
        )
        if (alter) alter(p, a, j)
        const weight = typeof bone === 'function' ? bone(p, a, j) : bone
        const c = typeof color === 'function' ? color(p, a, j) : color
        return [p.add(V(...offset)), weight, c, null, kind]
      },
      false,
      true,
    )
  }
  oval(bone, center, rad, color, n = 10, h = 6, kind = 6, rotation = [0, 0, 0]) {
    const q = new T.Euler(...rotation)
    this.sheet(
      n,
      h,
      (u, v) => {
        const a = (u - 0.5) * tau,
          b = (v - 0.5) * PI
        const p = V(sin(a) * cos(b) * rad[0], sin(b) * rad[1], cos(a) * cos(b) * rad[2])
        return [p.applyEuler(q).add(V(...center)), bone, color, null, kind]
      },
      false,
      true,
    )
  }
  // Centreline sections for tools, stitched edging, cables and fingers.
  pipe(bone, path, radius, color, n = 6, kind = 1) {
    const points = path.map(point)
    let axis = V(0, 0, 1)
    this.sheet(
      n,
      path.length - 1,
      (u, v, i, j) => {
        const d = points[Math.min(path.length - 1, j + 1)]
          .clone()
          .sub(points[Math.max(j - 1, 0)])
          .normalize()
        if (Math.abs(axis.dot(d)) > 0.998) axis = V(0, 1, 0)
        const side = d.clone().cross(axis).normalize()
        axis = side.clone().cross(d).normalize()
        const r = Array.isArray(radius) ? radius[j] : radius
        return [
          points[j]
            .clone()
            .addScaledVector(axis, cos(u * tau) * r)
            .addScaledVector(side, sin(u * tau) * r),
          Array.isArray(bone) ? bone[j] : bone,
          typeof color === 'function' ? color(j) : color,
          null,
          kind,
        ]
      },
      false,
      true,
    )
  }
  finish() {
    const p = new T.Float32BufferAttribute(this.positions, 3)
    const geo = new T.BufferGeometry().setAttribute('position', p)
    geo.setIndex(this.index.concat(this.shell))
    geo.computeVertexNormals()
    const normal = geo.attributes.normal
    for (const [i, j] of this.seams) {
      const a = V().fromBufferAttribute(normal, i).add(V().fromBufferAttribute(normal, j)).normalize()
      normal.setXYZ(i, ...a)
      normal.setXYZ(j, ...a)
    }
    // Hemisphere visibility sampled in orthographic depth maps of the bind pose.
    const N = 384,
      depth = new Float32Array(N * N),
      cell = new Int32Array(p.count)
    const total = new Float32Array(p.count),
      lit = new Float32Array(p.count),
      z = new Float32Array(p.count)
    const pt = V(),
      nm = V()
    for (let k = 0; k < 40; k++) {
      const t = (k + 0.5) / 20 - 1,
        a = k * 2.399963
      const dir = V(cos(a) * Math.sqrt(1 - t * t), t, sin(a) * Math.sqrt(1 - t * t))
      const right = V(0, 1, 0).cross(dir).normalize(),
        up = dir.clone().cross(right)
      depth.fill(-10)
      for (let i = 0; i < p.count; i++) {
        pt.fromBufferAttribute(p, i).y -= this.origin + 0.96 * this.scale
        const x = Math.round(pt.dot(right) * 137) + N / 2,
          y = Math.round(pt.dot(up) * 137) + N / 2
        cell[i] = x + y * N
        z[i] = pt.dot(dir)
        depth[cell[i]] = Math.max(depth[cell[i]], z[i])
      }
      for (let i = 0; i < p.count; i++) {
        const w = Math.max(0, nm.fromBufferAttribute(normal, i).dot(dir))
        total[i] += w
        let occ = 0
        for (const d of [0, 1, -1, N, -N, N + 1, -N + 1, N - 1, -N - 1]) {
          const gap = depth[cell[i] + d] - z[i]
          if (gap > 0.014 && gap < 0.37) occ += 0.24
        }
        lit[i] += w * Math.min(1, occ)
      }
    }
    const effects = new Uint8Array(p.count * 4)
    for (let i = 0; i < p.count; i++) {
      const ao = 1 - (0.85 * lit[i]) / (total[i] || 1)
      const kind = this.surface[i]
      for (let k = 0; k < 3; k++) this.colors[i * 3 + k] *= kind === 2 ? 1 : ao
      effects.set(
        [kind, Math.round(clamp((normal.getY(i) - 0.32) * 1.65, 0, 1) * 255), Math.round(ao * 255), 0],
        i * 4,
      )
    }
    return {
      POSITION: p.array,
      NORMAL: normal.array,
      TEXCOORD_0: new Float32Array(this.uv),
      COLOR_0: new Float32Array(this.colors),
      JOINTS_0: new Uint16Array(this.joints),
      WEIGHTS_0: new Float32Array(this.weights),
      _SURFACE: effects,
    }
  }
}
