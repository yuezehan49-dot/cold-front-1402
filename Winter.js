import { towerCrane } from './StormFront.js'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { box, group, mesh, rod, plane, glow, ellipsoid, batch, random, cacheReflection } from './World.js'
import { texture, rect } from './DecalTextureFactory.js'
import { district } from './WinterDistrict.js'
import { clouds } from './SurfaceLab.js'

function facade(seed) {
  return texture('tower-' + seed, 768, 1536, (c, w, h) => {
    const rand = random(seed * 5531 + 76)
    const colors = ['#1e2d3a', '#14212e', '#263845', '#23323c']
    rect(c, 0, 0, w, h, colors[seed % 4])
    const floors = 13 + (seed % 3),
      dy = h / floors,
      cols = 5 + (seed % 4),
      dx = w / cols
    for (let i = 0; i < cols; i++) {
      const x = i * dx
      rect(c, x, 0, dx * 0.14, h, '#111721a4')
      if (rand() > 0.53) rect(c, x + dx * 0.84, 0, dx * 0.128, h, '#afbec516')
      for (let j = 0; j < floors; j++) {
        const y = j * dy
        const left = x + dx * 0.186,
          top = y + 23,
          ww = dx * 0.65,
          wh = dy * 0.54
        const broken = rand() > 0.83
        rect(c, left - 6, top - 6, ww + 11, wh + 14, '#172431')
        rect(
          c,
          left,
          top,
          ww,
          wh,
          broken ? '#070e16' : rand() > 0.95 ? '#e79349' : rand() > 0.75 ? '#2d4051' : '#0d1c27',
        )
        rect(c, left, top, ww, 6, '#02091199')
        rect(c, left + ww * 0.39, top, 3, wh, '#22323d')
        rect(c, left, top + wh * 0.29, ww, 3, '#263742')
        rect(c, left - 5, top + wh, ww + 9, 5, '#7793a3')
        if (broken) {
          for (let k = 0; k < 5; k++) {
            c.beginPath()
            c.moveTo(left + rand() * ww, top)
            c.lineTo(left + rand() * ww, top + wh * rand())
            c.lineTo(left + rand() * ww, top)
            c.fillStyle = '#07101a'
            c.fill()
          }
        }
        if (rand() > 0.69) {
          rect(c, left + ww * 0.61, y + dy - 25, ww * 0.52, 25, '#10151e')
          rect(c, left + ww * 0.63, y + dy - 31, ww * 0.52, 24, '#465563')
          rect(c, left + ww * 0.63, y + dy - 31, ww * 0.52, 4, '#899ba3')
          for (let b = 0; b < 4; b++) rect(c, left + ww * 0.68, y + dy - 26 + b * 4, ww * 0.33, 2, '#192731')
        }
        if (rand() > 0.78) {
          rect(c, left - 12, top + wh * 0.61, ww + 24, wh * 0.46, '#3d4c58')
          rect(c, left - 12, top + wh * 0.59, ww + 24, 3, '#8498a2')
          for (let k = 0; k < 9; k++)
            rect(c, left - 9 + (k * (ww + 19)) / 9, top + wh * 0.65, 3, wh * 0.38, '#15212b')
        }
      }
    }
    for (let j = 0; j < floors; j++) {
      rect(c, 0, j * dy + 5, w, 7, '#0e141edf')
      rect(c, 0, j * dy, w, 3, '#a2b5be6d')
    }
    for (let j = 0; j < 2800; j++) rect(c, rand() * w, rand() * h, rand() * 9, rand() * 170, '#0508101c')
    const shadow = c.createLinearGradient(0, 0, w, h * 0.15)
    shadow.addColorStop(0, '#07111bb3')
    shadow.addColorStop(0.57, '#08203915')
    shadow.addColorStop(1, '#040914cc')
    rect(c, 0, 0, w, h, shadow)
  })
}
export function city(scene) {
  const g = group(scene),
    rng = random(1231)
  g.name = 'exterior'
  const skyline = texture('night-sky', 1024, 1024, (c, w, h) => {
    const f = clouds(w, 343, 5, 0.65)
    const img = c.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (x + y * w) * 4,
          t = y / h,
          s = 86 * f[y * w + x] + 47 * Math.exp(-Math.pow((t - 0.58) * 5, 2)) + 16 * t
        img.data[i] = s + 18
        img.data[i + 1] = s + 41
        img.data[i + 2] = s + 55
        img.data[i + 3] = 255
      }
    c.putImageData(img, 0, 0)
  })
  scene.userData.dawn = { value: 0 }
  const sky = new T.MeshBasicMaterial({ map: skyline, fog: false })
  sky.onBeforeCompile = (shader) => {
    shader.uniforms.dawn = scene.userData.dawn
    shader.fragmentShader =
      'uniform float dawn;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float band=exp(-6.*abs(vMapUv.y-.51));
      outgoingLight+=dawn*(vec3(.33,.45,.62)+band*vec3(1.14,.52,.21)+outgoingLight*4.);
      #include <opaque_fragment>
    `,
      )
  }
  plane(g, sky, 104, 40, 0, 4, -42)
  const litSign = glow(0xff642c, 1.98)
  towerCrane(g)
  if (!district(g))
    for (const [x, z, w, h, index] of [
      [-11, -12, 5.1, 5.8, 2],
      [-5.5, -13, 4.2, 5.63, 1],
      [4.86, -14, 4.8, 4.48, 3],
      [11, -13, 4.04, 8, 2],
      [-1.94, -19, 3.64, 0.15, 3],
      [2.1, -22, 4.4, 2.85, 0],
      [-5.9, -23, 3.6, 7.86, 2],
      [0.36, -29, 4.06, 3.11, 0],
      [5.05, -32, 4.63, 8.01, 1],
      [-10.56, -25, 5.21, 9.47, 1],
      [-2.46, -9.55, 3.33, -0.342, 1],
      [1.8, -11.2, 4, -1.03, 0],
    ]) {
      const b = group(g, x, h, z, (rng() - 0.5) * 0.56)
      const wall = new T.MeshBasicMaterial({ map: facade(index), color: 0xc3ced2 })
      box(b, wall, w, 13.8, 3.56, 0, -6.9, 0)
      box(b, new T.MeshBasicMaterial({ color: 0x111f2b }), w, 0.16, 3.6, 0, 0, 0)
      box(b, new T.MeshBasicMaterial({ color: 0x495e70 }), w + 0.077, 0.057, 3.69, 0, 0.092, 0)
      const structure = new T.MeshBasicMaterial({ color: 0x0b1621 })
      for (let k = 0; k < 11; k++) {
        const ht = (rng() ** 2 * 0.58 + 0.15) * (k < 6 ? 1.5 : 0.36)
        const px = w * (k / 12 - 0.45)
        box(b, structure, w / 11.94, ht, 1.2, px, ht / 2, 0.12)
        if (k < 5) rod(b, structure, 0.009, [px, 0, 0], [px + 0.1 * rng(), ht + 1 * rng(), 0])
      }
      const mast = w * (rng() - 0.5) * 0.61
      rod(b, structure, 0.027, [mast, 0, 0], [mast, 1.49, 0])
      if (h > 2) ellipsoid(b, litSign, 0.043, 0.048, 0.043, mast, 1.5, 0)
      for (const s of [-1, 1]) {
        box(b, structure, 0.059, 13.71, 0.123, s * w * 0.47, -6.84, 1.8)
        for (let k = 0; k < 6; k++)
          box(b, structure, w * 0.15, 0.036, 0.19, s * w * 0.396, -1.04 * k - 0.81, 1.84)
      }
    }
  const steel = new T.MeshBasicMaterial({ color: 0x0e1925 })
  // Power lines on a separate depth plane from the crane.
  for (const dz of [0, 0.154]) {
    const path = new T.CatmullRomCurve3([
      new T.Vector3(-5.3, 3.4, -10),
      new T.Vector3(-0.6, 1.51 + dz, -10.24),
      new T.Vector3(4.7, 2.65, -12),
    ])
    mesh(g, new T.TubeGeometry(path, 48, 0.007, 5, false), steel)
  }
  batch(g)
}
function frost() {
  return texture('crystals', 2048, 1024, (c, w, h, r) => {
    const f = clouds(512, 91, 8, 0.68),
      img = c.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (x + y * w) * 4,
          s = f[(x >> 2) + (y >> 1) * 512]
        const distance = Math.min(
          h - y,
          1.6 * y,
          x,
          w - x,
          Math.abs(x - 624) * 2.16,
          Math.abs(x - 1424) * 2.16,
        )
        const edge = Math.exp(-distance / (38 + 96 * (y / h) ** 7))
        const frost = Math.min(1, Math.max(0, edge * (0.37 + s * 2.97 + r() * 0.47)))
        img.data[i] = 128
        img.data[i + 1] = 162
        img.data[i + 2] = 184
        img.data[i + 3] = Math.round(frost * 194 + 4)
      }
    c.putImageData(img, 0, 0)
    c.strokeStyle = '#b7d7ed49'
    function branch(x, y, a, len, depth) {
      const dx = Math.cos(a) * len,
        dy = Math.sin(a) * len
      c.lineWidth = depth === 0 ? 0.52 : 1
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + dx, y + dy)
      c.stroke()
      if (!depth) return
      for (let i = 2; i <= 6; i++)
        for (const side of [-1, 1]) {
          branch(x + (dx * i) / 7, y + (dy * i) / 7, a + side * 0.81, len * (0.33 - i * 0.033), depth - 1)
        }
    }
    for (let i = 0; i < 470; i++) {
      const x = r() * w
      branch(x, h, -1.57 + (r() - 0.5) * 1.9, 26 + 129 * r() ** 3, i % 4 === 0 ? 2 : 1)
    }
    for (let i = 0; i < 1790; i++) {
      const x = r() * w,
        y = r() * h,
        rad = r() ** 6 * 2 + 0.4
      rect(c, x, y, rad, rad * (1 + r()), '#b6ddf250', rad / 2)
      if (i % 18 === 0) rect(c, x, y, 0.74, r() ** 2 * 154, '#9abfd32b')
    }
  })
}
export function glazing(scene) {
  const frostPane = plane(
    scene,
    new T.MeshBasicMaterial({ map: frost(), transparent: true, depthWrite: false }),
    5.7,
    2.52,
    0,
    1.526,
    -2.386,
  )
  frostPane.renderOrder = 3
  const pane = new Reflector(new T.PlaneGeometry(5.67, 2.54), {
    textureWidth: 736,
    textureHeight: 432,
    multisample: 0,
    clipBias: 0.002,
  })
  pane.position.set(0, 1.515, -2.39)
  pane.material.transparent = true
  pane.material.depthWrite = false
  pane.renderOrder = 2
  pane.material.fragmentShader = pane.material.fragmentShader.replace(
    'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',
    `vec2 st=vUv.xy/vUv.w;
    vec3 ghost=texture2D(tDiffuse,st+vec2(.003,.001)).rgb;
    float reflectance=.045+.26*pow(length(st-.5),3.0);
    gl_FragColor=vec4(min(mix(base.rgb,ghost,.36),vec3(1.45)),reflectance);`,
  )
  cacheReflection(pane)
  scene.add(pane)
}
