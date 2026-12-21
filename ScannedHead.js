import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from './World.js'
import { assets } from './AssetRegistry.js'
import { skinMaterial } from './InfectedSkin.js'

const { smoothstep } = T.MathUtils
const bell = (a, b) => Math.exp(-a * a - b * b)
const cache = new Map()
// Width, height, cheek recession, deviation of the septum, jaw, eye tilt.
const form = {
  0: [1.01, 1.05, 6, 2, 0.96, -0.1],
  2: [0.94, 1.08, 10, -4, 0.88, 0.12],
  3: [0.948, 0.98, 9, 2, 0.79, 0.22],
  7: [1.05, 1.09, 12, 5, 0.89, -0.19],
  4: [1.23, 1.1, 3, -3, 1.21, -0.21],
  5: [1.045, 1, 8, 5, 0.96, 0.1],
  6: [1.01, 1.01, 6, -2, 1, -0.05],
}
const mm = (a, b, c) => new T.Vector3(a * 0.001, b * 0.001, c * 0.001)
function headMesh(source, id, grain) {
  const [w, h, gaunt, deviate, jaw, tilt] = form[id]
  const geo = source.geometry.clone()
  const pos = geo.attributes.position
  const tissue = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  const open = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  const split = [],
    front = []
  const crop = new Uint8Array(pos.count)
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i),
      d = pos.getZ(i)
    const x = (u + 0.057) * 48,
      y = (v - 1.59) * 51,
      z = (d - 1.88) * 49
    const ax = Math.abs(x),
      side = Math.sign(x)
    const face = smoothstep(z, -38, -11)
    const eye = ax - 32,
      eyelid = y + 0.04 * eye
    const lid = bell(eye / 14, eyelid / 8) * face
    const bridge = bell(x / 10, (y + 25) / 18) * face
    const temple = bell((ax - 53) / 22, (y + 44) / 19) * face
    const brow = bell(eye / 22, (y - 14) / 8) * face
    const browFold = bell(x / 17, (y - 14) / 14) * face
    const jawWeight = (1 - smoothstep(y, -64, -28)) * smoothstep(z, -57, -8)
    const seam = y + 58.6 + 0.004 * x * x
    const mouth = bell(x / 23, seam / 11) * face
    const neck = 1 - smoothstep(y, -141, -101)
    let X =
      x * (1 + (jaw - 1) * jawWeight) - temple * side * gaunt * 0.48 + bridge * deviate + side * 0.9 * brow
    let Y = y + brow * (tilt * eye - 3.2) + side * 1.6 * brow + mouth * side * 2.1
    let Z = z - temple * gaunt + 3.6 * brow - 2 * bridge - 3.5 * lid + 1.8 * browFold
    Z += face * bell((ax - 41) / 18, (y + 22) / 12) * 3.5
    Y += lid * (eyelid > 0 ? 4.1 : -3.4)
    Y += mouth * (seam > 0 ? 1.5 : -3.4)
    if (id === 3) {
      Z -= bridge * 6 + brow * 2.4
      Y += bell((ax - 43) / 23, (y + 22) / 15) * 3 * face
      X *= 1 - 0.14 * bridge
      Y += 4 * jawWeight
    }
    if (id === 7) {
      const sag = bell((x + 19) / 28, (y + 53) / 28) * face
      X -= sag * 5
      Z -= bridge * 8 + sag * 3
      Y -= sag * 6
    }
    const lower = (1 - smoothstep(seam, -4, 0.5)) * smoothstep(z, -20, 4) * (1 - smoothstep(ax, 24, 51))
    const hinge = lower * (1 - smoothstep(-y, 92, 121))
    // Taper the neck into the coat and discard the shoulder portion of the bust.
    X *= 1 - neck * 0.25
    Z += neck * 12
    if (v < -1.15 || (d < 0.32 && v < -0.61) || (Math.abs(u) > 1.44 && v < 0.2)) crop[i] = 1
    split[i] = [eyelid, seam]
    front[i] = [ax, z]
    tissue.setXYZ(i, x, y, z)
    pos.setXYZ(i, X * w * 0.001, (Y + 87) * h * 0.001, (Z + 97) * h * 0.001)
    open.setXYZ(i, hinge * deviate * 0.00065, -hinge * 0.021 * h, -hinge * 0.006 * h)
  }
  const keep = []
  for (let i = 0; i < geo.index.count; i += 3) {
    const tri = geo.index.array.subarray(i, i + 3)
    if (tri.some((k) => crop[k])) continue
    const cross = (k) => tri.some((t) => split[t][k] < 0) && tri.some((t) => split[t][k] >= 0)
    if (cross(0) && tri.every((k) => front[k][0] > 20 && front[k][0] < 45 && front[k][1] > -10)) continue
    if (cross(1) && tri.every((k) => front[k][0] < 23 && front[k][1] > 4)) continue
    keep.push(...tri)
  }
  geo.setIndex(keep)
  geo.setAttribute('anatomy', tissue)
  geo.computeVertexNormals()
  geo.morphTargetsRelative = true
  geo.morphAttributes.position = [open]
  const mat = source.material.clone()
  mat.name = 'Tissue'
  mat.color.setHex([0xabb6ad, 0, 0xbfc3b9, 0xb3ced5, 0xc5ccc3, 0xb3b0a3, 0x96a9ab, 0xbca99b][id])
  skinMaterial(mat, id, grain)
  mat.normalScale.set(0.79, -0.79)
  const skull = new T.Mesh(geo, mat)
  skull.name = 'InfectedFace'
  skull.castShadow = skull.receiveShadow = true
  return skull
}

// Receding hairline. Grow short, tapered clumps from the actual scalp.
function hair(part, skull) {
  const pos = skull.geometry.attributes.position
  const tri = skull.geometry.index.array
  const roots = [],
    verts = [],
    colors = [],
    ix = []
  const rng = random(17492)
  for (let i = 0; i < tri.length; i += 3) {
    const p = new T.Vector3().fromBufferAttribute(pos, tri[i])
    if (
      p.y > 0.098 + Math.max(0, p.z + 0.012) * 0.87 + Math.sin(p.x * 80) * 0.008 &&
      p.y > 0.082 &&
      p.z < 0.09
    )
      roots.push(i)
  }
  for (let k = 0; k < 1350; k++) {
    const t = roots[Math.floor(rng() * roots.length)]
    const a = new T.Vector3().fromBufferAttribute(pos, tri[t])
    const b = new T.Vector3().fromBufferAttribute(pos, tri[t + 1])
    const c = new T.Vector3().fromBufferAttribute(pos, tri[t + 2])
    a.lerp(b, rng()).lerp(c, rng() * 0.73)
    const n = a
      .clone()
      .sub(new T.Vector3(0, 0.143, 0))
      .normalize()
    const flow = new T.Vector3(0.47 + (rng() - 0.5) * 0.52, -0.88 + rng() * 0.67, -0.92)
    flow.addScaledVector(n, -n.dot(flow)).normalize()
    const side = new T.Vector3().crossVectors(n, flow).normalize()
    const wide = 0.001 + rng() * 0.0025,
      length = 0.012 + rng() * 0.022,
      arch = 0.001 + rng() * 0.003
    const start = verts.length / 3,
      tint = 0.018 + rng() ** 4 * 0.117
    for (const u of [0, 0.45, 1]) {
      const point = a
        .clone()
        .addScaledVector(flow, length * u)
        .addScaledVector(n, u === 0 ? -0.0012 : arch + u * 0.003)
      for (const j of [-1, 1]) {
        verts.push(
          ...point
            .clone()
            .addScaledVector(side, j * wide * (1 - u * 0.97))
            .toArray(),
        )
        colors.push(tint * (0.5 + u), tint * (0.41 + u * 0.68), tint * (0.31 + u * 0.48))
      }
    }
    for (const i of [start, start + 2]) ix.push(i, i + 1, i + 3, i + 3, i + 2, i)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  const m = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.77 }),
  )
  part.add(m)
}

function fittings(id, grain) {
  const [w, h] = form[id]
  const head = new T.Group()
  const eyeMat = new T.MeshStandardMaterial({ name: 'Eye', roughness: 0.2 })
  skinMaterial(eyeMat, id, grain)
  for (const side of [-1, 1]) {
    const orb = new T.SphereGeometry(0.0126, 20, 14)
    const pos = orb.attributes.position
    const uv3 = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
    for (let i = 0; i < pos.count; i++) uv3.setXYZ(i, side * 32 + pos.getX(i) * 1000, pos.getY(i) * 1000, 0)
    orb.setAttribute('anatomy', uv3)
    const eye = new T.Mesh(orb, eyeMat)
    eye.position.copy(mm(side * 32 * w, 87 * h, (id === 4 ? 84.5 : 83.3) * h))
    eye.scale.set(w, h, h)
    head.add(eye)
  }
  const cavity = new T.Mesh(new T.SphereGeometry(1, 16, 10), new T.MeshStandardMaterial({ color: 0x19090b }))
  cavity.position.copy(mm(0, 17 * h, 97 * h))
  cavity.scale.copy(mm(25 * w, 21 * h, 9 * h))
  head.add(cavity)
  const enamel = new T.MeshStandardMaterial({ color: 0x938169, roughness: 0.42, vertexColors: true })
  for (const lower of [false, true]) {
    const teeth = []
    for (let k = -3; k < 3; k++) {
      if ((id === 4 && k === 1 && !lower) || (id === 2 && lower && k === -2)) continue
      const dx = k + 0.5
      const len = 6.3 + Math.sin(k * 4 + id) * 1.35
      const g = new RoundedBoxGeometry(0.006 * w, len * 0.001 * h, 0.005, 1, 0.0012)
      const p = g.attributes.position
      const tint = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
      for (let i = 0; i < p.count; i++) {
        const a = smoothstep(p.getY(i) * (lower ? 1 : -1), -0.003, 0.002)
        tint.setXYZ(i, 0.22 + 0.78 * a, 0.08 + 0.92 * a, 0.04 + 0.96 * a)
      }
      g.setAttribute('color', tint)
      g.rotateZ(Math.sin(k * 3 + id) * 0.14)
      g.translate(dx * 0.0063 * w, (lower ? 23 : 30.5) * h * 0.001, (110 - dx * dx * 0.83) * h * 0.001)
      teeth.push(g)
    }
    const row = new T.Mesh(mergeGeometries(teeth), enamel)
    row.name = lower ? 'LowerTeeth' : 'UpperTeeth'
    head.add(row)
  }
  return head
}

// Trim the old skull in the neutral pose. Leave helmets and body equipment
// on the original skeleton. The cropped geometry is shared by all instances.
function cropOld(m, head, id) {
  if (/^(Eye|Teeth|Gum|Hair)/.test(m.material.name)) {
    m.visible = false
    return
  }
  if (!/^(Skin_|North_)/.test(m.material.name)) return
  const g = m.geometry
  if (g.userData.trimmed) return
  const inv = head.matrixWorld.clone().invert().multiply(m.matrixWorld)
  const v = new T.Vector3()
  const keep = []
  const cut = new Uint8Array(g.attributes.position.count)
  for (let i = 0; i < cut.length; i++) {
    m.getVertexPosition(i, v).applyMatrix4(inv)
    const high = v.y > (id === 2 ? -0.048 : -0.018) && Math.abs(v.x) < 0.169
    const chin = v.z > 0.064 && Math.abs(v.x) < 0.116 && v.y > (id === 2 ? -0.151 : -0.083)
    cut[i] = +(high || chin)
  }
  const tri = g.index.array
  for (let i = 0; i < tri.length; i += 3) {
    if (!cut[tri[i]] && !cut[tri[i + 1]] && !cut[tri[i + 2]]) keep.push(tri[i], tri[i + 1], tri[i + 2])
  }
  g.setIndex(keep)
  g.userData.trimmed = true
}
export function fitHead(body, id, grain) {
  if (!form[id] || !assets.loaded.has('dermis')) return false
  const bone = body.getObjectByName('mixamorigHead')
  body.traverse((m) => {
    if (m.isSkinnedMesh) cropOld(m, bone, id)
  })
  if (!cache.has(id)) {
    const source = assets.instance('dermis').scene.getObjectByProperty('isMesh', true)
    const part = fittings(id, grain)
    const face = headMesh(source, id, grain)
    part.add(face)
    if (id === 2) hair(part, face)
    cache.set(id, part)
  }
  bone.add(cache.get(id).clone())
  return true
}
