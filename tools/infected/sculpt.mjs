// Repack only the mesh and two 1K textures from the CC BY 3.0 scan.
// Usage: node tools/infected/sculpt.mjs path/to/LeePerrySmith
import fs from 'node:fs'
import path from 'node:path'
const read = (name) => fs.readFileSync(path.join(process.argv[2], name))
const src = read('LeePerrySmith.glb')
const length = src.readUInt32LE(12)
const root = JSON.parse(src.toString('utf8', 20, 20 + length))
const parts = [src.subarray(28 + length)]
root.asset.copyright =
  'Infinite, 3D Head Scan by Lee Perry-Smith. CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ Based on www.triplegangers.com. Repacked, cropped, textured and re-sculpted for Cold Front.'
delete root.cameras
root.nodes = [{ mesh: 0, name: 'Cranium' }]
root.scenes = [{ nodes: [0] }]
root.scene = 0
root.images = ['Map-COL.jpg', 'Infinite-Level_02_Tangent_SmoothUV.jpg'].map((file) => {
  const jpg = read(file)
  const bufferView = root.bufferViews.length
  root.bufferViews.push({
    buffer: 0,
    byteLength: jpg.length,
    byteOffset: parts.reduce((n, p) => p.length + n, 0),
  })
  parts.push(jpg, Buffer.alloc((4 - (jpg.length % 4)) % 4))
  return { bufferView, mimeType: 'image/jpeg' }
})
// The source UVs expect bottom-left image origin.
const uv = root.bufferViews[3]
const coords = new Float32Array(parts[0].buffer, parts[0].byteOffset + uv.byteOffset, uv.byteLength / 4)
for (let i = 1; i < coords.length; i += 2) coords[i] = 1 - coords[i]
root.textures = [{ source: 0 }, { source: 1 }]
root.materials = [
  {
    name: 'Dermis',
    pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.68 },
    normalTexture: { index: 1 },
  },
]
const bin = Buffer.concat(parts)
root.buffers = [{ byteLength: bin.length }]
const json = Buffer.from(JSON.stringify(root))
const header = Buffer.alloc(20)
const binary = Buffer.alloc(8)
const doc = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)])
header.write('glTF')
header.writeUInt32LE(2, 4)
header.writeUInt32LE(28 + doc.length + bin.length, 8)
header.writeUInt32LE(doc.length, 12)
header.write('JSON', 16)
binary.writeUInt32LE(bin.length)
binary.write('BIN', 4)
fs.writeFileSync('public/models/dermis.glb', Buffer.concat([header, doc, binary, bin]))
