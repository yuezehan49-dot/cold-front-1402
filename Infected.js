import * as T from 'three'
import { group, mesh, box, rod, ellipsoid, batch, random, TAU } from './World.js'
import { grid } from './Fabrication.js'
import { finish, clouds } from './SurfaceLab.js'
import { texture, rect } from './DecalTextureFactory.js'

function stained(base, skin = false) {
  const map = texture('stains' + base, 512, 512, (ctx, w, h, r) => {
    const n = clouds(w, 31, 6, 0.66),
      dirt = clouds(w, 898, 19, 0.72)
    const pix = ctx.createImageData(w, h)
    const rgb = [base >> 16, (base >> 8) & 255, base & 255]
    for (let i = 0; i < n.length; i++) {
      const u = (i % w) / w,
        v = Math.floor(i / w) / h
      const streak = 0.12 * Math.sin(u * 56 + v * 4) + 0.06 * Math.sin(u * 117)
      const patch = 0.36 * Math.exp(-((u - 0.54) ** 2 + (v - 0.32) ** 2) * 41) + 0.13 * v
      const stain = dirt[i] + n[i] + streak * 0.69 + patch
      const value = 1 + n[i] + dirt[i] * 0.88 + (r() - 0.5) * 0.21
      for (let k = 0; k < 3; k++) {
        const tint = stain > (skin ? 0.46 : 0.417) ? [72, 30, 22][k] : rgb[k]
        pix.data[i * 4 + k] = value * tint
      }
      pix.data[i * 4 + 3] = 255
    }
    ctx.putImageData(pix, 0, 0)
    for (let i = 0; i < 1720; i++)
      rect(ctx, w * r(), h * r(), 0.4 + 4 * r(), r() ** 8 * 47 + 2, i % 4 ? '#2c100c58' : '#ae967644')
  })
  const mat = finish(map, skin ? 'stone' : 'sack', skin ? 0.73 : 0.95, 0, skin ? 0.72 : 1.29, 2, 3)
  mat.vertexColors = true
  mat.side = T.DoubleSide
  return mat
}

// Sections are [height, width radius, depth radius, forward offset] in joint space.
// A travelling crease follows the limb. Extra ripples gather around cuffs and knees.
function loft(parent, mat, sections, fold = 0, hem = 0, phase = 0) {
  const colors = [],
    rows = fold ? 30 : sections.length - 1
  const geo = grid(fold ? 30 : 36, rows, (u, v) => {
    const a = TAU * (u - 0.5)
    const t = v * (sections.length - 1),
      i = Math.min(sections.length - 2, Math.floor(t))
    const [y, w, d, z] = [0, 1, 2, 3].map((k) =>
      T.MathUtils.lerp(sections[i][k] || 0, sections[i + 1][k] || 0, t - i),
    )
    const tension =
      Math.sin(13 * v + 2 * a + phase) +
      0.7 * Math.cos(38 * v + 3 * a + phase) +
      0.53 * Math.sin(71 * v + 4 * Math.cos(a * 2))
    const pleat = (Math.sin(9 * a + v * 7) + 0.52 * Math.sin(17 * a - v * 6)) * (0.35 + Math.abs(v - 0.56))
    const radius = 1 + fold * (pleat * 0.7 + tension * 0.54)
    const rip =
      hem *
      (0.31 + 0.51 * Math.sin(a * 5 + phase) + Math.sin(a * 11 + phase) * 0.19 + Math.sin(a * 18) * 0.49) *
      Math.pow(1 - v, 6)
    const shade = Math.min(1.14, 0.92 + (radius - 1) * 1.75 - 0.24 * Math.pow(1 - v, 8))
    colors.push(shade, shade, shade)
    return [w * radius * Math.sin(a), y + rip, z + d * radius * Math.cos(a)]
  })
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return mesh(parent, geo, mat)
}
function head(neck, skin, index) {
  const flesh = finish(0x918074, 'stone', 0.89, 0, 1.18)
  const hair = stained(index === 1 ? 0x382c23 : 0x251f1d)
  const scab = 0x482621
  loft(neck, skin, [
    [-0.058, 0.062, 0.07],
    [0.043, 0.053, 0.056, 0.019],
    [0.088, 0.055, 0.054, 0.044],
  ])
  const face = group(neck, 0, 0.026, 0.043)
  loft(face, skin, [
    [0.003, 0.019, 0.033, 0.053],
    [0.015, 0.045, 0.055, 0.046],
    [0.046, 0.064, 0.075, 0.028],
    [0.081, 0.066, 0.082, 0.017],
    [0.109, 0.08, 0.098, 0.009],
    [0.126, 0.082, 0.089, 0.002],
    [0.147, 0.087, 0.102],
    [0.186, 0.085, 0.1, -0.009],
    [0.218, 0.064, 0.081, -0.009],
    [0.237, 0.032, 0.049, -0.008],
    [0.242, 0.001, 0.001],
  ])
  for (const s of [-1, 1]) {
    ellipsoid(face, flesh, 0.015, 0.029, 0.018, s * 0.081, 0.099, -0.003, 10)
    ellipsoid(face, scab, 0.009, 0.018, 0.013, s * 0.091, 0.104, -0.001, 8)
    ellipsoid(face, 0x342828, 0.024, 0.015, 0.012, s * 0.035, 0.123, 0.091, 12).rotation.z = 0.17 * s
    ellipsoid(face, 0xa39983, 0.009, 0.005, 0.006, s * 0.036, 0.123, 0.102, 10)
    ellipsoid(face, flesh, 0.028, 0.011, 0.012, s * 0.034, 0.14, 0.093, 12).rotation.z = s * 0.27
    ellipsoid(face, flesh, 0.022, 0.013, 0.018, s * 0.047, 0.098, 0.079, 10).rotation.z = -s * 0.36
    rod(face, scab, 0.002, [s * 0.023, 0.103, 0.098], [s * 0.029, 0.054, 0.101], 0.004, 6)
  }
  rod(face, flesh, 0.012, [0, 0.137, 0.095], [0, 0.091, 0.122], 0.007, 9)
  ellipsoid(face, 0x221716, 0.028, 0.018, 0.012, 0.004, 0.047, 0.105)
  for (let k = -2; k < 3; k++) box(face, 0xb49776, 0.007, 0.007, 0.005, k * 0.007, 0.054, 0.116)
  // Receding hairline and clumps following the back of the skull.
  if (index === 0) {
    loft(
      face,
      hair,
      [
        [0.124, 0.084, 0.093, -0.011],
        [0.16, 0.088, 0.103, -0.006],
        [0.2, 0.083, 0.098, -0.008],
        [0.229, 0.053, 0.07, -0.009],
        [0.245, 0.001, 0.001],
      ],
      0.021,
      0.007,
      index,
    )
  } else
    loft(
      face,
      hair,
      [
        [0.154, 0.088, 0.105, -0.009],
        [0.201, 0.087, 0.099, -0.011],
        [0.229, 0.063, 0.079, -0.009],
        [0.245, 0.034, 0.051, -0.012],
        [0.25, 0.001, 0.001],
      ],
      0.054,
      0.018,
      index,
    )
  const rng = random(41 + index)
  for (let j = 0; j < (index === 0 ? 0 : 17); j++) {
    const a = (rng() - 0.5) * (index === 1 ? 4.74 : 3.38)
    const x = Math.sin(a),
      z = -Math.cos(a)
    rod(
      face,
      0x28221e,
      0.004,
      [x * 0.073, 0.197, z * 0.095 - 0.012],
      [x * 0.089, index === 1 ? -0.023 + rng() * 0.095 : 0.084 + rng() * 0.04, z * 0.103],
      0.024,
      6,
    )
  }
  batch(face)
}

export function articulated(g, index, arms, legs) {
  const coat = stained([0x68695f, 0x8f7863, 0x535965][index]),
    pants = stained(0x41414a),
    skin = stained(0xb2a38f, true)
  const hand = finish(0x998978, 'stone', 0.91),
    boot = finish(0x271e19, 'lacquer', 0.57)
  const spine = group(g, 0, 0.885, 0)
  const bottom = [-0.081, -0.16, -0.044][index]
  loft(
    spine,
    pants,
    [
      [-0.099, 0.118, 0.09],
      [-0.056, 0.173, 0.119],
      [0.107, 0.15, 0.097],
    ],
    0.062,
  )
  loft(
    spine,
    coat,
    [
      [bottom, 0.208, 0.154],
      [0.067, 0.2, 0.143],
      [0.162, 0.176, 0.134, -0.013],
      [0.279, 0.182, 0.137, -0.022],
      [0.36, 0.208, 0.147, -0.027],
      [0.458, 0.216, 0.15, -0.03],
      [0.51, 0.216, 0.115, -0.032],
      [0.551, 0.141, 0.108, -0.022],
      [0.585, 0.079, 0.08, 0.006],
    ],
    0.069,
    0.069,
    index,
  )
  const trim = finish(index === 1 ? 0x52433b : 0x303338, 'sack', 0.91)
  const neck = group(spine, 0, 0.576, 0.043)
  head(neck, skin, index)
  for (const s of [-1, 1]) {
    const details = group(spine)
    rod(details, trim, 0.024, [0, 0.334, 0.121], [s * 0.086, 0.581, 0.057], 0.007, 6)
    rod(details, trim, 0.032, [s * 0.092, 0.555, 0.016], [s * 0.153, 0.458, 0.072], 0.054, 5)
    rod(details, trim, 0.009, [s * 0.007, 0.338, 0.122], [s * 0.017, bottom, 0.153], 0.004, 6)
    for (let j = 0; j < 7; j++) {
      const x = (0.032 + 0.019 * j) * s,
        z = 0.151 * Math.sqrt(1 - (x / 0.205) ** 2)
      rod(
        details,
        trim,
        0.002,
        [x, 0.041, z],
        [x + 0.016, bottom - 0.045 * (1 + Math.sin(j * 4 + index)), z + 0.009],
        0.015,
        5,
      )
    }
    if (index !== 1) {
      box(details, trim, 0.106, 0.122, 0.029, 0.093 * s, 0.333, 0.096, 0.011).rotation.y = s * 0.34
      box(details, 0x67625b, 0.117, 0.034, 0.03, 0.093 * s, 0.384, 0.111, 0.006).rotation.y = s * 0.34
    }
    batch(details)
    const shoulder = group(spine, s * 0.188, 0.487, -0.013)
    loft(
      shoulder,
      coat,
      [
        [-0.348, 0.059, 0.065],
        [-0.264, 0.066, 0.072],
        [-0.235, 0.068, 0.076],
        [-0.139, 0.078, 0.09],
        [-0.042, 0.092, 0.106],
        [0.022, 0.094, 0.094],
        [0.065, 0.07, 0.074],
        [0.078, 0.012, 0.024],
      ],
      0.084,
      0.022,
      index + s,
    )
    const elbow = group(shoulder, 0, -0.31, 0)
    loft(elbow, skin, [
      [-0.28, 0.029, 0.029],
      [-0.216, 0.033, 0.037],
      [-0.104, 0.052, 0.051],
      [-0.047, 0.05, 0.053],
      [0.02, 0.044, 0.051],
    ])
    loft(
      elbow,
      coat,
      [
        [s === 1 && index !== 2 ? -0.212 : -0.119, 0.057, 0.062],
        [-0.095, 0.065, 0.068],
        [-0.045, 0.073, 0.069],
        [0.012, 0.062, 0.065],
        [0.042, 0.049, 0.048],
      ],
      0.086,
      0.034,
      index,
    )
    const wrist = group(elbow, 0, -0.263, 0)
    wrist.rotation.set(-0.14, s * 0.89, s * 0.19)
    ellipsoid(wrist, hand, 0.038, 0.057, 0.021, 0, -0.041, 0, 12)
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 0.016,
        y = -0.12 + 0.009 * Math.abs(j - 1)
      rod(wrist, hand, 0.007, [x, -0.074, 0], [x * 1.33, y, 0.007], 0.009, 7)
      rod(wrist, hand, 0.004, [x * 1.33, y, 0.007], [x * 1.59, y - 0.032, 0.028], 0.007, 7)
    }
    rod(wrist, hand, 0.009, [-0.029 * s, -0.034, 0], [-0.048 * s, -0.083, 0.021], 0.013, 7)
    batch(wrist)
    arms.push({ shoulder, elbow, s })
    const thigh = group(g, s * 0.089, 0.886, 0)
    loft(
      thigh,
      pants,
      [
        [-0.45, 0.064, 0.068],
        [-0.36, 0.072, 0.078],
        [-0.233, 0.085, 0.082],
        [-0.12, 0.091, 0.098],
        [0.012, 0.095, 0.119],
        [0.075, 0.063, 0.076],
      ],
      0.062,
      0.011,
      s,
    )
    const knee = group(thigh, 0, -0.426, 0)
    loft(
      knee,
      pants,
      [
        [-0.363, 0.069, 0.064],
        [-0.311, 0.065, 0.062],
        [-0.259, 0.058, 0.063, -0.009],
        [-0.162, 0.072, 0.079, -0.01],
        [-0.056, 0.066, 0.071],
        [0.016, 0.078, 0.089],
        [0.059, 0.053, 0.062],
      ],
      0.085,
      0.019,
      index,
    )
    const shoe = group(knee, 0, -0.386, 0.043, s * 0.108)
    box(shoe, boot, 0.131, 0.032, 0.264, 0, -0.045, 0, 0.016)
    box(shoe, boot, 0.125, 0.082, 0.243, 0, -0.004, 0.002, 0.034)
    box(shoe, boot, 0.119, 0.118, 0.127, 0, 0.052, -0.057, 0.031)
    for (let j = 0; j < 4; j++) box(shoe, trim, 0.078, 0.009, 0.013, 0, 0.045 - j * 0.003, 0.01 + j * 0.017)
    batch(shoe)
    legs.push({ thigh, knee, s })
  }
  return { spine, neck }
}
