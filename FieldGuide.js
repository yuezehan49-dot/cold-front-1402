import * as T from 'three'
import { infectedRig } from './HallActors.js'
import { group, box, pbr, glow, disposeExclusive } from './World.js'

import { roles } from './InfectedRoles.js'

export class FieldGuide {
  index = 0
  zoom = 1
  angle = 0.25
  time = 0
  pose = 0
  constructor(env) {
    const scene = (this.scene = new T.Scene())
    scene.background = new T.Color(0x101b20)
    scene.environment = env
    scene.environmentIntensity = 0.17
    scene.fog = new T.FogExp2(0x122128, 0.19)
    scene.add(new T.HemisphereLight(0xd4e3ff, 0x745951, 0.36))
    for (const [color, intensity, x, y, z] of [
      [0xffe1c6, 2.15, 2, 2, 2],
      [0x94e6ff, 3.55, -2, 1, -1.8],
      [0xffb885, 2, 1, 1, -1.4],
    ]) {
      const light = new T.DirectionalLight(color, intensity)
      light.position.set(x, y, z)
      scene.add(light)
    }
    const wall = group(scene, 0, 0, -1)
    for (let i = -4; i <= 4; i++) {
      box(wall, pbr(0x151f25), 0.565, 4, 0.12, i * 0.57, 1, 0)
      for (let j = 0; j < 20; j++)
        if (i % 3 === 0) box(wall, 0x080f15, 0.34, 0.024, 0.018, i * 0.57, 1 + j * 0.04, 0.065)
    }
    box(wall, glow(0x9ecddb, 1.6), 0.017, 4, 0.01, -0.29, 1, 0.07)
    box(wall, glow(0xff8854, 1.5), 0.024, 4, 0.01, 0.84, 1, 0.07)
    box(scene, 0x151819, 8, 0.06, 6, 0, -0.032, 0)
    this.list = []
    this.target = new T.Vector3()
    this.focus = new T.Vector3()
  }
  update(cam, dt) {
    this.time += dt
    if (!(this.index in this.list)) this.list[this.index] = infectedRig(this.scene, this.index)
    for (const [i, r] of this.list.entries()) {
      if (!r) continue
      r.actor.visible = i === this.index
      if (!r.actor.visible) continue
      const duration = roles[i].windup + 0.99
      const age = this.pose === 2 ? this.time % duration : 10
      const recoil = this.pose === 3 ? this.time % 1.36 : 2
      r.actor.rotation.y = this.angle
      r.motion.update(this.time + 1.51, dt, {
        metres: this.pose === 1 ? dt * (i === 7 ? 0.94 : 0.83) : 0,
        age,
        alternate: Math.floor(this.time / duration) % 2 === 1,
        alert: this.pose === 2,
        stunned: recoil < 0.81 ? 0.81 - recoil : 0,
        recoil,
        preview: true,
      })
      const head = r.actor.getObjectByName('mixamorigHead')
      if (head) {
        const viewPoint = this.focus.set(
          0,
          [0.063, 0.067, 0.056, 0.071, 0.081, 0.068, 0.068, 0.066, 0.072][i],
          [0.121, 0.106, 0.135, 0.07, 0.082, 0.076, 0.076, 0.076, 0.105][i],
        )
        this.target.copy(head.localToWorld(viewPoint))
      } else this.target.set(0, 1.52, 0)
      const height = roles[i].height
      // On the reverse, frame the transmitter instead of looking through it
      // at the face. Ease between views while dragging the turntable.
      const pack = i === 8 ? T.MathUtils.smoothstep(-Math.cos(this.angle), 0, 0.9) : 0
      const d =
        this.zoom === 0
          ? Math.max(
              i === 7 ? 3.42 : 2.72,
              height * (this.pose === 2 ? 2.27 : 2.07),
              (i === 7 ? 4.1 : 3.25) / cam.aspect,
            )
          : this.zoom === 1
            ? (i === 8 ? 1.78 : 1.43) + pack * 1.14
            : (i === 8 ? 0.83 : 0.675) + pack * 0.92
      if (!this.zoom) {
        const travel = this.pose === 2 ? (i === 7 ? 0.36 : 0.54) : 0.08
        this.target.set(travel * Math.sin(this.angle), height * 0.5, travel * Math.cos(this.angle))
      }
      if (this.zoom) this.target.y -= [0, 0.092, 0.006][this.zoom] + pack * 0.035
      this.target.x -= Math.min(0.12, cam.aspect * 0.106) * d
      cam.position.copy(this.target).add(new T.Vector3(0, 0.019, d))
      cam.fov = 32
      cam.lookAt(this.target)
      cam.updateProjectionMatrix()
    }
  }
  // Drop cloned figure rigs (and their exclusive materials) when the guide
  // closes so the next district can claim the VRAM. The shell walls and
  // lights use shared caches and stay.
  retire() {
    for (const r of this.list) {
      if (!r) continue
      disposeExclusive(r.actor)
      r.actor.removeFromParent()
    }
    this.list = []
  }
}

export function guideControls(open, close) {
  const el = (id) => document.getElementById(id)
  let guide = null
  function label() {
    const { name, label: role, note } = roles[guide.index]
    el('guideNumber').textContent = '北岸档案　 /　 0' + (guide.index + 1) + ' — 0' + roles.length
    el('guideTitle').textContent = name
    el('guideRole').textContent = role
    el('guideNote').textContent = note
    el('guidePose').textContent =
      '动作　' + ['待机', guide.index === 7 ? '爬行' : '行走', '攻击', '受击'][guide.pose]
    el('guideZoom').textContent = ['半身', '近景', '全身'][guide.zoom]
  }
  function select(i) {
    guide.index = (i + roles.length) % roles.length
    label()
  }
  el('bestiary').onclick = () => {
    guide = open()
    el('guide').hidden = false
    el('intro').hidden = true
    label()
  }
  el('prevActor').onclick = () => select(guide.index - 1)
  el('nextActor').onclick = () => select(guide.index + 1)
  el('guideZoom').onclick = () => {
    guide.zoom = (guide.zoom + 1) % 3
    label()
  }
  el('guidePose').onclick = () => {
    guide.pose = (guide.pose + 1) % 4
    guide.time = 0
    if (guide.pose === 1) guide.zoom = 0
    label()
  }
  el('guideExit').onclick = () => {
    el('guide').hidden = true
    el('intro').hidden = false
    guide?.retire?.()
    guide = null
    close()
  }
  el('guide').addEventListener('wheel', (e) => {
    guide.zoom = T.MathUtils.clamp(guide.zoom - Math.sign(e.deltaY), 0, 2)
    label()
  })
  el('guide').onpointermove = (e) => {
    if (e.buttons === 1) guide.angle += e.movementX * 0.009
  }
  window.addEventListener('keydown', (e) => {
    if (!guide || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) el('guidePose').click()
    }
    if (e.code === 'Escape') el('guideExit').click()
    if (e.code === 'ArrowRight') select(guide.index + 1)
    if (e.code === 'ArrowLeft') select(guide.index - 1)
    if (/^Digit[1-9]$/.test(e.code)) select(Number(e.code.at(-1)) - 1)
  })
}
