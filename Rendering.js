import * as T from 'three'
import { contactGrade } from './ContactGrade.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'

export class Rendering {
  constructor(canvas) {
    const gl = (this.gl = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' }))
    gl.shadowMap.enabled = true
    gl.shadowMap.type = T.PCFSoftShadowMap
    gl.toneMapping = T.ACESFilmicToneMapping
    gl.toneMappingExposure = 1.04
    const pmrem = new T.PMREMGenerator(gl),
      room = new RoomEnvironment()
    this.env = pmrem.fromScene(room, 0.038).texture
    room.dispose()
    pmrem.dispose()
    this.camera = new T.PerspectiveCamera(66, 1, 0.04, 88)
    this.camera.rotation.order = 'YXZ'
    const fx = (this.fx = new EffectComposer(gl))
    for (const target of [fx.renderTarget1, fx.renderTarget2]) {
      target.depthTexture = new T.DepthTexture(target.width, target.height, T.UnsignedIntType)
    }
    this.base = new RenderPass(null, this.camera)
    fx.addPass(this.base)
    // PBR surfaces are capped at 2.0. Only the HDR light/particle materials cross this threshold.
    this.bloom = new UnrealBloomPass(new T.Vector2(512, 320), 0.287, 0.428, 2.08)
    fx.addPass(this.bloom)
    this.grade = contactGrade()
    fx.addPass(this.grade)
    fx.addPass(new OutputPass())
    this.aa = new ShaderPass(FXAAShader)
    fx.addPass(this.aa)
    this.resize()
    window.addEventListener('resize', () => this.resize())
  }
  // Keep high-resolution portrait inspection independent of the more
  // expensive open districts. Only reduce render targets during sustained load.
  adapt(scene, delta) {
    const play = !!scene.userData.pursuit
    const previous = this.budget ?? 2640000
    if (!play) {
      this.budget = 2640000
      this.cost = this.samples = 0
    } else {
      if (previous === 2640000) {
        this.budget = 1850000
        this.cost = this.samples = 0
      }
      if (delta > 0 && delta < 0.18) {
        this.cost += Math.min(delta, 0.06)
        if (++this.samples === 60) {
          const mean = this.cost / 60
          if (mean > 0.026) this.budget = Math.max(1180000, this.budget - 335000)
          if (mean < 0.014) this.budget = Math.min(1850000, this.budget + 335000)
          this.cost = this.samples = 0
        }
      }
    }
    if (this.budget !== previous) this.resize()
  }
  resize() {
    const w = innerWidth,
      h = innerHeight,
      ratio = Math.min(devicePixelRatio, 1.8, Math.sqrt((this.budget ?? 2640000) / (w * h)))
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.gl.setPixelRatio(ratio)
    this.gl.setSize(w, h, false)
    this.fx.setPixelRatio(ratio)
    this.fx.setSize(w, h)
    this.bloom.setSize(w * ratio * 0.62, h * ratio * 0.62)
    this.aa.uniforms.resolution.value.set(1 / (w * ratio), 1 / (h * ratio))
  }
  draw(scene, t) {
    this.base.scene = scene
    const u = this.grade.uniforms,
      cam = this.camera
    u.time.value = t % 100
    u.night.value = scene.userData.night ? 1 : 0
    u.zBuffer.value = this.fx.readBuffer.depthTexture
    u.pixel.value.set(1 / this.fx.readBuffer.width, 1 / this.fx.readBuffer.height)
    u.clip.value.set(cam.near, cam.far)
    u.invScale.value.set(1 / cam.projectionMatrix.elements[0], 1 / cam.projectionMatrix.elements[5])
    this.fx.render()
  }
}
