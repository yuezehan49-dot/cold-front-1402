import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, mesh, box, rod, ring, ellipsoid, pbr, random } from './World.js'
import { finish } from './SurfaceLab.js'
import { texture } from './DecalTextureFactory.js'
const inventory = new Map()
const steel = pbr(0x7c8380, 0.46, 0.68),
  rubber = pbr(0x181e1f, 0.72),
  bronze = pbr(0xaf7840, 0.41, 0.65)
const v = (...args) => new T.Vector3(...args)
function cord(parent, mat, points, r = 0.003) {
  const path = new T.CatmullRomCurve3(points.map((p) => v(...p)))
  mesh(parent, new T.TubeGeometry(path, 14, r, 5), mat)
}
function cloth(color, id) {
  const tex = texture('frayed' + id + color, 256, 256, (c, w, h, rng) => {
    c.fillStyle = color
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 140; i++) {
      c.fillStyle = rng() > 0.48 ? '#0406120f' : '#fae7da09'
      c.beginPath()
      c.ellipse(rng() * 256, rng() * 256, rng() * 52, 4 + rng() * 20, rng() * 3, 0, 6.29)
      c.fill()
    }
    for (let i = 0; i < 80; i++) {
      c.fillStyle = rng() < 0.8 ? '#20060353' : '#b1947970'
      c.fillRect(rng() * w, rng() * h, rng() * 4, rng() * 12)
    }
    for (let i = 0; i < 256; i += 2) {
      c.fillStyle = '#d9e8eb17'
      c.fillRect(0, i, 256, 1)
      c.fillStyle = '#0002'
      c.fillRect(i, 0, 1, 256)
    }
  })
  const mat = finish(tex, 'sack', 0.85, 0, 1.1, 2, 2)
  mat.side = T.DoubleSide
  return mat
}
// Sweep a fabric cross section over the shoulders, with a stitched edge.
function webbing(parent, mat, path, w) {
  const c = new T.CatmullRomCurve3(path.map((p) => v(...p)))
  const links = 17
  const pts = c.getPoints(links)
  const g = new T.PlaneGeometry(1, 1, 4, links)
  for (let i = 0; i <= links; i++) {
    const d = c.getTangent(i / links)
    const side = v(-d.y, d.x, 0).normalize()
    if (side.x < 0) side.negate()
    for (let j = 0; j <= 4; j++) {
      const p = pts[i].clone().addScaledVector(side, (j - 2) * w * 0.25)
      p.z += 0.004 * Math.sin(j * Math.PI * 0.25)
      g.attributes.position.setXYZ(i * 5 + j, p.x, p.y, p.z)
    }
  }
  g.computeVertexNormals()
  mesh(parent, g, mat)
}
function panel(parent, mat, w, h, d, y, z, tilt = 0) {
  const g = group(parent, 0, y, z)
  g.rotation.x = tilt
  box(g, mat, w, h, d, 0, 0, 0, 0.007)
  for (const side of [-1, 1]) {
    box(g, rubber, 0.006, h * 0.94, d + 0.003, side * (w * 0.5 - 0.009), 0, 0)
    for (const u of [-1, 1])
      rod(
        g,
        steel,
        0.005,
        [side * (w * 0.5 - 0.019), u * (h * 0.5 - 0.015), d * 0.5],
        [side * (w * 0.5 - 0.019), u * (h * 0.5 - 0.015), d * 0.5 + 0.004],
        0.005,
        6,
      )
  }
  return g
}
function hood(parent, mat, trim) {
  const z = -0.003
  const hood = group(parent, 0, 0.075, z)
  hood.scale.set(1.03, 1.02, 1.06)
  const curve = [
    [-0.138, 0.118, 0.083, 0.1],
    [-0.119, 0.133, 0.115, 0.24],
    [-0.093, 0.103, 0.137, 0.64],
    [-0.048, 0.095, 0.13, 0.77],
    [0.007, 0.101, 0.132, 0.85],
    [0.054, 0.104, 0.129, 0.77],
    [0.093, 0.096, 0.126, 0.48],
    [0.132, 0.079, 0.095, 0],
    [0.147, 0.048, 0.058, 0],
    [0.154, 0.001, 0.001, 0],
  ]
  const pos = [],
    uv = [],
    tris = [],
    rim = []
  const n = 62
  for (const [j, [y, w, d, gap]] of curve.entries()) {
    const line = []
    for (let i = 0; i <= n; i++) {
      const a = gap + (i / n) * (Math.PI * 2 - gap * 2)
      const f = 0.004 * Math.sin(a * 9 + j * 0.6) + 0.003 * Math.cos(a * 5 - 0.26 * j)
      const p = [(w + f) * Math.sin(a), y + 0.007 * Math.sin(3 * a + j * 0.24), 0.002 + (d + f) * Math.cos(a)]
      if (i === 0 || i === n) line.push(p)
      pos.push(...p)
      uv.push(i / n, j / 9)
      if (i * j) {
        const k = j * (n + 1) + i
        tris.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
    }
    rim.push(line)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(tris)
  g.computeVertexNormals()
  mesh(hood, g, mat)
  for (const j of [0, 1])
    cord(
      hood,
      trim,
      rim.map((line) => line[j]),
      0.004,
    )
}
// Bone-local attachments share one geometry per material per joint.
function pack(src) {
  const out = new T.Group(),
    parts = new Map()
  src.updateMatrixWorld(true)
  src.traverse((m) => {
    if (!m.isMesh) return
    const list = parts.get(m.material) || []
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    list.push(g.applyMatrix4(m.matrixWorld))
    parts.set(m.material, list)
  })
  for (const [mat, list] of parts) mesh(out, mergeGeometries(list), mat)
  return out
}
function build(body, id) {
  const pieces = new Map()
  const bind = (name) => {
    if (!pieces.has(name)) pieces.set(name, new T.Group())
    return pieces.get(name)
  }
  const head = bind('Head'),
    chest = bind('Spine2')
  const linen = cloth(
    ['#574734', '#b7afa0', '#45332c', '#364c52', '#4e4540', '#6c4a29', '#384635', '#42393a'][id],
    id,
  )
  const leather = cloth('#282525', 0)
  const band = cloth(
    ['#b69560', '#8a3d36', '#8b644d', '#92a7a5', '#c48b36', '#c98e38', '#4a5650', '#807465'][id],
    id,
  )
  const rng = random(id + 22)
  // Forearm wraps follow the actual elbow-wrist axis on each skeleton.
  for (const s of [-1, 1]) {
    const side = s > 0 ? 'Left' : 'Right'
    if (s === 1 && [0, 1, 2, 5, 7].includes(id)) continue
    const part = bind(side + 'ForeArm')
    const axis = body.getObjectByName('mixamorig' + side + 'Hand').position.clone()
    const r = id === 4 ? 0.079 : id === 3 || id === 1 ? 0.042 : 0.054
    for (let i = 0; i < (id === 1 ? 6 : 4); i++) {
      const u = 0.37 + i * 0.086
      rod(
        part,
        i === 2 ? band : linen,
        r * (1 - i * 0.047),
        axis.clone().multiplyScalar(u).toArray(),
        axis
          .clone()
          .multiplyScalar(u + 0.114)
          .toArray(),
        r * (1.06 - i * 0.047),
        12,
      )
    }
  }
  if ([0, 4, 5, 6].includes(id)) {
    const k = id === 4 ? 1.36 : 1
    const mount = group(chest)
    mount.scale.set(k, id === 4 ? 1.21 : 1, k)
    for (const s of [-1, 1]) {
      webbing(
        mount,
        leather,
        [
          [s * 0.115, 0.088, -0.109],
          [s * 0.139, 0.182, -0.027],
          [s * 0.137, 0.163, 0.094],
          [s * 0.137, 0.076, 0.148],
          [s * 0.122, -0.021, 0.17],
          [s * 0.101, -0.194, 0.125],
        ],
        0.055,
      )
      const buckle = group(mount, s * 0.134, 0.047, 0.164, s * 0.15)
      box(buckle, steel, 0.054, 0.038, 0.011, 0, 0, 0, 0.004)
      box(buckle, linen, 0.042, 0.024, 0.013, 0, 0, 0.001)
      box(buckle, bronze, 0.056, 0.006, 0.016, 0, 0, 0.003)
      if (id === 5 || id === 0) box(buckle, band, 0.036, 0.091, 0.008, 0, -0.073, 0.01)
    }
    if (id === 4) {
      const iron = finish(0x48494a, 'stone', 0.55, 0.59, 0.72)
      const bib = panel(mount, iron, 0.263, 0.177, 0.049, -0.059, 0.154, -0.047)
      for (let j = 0; j < 5; j++)
        box(bib, j % 2 === 0 ? band : rubber, 0.034, 0.034, 0.005, (j - 2) * 0.035, 0.037, 0.026).rotation.z =
          -0.29
      for (let j = 0; j < 3; j++) box(bib, rubber, 0.113, 0.008, 0.006, 0, -0.016 - j * 0.014, 0.025)
      // The broken plate rides on the upper arm, not the chest. Its open
      // end follows the humerus even at the top of the overhead attack.
      const guard = group(bind('LeftArm'), 0.016, 0, 0)
      guard.quaternion.setFromUnitVectors(
        T.Object3D.DEFAULT_UP,
        body.getObjectByName('mixamorigLeftForeArm').position.clone().normalize().negate(),
      )
      const enamel = finish(0x624a33, 'stone', 0.77, 0.36, 0.99)
      for (let j = 0; j < 3; j++) {
        const shell = new T.SphereGeometry(1, 22, 8, 0, Math.PI * 2, 0, 1.88)
        shell.scale(0.144 - j * 0.006, 0.127, 0.153 - j * 0.006)
        mesh(guard, shell, j === 1 ? band : j === 0 ? enamel : iron, 0, -0.026 - j * 0.027, 0)
      }
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6
        ellipsoid(guard, steel, 0.007, 0.007, 0.007, Math.sin(a) * 0.14, -0.043, Math.cos(a) * 0.152, 6)
      }
      const torn = bind('RightArm')
      for (let i = 0; i < 4; i++)
        rod(
          torn,
          i === 1 ? band : leather,
          0.103,
          [-0.117 - 0.023 * i, 0, 0],
          [-0.145 - 0.023 * i, 0, 0],
          0.106,
          14,
        )
      const patch = group(head, -0.002, 0.104, 0.001)
      cord(
        patch,
        leather,
        [
          [-0.084, -0.018, -0.04],
          [-0.091, 0.007, 0.013],
          [-0.082, 0.019, 0.063],
          [-0.05, 0.018, 0.102],
          [0.045, 0.007, 0.11],
          [0.094, -0.004, 0.017],
        ],
        0.007,
      )
      const blind = group(head, -0.042, 0.098, 0.107, -0.26)
      ellipsoid(blind, leather, 0.033, 0.029, 0.01, 0, 0, 0)
      for (const x of [-0.019, 0.019]) ellipsoid(blind, steel, 0.003, 0.003, 0.003, x, 0.003, 0.008, 7)
    }
    if (id === 6) {
      const plate = group(head, 0, 0.137, 0.115)
      box(plate, rubber, 0.067, 0.039, 0.026, 0, 0, 0, 0.006)
      box(plate, steel, 0.037, 0.022, 0.014, 0, 0, 0.015, 0.002)
      for (const s of [-1, 1]) {
        ellipsoid(head, linen, 0.031, 0.049, 0.045, 0.09 * s, 0.058, -0.002)
        rod(head, rubber, 0.026, [s * 0.108, 0.053, -0.003], [s * 0.126, 0.053, -0.003])
      }
    }
    if (id === 5) {
      const unit = group(mount, -0.102, -0.012, 0.174, -0.22)
      unit.rotation.z = 0.16
      panel(unit, rubber, 0.082, 0.143, 0.048, 0, 0)
      for (let j = 0; j < 6; j++) box(unit, steel, 0.05, 0.003, 0.002, 0, 0.011 - j * 0.008, 0.025)
      rod(unit, rubber, 0.005, [-0.026, 0.06, 0], [-0.036, 0.158, 0.012])
      cord(
        mount,
        leather,
        [
          [-0.123, -0.07, 0.197],
          [-0.174, -0.068, 0.196],
          [-0.185, 0.034, 0.145],
          [-0.173, 0.134, -0.009],
        ],
        0.005,
      )
      for (let i = 0; i < 3; i++)
        box(head, band, 0.009, 0.022, 0.004, -0.03 + i * 0.015, 0.169, 0.113).rotation.z = -0.34
    }
    if (id === 0) {
      const g = group(mount, 0.101, -0.092, 0.169, 0.31)
      panel(g, linen, 0.127, 0.149, 0.042, 0, 0)
      box(g, band, 0.106, 0.034, 0.013, 0, 0.028, 0.021, 0.004)
      for (const x of [-0.028, 0.028]) ellipsoid(g, steel, 0.005, 0.005, 0.004, x, 0.026, 0.029, 6)
    }
  }
  if (id === 1) {
    // Broken gauze sticks to the temple. A few loose, tapered locks break
    // up the original smooth hair silhouette.
    const strands = [],
      index = []
    for (const s of [-1, 1])
      for (let j = 0; j < 108; j++) {
        const start = strands.length / 3,
          len = 0.09 + rng() * 0.22
        const offset = rng() * 0.039
        const side = s * (0.049 + rng() * 0.034)
        const rear = rng() * 0.067
        for (let k = 0; k <= 6; k++) {
          const u = k / 6
          const x =
            side * (0.59 + 0.52 * Math.min(1, 4 * u)) +
            s * (0.009 * Math.sin(u * 5 + offset * 82) + 0.009 * u)
          const y = 0.157 - len * u
          const z = 0.062 - rear + 0.025 * Math.sin(u * 3 + side * 6) + 0.051 * Math.min(1, 4 * u)
          const w = (1.1 - u) * 0.001
          strands.push(x - w, y, z, x + w, y, z + 0.0008)
          if (k) {
            const n = start + k * 2
            index.push(n - 2, n, n + 1, n - 2, n + 1, n - 1)
          }
        }
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(strands, 3))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const hair = new T.MeshStandardMaterial({ color: 0x211e1f, side: T.DoubleSide, roughness: 0.64 })
    mesh(head, geo, hair)
    const sleeve = bind('LeftArm')
    const arm = body.getObjectByName('mixamorigLeftForeArm').position
    for (let j = 0; j < 4; j++)
      rod(
        sleeve,
        j === 2 ? band : linen,
        0.056,
        arm
          .clone()
          .multiplyScalar(0.29 + j * 0.066)
          .toArray(),
        arm
          .clone()
          .multiplyScalar(0.361 + j * 0.066)
          .toArray(),
        0.057,
        14,
      )
  }
  if (id === 2) {
    const specs = group(head, 0, 0.095, 0.106)
    specs.rotation.z = 0.143
    cord(
      specs,
      bronze,
      [
        [-0.011, 0, 0.009],
        [0, 0.004, 0.014],
        [0.011, 0, 0.009],
      ],
      0.0015,
    )
    for (const s of [-1, 1]) {
      const rim = group(specs, s * 0.033, 0, 0.004, s * 0.16)
      const rr = ring(rim, bronze, 0.023, 0.0019, 0, 0, 0)
      rr.rotation.x = 0
      rr.scale.y = 0.82
      cord(
        rim,
        steel,
        [
          [s * 0.023, 0, 0],
          [s * 0.031, 0.004, -0.016],
          [s * 0.063, 0.002, -0.109],
        ],
        0.00145,
      )
      if (s > 0) {
        const glass = new T.MeshStandardMaterial({
          color: 0x82adc3,
          transparent: true,
          opacity: 0.35,
          roughness: 0.14,
          metalness: 0.42,
          depthWrite: false,
        })
        ellipsoid(rim, glass, 0.022, 0.018, 0.002, 0, 0, 0)
        cord(
          rim,
          steel,
          [
            [-0.012, 0.014, 0.002],
            [0.002, 0.005, 0.002],
            [-0.003, -0.001, 0.002],
            [0.016, -0.011, 0.002],
          ],
          0.00053,
        )
      }
    }
  }
  if (id === 3 || id === 7) {
    if (id === 3) hood(head, linen, band)
    if (id === 7) {
      const gauze = cloth('#978773', 7)
      const scalp = group(head, 0, 0.134, 0.011)
      scalp.rotation.z = -0.15
      for (let j = 0; j < 4; j++) {
        const loop = group(scalp, 0, 0.014 * j, 0.003)
        loop.rotation.x = 0.048 + j * 0.027
        const geo = new T.CylinderGeometry(0.091 - j * 0.002, 0.093 - j * 0.002, 0.024, 48, 1, true)
        geo.scale(1, 1, 1.47)
        mesh(loop, geo, j === 1 ? band : gauze)
      }
    }
    if (id === 3) {
      for (const s of [-1, 1])
        webbing(
          chest,
          linen,
          [
            [0.09 * s, 0.1, -0.11],
            [0.119 * s, 0.17, 0.01],
            [0.112 * s, 0.107, 0.13],
            [0.104 * s, 0.01, 0.168],
            [0.067 * s, -0.129, 0.09],
          ],
          0.061,
        )
      panel(chest, linen, 0.198, 0.113, 0.036, -0.036, 0.144, 0.19)
    }
    if (id === 3) {
      const ice = pbr(0x889fa6, 0.32, 0.23)
      for (let i = 0; i < 36; i++) {
        const x = rng(),
          y = rng()
        const root = [-0.046 - x * 0.041, 0.063 + y * 0.063, 0.072 - 0.024 * x]
        rod(
          head,
          ice,
          0.001,
          root,
          root.map((a, k) => a + [-0.023 * x, 0.059 * y - 0.046, 0.029][k]),
          0.003 + 0.006 * rng(),
          5,
        )
      }
    }
  }
  return [...pieces].map(([joint, src]) => [joint, pack(src)])
}
export function costume(body, id) {
  if (!inventory.has(id)) inventory.set(id, build(body, id))
  for (const [joint, part] of inventory.get(id)) body.getObjectByName('mixamorig' + joint).add(part.clone())
}
