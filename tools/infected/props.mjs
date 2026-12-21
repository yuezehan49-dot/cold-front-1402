// Offline only. The original Poly Haven maps and meshes remain in art/props-source.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { simplify, prune, weld } from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
await MeshoptSimplifier.ready
for (const name of ['street_lamp_01', 'industrial_storage_cart', 'security_camera_01', 'hand_truck']) {
  const doc = await io.read('art/props-source/' + name + '.glb')
  const count = () =>
    doc
      .getRoot()
      .listMeshes()
      .flatMap((m) => m.listPrimitives())
      .reduce((v, p) => v + p.getIndices().getCount() / 3, 0)
  const before = count()
  const lamp = name === 'street_lamp_01'
  await doc.transform(
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: lamp ? 0.17 : 0.33, error: lamp ? 0.0014 : 0.0019 }),
    prune(),
  )
  console.log(name, before, count())
  await io.write((process.argv[2] ?? 'public/models') + '/' + name + '.glb', doc)
}
