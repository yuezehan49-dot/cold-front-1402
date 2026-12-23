import * as T from 'three'
import { box, cylinder, glow, group, mesh, plane, random, ring, rod } from './World.js'
import { texture } from './DecalTextureFactory.js'
import { finish } from './SurfaceLab.js'

// View from the moving pilot train. The distant bank changes with progress,
// while the nearby truss and the blowing snow keep moving if the player stops.
export function riverCrossing(area, scenery) {
  const rng = random(612)
  const brick = finish(0xa33c2f, 'stone', 0.78, 0.1, 1.37)
  const frame = 0x182831,
    snow = 0xd4deea
  const gold = glow(0xffbe57, 5)
  plane(scenery, 0x496778, 150, 200, 0, -7, 0, 0, -Math.PI / 2)
  for (let i = 0; i < 37; i++) {
    const x = (rng() - 0.5) * 100,
      z = -58 - rng() * 19,
      h = 2 + rng() * 5
    box(scenery, 0x536372, 4, h, 6, x, h / 2 - 6, z)
    box(scenery, snow, 4.1, 0.36, 6.1, x, h - 6, z)
    for (let k = -1; k <= 1; k++) box(scenery, k ? gold : frame, 0.56, 0.63, 0.3, x + k, h - 7, z + 3)
  }
  const pier = group(scenery, -4.9, -6.2, -55)
  cylinder(pier, frame, 4.2, 3.6, 0, 1.8, 0, 5.2)
  cylinder(pier, snow, 4.26, 0.24, 0, 3.6, 0)
  cylinder(pier, brick, 1.38, 7.4, 0, 7.39, 0, 2.18)
  for (let i = 0; i < 2; i++)
    cylinder(pier, snow, 1.89 - i * 0.35, 0.79, 0, 6.94 + i * 3.13, 0, 1.98 - i * 0.35)
  cylinder(pier, frame, 2, 0.24, 0, 11.12, 0)
  for (let i = 0; i < 14; i++) {
    const angle = (i * 2 * Math.PI) / 14,
      x = Math.sin(angle),
      z = Math.cos(angle)
    cylinder(pier, frame, 0.046, 0.85, 1.93 * x, 11.58, 1.93 * z)
    if (i % 2 === 0) cylinder(pier, frame, 0.07, 1.49, 1.05 * x, 11.96, 1.05 * z)
  }
  ring(pier, frame, 1.93, 0.05, 0, 11.96, 0)
  cylinder(pier, gold, 0.94, 1.37, 0, 11.98, 0)
  cylinder(pier, brick, 0.095, 1, 0, 13.16, 0, 1.48)
  cylinder(pier, frame, 0.04, 1.2, 0, 13.97, 0)
  cylinder(pier, glow(0xff3424, 4), 0.09, 0.16, 0, 14.58, 0)
  const lamp = group(area.scene, -4.9, 5.78, -55)
  const beam = mesh(
    lamp,
    new T.CylinderGeometry(0.32, 2.93, 23, 24, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffdf87,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
    0,
    0,
    11.5,
  )
  beam.rotation.x = -Math.PI / 2
  const flakes = new T.BufferGeometry()
  const coords = new T.BufferAttribute(new Float32Array(444 * 3), 3)
  for (let i = 0; i < coords.count; i++)
    coords.setXYZ(i, (i % 2 ? 1 : -1) * (2.2 + 5 * rng()), rng() * 6 - 2, 12 * rng())
  flakes.setAttribute('position', coords)
  const drift = new T.Points(
    flakes,
    new T.PointsMaterial({ color: 0xffffff, transparent: true, depthWrite: false, size: 0.035 }),
  )
  area.scene.add(drift)
  area.crossing = (t, dawn, z) => {
    lamp.rotation.y = t * 1.45
    drift.position.z = z - 8
    drift.material.opacity = 0.8 * (1 - dawn)
    drift.visible = dawn < 0.99
    if (drift.visible) {
      for (let i = 0; i < coords.count; i++) coords.setZ(i, (i * 0.719 + t * 17) % 12)
      coords.needsUpdate = true
    }
  }
}

// A pair of palm prints wiped into the condensation on the window.
export function frostedGlass() {
  const map = texture('winter-prints', 512, 352, (c, w, h) => {
    const r = random(1402)
    const ice = c.createRadialGradient(254, 163, 44, 254, 163, 297)
    ice.addColorStop(0, '#b5d9e533')
    ice.addColorStop(1, '#edfbffbe')
    c.fillStyle = ice
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#f8ffff6e'
    for (let i = 0; i < 3200; i++) c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2)
    c.globalCompositeOperation = 'destination-out'
    for (const [x, y, scale] of [
      [143, 168, 0.92],
      [316, 255, 0.61],
    ]) {
      c.save()
      c.translate(x, y)
      c.rotate(scale > 0.8 ? 0.27 : -0.21)
      c.scale(scale, scale)
      c.fillStyle = '#000e'
      for (const args of [
        [0, 0, 37, 42, 0],
        [-40, -15, 10, 28, -0.77],
        [-26, -57, 8, 32, -0.14],
        [-6, -68, 8, 39, 0],
        [15, -65, 8, 33, 0.14],
        [33, -52, 7, 24, 0.22],
      ]) {
        c.beginPath()
        c.ellipse(...args, 0, Math.PI * 2)
        c.fill()
      }
      c.restore()
    }
  })
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide })
}

export function loadCar(car, side, index) {
  const rack = group(car, 1.42 * side, 0, 0)
  const steel = 0x43535b
  if (index === 1) {
    for (let j = -2; j <= 2; j++) {
      const z = j * 1.56
      box(rack, steel, 0.76, 0.17, 1.56, 0, 0.1, z)
      for (let i = 0; i < (j === 1 ? 1 : 3); i++) {
        const y = 0.39 + i * 0.47
        box(rack, 0xa9bcc0, 0.7, 0.41, 1.44, 0, y, z, 0.04)
        for (const d of [-0.46, 0.46]) box(rack, 0x467383, 0.73, 0.44, 0.072, 0, y, z + d)
        box(rack, 0x28444f, 0.72, 0.095, 0.43, 0, y, z)
      }
    }
    return
  }
  if (index === 2) {
    for (let j = -3; j <= 3; j++) {
      const z = j * 1.08
      box(rack, 0x596458, 0.72, 0.5, 1.04, 0, 0.26, z, 0.05)
      cylinder(rack, 0x40869c, 0.26, 1.36, 0, 1.15, z)
      for (const y of [0.62, 1.57]) ring(rack, steel, 0.26, 0.024, 0, y, z)
      cylinder(rack, steel, 0.09, 0.2, 0, 1.89, z)
    }
  } else {
    for (let j = -2; j <= 2; j++) {
      const z = j * 1.82
      box(rack, j % 2 ? 0x905633 : 0x2c4548, 0.42, 0.31, 0.85, 0, 2.39, z, 0.066)
      for (const d of [-0.29, 0.29]) box(rack, 0xdcb56e, 0.43, 0.32, 0.046, 0, 2.39, z + d)
      rod(rack, steel, 0.019, [-0.21 * side, 2.38, z - 0.1], [-0.21 * side, 2.38, z + 0.1])
    }
  }
}
