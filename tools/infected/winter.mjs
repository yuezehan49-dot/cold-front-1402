// Rebuild from locally archived bind rigs and scan. No runtime mesh surgery.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { meshopt, prune, unpartition } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier, MeshoptDecoder } from 'meshoptimizer'
import { Matrix4 } from 'three'
import { fileURLToPath } from 'node:url'
import { writeFile } from 'node:fs/promises'
import { Pattern } from './pattern.mjs'
import { portrait } from './portraits.mjs'
import { tailor } from './coats.mjs'
import { atlas } from './weave.mjs'
import { equip } from './equipment.mjs'

const rootPath = fileURLToPath(new URL('../../', import.meta.url))
const source = rootPath + 'art/cast-source/'
await Promise.all([MeshoptDecoder.ready, MeshoptSimplifier.ready, MeshoptEncoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
})
const dermis = await io.read(source + 'dermis.glb')
const textures = await atlas(dermis)
const scan = dermis.getRoot().listMeshes()[0].listPrimitives()[0]
const roster = ['line', 'voice', 'office', 'frost', 'heavy', 'signal', 'hunter', 'low', 'broadcast']
for (const [id, name] of roster.entries()) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue
  const doc = await io.read(source + 'cast-' + (id === 8 ? 'heavy' : name) + '.glb')
  const root = doc.getRoot()
  root.getAsset().copyright += ' / ' + dermis.getRoot().getAsset().copyright
  const node = root.listNodes().find((n) => n.getMesh())
  const skin = node.getSkin(),
    joints = skin.listJoints()
  const buf = root.listBuffers()[0]
  const accessor = (name, type, array) =>
    doc.createAccessor(name).setBuffer(buf).setType(type).setArray(array)
  const inverse = joints.flatMap((n) => new Matrix4().fromArray(n.getWorldMatrix()).invert().toArray())
  skin.setInverseBindMatrices(accessor('winter bind', 'MAT4', new Float32Array(inverse)))
  const g = new Pattern(joints, id)
  tailor(g)
  equip(g)
  portrait(g, scan, [4400, 3350, 3610, 4430, 2870, 3840, 3230, 5600, 2350][id])
  const attrs = g.finish()
  const mesh = doc.createMesh('Frostline_' + name)
  node.setMesh(mesh)
  const type = { POSITION: 'VEC3', NORMAL: 'VEC3', COLOR_0: 'VEC3', TEXCOORD_0: 'VEC2' }
  const attributes = Object.entries(attrs).map(([key, data]) => [
    key,
    accessor(key, type[key] || 'VEC4', data),
  ])
  const count = (g.shell.length + g.index.length) / 3
  console.log(name, count, 'triangles')
  doc.createExtension(EXTTextureWebP).setRequired(true)
  const maps = textures.map((bytes, i) =>
    doc.createTexture(['thread', 'relief', 'roughness'][i]).setImage(bytes).setMimeType('image/webp'),
  )
  for (const [i, ix] of [g.index, g.shell].entries()) {
    if (!ix.length) continue
    const mat = doc
      .createMaterial(i ? 'Glaze' : 'Winter')
      .setDoubleSided(true)
      .setMetallicFactor(0)
    if (i) mat.setRoughnessFactor(0.22)
    else
      mat
        .setBaseColorTexture(maps[0])
        .setNormalTexture(maps[1])
        .setNormalScale(0.54)
        .setMetallicRoughnessTexture(maps[2])
    const prim = doc
      .createPrimitive()
      .setIndices(accessor('triangles', 'SCALAR', new Uint16Array(ix)))
      .setMaterial(mat)
    for (const [key, attr] of attributes) prim.setAttribute(key, attr)
    mesh.addPrimitive(prim)
  }
  await doc.transform(
    prune({ keepAttributes: true }),
    unpartition(),
    meshopt({
      encoder: MeshoptEncoder,
      level: 'medium',
      quantizePosition: 16,
      quantizeNormal: 12,
      quantizeTexcoord: 14,
    }),
  )
  const bytes = await io.writeBinary(doc)
  await writeFile(rootPath + 'public/models/cast-' + name + '.glb', bytes)
  console.log(' ', bytes.length, 'bytes')
}
