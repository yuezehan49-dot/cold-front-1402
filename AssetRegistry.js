import { Box3, Vector3, Group } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { modelFiles, depotFiles } from './ModelFiles.js'
import { share } from './World.js'

import { decodeEmbedded } from './Embedded.js'

// Optional replacements and bundled local assets share one loader.
export const models = {
  noodles: null, // e.g. '/models/noodles.glb'
  hotpot: null,
  power: null,
  ...Object.fromEntries(Object.entries(modelFiles).map(([key, file]) => [key, './models/' + file])),
}
const opening = Object.fromEntries(Object.entries(models).filter(([key]) => !(key in depotFiles)))
class AssetRegistry {
  constructor() {
    this.loaded = new Map()
    this.loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  }
  preloadDepot() {
    return (this.depotReady ??= this.preload(
      Object.fromEntries(Object.keys(depotFiles).map((key) => [key, models[key]])),
    ))
  }
  async preload(paths = opening) {
    await Promise.all(
      Object.entries(paths).map(async ([key, path]) => {
        if (!path) return
        try {
          const source = document.getElementById('glb-' + key)
          const model =
            source && path === './models/' + modelFiles[key]
              ? await this.loader.parseAsync(decodeEmbedded(source), '')
              : await this.loader.loadAsync(path)
          if (!model.scene) throw Error('Missing scene')
          // Clones share geometry and materials with this template. Mark them
          // so a scene teardown never disposes the registry copy.
          model.scene.traverse((node) => {
            if (node.geometry) share(node.geometry)
            const mats = Array.isArray(node.material) ? node.material : node.material ? [node.material] : []
            for (const mat of mats) {
              share(mat)
              for (const slot of [
                'map',
                'normalMap',
                'roughnessMap',
                'metalnessMap',
                'emissiveMap',
                'alphaMap',
                'aoMap',
                'envMap',
                'bumpMap',
              ]) {
                if (mat[slot]) share(mat[slot])
              }
            }
          })
          this.loaded.set(key, model)
        } catch (error) {
          console.warn('使用内置几何模型', key, error)
        }
      }),
    )
  }
  instance(key) {
    const gltf = this.loaded.get(key)
    if (!gltf) return null
    return { scene: clone(gltf.scene), animations: gltf.animations }
  }
  // Local +Z faces the player. Fit the model into the supplied footprint, pivot at floor.
  place(key, parent, size, build) {
    const pivot = new Group()
    parent.add(pivot)
    if (!this.loaded.has(key)) {
      build(pivot)
      return pivot
    }
    const gltf = this.loaded.get(key),
      obj = clone(gltf.scene)
    const bounds = new Box3().setFromObject(obj),
      dim = bounds.getSize(new Vector3())
    const scale = Math.min(...size.map((s, i) => s / Math.max(0.001, dim.getComponent(i))))
    obj.scale.multiplyScalar(scale)
    const offset = bounds.getCenter(new Vector3())
    offset.y = bounds.min.y
    obj.position.addScaledVector(offset, -scale)
    obj.traverse((m) => {
      if (m.isMesh) m.castShadow = m.receiveShadow = true
    })
    pivot.add(obj)
    return pivot
  }
}
export const assets = new AssetRegistry()
