import * as T from 'three'
import { group, box, plane, rod, mesh, contact, random } from './World.js'
import { texture, rect } from './DecalTextureFactory.js'
import { clouds, finish } from './SurfaceLab.js'
import { enamel, tube, grid, stud } from './Fabrication.js'

function fractures(c, w, h, r) {
  function crack(x, y, angle, length) {
    if (length < 8) return
    c.lineWidth = 0.55 + length / 168
    c.strokeStyle = '#150f0dc0'
    c.beginPath()
    c.moveTo(x, y)
    for (let j = 0; j < 6; j++) {
      angle += (r() - 0.5) * 1.27
      x += (Math.cos(angle) * length) / 6
      y += (Math.sin(angle) * length) / 6
      c.lineTo(x, y)
    }
    c.stroke()
    crack(x, y, angle, length * 0.73)
    if (r() > 0.56) crack(x, y, angle + 1.3, length * 0.47)
  }
  for (let i = 0; i < 12; i++) crack(r() * w, r() * h, r() * 6, 69)
}

export function dampWall() {
  const wall = texture('damp-plaster', 1024, 1024, (c, w, h, r) => {
    const pix = c.createImageData(w, h),
      a = clouds(w, 566, 6, 0.64),
      b = clouds(w, 83, 47, 0.71)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = x + y * w,
          f = y / h
        const decay = a[i] + b[i] * 0.44 + f ** 6 * 0.84 + 0.139 * Math.sin(x * 0.096 + f * 0.7) * f
        const stain = Math.min(0.68, Math.abs(decay) * 0.64 + 0.27 * Math.exp(-Math.abs(f - 0.67) * 13))
        const base =
          decay > 0.276
            ? [87, 79, 66]
            : decay > 0.245
              ? [181, 177, 159]
              : f > 0.664
                ? [76, 97, 92]
                : [152, 151, 138]
        for (let k = 0; k < 3; k++)
          pix.data[4 * i + k] = base[k] * (1 - stain) + b[i] * 74 + (r() - 0.5) * 18
        pix.data[4 * i + 3] = 255
      }
    c.putImageData(pix, 0, 0)
    for (let i = 0; i < 510; i++) {
      const x = w * r(),
        y = h * r(),
        height = 145 * r()
      const grad = c.createLinearGradient(x, y, x, y + height)
      grad.addColorStop(0, '#24180748')
      grad.addColorStop(1, '#28150000')
      rect(c, x, y, 1 + r() ** 4 * 6, height, grad)
    }
    fractures(c, w, h, r)
  })
  wall.wrapS = T.RepeatWrapping
  wall.repeat.x = 4
  return finish(wall, 'stone', 0.95, 0.02, 1.29, 6, 2)
}

export function tenement(g) {
  const rusty = enamel(0x797068, 0.39, 1.65),
    rim = finish(0x95918b, 'brushed', 0.44, 0.62),
    black = 0x252728
  for (const x of [-3.48, -0.961, 1.775]) {
    for (const k of [0, 0.096]) {
      rod(g, rusty, 0.038, [x + k, 0.024, 0.084], [x + k, 2.75, 0.084])
      for (const y of [0.19, 0.67, 1.96, 2.317])
        rod(g, rim, 0.051, [x + k, y, 0.084], [x + k, y + 0.042, 0.084])
    }
    for (const y of [0.515, 1.91, 2.24]) {
      box(g, rusty, 0.241, 0.07, 0.032, x + 0.042, y, 0.132, 0.006)
      stud(g, black, rim, x + 0.04, y, 0.148)
    }
  }
  box(g, rusty, 0.298, 0.484, 0.148, -3.07, 1.574, 0.089, 0.017)
  for (let i = 0; i < 7; i++) box(g, black, 0.217, 0.013, 0.019, -3.07, 1.659 + i * 0.018, 0.165)
  for (const k of [0, 0.049, 0.078])
    tube(g, black, 0.009, [
      [-3.07, 1.82, 0.112],
      [-3.15, 2.277, 0.073],
      [-2.741, 2.23, 0.079],
      [-1.72, 1.98 + k, 0.061],
      [-0.929, 2.374, 0.139],
      [-0.18, 2.442, 0.09],
    ])
  tube(g, black, 0.018, [
    [-3.09, 1.35, 0.091],
    [-3.12, 0.71, 0.113],
    [-3.26, 0.26, 0.217],
    [-2.8, 0.031, 0.338],
    [-1.514, 0.011, 0.202],
  ])
  const floor = texture('flooded-tiles', 1024, 1024, (c, w, h, r) => {
    const f = clouds(w, 1402, 6, 0.66),
      d = clouds(w, 913, 68, 0.57),
      pix = c.createImageData(w, h)
    for (let i = 0; i < f.length; i++) {
      const edge = Math.min(i % 256, Math.floor(i / w) % 256)
      const level =
        (edge < 2 ? 39 : edge < 4 ? 170 : 133) + f[i] * 112 + d[i] * 120 - (f[i] + d[i] > 0.263 ? 48 : 0)
      pix.data[4 * i] = level
      pix.data[4 * i + 1] = level * 0.98
      pix.data[4 * i + 2] = level * 0.94
      pix.data[4 * i + 3] = 255
    }
    c.putImageData(pix, 0, 0)
    fractures(c, w, h, r)
    for (let k = 0; k < 6; k++) {
      c.save()
      c.translate(r() * w, r() * h)
      c.rotate(r() * 6)
      for (let i = 0; i < 12; i++) rect(c, 0, i * 7, r() * 12 + 19, r() * 5, '#25161180')
      c.restore()
    }
  })
  floor.wrapS = T.RepeatWrapping
  floor.repeat.x = 4.335
  plane(g, finish(floor, 'stone', 0.46, 0.037, 0.82, 9, 2), 13, 3, -2.3, -0.0001, 1.45, 0, -Math.PI / 2)
  const rng = random(321)
  const wet = finish(0x515860, 'lacquer', 0.18, 0.17, 0.38)
  for (let i = 0; i < 22; i++) {
    const p = group(g, rng() * 5.4 - 3.9, 0.001 + 0.0001 * i, 0.08 + rng() * 2.35, rng() * 3)
    const debris = grid(41, 2, (u, v) => {
      const a = 6.283 * u,
        r = v * (0.227 + Math.sin(a * 7 + i) * 0.046 + Math.cos(a * 4) * 0.073 + 0.047 * rng())
      return [Math.sin(a) * r, 0, -Math.cos(a) * r * 0.57]
    })
    mesh(p, debris, wet)
    p.scale.setScalar(0.33 + rng() * 1.39)
  }
  const chip = new T.DodecahedronGeometry(0.04)
  for (let j = 0; j < 126; j++) {
    const x = rng() * 6.3 - 4.7,
      z = rng() ** 3 * 2.47
    const b = mesh(g, chip, j % 3 ? 0x5b5448 : 0x938574, x, 0.012, z)
    b.rotation.y = rng() * 6
    b.scale.set(rng() * 1.4, 0.16 + rng() * 0.44, rng())
    if (j % 4 === 0) contact(g, 0.161, 0.139, x, 0.005, z, 0.72)
  }
}
