import * as T from 'three'
import { assets } from './AssetRegistry.js'
import { contact, group, mesh, plane, random, TAU } from './World.js'
import { texture, rect, text } from './DecalTextureFactory.js'
import { grid } from './Fabrication.js'

// Use the authored metric scale. Each GLB is centred horizontally, with the
// lowest point on the supporting surface, regardless of its exported origin.
const pivots = new Map()
export function prop(parent, key, x, y, z, angle = 0, scale = 1, shade = true) {
  const obj = assets.instance(key)?.scene
  if (!obj) return
  if (!pivots.has(key)) {
    const bounds = new T.Box3().setFromObject(obj)
    const offset = bounds.getCenter(new T.Vector3())
    offset.y = bounds.min.y
    pivots.set(key, { offset, size: bounds.getSize(new T.Vector3()) })
  }
  const { offset, size } = pivots.get(key)
  const base = group(parent, x, y, z, angle)
  obj.position.sub(offset)
  obj.traverse((m) => {
    if (m.isMesh) m.castShadow = m.receiveShadow = true
  })
  base.add(obj)
  base.scale.setScalar(scale)
  if (shade) contact(base, size.x * 1.72, size.z * 1.79, 0, 0.002, 0, 0.86)
  return base
}

// Floating dust in a local pool of light. One draw call per volume.
export function motes(parent, x, y, z, w, h, d, color, seed) {
  const rng = random(seed),
    count = 148
  const geo = new T.BufferGeometry()
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: count * 3 }, () => rng() - 0.5),
      3,
    ),
  )
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      clock: { value: 0 },
      span: { value: new T.Vector3(w, h, d) },
      tint: { value: new T.Color(color) },
    },
    vertexShader: `uniform float clock; uniform vec3 span; varying float a;
    void main(){
      float phase = position.z*83. + position.y*20.;
      vec3 q=position;
      q.y=fract(q.y+.5+clock*(.014+.009*sin(phase)))-.5;
      q.x+=.043*sin(phase+clock*.56);
      vec4 v=modelViewMatrix*vec4(q*span,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp((2.6+1.32*cos(phase))/(-v.z),1.,5.);
      a=(.39+.26*sin(phase+clock))*(1.-smoothstep(.28,.5,abs(q.y)))*smoothstep(.15,.7,-v.z);
    }`,
    fragmentShader: `varying float a; uniform vec3 tint;
    void main(){gl_FragColor=vec4(tint,a*(1.-smoothstep(.02,.5,length(gl_PointCoord-.5))));}`,
  })
  const cloud = new T.Points(geo, material)
  cloud.position.set(x, y, z)
  cloud.frustumCulled = false
  parent.add(cloud)
  return (t) => {
    material.uniforms.clock.value = t
  }
}

export function paper(g, x, y, z, angle, store = false) {
  const map = texture('dispatch-' + store, 384, 512, (c, w, h, r) => {
    rect(c, 0, 0, w, h, store ? '#e1ded0' : '#b5ae91')
    text(c, store ? '惠万家 · 配送单' : '滨江雅苑物业', 192, 47, 34, '#282626')
    text(c, store ? '单号  7720 · 03314' : '应急设备检修记录', 192, 97, 25, '#302c24')
    for (let i = 0; i < 8; i++) {
      rect(c, 23, 135 + i * 34, 338, 2, '#55534a')
      for (let j = 0; j < 4; j++) rect(c, 30 + 82 * j, 147 + i * 34, 23 + r() * 47, 9, '#6b645980')
    }
    for (let j = 0; j < 58; j++) rect(c, 31 + j * 3, 431, r() * 3, 42, '#181d1c')
    c.translate(283, 361)
    c.rotate(-0.24)
    c.strokeStyle = '#ab1c16b0'
    c.lineWidth = 6
    c.beginPath()
    c.arc(0, 0, 69, 0, TAU)
    c.stroke()
    text(c, store ? '已验收' : '待维修', 0, 0, 31, '#991c19b0')
    c.setTransform(1, 0, 0, 1, 0, 0)
    for (let j = 0; j < 1300; j++) rect(c, w * r(), h * r(), r() * 5, r() * 3, '#50331723')
  })
  const p = group(g, x, y, z, angle)
  mesh(
    p,
    grid(6, 9, (u, v) => [
      (u - 0.5) * 0.19,
      0.0007 + 0.016 * v ** 5 * u ** 4 + 0.005 * Math.sin(10 * u + v) ** 2 * v ** 3,
      (0.5 - v) * 0.26,
    ]),
    map,
  )
  contact(p, 0.32, 0.42, 0, 0, 0, 0.59)
}

// Worn boot soles are placed in alternating pairs, leaving the lane clear.
export function tracks(g, x, z, y, count, stride, turn, opacity) {
  const map = texture('wet-sole', 128, 256, (c, w, h, r) => {
    c.fillStyle = '#151312'
    c.beginPath()
    c.ellipse(64, 83, 49, 81, 0, 0, TAU)
    c.roundRect(25, 160, 78, 85, 21)
    c.clip()
    for (let i = 0; i < 16; i++)
      for (const s of [-1, 1]) {
        c.save()
        c.translate(64 + s * 29, i * 17)
        c.rotate(s * 0.33)
        rect(c, -27, -5, 53, 11, '#191717', 3)
        c.restore()
      }
    c.globalCompositeOperation = 'destination-out'
    for (let j = 0; j < 2900; j++) rect(c, w * r(), h * r(), r() * 5, r() * 5, '#000b')
  })
  const mat = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity })
  const set = group(g, x, y, z, turn)
  for (let i = 0; i < count; i++) {
    const s = i % 2 ? 1 : -1
    const step = plane(set, mat, 0.143, 0.3, 0.115 * s, 0, -stride * i, -s * 0.12, -Math.PI / 2)
    step.renderOrder = 1
  }
}
