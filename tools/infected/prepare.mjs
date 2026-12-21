// Offline conversion, run with the source directory and output directory.
// The Mint models are single meshes in different poses. Landmarks below are in
// their original Y-up coordinates, with the floor translated to zero.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, prune, resample, simplify, copyToDocument, unpartition } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { Vector3, Quaternion, MathUtils } from 'three'
const [src, dest] = process.argv.slice(2)
if (!src || !dest) throw new Error('Usage: node prepare.mjs SOURCE_DIR OUTPUT_DIR')
const manifest = fs.readFileSync(new URL('./sources.sha256', import.meta.url), 'utf8')
for (const line of manifest.trim().split('\n')) {
  const [digest, relative] = line.split('  ')
  const input = fs.readFileSync(path.join(src, relative))
  // Joint numbers and measured landmarks only apply to the verified inputs.
  if (createHash('sha256').update(input).digest('hex') !== digest)
    throw new Error('Unexpected model version: ' + relative)
}
fs.mkdirSync(dest, { recursive: true })
const V = (...v) => new Vector3(...v)
const smooth = (lo, hi, x) => MathUtils.smoothstep(x, lo, hi)
const cases = [
  [
    'line',
    'walker',
    'realistic-zombie-man',
    [
      [0.196, 1.496, -0.048],
      [0.304, 1.212, -0.045],
      [0.38, 0.956, 0.037],
    ],
    -0.035,
  ],
  [
    'voice',
    'woman',
    'zombie-woman-character',
    [
      [0.199, 1.502, -0.135],
      [0.36, 1.306, -0.068],
      [0.417, 1.475, 0.156],
    ],
    -0.115,
  ],
  [
    'office',
    'office-worker',
    'zombie-office-worker',
    [
      [0.212, 1.478, 0.117],
      [0.35, 1.251, 0.044],
      [0.435, 1.102, 0.242],
    ],
    0.076,
  ],
  ['frost', 'runner'],
  ['heavy', 'brute'],
  ['signal', 'worker'],
  ['hunter', 'soldier'],
  ['low', 'crawler'],
]
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
function bind(doc, mesh, marks, center, index) {
  const joints = doc.getRoot().listSkins()[0].listJoints()
  const p = mesh.listPrimitives()[0]
  const pos = p.getAttribute('POSITION'),
    normal = p.getAttribute('NORMAL'),
    len = pos.getCount()
  const vertices = Array.from({ length: len }, (_, i) => V(...pos.getElement(i, [])).add(V(0, 0.95, 0)))
  const ids = new Uint16Array(len * 4),
    values = new Float32Array(len * 4)
  const skirt = index === 1,
    office = index === 2
  const floor = office ? 0.039 : 0
  const size = skirt ? 0.89 : office ? 0.95 : 0.947
  const [a, b, c] = marks.map((v) => V(...v))
  const lower = c.clone().sub(b),
    upper = b.clone().sub(a)
  const transforms = {}
  for (const sign of [-1, 1]) {
    const start = sign === 1 ? 9 : 33
    for (const k of [0, 1, 2]) {
      const id = start + k,
        axis = k ? lower : upper
      const origin = [a, b, c][k].clone()
      origin.x *= sign
      const tangent = axis.clone()
      tangent.x *= sign
      const rot = new Quaternion().setFromUnitVectors(tangent.normalize(), V(sign, 0, 0))
      const joint = V(...joints[id].getWorldTranslation())
      transforms[id] = {
        rot,
        origin,
        joint,
        scale: k < 2 ? V(...joints[id + 1].getTranslation()).length() / axis.length() : size,
      }
    }
  }
  // Smooth weights over the triangle adjacency, welding UV seams by position.
  const keys = vertices.map((v) =>
    v
      .toArray()
      .map((x) => Math.round(x * 10000))
      .join('/'),
  )
  const near = new Map(keys.map((k) => [k, new Set()]))
  const tri = p.getIndices().getArray()
  const keep = []
  for (let i = 0; i < tri.length; i += 3) {
    const t = Array.from(tri.subarray(i, i + 3))
    if (
      office &&
      (t.every((n) => vertices[n].y < 0.039) ||
        t.some(
          (n) =>
            vertices[n].y < 0.04 &&
            (Math.abs(vertices[n].x) > 0.325 ||
              Math.abs(vertices[n].z) > 0.17 ||
              Math.abs(vertices[n].x) < 0.13),
        ))
    )
      continue // plinth
    for (const j of t) for (const k of t) near.get(keys[j]).add(k)
    keep.push(...t)
  }
  p.getIndices().setArray(Uint32Array.from(keep))
  let weights = vertices.map((v) => {
    const x = Math.abs(v.x),
      y = v.y,
      z = v.z,
      side = v.x > 0
    const w = new Map()
    const add = (i, f) => {
      if (f > 0.00001) w.set(i, f)
    }
    const point = V(x, y, z)
    const u = point.clone().sub(a).dot(upper) / upper.lengthSq()
    const t = point.clone().sub(b).dot(lower) / lower.lengthSq()
    const start = side ? 9 : 33
    const elbow = skirt
      ? smooth(-0.24, 0.27, t) * smooth(0.37, 0.88, u + 0.9 * Math.max(0, t))
      : smooth(0.72, 1.2, u)
    const wrist = smooth(0.74, 1.16, t)
    const edge = skirt
      ? 0.185 + Math.max(0, 1.51 - y) * 0.32
      : (office ? 0.209 : 0.192) + Math.max(0, 1.43 - y) * (office ? 0.29 : 0.185)
    let arm = smooth(edge - 0.044, edge + 0.044, x) * smooth(skirt ? 1.18 : 0.7, skirt ? 1.26 : 0.81, y)
    if (office && y < 1.28) arm = y > 0.84 ? smooth(0.218, 0.269, x) : 0
    if (!skirt && !office && y < 1.17) arm = y > 0.72 ? smooth(0.214, 0.246, x) : 0
    if (skirt && x > 0.307 && y > 1.23) arm = 1
    add(start, arm * (1 - elbow))
    add(start + 1, arm * elbow * (1 - wrist))
    add(start + 2, arm * elbow * wrist)
    const body = 1 - arm
    const leg = 1 - smooth(0.85, 1.036, y)
    const split = skirt && y > 0.184 ? smooth(-0.15, 0.15, v.x) : smooth(-0.035, 0.035, v.x)
    for (const [i, f] of [
      [56, split],
      [61, 1 - split],
    ]) {
      const knee = 1 - smooth(0.387, 0.619, y)
      const ankle = 1 - smooth(0.078, 0.215, y)
      add(i, body * leg * f * (1 - knee))
      add(i + 1, body * leg * f * knee * (1 - ankle))
      add(i + 2, body * leg * f * knee * ankle)
    }
    const waist = body * (1 - leg)
    const trunk = [0, 1, 2, 3, 4, 5]
    let remain = waist
    for (const [j, h] of [1.055, 1.17, 1.296, 1.53, 1.58].entries()) {
      const next = remain * smooth(h - 0.073, h + 0.073, y)
      add(trunk[j], remain - next)
      remain = next
    }
    add(5, remain)
    return w
  })
  for (let n = 0; n < 5; n++)
    weights = weights.map((w, i) => {
      const hood = near.get(keys[i]),
        avg = new Map()
      if (!hood.size) return w
      for (const j of hood) for (const [k, v] of weights[j]) avg.set(k, (avg.get(k) || 0) + v / hood.size)
      return avg
    })
  for (let i = 0; i < len; i++) {
    const v = vertices[i],
      n = V(...normal.getElement(i, [])),
      out = V(),
      outN = V()
    const top = Array.from(weights[i])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
    const total = top.reduce((s, [, w]) => s + w, 0)
    if (!total) throw Error('Unweighted vertex')
    const zc = office ? -0.05 + smooth(0.52, 1.67, v.y) * 0.178 : center
    const core = V(
      v.x * (1 - (office ? 0.43 : skirt ? 0.21 : 0.26) * (1 - smooth(0.18, 0.99, v.y))),
      v.y - floor,
      v.z - zc,
    ).multiplyScalar(size)
    for (const [j, [bone, weight]] of top.entries()) {
      const w = weight / total
      const transform = transforms[bone]
      if (transform) {
        const { rot, origin, joint, scale } = transform
        out.addScaledVector(v.clone().sub(origin).applyQuaternion(rot).multiplyScalar(scale).add(joint), w)
        outN.addScaledVector(n.clone().applyQuaternion(rot), w)
      } else {
        out.addScaledVector(core, w)
        outN.addScaledVector(n, w)
      }
      values[i * 4 + j] = w
      ids[i * 4 + j] = bone
    }
    pos.setElement(i, out.toArray())
    normal.setElement(i, outN.normalize().toArray())
  }
  for (const [name, data] of [
    ['JOINTS_0', ids],
    ['WEIGHTS_0', values],
  ])
    p.setAttribute(name, doc.createAccessor().setBuffer(pos.getBuffer()).setArray(data).setType('VEC4'))
  p.getMaterial().setName('North_' + index)
}
// Keep teeth, jaw, skin and eye contours aligned while varying brow depth,
// jaw width, cheek hollow and bridge of the nose for each stock rig.
function face(root, index) {
  const head = V(...root.listSkins()[0].listJoints()[5].getWorldTranslation())
  const factor = [0, 0, 0, 0.926, 1.14, 1, 1, 1][index]
  const seen = new Set()
  for (const prim of root.listMeshes()[0].listPrimitives()) {
    if (!/Skin|Eye|Teeth|Gum/.test(prim.getMaterial().getName())) continue
    const attr = prim.getAttribute('POSITION')
    if (seen.has(attr)) continue
    seen.add(attr)
    for (let i = 0; i < attr.getCount(); i++) {
      const v = V(...attr.getElement(i, []))
        .sub(head)
        .divideScalar(factor)
      const { x, y, z } = v
      const f =
        smooth(0.012, 0.081, z) *
        smooth(-0.09, -0.01, y) *
        (1 - smooth(0.13, 0.192, y)) *
        (1 - smooth(0.058, 0.094, Math.abs(x)))
      if (!f) continue
      const nose = Math.exp(-((x / 0.022) ** 2) - ((y - 0.057) / 0.026) ** 2) * smooth(0.092, 0.13, z)
      const jaw = Math.exp(-(((y - 0.016) / 0.043) ** 2))
      v.z -= f * (nose * (index === 3 ? 0.029 : 0.019) + 0.009 * Math.exp(-(((y - 0.119) / 0.024) ** 2)))
      v.x *= 1 + f * jaw * (index === 4 ? 0.17 : -0.082)
      v.x += f * jaw * (index === 7 ? 0.008 : index === 5 ? -0.004 : 0)
      v.y += f * jaw * (index === 3 ? 0.009 : index === 4 ? -0.006 : 0)
      attr.setElement(i, v.multiplyScalar(factor).add(head).toArray())
    }
  }
}
for (const [index, [name, base, mint, marks, center]] of cases.entries()) {
  const doc = await io.read(path.join(src, 'cast/zombie-' + base + '.glb'))
  const root = doc.getRoot()
  for (const clip of root.listAnimations())
    if (!['Idle', 'Walk', 'Run', 'Hit', 'Crawl', 'Scream', 'Attack'].includes(clip.getName())) clip.dispose()
  if (mint) {
    const from = await io.read(path.join(src, 'mint/' + mint + '.glb'))
    const mesh = from.getRoot().listMeshes()[0]
    const replacement = copyToDocument(doc, from, [mesh]).get(mesh)
    root
      .listNodes()
      .find((n) => n.getSkin())
      .setMesh(replacement)
    bind(doc, replacement, marks, center, index)
    root.setExtras({
      mesh: 'Mint ' + mint + ' CC0 1.0',
      motion: 'vinish.dev Zombie ' + base + ' CC BY 4.0',
      changes: 'Pose conversion, skin weights and motion transfer',
    })
  }
  if (!mint) face(root, index)
  await doc.transform(prune(), unpartition(), resample())
  if (!mint) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: 0.42, error: 0.002 }))
  await doc.transform(
    meshopt({
      encoder: MeshoptEncoder,
      level: 'medium',
      quantizePosition: 16,
      quantizeNormal: 12,
      quantizeTexcoord: 14,
    }),
  )
  const data = await io.writeBinary(doc)
  fs.writeFileSync(path.join(dest, 'cast-' + name + '.glb'), data)
  console.log(
    'actor',
    name,
    data.byteLength,
    root
      .listMeshes()[0]
      .listPrimitives()
      .reduce((a, p) => a + p.getIndices().getCount() / 3, 0),
  )
}
