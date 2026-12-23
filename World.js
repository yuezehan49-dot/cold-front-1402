import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const TAU = Math.PI * 2
export function random(seed = 1402) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const geometries = new Map(),
  materials = new Map()
// GPU objects that are intentionally reused across scenes. A scene teardown
// must never dispose these — only exclusive meshes, materials and textures.
const shared = new WeakSet()
export function share(resource) {
  if (resource && typeof resource === 'object') shared.add(resource)
  return resource
}
export function isShared(resource) {
  return shared.has(resource)
}
function cached(cache, key, create) {
  if (!cache.has(key)) cache.set(key, share(create()))
  return cache.get(key)
}
export function pbr(color, roughness = 0.65, metalness = 0) {
  if (color?.isMaterial) return color
  const tex = color?.isTexture
  return cached(materials, [tex ? color.uuid : color, roughness, metalness].join('/'), () => {
    const m = new T.MeshStandardMaterial({ ...(tex ? { map: color } : { color }), roughness, metalness })
    // Leave the top end of the HDR range to light fixtures and luminous particles.
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight=min(outgoingLight,vec3(2.0));\n#include <opaque_fragment>',
      )
    }
    return m
  })
}
export function glow(color, intensity = 4) {
  return cached(
    materials,
    'light' + color + '_' + intensity,
    () => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(intensity) }),
  )
}
export function group(parent, x = 0, y = 0, z = 0, angle = 0) {
  const obj = new T.Group()
  obj.position.set(x, y, z)
  obj.rotation.y = angle
  parent.add(obj)
  return obj
}
export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, pbr(mat))
  m.position.set(x, y, z)
  m.receiveShadow = true
  m.castShadow = !m.material.transparent && !m.material.isMeshBasicMaterial
  parent.add(m)
  return m
}
const cube = share(new T.BoxGeometry()),
  quad = share(new T.PlaneGeometry())
export function box(parent, mat, w, h, d, x, y, z, r = 0) {
  const geo = r
    ? cached(geometries, 'b' + [w, h, d, r], () => new RoundedBoxGeometry(w, h, d, r < 0.016 ? 1 : 2, r))
    : cube
  const obj = mesh(parent, geo, mat, x, y, z)
  if (!r) obj.scale.set(w, h, d)
  return obj
}
export function plane(parent, mat, w, h, x, y, z, ry = 0, rx = 0) {
  const obj = mesh(parent, quad, mat, x, y, z)
  obj.scale.set(w, h, 1)
  obj.rotation.set(rx, ry, 0, 'YXZ')
  obj.castShadow = false
  return obj
}
export function cylinder(parent, mat, r, h, x, y, z, bottom = r, n = 32) {
  const geo = cached(geometries, 'c' + [bottom / r, n], () => new T.CylinderGeometry(1, bottom / r, 1, n))
  const obj = mesh(parent, geo, mat, x, y, z)
  obj.scale.set(r, h, r)
  return obj
}
export function ellipsoid(parent, mat, a, b, c, x, y, z, n = 16) {
  const geo = cached(geometries, 's' + n, () => new T.SphereGeometry(1, n, Math.floor(n * 0.7)))
  const obj = mesh(parent, geo, mat, x, y, z)
  obj.scale.set(a, b, c)
  return obj
}
export function ring(parent, mat, r, t, x, y, z) {
  // Match tessellation to physical scale. A garnish no longer costs as
  // many triangles as the steel rim of the pot beside it.
  const geo = cached(
    geometries,
    'r' + [r, t],
    () => new T.TorusGeometry(r, t, r < 0.018 ? 5 : 8, r < 0.018 ? 10 : r < 0.083 ? 24 : 48),
  )
  const obj = mesh(parent, geo, mat, x, y, z)
  obj.rotation.x = Math.PI / 2
  return obj
}
export function rod(parent, mat, r, a, b, r2 = r, n = 12) {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    C = A.clone().lerp(B, 0.5)
  const obj = cylinder(parent, mat, r, A.distanceTo(B), ...C.toArray(), r2, n)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize())
  return obj
}
export function light(parent, color, power, range, x, y, z) {
  const point = new T.PointLight(color, power, range, 1.65)
  point.position.set(x, y, z)
  parent.add(point)
  return point
}
let shadowMat
export function contact(parent, w, d, x, y, z, opacity = 0.6) {
  if (!shadowMat) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#090405')
    g.addColorStop(0.45, '#090405c0')
    g.addColorStop(1, '#09040500')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
    shadowMat = share(
      new T.MeshBasicMaterial({
        map: share(new T.CanvasTexture(canvas)),
        transparent: true,
        depthWrite: false,
      }),
    )
  }
  const material = cached(materials, 'shadow' + opacity, () => Object.assign(shadowMat.clone(), { opacity }))
  return plane(parent, material, w, d, x, y, z, 0, -Math.PI / 2)
}

// Bake static subtrees to shared GPU instances. A pickup owns only its range of matrices.
export function batch(root) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert(),
    sets = new Map()
  root.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || Array.isArray(m.material) || m.isSkinnedMesh) return
    const key = [m.geometry.id, m.material.id, m.castShadow, m.receiveShadow].join('/')
    if (!sets.has(key)) sets.set(key, [])
    sets.get(key).push(m)
  })
  for (const list of sets.values()) {
    if (list.length < 2) continue
    const first = list[0],
      inst = new T.InstancedMesh(first.geometry, first.material, list.length)
    inst.castShadow = first.castShadow
    inst.receiveShadow = first.receiveShadow
    const mat = new T.Matrix4()
    const tinted = list.some((m) => m.userData.tint != null)
    const tint = new T.Color()
    list.forEach((m, i) => {
      if (tinted) inst.setColorAt(i, tint.setScalar(m.userData.tint ?? 1))
      inst.setMatrixAt(i, mat.multiplyMatrices(inv, m.matrixWorld))
      let owner = m
      while (owner && !owner.userData.pickup) owner = owner.parent
      if (owner) owner.userData.pickup.instances.push([inst, i])
      m.removeFromParent()
    })
    root.add(inst)
  }
}
export function obstacle(list, x, z, w, d, margin = 0.24) {
  list.push([x - w / 2 - margin, x + w / 2 + margin, z - d / 2 - margin, z + d / 2 + margin])
}
export function groundY(area, x, z) {
  for (const [left, right, start, end, from, to] of area.ramps ?? [])
    if (x >= left && x <= right && z >= start && z <= end)
      return from + ((to - from) * (z - start)) / (end - start)
  return area.zones?.find(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)?.[4] ?? 0
}
export function sameFloor(area, a, b, limit = 2) {
  return Math.abs(groundY(area, a.x, a.z) - groundY(area, b.x, b.z)) <= limit
}
export function move(scene, pos, delta) {
  const [xmin, xmax, zmin, zmax] = scene.bounds
  const blocked = (x, z) =>
    (scene.zones && !scene.zones.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)) ||
    scene.blocks.some(([a, b, c, d]) => x > a && x < b && z > c && z < d)
  const x = T.MathUtils.clamp(pos.x + delta.x, xmin, xmax),
    z = T.MathUtils.clamp(pos.z + delta.z, zmin, zmax)
  if (!blocked(x, pos.z)) pos.x = x
  if (!blocked(pos.x, z)) pos.z = z
}

// Reflector retains its projective texture matrix. Reuse the projection while
// the eye stays close and the reflected geometry is stationary.
export function cacheReflection(reflector) {
  const update = reflector.onBeforeRender
  const last = new T.Vector3(Infinity, 0, 0),
    look = new T.Quaternion()
  let stamp = -Infinity
  reflector.invalidate = () => {
    stamp = -Infinity
  }
  reflector.onBeforeRender = function (gl, scene, camera, ...rest) {
    const now = performance.now()
    if (
      now - stamp < 176 &&
      last.distanceToSquared(camera.position) < 0.003 &&
      look.angleTo(camera.quaternion) < 0.068
    )
      return
    last.copy(camera.position)
    look.copy(camera.quaternion)
    stamp = now
    update.call(this, gl, scene, camera, ...rest)
  }
}

// Project short movement segments against the same barriers used by the player.
export function visible(blocks, a, b) {
  const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) * 3)
  for (let i = 1; i < n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n,
      z = a.z + ((b.z - a.z) * i) / n
    if (blocks.some(([l, r, f, t]) => x > l && x < r && z > f && z < t)) return false
  }
  return true
}

const TEX_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'alphaMap',
  'aoMap',
  'envMap',
  'lightMap',
  'bumpMap',
  'displacementMap',
  'specularMap',
]
// Free only GPU objects this scene owns. Shared cache entries stay alive so a
// later scene can keep using them. When ownership is unclear the object is left
// alone — a slow leak is safer than a black material mid-run.
export function disposeExclusive(root) {
  if (!root) return
  root.traverse((m) => {
    if (m.isLight) m.shadow?.dispose()
    if (m.isInstancedMesh || m.isMesh || m.isPoints || m.isSprite || m.isLine) {
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
      for (const mat of mats) {
        if (!mat || isShared(mat)) continue
        for (const slot of TEX_SLOTS) {
          const tex = mat[slot]
          if (tex && !isShared(tex)) tex.dispose()
        }
        mat.dispose()
      }
      if (m.geometry && !isShared(m.geometry)) m.geometry.dispose()
    }
    if (m.isSkinnedMesh && m.skeleton) m.skeleton.dispose()
  })
}
