import * as T from 'three'
import { group, box, rod, mesh, plane, cylinder, ellipsoid, glow, pbr, random, light } from './World.js'
import { tube, grid } from './Fabrication.js'
import { finish, clouds } from './SurfaceLab.js'
import { rect, text, texture } from './DecalTextureFactory.js'
import { prop } from './SetDressing.js'

// Bake two slushy tyre ruts into the same coordinates as the sunken road mesh.
export function slush(bank) {
  const p = bank.attributes.position
  const colors = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    const d = Math.abs(Math.abs(z - 0.15 * x) - 0.65)
    const tire = 1 - T.MathUtils.smoothstep(d, 0.058, 0.178)
    const tread = Math.sin(27 * x + 12 * d) * 0.5 + 0.5
    const salt = Math.sin(71 * x + z * 43) * 0.022 + Math.sin(z * 12 + x * 7) * 0.04
    const k = 0.98 + salt - (0.38 + 0.29 * tread) * tire
    p.setY(i, p.getY(i) - 0.023 * tread * tire)
    colors.set([k, k + 0.016, k + 0.028], i * 3)
  }
  bank.setAttribute('color', new T.BufferAttribute(colors, 3))
  bank.computeVertexNormals()
}

function tape(parent, a, b, drop) {
  const map = texture('cordon', 1024, 88, (c, w, h, r) => {
    rect(c, 0, 0, w, h, '#ffbe36')
    for (const x of [6, 759])
      for (let i = 0; i < 6; i++) {
        c.save()
        c.translate(x + i * 43, 0)
        c.transform(1, 0, -0.48, 1, 0, 0)
        rect(c, 0, 0, 23, 88, '#24201b')
        c.restore()
      }
    text(c, '封  锁  区    严  禁  通  行', 487, 46, 45, '#211917')
    for (let i = 0; i < 800; i++) rect(c, w * r(), h * r(), r() * 11, 2, '#c8cecf55')
  })
  const mat = finish(map, 'tape', 0.45, 0.04)
  mat.side = T.DoubleSide
  mesh(
    parent,
    grid(48, 3, (u, v) => {
      const twist = 0.5 * Math.sin(9 * u) - 0.44 * Math.sin(15 * u)
      return [
        a[0] + u * (b[0] - a[0]),
        a[1] + (b[1] - a[1]) * u - 4 * u * (1 - u) * drop + 0.122 * (v - 0.5) * Math.cos(twist),
        a[2] + (b[2] - a[2]) * u + 0.063 * Math.sin(u * 8) + 0.122 * (v - 0.5) * Math.sin(twist),
      ]
    }),
    mat,
  )
}

function barricade(parent, x, z, angle, snow) {
  const g = group(parent, x, -0.164, z, angle)
  prop(g, 'barrier', 0, 0, 0, 0, 1, false)
  const rng = random(320)
  mesh(
    g,
    grid(42, 9, (u, v) => [
      (u - 0.5) * 1.56,
      1.105 + 0.062 * Math.sin(Math.PI * v) + rng() * 0.018,
      (0.5 - v) * 0.239,
    ]),
    snow,
  )
  const post = group(g, -0.57, 1.103, 0)
  cylinder(post, 0x1e252a, 0.084, 0.124, 0, 0.067, 0)
  cylinder(post, glow(0xff6817, 4.35), 0.067, 0.132, 0, 0.193, 0, 0.079)
  cylinder(post, 0x303031, 0.076, 0.016, 0, 0.265, 0)
  for (let i = 0; i < 10; i++) {
    const x = rng() * 1.5 - 0.75
    rod(
      g,
      pbr(0x9fbdcd, 0.18, 0.16),
      0.003,
      [x, 1.116, 0.11],
      [x + 0.01, 1.08 - rng() ** 2 * 0.165, 0.125],
      0.015,
      6,
    )
  }
}
function streetSign(g) {
  const frame = group(g, 1.665, 0.02, -1.585, -0.31)
  frame.rotation.z = -0.11
  const front = texture('road-close', 768, 352, (c, w, h, r) => {
    rect(c, 0, 0, w, h, '#902813')
    rect(c, 13, 12, w - 26, h - 24, '#ddd5bc')
    rect(c, 24, 23, w - 48, h - 46, '#a12b0e')
    text(c, '道路封闭', 384, 135, 134, '#fff3d5')
    text(c, '前方塌陷   /   禁止通行', 383, 265, 49, '#ffdaa6')
    for (let j = 0; j < 4300; j++) rect(c, w * r(), h * r(), 2 + r() * 3, r() ** 6 * 55, '#3e24142c')
  })
  box(frame, 0x344350, 1.24, 0.596, 0.062, 0, 1.921, 0, 0.017)
  plane(frame, new T.MeshBasicMaterial({ map: front, color: 0xcdc6b7 }), 1.215, 0.57, 0, 1.921, 0.033)
  box(frame, 0xbacdda, 1.253, 0.047, 0.086, 0, 2.224, 0, 0.021)
  rod(frame, 0x475262, 0.044, [0, -0.27, 0], [0, 2.13, 0])
  for (let k = 0; k < 4; k++) rod(frame, 0xd89220, 0.047, [0, k * 0.24, 0], [0, k * 0.24 + 0.114, 0])
}

// An elevated crane and a suspended line break the regular apartment skyline.
export function towerCrane(root) {
  const g = group(root, -0.72, 0, -16.74, 0.16)
  const metal = new T.MeshBasicMaterial({ color: 0x142332 })
  for (const x of [-0.164, 0.164]) rod(g, metal, 0.041, [x, -2, 0], [x, 6.6, 0])
  for (let i = 0; i < 21; i++) {
    const y = i * 0.4 - 1.91,
      s = i % 2 ? 1 : -1
    rod(g, metal, 0.021, [s * 0.161, y, 0], [-s * 0.161, y + 0.4, 0])
  }
  const arm = group(g, 0, 6.4, 0)
  arm.rotation.z = -0.12
  for (const y of [0, 0.39]) box(arm, metal, 9.9, 0.06, 0.17, 2.91, y, 0)
  for (let i = 0; i < 26; i++)
    rod(
      arm,
      metal,
      0.019,
      [-2 + i * 0.376, (i % 2) * 0.39, 0],
      [-2 + (i + 1) * 0.376, (1 - (i % 2)) * 0.39, 0],
    )
  for (let x of [-2, 3.62, 7.28]) rod(arm, metal, 0.016, [x, 0.39, 0], [0, 1.9, 0])
  box(arm, metal, 0.74, 0.81, 0.51, -1.536, -0.18, 0)
  rod(arm, metal, 0.033, [0, 0, 0], [0, 1.91, 0])
  rod(arm, metal, 0.01, [2.04, 0, 0], [2.04, -2.53, 0])
  box(arm, metal, 0.129, 0.229, 0.12, 2.04, -2.544, 0)
  ellipsoid(arm, glow(0xe74619, 4), 0.074, 0.084, 0.074, 0, 1.94, 0)
}

export function checkpoint(g, snow) {
  const s = group(g)
  barricade(s, -3.48, 0.81, 0.25, snow)
  barricade(s, 2.341, -0.59, -0.36, snow)
  streetSign(s)
  prop(s, 'refuse', -2.62, -0.07, 1.003, 0.679, 1.18, false)
  prop(s, 'refuse', -2.534, -0.06, 0.39, -0.71, 0.878, false)
  prop(s, 'refuse', -3.35, -0.035, 0.058, 0.3, 1.32, false)
  tape(s, [-5.72, 0.89, 0.31], [-2.32, 1.43, -0.962], 0.221)
  tape(s, [1.91, 0.9, -0.79], [4.79, 1.44, -1.68], 0.18)
  light(s, 0xff7525, 1.76, 2.49, 1.72, 1.298, -0.823)
  // Frayed utility bundle between the lamp and distant facades.
  for (let i = 0; i < 3; i++)
    tube(
      s,
      0x151c25,
      0.009,
      [
        [-8, 4 + i * 0.17, -1],
        [-2.61, 3.84 - i * 0.13, -0.98],
        [1.72, 3.18 - i * 0.28, -1.8],
        [7.1, 4.64 - i * 0.2, -2.42],
      ],
      30,
    )
}

export function windowIce(g) {
  const rand = random(811)
  const ice = pbr(0xbcd6df, 0.19, 0.14)
  for (let i = 0; i < 82; i++) {
    const x = (rand() - 0.5) * 5.7,
      size = rand() ** 3 * (0.27 + (0.34 * Math.abs(x)) / 2.8) + 0.054
    rod(g, ice, 0.0025, [x + 0.011, 2.808 - size, -2.566], [x, 2.814, -2.585], 0.012 + size * 0.042, 7)
  }
  const frost = finish(0xc5d9eb, 'stone', 0.94, 0, 0.99, 7, 1)
  mesh(
    g,
    grid(100, 17, (u, v) => [
      (u - 0.5) * 5.92,
      0.22 +
        Math.sin(v * Math.PI) *
          (0.068 + 0.068 * Math.cos(17 * u) + 0.092 * Math.sin(29 * u) ** 2 + rand() * 0.027),
      -2.48 - v * 0.393,
    ]),
    frost,
  )
}

// Wind-driven spindrift behind the vehicles, with depth-tested edges.
export function spindrift(scene) {
  const n = 256,
    f = clouds(n, 812, 6, 0.78)
  const map = new T.DataTexture(
    Uint8Array.from(f, (x) => Math.max(0, Math.min(255, 123 + 410 * x))),
    n,
    n,
    T.RedFormat,
  )
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: { value: 0 }, field: { value: map }, day: scene.userData.dawn },
    vertexShader: `varying vec2 st;void main(){st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;uniform float t,day; uniform sampler2D field;
    void main(){
      vec2 q=st*vec2(2.9,.94);
      float noise=texture2D(field,q-vec2(t*.085,.02*t)).r*.65+texture2D(field,q*2.33-vec2(t*.255,t*.033)).r*.35;
      float mist=smoothstep(.31,.78,noise)*sin(st.y*3.14159);
      gl_FragColor=vec4(.32,.49,.65,mist*.194*(1.-day));
    }`,
  })
  plane(scene, mat, 24, 4.1, 0, 0.65, -9.54)
  return (t) => {
    mat.uniforms.t.value = t
  }
}
