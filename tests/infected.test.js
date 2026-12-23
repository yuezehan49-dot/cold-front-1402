import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { roles } from '../InfectedRoles.js'
import { modelFiles } from '../ModelFiles.js'
import { legs } from '../NorthLine.js'

// Exercise the production geometry and skin decoder. Textures are checked in
// the WebGL tests. Node does not have a native ImageBitmap implementation.
globalThis.self = globalThis
// GLTFLoader probes WebP support with a 1x1 image before calling createImageBitmap.
globalThis.Image = class {
  height = 1
  set src(value) {
    assert.match(value, /^data:image\/webp/)
    queueMicrotask(() => this.onload())
  }
}
globalThis.createImageBitmap = async () => ({ width: 1, height: 1 })

test('Nine independently skinned models, bounded patrol cost and usable animation poses', async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const faces = []
  const names = roles.map((r) => modelFiles[r.model])
  assert.equal(new Set(names).size, 9)
  for (const [id, name] of names.entries()) {
    const bytes = await readFile(new URL('../public/models/' + name, import.meta.url))
    const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
    const { scene, animations, asset } = await loader.parseAsync(data, '')
    assert.match(asset.copyright, /vinish.dev .*CC BY 4.0/)
    let count = 0,
      passes = 0
    const header = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
    assert.ok(header.extensionsRequired.includes('EXT_meshopt_compression'))
    assert.ok(header.images.length === 3 && header.images.every((im) => im.mimeType === 'image/webp'))
    assert.ok(bytes.length < 1024 * 1024)
    assert.match(asset.copyright, /Lee Perry-Smith/)
    scene.traverse((o) => {
      if (!o.isSkinnedMesh) return
      passes++
      const { skinWeight, skinIndex, _surface, position } = o.geometry.attributes
      assert.equal(skinIndex.count, skinWeight.count)
      assert.equal(_surface.count, position.count, name)
      assert.equal(_surface.itemSize, 4)
      assert.equal(_surface.normalized, false)
      assert.ok(_surface.array instanceof Uint8Array)
      for (let i = 0; i < skinIndex.count; i++) {
        let sum = 0
        for (let k = 0; k < 4; k++) {
          sum += skinWeight.getComponent(i, k)
          assert.ok(skinIndex.getComponent(i, k) < o.skeleton.bones.length, name)
        }
        assert.ok(Math.abs(1 - sum) < 0.02, name)
      }
      count += o.geometry.index.count / 3
    })
    assert.ok(count >= 10000 && count <= 15000, name)
    assert.equal(passes, [3, 8].includes(id) ? 2 : 1)
    faces.push(count)
    const mixer = new AnimationMixer(scene)
    for (const move of ['Idle', 'Attack', 'Hit', ...(id === 7 ? ['Crawl'] : ['Walk', 'Run', 'Scream'])]) {
      const clip = animations.find((a) => a.name === move)
      assert.ok(clip?.duration > 0, name + ' ' + move)
      mixer.stopAllAction()
      mixer.clipAction(clip).play()
      for (const fraction of [0.15, 0.52, 0.82]) {
        mixer.setTime(clip.duration * fraction)
        scene.updateMatrixWorld(true)
        const bounds = new Box3().setFromObject(scene, true)
        const dim = bounds.getSize(new Vector3())
        assert.ok(
          bounds.min.y > -0.38 && bounds.max.y < 2.65 && dim.y > 0.28 && dim.x < 2.8 && dim.z < 3,
          name + ' ' + move + ' ' + dim.toArray(),
        )
      }
    }
  }
  for (const leg of legs) {
    assert.ok(leg.patrol.reduce((sum, id) => sum + faces[id], 0) <= 70000, leg.title)
    if (leg.boss !== undefined)
      assert.ok(leg.patrol.slice(1).reduce((sum, id) => sum + faces[id], faces[leg.boss]) <= 70000)
  }
})

import { InfectedMotion, offhand, strikePose, stepIn } from '../InfectedMotion.js'
import { Group, InstancedMesh, Matrix4, BoxGeometry, MeshStandardMaterial } from 'three'
import { platformCrates } from '../NorthArt.js'

test('Stride follows actual travel, limbs stay finite and either hand reaches on the damage frame', async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  for (const { id, model, windup } of roles) {
    const bytes = await readFile(new URL('../public/models/' + modelFiles[model], import.meta.url))
    const { scene: actor, animations } = await loader.parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      '',
    )
    const actions = {},
      mixer = new AnimationMixer(actor)
    actor.updateMatrixWorld(true)
    actor.traverse((m) => {
      if (m.isSkinnedMesh) {
        const { skinWeight, _surface, color, normal } = m.geometry.attributes
        assert.equal(_surface.count, skinWeight.count)
        assert.equal(_surface.itemSize, 4)
        assert.ok(normal.array.every(Number.isFinite) && color.array.every(Number.isFinite))
        for (let i = 0; i < skinWeight.count; i++) {
          const w = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i)
          assert.ok(Math.abs(w - 1) < 0.02)
        }
      }
    })
    const attack = animations.find((c) => c.name === 'Attack')
    for (const clip of [...animations, offhand(attack)]) {
      const action = (actions[clip.name] = mixer.clipAction(clip))
      action.paused = true
      action.setEffectiveWeight(0).play()
    }
    const sample = (a, t, w) => {
      if (a) {
        a.time = t % a.getClip().duration
        a.setEffectiveWeight(w)
      }
    }
    const rig = { actor, mixer, actions, sample, idle: actions.Idle, walk: actions.Walk || actions.Crawl }
    const motion = new InfectedMotion(rig, id)
    const dt = 1 / 60
    for (let i = 0; i < 110; i++) {
      actor.position.z += 0.014
      motion.update(i * dt, dt, { metres: 0.014 })
      if (id !== 7 && i % 11 === 0) {
        actor.updateMatrixWorld(true)
        const bottom = new Box3().setFromObject(actor, true).min.y
        assert.ok(bottom > -0.07 && bottom < 0.08, model + ' floating ' + bottom)
      }
    }
    const phase = motion.cycle
    for (let i = 0; i < 35; i++) motion.update(i * dt, dt)
    assert.equal(motion.cycle, phase)
    for (const alternate of [false, true]) {
      for (let i = 0; i <= 48; i++)
        motion.update(2 + i * dt, dt, { age: (windup * i) / 48, windup, alternate, alert: true })
      const hand = actor.getObjectByName('mixamorig' + (alternate ? 'Left' : 'Right') + 'Hand')
      const p = hand.getWorldPosition(new Vector3())
      assert.ok(p.z - actor.position.z > 0.68, model + ' reach')
      assert.ok(id === 7 ? p.y < 0.65 : p.y > 1.04, model + ' wrist ' + p.y)
      assert.equal(strikePose(id, windup, windup).impact, 1)
      assert.equal(stepIn(windup, windup), 1)
      assert.equal(stepIn(0.55 * windup, windup), 0)
      assert.equal(attack.name, 'Attack')
      motion.update(3, dt, { stunned: 1, recoil: 0.03 })
      actor.traverse((o) => assert.ok(o.quaternion.toArray().every(Number.isFinite)))
    }
  }
})

test('The station retains every crate and swaps only the distant ones', () => {
  const scene = new Group()
  const geo = new BoxGeometry()
  const high = new InstancedMesh(geo, new MeshStandardMaterial(), 3)
  ;[0, 5, 16].forEach((x, i) => high.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 0)))
  scene.add(high)
  const update = platformCrates(scene, geo)
  update(new Vector3(0, 0, 0))
  assert.deepEqual(
    scene.children.map((m) => m.count),
    [2, 1],
  )
  update(new Vector3(16, 0, 0))
  assert.deepEqual(
    scene.children.map((m) => m.count),
    [1, 2],
  )
  update(new Vector3(5, 0, 0))
  assert.deepEqual(
    scene.children.map((m) => m.count),
    [2, 1],
  )
})
