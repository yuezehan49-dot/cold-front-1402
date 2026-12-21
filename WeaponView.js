import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mesh, group, box, cylinder, rod, ellipsoid, pbr, ring } from './World.js'
import { finish, timber } from './SurfaceLab.js'

const cache = new Map()
function model(b) {
  if (cache.has(b.id)) return cache.get(b.id)
  const root = new T.Group()
  const gunmetal = finish(0x353c42, 'stone', 0.44, 0.65, 0.26)
  const edge = pbr(0xb3bbbc, 0.31, 0.78),
    brass = pbr(0xbb8654, 0.38, 0.65)
  const handle = timber('sawn')
  const tape = finish([0x326466, 0xab7238, 0x973f29][b.grip], 'sack', 0.83, 0, 1.3, 2, 1)
  const rubber = finish(0x201e1b, 'stone', 0.66, 0, 0.34)
  const length = [0.55, 0.53, 0.695][b.head] + (b.grip === 1 ? 0.143 : 0)
  cylinder(
    root,
    b.head === 1 ? gunmetal : handle,
    0.024,
    length + 0.195,
    0,
    (length - 0.195) / 2,
    0,
    0.019,
    14,
  )
  for (let i = 0; i < 12; i++) {
    cylinder(root, tape, 0.023, 0.024, 0, -0.16 + i * 0.023, 0, 0.024, 12).rotation.z = 0.085 * Math.sin(i)
  }
  for (const y of [-0.185, 0.111, length - 0.142, length - 0.112]) {
    cylinder(root, gunmetal, 0.026, 0.031, 0, y, 0, 0.026, 16)
    ring(root, brass, 0.026, 0.0023, 0, y + 0.012, 0)
  }
  if (b.grip === 2)
    for (let i = 0; i < 3; i++) cylinder(root, brass, 0.034, 0.018, 0, 0.141 + 0.021 * i, 0, 0.036, 14)
  if (b.grip === 1) cylinder(root, edge, 0.026, 0.105, 0, 0.276, 0, 0.027, 16)
  const top = group(root, 0, length, 0, -0.4)
  if (!b.head) {
    cylinder(top, handle, 0.046, 0.24, 0, -0.056, 0, 0.031, 16)
    for (let j = 0; j < 3; j++) {
      const r = 0.042 + 0.004 * j
      cylinder(top, gunmetal, r, 0.045, 0, -0.102 + 0.072 * j, 0, r - 0.002, 16)
      for (let i = 0; i < 6; i++) {
        const rivet = group(top, 0, -0.102 + 0.072 * j, 0, (i * Math.PI) / 3 + j * 0.43)
        rod(rivet, edge, 0.008, [0, 0, r - 0.002], [0, 0, r + 0.005], 0.006, 6)
      }
      ring(top, edge, r, 0.0018, 0, -0.081 + 0.072 * j, 0)
    }
    cylinder(top, brass, 0.045, 0.012, 0, 0.065, 0)
  } else if (b.head === 1) {
    box(top, gunmetal, 0.24, 0.096, 0.095, 0, 0, 0, 0.012)
    for (const k of [-1, 1]) {
      box(top, edge, 0.044, 0.12, 0.115, k * 0.12, 0, 0, 0.009)
      box(top, rubber, 0.017, 0.103, 0.104, k * 0.09, 0, 0, 0.005)
      box(top, brass, 0.009, 0.099, 0.1, k * 0.078, 0, 0)
    }
    for (let j = -1; j <= 1; j++)
      rod(top, brass, 0.009, [j * 0.046, 0, 0.045], [j * 0.046, 0, 0.055], 0.009, 6)
    box(top, gunmetal, 0.072, 0.04, 0.077, 0, -0.063, 0, 0.008)
  } else {
    const blade = new T.Shape()
    blade.moveTo(0.066, -0.037)
    blade.lineTo(-0.04, -0.053)
    blade.quadraticCurveTo(-0.155, -0.06, -0.2, -0.168)
    blade.quadraticCurveTo(-0.228, -0.028, -0.196, 0.098)
    blade.lineTo(-0.045, 0.039)
    blade.lineTo(0.066, 0.036)
    const geo = new T.ExtrudeGeometry(blade, {
      depth: 0.019,
      bevelSize: 0.005,
      bevelThickness: 0.004,
      bevelSegments: 2,
      curveSegments: 10,
    })
    mesh(top, geo, gunmetal, 0, 0, -0.009)
    const trim = new T.Shape()
    trim.moveTo(-0.2, -0.17)
    trim.quadraticCurveTo(-0.23, -0.02, -0.197, 0.099)
    trim.lineTo(-0.179, 0.09)
    trim.quadraticCurveTo(-0.206, -0.023, -0.2, -0.17)
    mesh(top, new T.ExtrudeGeometry(trim, { depth: 0.03, bevelEnabled: false }), edge, 0, 0, -0.015)
    box(top, brass, 0.069, 0.114, 0.073, 0, 0, 0, 0.008)
    for (let i of [-1, 1]) rod(top, gunmetal, 0.009, [0, 0.024 * i, 0.034], [0, 0.024 * i, 0.044], 0.009, 6)
  }
  // Gloved knuckles curl around the grip. Wrist and cuff fall outside the
  // lower edge in the resting pose and follow through during a swing.
  const glove = finish(0x46382c, 'sack', 0.84, 0, 1.15, 2, 2)

  ellipsoid(root, glove, 0.055, 0.077, 0.058, 0.034, -0.038, 0.021)
  for (let i = 0; i < 4; i++) {
    const y = 0.01 - i * 0.029
    const joint = group(root, 0, y, 0)
    joint.rotation.z = 0.05 - 0.045 * i
    ellipsoid(joint, glove, 0.051, 0.017, 0.025, 0.008, 0, -0.022)
    ellipsoid(joint, rubber, 0.018, 0.016, 0.029, -0.032, 0, 0.003)
    ellipsoid(joint, glove, 0.029, 0.016, 0.017, -0.017, 0, 0.023)
  }
  ellipsoid(root, glove, 0.053, 0.021, 0.023, 0.01, -0.006, 0.049).rotation.z = -0.51

  const out = new T.Group(),
    sets = new Map()
  root.updateMatrixWorld()
  root.traverse((m) => {
    if (!m.isMesh) return
    const list = sets.get(m.material) || []
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    list.push(g.applyMatrix4(m.matrixWorld))
    sets.set(m.material, list)
  })
  for (const [mat, list] of sets) {
    const obj = mesh(out, mergeGeometries(list), mat)
    obj.castShadow = obj.receiveShadow = false
  }
  cache.set(b.id, out)
  return out
}
export class WeaponView {
  root = new T.Group()
  constructor() {
    this.sleeve = new T.Group()
    const cuff = finish(0x313e41, 'sack', 0.77, 0, 1.3, 3, 2)
    const band = pbr(0x261e16, 0.77)
    cylinder(this.sleeve, cuff, 0.096, 0.95, 0, 0.52, 0, 0.052, 16)
    cylinder(this.sleeve, band, 0.065, 0.146, 0, 0.135, 0, 0.055, 16)
    for (const y of [0.098, 0.192])
      cylinder(this.sleeve, pbr(0x956333, 0.44, 0.36), 0.064, 0.009, 0, y, 0, 0.064, 16)
    this.sleeve.traverse((m) => (m.castShadow = m.receiveShadow = false))
    this.wrist = new T.Vector3()
    this.elbow = new T.Vector3()
  }
  show(scene, cam, spec, t, attack) {
    if (this.root.parent !== scene) scene.add(this.root)
    if (this.id !== spec.id) {
      this.id = spec.id
      this.root.clear()
      this.hand = model(spec)
      this.root.add(this.hand, this.sleeve)
    }
    const { smoothstep } = T.MathUtils
    const u = attack ? attack.age / attack.duration : 0
    const heavy = attack?.heavy
    const contact = heavy ? 0.45 : 0.34
    const load = smoothstep(u, 0, contact * 0.6) * (1 - smoothstep(u, contact * 0.6, contact))
    const follow = smoothstep(u, contact * 0.64, contact + 0.158) * (1 - smoothstep(u, contact + 0.188, 1))
    const drive = Math.sin(Math.PI * smoothstep(u, contact * 0.51, contact + 0.365))
    const w = Math.min(1, cam.aspect / 0.98)
    this.root.position.copy(cam.position)
    this.root.quaternion.copy(cam.quaternion)
    this.root.scale.setScalar(0.31)
    this.hand.position.set(
      (0.337 + 0.065 * load - 0.55 * follow) * w,
      -0.332 + 0.012 * Math.sin(t * 2.06) + load * (heavy ? 0.26 : 0.13) + 0.121 * drive - 0.11 * follow,
      -0.57 - 0.188 * drive,
    )
    this.hand.rotation.set(
      -0.64 -
        0.19 * spec.grip * (spec.grip === 1) +
        0.48 * load -
        (heavy ? 1.08 : 0.57) * drive -
        0.41 * follow,
      -0.35 + 0.58 * follow,
      -0.16 - 0.48 * load + 1.42 * follow + 0.01 * Math.sin(t * 2.2),
      'YXZ',
    )
    this.wrist.set(0.032, -0.068, 0.022).applyQuaternion(this.hand.quaternion).add(this.hand.position)
    this.elbow.set(0.47 * w, -0.594, -0.16).sub(this.wrist)
    this.sleeve.position.copy(this.wrist)
    this.sleeve.scale.y = this.elbow.length()
    this.sleeve.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP, this.elbow.normalize())
  }
}
