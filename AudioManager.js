import { Choir } from './Growls.js'
import { decodeEmbedded } from './Embedded.js'
import clips from './art/foley.json'
import { Stride } from './Footsteps.js'

export class AudioManager {
  voices = new Choir()
  voice(...args) {
    this.voices.play(this, ...args)
  }
  muted = false
  stride = new Stride()
  lastClip = {}
  pan = 1
  async decode() {
    const embedded = document.getElementById('sound-foley')
    const bytes = embedded ? decodeEmbedded(embedded) : await (await fetch('./audio/foley.wav')).arrayBuffer()
    this.bank = await this.ctx.decodeAudioData(bytes)
  }
  play(kind, volume, pitch = 1, x = 0, delay = 0) {
    if (this.muted || !this.ctx) return
    if (!this.bank) return this.hiss(300, 80, 0.19, volume, delay, true, 0.62, 480)
    const choices = clips[kind]
    let i = Math.floor(Math.random() * choices.length)
    if (i === this.lastClip[kind]) i = (i + 1) % choices.length
    this.lastClip[kind] = i
    const [offset, length] = choices[i]
    const src = this.ctx.createBufferSource(),
      gain = this.ctx.createGain()
    const stereo = this.ctx.createStereoPanner()
    stereo.pan.value = Math.max(-1, Math.min(1, x))
    src.buffer = this.bank
    src.playbackRate.value = pitch * (0.94 + Math.random() * 0.12)
    gain.gain.value = volume
    src.connect(gain).connect(stereo).connect(this.master)
    src.start(this.ctx.currentTime + delay, offset / 24000, length / 24000)
  }
  knock(n) {
    if (this.muted || !this.ctx) return
    this.play('woodhit', 0.32, n === 1 ? 1.12 : 0.58)
    if (n === 2) this.hiss(224, 102, 0.57, 0.23, 0, true, 0.8)
  }
  walk(distance, floor, pace) {
    if (!this.stride.advance(distance, pace)) return
    const level = pace === 'quiet' ? 0.048 : pace === 'run' ? 0.23 : 0.137
    this.pan *= -1
    this.play(floor, level, floor === 'concrete' ? 0.75 : 0.91, this.pan * 0.11)
    if (pace === 'run') this.play('pack', 0.057, 0.85, -this.pan * 0.23, 0.056)
  }
  lure(x) {
    this.play('tin', 0.38, 0.92, x)
    this.play('tin', 0.21, 0.74, x, 0.193)
    this.play('tin', 0.1, 0.86, x, 0.37)
  }
  danger(x, dist, call = false) {
    const volume = Math.min(0.48, 1.1 / Math.max(1.6, dist))
    this.play(call ? 'woodhit' : 'pack', volume, call ? 0.42 : 0.55, x)
    this.hiss(call ? 480 : 243, 87, call ? 1.1 : 0.62, volume * 1.4, 0, true, 1, 780, x)
  }
  wound() {
    this.play('hit', 0.52, 0.82)
    this.play('pack', 0.22, 0.73, 0, 0.12)
  }
  unlock() {
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.master = c.createGain()
      this.master.connect(c.createDynamicsCompressor()).connect(c.destination)
      this.master.gain.value = this.muted ? 0 : 0.63
      this.decode().catch(() => console.warn('脚步采样无法解码，改用滤波摩擦声'))
      this.noises = [0, 1].map((pink) => {
        const buf = c.createBuffer(1, c.sampleRate * 4, c.sampleRate)
        const d = buf.getChannelData(0)
        let a = 0,
          b = 0,
          f = 0
        for (let i = 0; i < d.length; i++) {
          const n = Math.random() * 2 - 1
          a = 0.997 * a + n * 0.04
          b = 0.974 * b + n * 0.09
          f = 0.57 * f + n * 0.41
          d[i] = pink ? (a + b + f + n * 0.2) * 0.57 : n
        }
        return buf
      })
    }
    this.ctx.resume().catch(() => {})
  }
  mute() {
    this.muted = !this.muted
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.63, this.ctx.currentTime, 0.02)
    return this.muted
  }
  envelope(node, duration, vol, offset = 0, attack = 0.01, cut = 0, pan = 0) {
    const c = this.ctx,
      t = c.currentTime + offset
    const gain = c.createGain()
    let out = node
    if (cut) {
      out = c.createBiquadFilter()
      out.type = 'lowpass'
      out.frequency.value = cut
      node.connect(out)
    }
    const a = gain.gain
    a.setValueAtTime(0.0001, t)
    a.linearRampToValueAtTime(vol, t + attack)
    a.exponentialRampToValueAtTime(0.0001, t + duration)
    out.connect(gain)
    if (pan) {
      const stereo = c.createStereoPanner()
      stereo.pan.value = Math.max(-1, Math.min(1, pan))
      gain.connect(stereo).connect(this.master)
    } else gain.connect(this.master)
    return t
  }
  tone(start, end, duration, vol, offset = 0, wave = 'sine', attack = 0.008, cut = 0) {
    const c = this.ctx,
      osc = c.createOscillator()
    const t = this.envelope(osc, duration, vol, offset, attack, cut)
    osc.type = wave
    osc.frequency.setValueAtTime(start, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + duration * 0.72)
    osc.start(t)
    osc.stop(t + duration)
  }
  hiss(hz, end, duration, vol, offset = 0, pink = false, q = 1, cut = 0, pan = 0) {
    const c = this.ctx,
      src = c.createBufferSource(),
      filter = c.createBiquadFilter()
    src.buffer = this.noises[+pink]
    src.loop = true
    filter.type = 'bandpass'
    filter.Q.value = q
    src.connect(filter)
    const t = this.envelope(filter, duration, vol, offset, 0.019, cut, pan)
    filter.frequency.setValueAtTime(hz, t)
    filter.frequency.exponentialRampToValueAtTime(end, t + duration)
    src.start(t, Math.random())
    src.stop(t + duration)
  }
  collect() {
    this.play('pack', 0.37)
    this.hiss(1220, 450, 0.34, 0.18, 0.04, true, 0.63)
    this.play('gear', 0.095, 0.81, 0.22, 0.17)
  }
  siren() {
    for (const hz of [360, 368, 544]) {
      this.tone(hz * 0.5, hz * 1.53, 3.58, 0.116, 0, 'sawtooth', 1.71, 850)
      this.tone(hz * 1.53, hz * 0.49, 2, 0.075, 2.54, 'triangle', 0.09, 790)
    }
  }
  radio() {
    this.hiss(790, 320, 0.32, 0.065, 0.03, true, 0.55, 1280)
  }
  tape(original) {
    // Mechanical tape transport. No electronic key confirmation tones.
    this.play('pack', 0.16, 0.73)
    this.hiss(730, 330, 0.18, 0.15, 0, true)
    this.hiss(1520, 1240, 2.45, 0.09, 0.19, true, 0.7)
    if (!original) for (const t of [0.66, 0.73]) this.hiss(1550, 920, 0.067, 0.13, t)
  }
  relay(success) {
    this.play(success ? 'gear' : 'bolt', 0.24, success ? 0.92 : 0.7)
    this.play('pack', 0.18, 0.92, 0, 0.066)
  }
  spark() {
    for (const t of [0, 0.038, 0.121]) this.hiss(3200, 467, 0.139, 0.27, t)
  }
  releaseGate() {
    this.tone(51, 83, 4.4, 0.26, 1.1, 'sawtooth', 0.54, 230)
    this.hiss(265, 763, 3.81, 0.24, 1.44, true)
    for (const t of [0, 0.67, 1.34]) this.play('bolt', 0.28, 0.73, 0, t)
    this.hiss(480, 111, 2.15, 0.31, 3.5, true, 4)
  }
  warning() {
    this.play('pack', 0.26, 0.59)
  }
  dawn() {
    this.radio()
    for (const [i, n] of [220, 329.63, 440, 554.37, 659.25].entries())
      this.tone(n, n, 5, 0.084, i * 0.416, 'sine', 0.33)
  }
  ambience() {
    if (this.wind) return
    this.wind = true
    const c = this.ctx,
      src = c.createBufferSource(),
      bp = c.createBiquadFilter(),
      g = c.createGain()
    src.buffer = this.noises[1]
    src.loop = true
    bp.type = 'lowpass'
    bp.frequency.value = 418
    g.gain.value = 0.23
    src.connect(bp).connect(g).connect(this.master)
    const mod = c.createOscillator(),
      depth = c.createGain()
    mod.frequency.value = 0.153
    depth.gain.value = 221
    mod.connect(depth).connect(bp.frequency)
    mod.start()
    src.start()
    this.bubbleAt = 0
  }
  boil(distance) {
    if (this.ctx.currentTime < this.bubbleAt) return
    this.bubbleAt = this.ctx.currentTime + 0.23 + Math.random() * 0.64
    const vol = 0.088 * Math.max(0, 1 - distance / 2.3)
    if (vol > 0) {
      this.hiss(410, 157, 0.29, vol, 0, true, 0.73, 630)
      this.hiss(1210, 760, 0.56, vol * 0.49, 0.08, false, 0.66)
    }
  }
  impact(reinforced) {
    const cutoff = reinforced ? 280 : 610
    this.hiss(193, 48, 0.8, 0.86, 0, true, 1, cutoff)
    for (const hz of [97, 124, 340]) this.tone(hz, hz * 0.49, 0.55, 0.24, 0, 'triangle', 0.005, cutoff)
    this.hiss(570, 210, 0.49, 0.5, 0.16, false, 1, cutoff)
    for (let i = 0; i < 3; i++) this.hiss(1300, 384, 0.86, 0.38, 0.28 + i * 0.064, false, 11, cutoff + 190)
  }
  bolt() {
    this.hiss(1500, 130, 0.91, 0.62, 0, true)
    this.tone(62, 117, 0.56, 0.21, 0, 'sawtooth', 0.08, 360)
    for (const t of [0.25, 0.48]) {
      this.tone(120, 38, 0.45, 0.53, t, 'triangle')
      this.hiss(1240, 160, 0.39, 0.7, t)
      this.play('bolt', 0.16, 0.77, 0, t)
    }
  }
  openCan() {
    this.play('tin', 0.19, 0.92)
    this.hiss(4700, 7200, 0.101, 0.86, 0.03)
    this.hiss(7800, 2600, 1.64, 0.48, 0.094)
  }
}
