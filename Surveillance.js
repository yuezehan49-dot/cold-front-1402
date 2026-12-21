import * as T from 'three'
import { group, box, plane, rod, light, pbr, glow, batch, contact } from './World.js'
import { notice, texture, text, rect } from './DecalTextureFactory.js'
import { tenement, dampWall } from './Tenement.js'
import { enamel } from './Fabrication.js'
import { articulated } from './Infected.js'
import { hallActor } from './HallActors.js'

const steel = pbr(0x65717d, 0.42, 0.63)
function zombie(parent, index) {
  const arms = [],
    legs = []
  let spine, neck
  const man = group(parent)
  const joints = articulated(man, index, arms, legs)
  spine = joints.spine
  neck = joints.neck
  man.scale.multiplyScalar([1, 0.94, 1.06][index])
  const shadow = group(parent)
  contact(shadow, 1.25, 0.82, 0, 0.008, 0, 0.98)
  return (t, dt, slam) => {
    const step = t * (2.41 + index * 0.23) + index * 4,
      f = Math.sin(step),
      sway = Math.sin(t * 0.87 + index * 2)
    const x = [0.28, -1.076, -2.91][index] + sway * 0.24,
      z = [1.17, 1.44, 1.17][index] + 0.2 * Math.sin(t * 1.4 + index * 2)
    man.position.set(
      T.MathUtils.lerp(x, 0.32, slam),
      -0.021 + Math.abs(f) * 0.025,
      T.MathUtils.lerp(z, 1.149, slam),
    )
    shadow.position.copy(man.position)
    shadow.position.y = 0
    man.rotation.y = T.MathUtils.lerp([Math.PI - 0.47, 0.93, 1.15][index] + sway * 0.44, Math.PI - 0.08, slam)
    spine.rotation.set([0.211, 0.317, 0.152][index] + sway * 0.079 + slam * 0.248, f * 0.105, sway * 0.139)
    neck.rotation.set(
      -0.282 + Math.sin(step * 0.54) * 0.228 + 0.132 * Math.sin(20 * t) * Math.pow(Math.abs(sway), 16),
      f * 0.362,
      0.137 + f * 0.225,
    )
    for (const { shoulder, elbow, s } of arms) {
      shoulder.rotation.z = s * (0.19 + slam * 0.08)
      shoulder.rotation.x = T.MathUtils.lerp(
        -0.51 + s * 0.33 * f - (s === 1 ? [0.72, 0.21, 0.51][index] : 0),
        s === 1 ? -2.08 : -1.74,
        slam,
      )
      elbow.rotation.x = -0.31 - 0.26 * Math.sin(step + s) + slam * 0.19
    }
    for (const { thigh, knee, s } of legs) {
      thigh.rotation.x = s * f * 0.27 - 0.17
      knee.rotation.x = 0.21 + Math.max(0, s * f) * 0.28
    }
  }
}
function monitorMaterial(feed) {
  const overlay = texture('osd', 1536, 864, () => {})
  const mat = new T.ShaderMaterial({
    uniforms: { feed: { value: feed }, osd: { value: overlay }, t: { value: 0 }, shock: { value: 0 } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D feed,osd;uniform float t,shock;
      float rand(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.54);}
      void main(){
        vec2 uv=vUv;
        float grain=rand(uv*833.+fract(t));
        uv.x+=shock*(rand(vec2(floor(uv.y*91.),floor(t*18.)))-.5)*.022;
        vec3 c=texture2D(feed,uv).rgb;
        float l=dot(c,vec3(.24,.64,.12));
        vec3 signal=mix(vec3(.86,.98,1.06)*l,c,.105);
        signal*=1.12+sin(uv.y*1760.)*.12;
        signal*=1.-.85*dot(uv-.5,uv-.5);
        signal+=(grain-.42)*(.019+shock*.06);
        vec4 hud=texture2D(osd,vUv);
        gl_FragColor=vec4(mix(max(vec3(.004),signal),hud.rgb*1.55,hud.a),1.);
      }`,
  })
  return mat
}
export class Surveillance {
  constructor() {
    this.target = new T.WebGLRenderTarget(1280, 720)
    this.deskTarget = new T.WebGLRenderTarget(640, 360)
    this.camera = new T.PerspectiveCamera(49, 16 / 9, 0.07, 26)
    this.material = monitorMaterial(this.target.texture)
    this.elapsed = 0
    this.next = 4.7
    this.last = -1
    this.shock = 0
    this.lastSecond = -1
    const scene = (this.scene = new T.Scene())
    scene.background = new T.Color(0x07090c)
    scene.fog = new T.FogExp2(0x25323a, 0.098)
    const g = group(scene),
      paint = dampWall()
    box(g, paint, 13, 3, 0.15, -2.3, 1.5, -0.081)
    box(g, paint, 13, 3, 0.15, -2.3, 1.5, 2.96)
    box(g, paint, 0.21, 3, 3, 2.14, 1.5, 1.5)
    tenement(g)
    box(g, 0x535862, 13, 0.08, 3, -2.3, 2.73, 1.45)

    for (const y of [0.06, 0.8, 0.87]) box(g, 0x262f32, 13, 0.053, 0.03, -2, y, 0.026)
    for (const y of [2.44, 2.53]) rod(g, steel, 0.029, [-8, y, 0.084], [2, y, 0.084])
    for (const x of [-4.6, 0.74]) {
      box(g, steel, 1.42, 2.32, 0.132, x, 1.16, 0.066)
      box(g, 0x443c34, 1.28, 2.24, 0.15, x, 1.12, 0.083)
      box(g, enamel(0x574e48, 0.38, 1.57), 1.114, 2.08, 0.082, x, 1.12, 0.13, 0.013)
      for (const y of [0.271, 0.741]) {
        box(g, steel, 0.963, 0.365, 0.019, x, y, 0.175, 0.009)
        box(g, enamel(0x474643), 0.913, 0.325, 0.026, x, y, 0.18, 0.011)
      }
      box(g, steel, 0.061, 0.283, 0.074, x + 0.481, 1.02, 0.2)
      box(g, steel, 0.18, 0.034, 0.06, x + 0.45, 1.04, 0.25)
      const plate = texture('1402', 512, 128, (c, w, h) => {
        rect(c, 0, 0, w, h, '#100d0a')
        text(c, '1402', 256, 65, 115, '#d4bf8b')
      })
      plane(g, plate, 0.343, 0.085, x, 2.044, 0.183)
    }
    // Matching BX-17 playback box and conduit beside the apartment door.
    const speaker = group(g, -0.395, 2.086, 0.108)
    box(speaker, steel, 0.391, 0.219, 0.165, 0, 0, 0, 0.018)
    for (let i = -3; i <= 3; i++) box(speaker, 0x10161a, 0.232, 0.012, 0.019, -0.045, 0.022 * i, 0.084)
    rod(g, steel, 0.009, [-0.45, 2.18, 0.095], [-0.45, 2.45, 0.095])
    this.led = box(scene, glow(0xff4530, 4), 0.036, 0.019, 0.012, -0.26, 2.135, 0.199)
    this.sheets = []
    for (const [type, w, h, x, y, z, a] of [
      ['warning', 0.647, 0.435, 0.745, 1.722, 0.179, 0.012],
      ['threat', 0.555, 0.42, 0.873, 1.22, 0.184, -0.158],
      ['official', 0.527, 0.682, -0.394, 1.571, 0.037, 0.057],
      ['lock', 0.499, 0.299, -0.392, 1.075, 0.04, -0.081],
    ]) {
      const s = plane(g, notice(type), w, h, x, y, z)
      s.rotation.z = a
      this.sheets.push(s)
    }
    for (const x of [-5, -1.4, 1.8]) {
      box(g, 0x434648, 0.85, 0.1, 0.26, x, 2.63, 1.2)
      box(g, glow(0xaddfff, 3), 0.81, 0.032, 0.21, x, 2.569, 1.2)
    }
    batch(g)
    scene.add(new T.HemisphereLight(0x91bae2, 0x483830, 0.52))
    this.lamp = light(scene, 0xb1dfff, 3.4, 5, -0.69, 2.43, 0.82)
    light(scene, 0xb0deed, 3.7, 3, 1.31, 2.2, 1.19)
    light(scene, 0x9ab7d7, 7, 5, -3.5, 2.1, 0.56)
    const rim = new T.SpotLight(0xceefff, 8.7, 5, 1.29, 0.66, 1.8)
    rim.position.set(-1.61, 2.5, 0.251)
    rim.target.position.set(-0.48, 0.2, 1.57)
    rim.castShadow = true
    rim.shadow.mapSize.set(768, 768)
    rim.shadow.normalBias = 0.004
    scene.add(rim, rim.target)
    this.renderedAt = -1
    light(scene, 0xa2c8e3, 1.61, 4.9, -0.38, 1.846, 2.712)
    this.people = [0, 1, 2].map((i) => hallActor(scene, i) || zombie(scene, i))
  }
  osd(t) {
    const map = this.material.uniforms.osd.value,
      c = map.image.getContext('2d')
    c.clearRect(0, 0, 1536, 864)
    const secs = Math.floor(t) + (this.startAt ?? 3 * 3600 + 14 * 60 + 42)
    const time = new Date(secs * 1000).toISOString().slice(11, 19)
    c.shadowBlur = 7
    c.shadowColor = '#08090d'
    text(c, 'REC', 53, 72, 44, '#e3ebe1', 700, 'left')
    text(c, '●', 180, 72, 49, '#ff150c')
    text(c, 'CAM-01  楼道口', 228, 72, 44, '#e3ebe1', 700, 'left')
    text(c, time, 1484, 72, 46, '#e3ebe1', 700, 'right', 450, 'monospace')
    if (this.quiet) text(c, '全楼联防　/　循环播报已关闭', 53, 804, 37, '#adffda', 700, 'left')
    map.needsUpdate = true
  }
  update(dt, gl, onImpact, inspect, watching) {
    this.elapsed += dt
    const t = this.elapsed
    this.led.visible = !this.quiet && t % 7 < 2.4
    if (!this.quiet && t >= this.next) {
      this.last = this.next
      this.next += 4 + Math.random() * 2
      this.shock = 1
      onImpact()
    }
    this.shock *= Math.exp(-10 * dt)
    const strike = this.quiet ? 0 : Math.max(0, 1 - (this.next - t) / 0.34, 1 - (t - this.last) / 0.54)

    this.lamp.intensity = Math.sin(t * 7.5) > 0.91 ? 0.23 + Math.random() * 4 : 4.61
    // Keep the impact clock exact but cap the desk-sized feed to CCTV cadence.
    if (!watching && t - this.renderedAt < 1 / 15 && this.shock < 0.44) return
    this.renderedAt = t
    const impactTime = this.quiet ? -10 : t - this.last < 0.75 ? t - this.last : t - this.next
    this.people.forEach((fn, i) => fn(t, dt, i === 0 ? strike : 0, impactTime, inspect))
    const cam = this.camera
    if (inspect) {
      cam.position.set(0.301, 1.539, 0.619)
      cam.lookAt(0.301, 1.539, 0.04)
      cam.fov = 107
    } else {
      cam.position.set(1.81, 2.38, 2.81)
      cam.lookAt(-0.23, 0.996, 0.35)
      cam.fov = 49
    }
    cam.updateProjectionMatrix()
    if (Math.floor(t) !== this.lastSecond) {
      this.osd(t)
      this.lastSecond = Math.floor(t)
    }
    this.material.uniforms.t.value = t
    this.material.uniforms.shock.value = this.shock
    const old = gl.getRenderTarget()
    const destination = watching ? this.target : this.deskTarget
    this.material.uniforms.feed.value = destination.texture
    gl.setRenderTarget(destination)
    gl.render(this.scene, cam)
    gl.setRenderTarget(old)
  }
}
