import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { modelFiles, depotFiles } from '../ModelFiles.js'
import { grid } from '../Fabrication.js'
import { slush } from '../StormFront.js'
import { batch, box, group } from '../World.js'
import { Scene } from 'three'

test('Local GLBs include their own texture bytes and buffers in both loading stages', async () => {
  assert.equal(new Set(Object.values(modelFiles)).size, Object.keys(modelFiles).length)
  for (const [id, name] of Object.entries(modelFiles)) {
    const bytes = await readFile(new URL('../public/models/' + name, import.meta.url))
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF', id)
    assert.equal(bytes.readUInt32LE(8), bytes.length, id)
    const data = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
    assert.ok(data.meshes.length, id)
    assert.ok(
      data.buffers.every((b) => !b.uri),
      id,
    )
    assert.ok(
      (data.images || []).every((im) => im.bufferView != null && !im.uri),
      id,
    )
  }
  for (const name of ['generator', 'fuel', 'tools']) assert.ok(name in depotFiles)
})

test('A pallet owns its own straps after batching with adjacent stock', () => {
  const root = new Scene()
  const tags = [0, 1].map((x) => {
    const parent = group(root, x, 0, 0)
    parent.userData.pickup = { instances: [] }
    const band = group(parent)
    box(band, 0xbc8742, 0.03, 1, 0.01, 0, 0.5, 0)
    return parent.userData.pickup.instances
  })
  batch(root)
  assert.equal(tags[0].length, 1)
  assert.equal(tags[1].length, 1)
  assert.equal(tags[0][0][0], tags[1][0][0])
  assert.notEqual(tags[0][0][1], tags[1][0][1])
})

test('Tyre tracks follow the deformed snow and stay darker than unbroken snow', () => {
  const road = grid(2, 2, (u, v) => [u - 0.5, 0, (1 - v) * 1.3])
  slush(road)
  const { position, color, normal } = road.attributes
  assert.ok(position.getY(4) < position.getY(1))
  assert.ok(color.getX(4) < color.getX(1))
  assert.ok(normal.array.every(Number.isFinite))
})
