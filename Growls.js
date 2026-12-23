// Source-filter vocal model. Aperiodic glottal pulses, a second lower
// register and turbulent breath share moving vowel resonances.
import { random } from './World.js'
const rate = 24000
const voices = {
  roam: [1.52, 73, -0.27, 0.74],
  hunt: [1.02, 101, 0.35, 0.92],
  slash: [0.52, 118, -0.51, 1.2],
  hurt: [0.43, 136, -0.4, 1.08],
  fall: [1.07, 94, -0.61, 0.9],
  call: [1.85, 131, 0.31, 1.19],
}
export function growl(kind, seed) {
  const [length, hz, bend, open] = voices[kind],
    rng = random(seed + 6734)
  const out = new Float32Array(Math.round(rate * length))
  let phase = 0,
    drift = 0,
    breath = 0,
    sub = 1,
    cycle = 1,
    peak = 0.001,
    low = 0
  const roam = kind === 'roam',
    call = kind === 'call',
    slash = kind === 'slash',
    hunt = kind === 'hunt',
    fall = kind === 'fall'
  let fry = 0,
    rumble = 0
  const vowel = [0, 1, 2, 3].map((n) => {
    let x = 0,
      y = 0,
      c = 0
    const r = Math.exp((-Math.PI * [145, 179, 247, 340][n]) / rate)
    return (input, f, update) => {
      if (update) c = 2 * r * Math.cos((Math.PI * 2 * f) / rate)
      const z = (1 - r) * input + c * x - r * r * y
      y = x
      x = z
      return z
    }
  })
  for (let i = 0; i < out.length; i++) {
    const t = i / rate,
      u = t / length
    const noise = rng() * 2 - 1
    drift = drift * 0.996 + noise * 0.006
    const grow = Math.sin(Math.PI * u)
    // Closed throat, broken inhalation, snarl, cough and dying exhalation.
    const jaw = roam
      ? 0.16 + 0.22 * grow
      : hunt
        ? 0.33 + 0.51 * Math.min(1, u * 3.2)
        : slash
          ? 0.84 - 0.21 * u
          : fall
            ? 0.59 - 0.37 * u
            : call
              ? 0.53 + 0.39 * Math.min(1, u * 2.4)
              : 0.62 - 0.33 * u
    const gap = (jaw + 0.047 * Math.sin(17 * t + seed) + drift) * open
    const rasp = 0.63 + 0.25 * Math.sin(93 * t + Math.sin(19 * t) * 5) + 0.12 * Math.cos(204 * t + drift * 41)
    const gate = hunt
      ? 1 - 0.74 * Math.exp(-((u - 0.29) ** 2) * 233)
      : fall
        ? (1 - u * 0.81) * (0.75 + 0.25 * Math.cos(u * 22))
        : slash
          ? 1 - u * 0.79
          : roam
            ? 0.43 + 0.54 * grow
            : 1
    const voiced = roam ? 0.56 : fall ? 1 - u * 0.93 : hunt && u < 0.26 ? 0.15 : slash ? 0.87 : 1
    phase += (hz * (1 + bend * u + 0.17 * grow + 0.078 * Math.sin(t * 36 + seed) + drift) * cycle) / rate
    if (phase >= 1) {
      phase--
      cycle = 0.79 + 0.43 * rng()
      sub = sub > 0.7 ? 0.24 + rng() * 0.45 : 1
    }
    const pulse = Math.exp(-phase * 9) * Math.sin(phase * 10.1) * sub
    breath += 0.38 * (noise - breath)
    fry += 0.055 * (noise - fry)
    rumble += 0.028 * (fry - rumble)
    const source = pulse * voiced + breath * (0.24 + 0.16 * gap + 0.85 * pulse) * rasp + fry * 0.63
    low += 0.012 * (source - low)
    const a = source - low,
      update = !(i % 48)
    const v =
      vowel[0](a, 246 + gap * 357, update) * 0.8 +
      vowel[1](a, 759 + gap * 405, update) * 0.39 +
      vowel[2](a, 1920 + gap * 260, update) * 0.65 +
      vowel[3](a, 3170 - gap * 170, update) * 0.28
    const e = Math.min(1, t / (kind === 'roam' ? 0.32 : 0.035)) * Math.min(1, (1 - u) * 3.1)
    const breathiness = roam ? 0.73 : slash ? 0.85 : fall ? 0.46 + u : 0.46
    out[i] =
      Math.tanh(2.9 * v + 1.2 * (fry - rumble) * rasp * breathiness + 0.15 * breath * rasp) *
      e *
      gate *
      (0.69 + 0.14 * grow + 0.14 * Math.cos(t * 24) + drift)
    peak = Math.max(peak, Math.abs(out[i]))
  }
  for (let i = 0; i < out.length; i++) out[i] /= peak
  return out
}
export class Choir {
  cache = new Map()
  until = 0
  play(sound, kind, id, dist, pan, blocked = false) {
    const c = sound.ctx
    if (!c || sound.muted || dist > 17) return
    const now = c.currentTime
    if (now < this.until && !['hurt', 'fall', 'call'].includes(kind)) return
    this.until = now + (kind === 'roam' ? 0.84 : 0.26)
    const alt = Math.floor(Math.random() * 3)
    const key = kind + alt
    if (!this.cache.has(key)) {
      const data = growl(kind, alt * 778)
      const buffer = c.createBuffer(1, data.length, rate)
      buffer.copyToChannel(data, 0)
      this.cache.set(key, buffer)
    }
    const src = c.createBufferSource(),
      g = c.createGain(),
      stereo = c.createStereoPanner(),
      muffle = c.createBiquadFilter()
    src.buffer = this.cache.get(key)
    src.playbackRate.value =
      [0.9, 1.33, 1.03, 1.17, 0.69, 1.04, 0.81, 0.78, 0.59][id] * (0.95 + 0.1 * Math.random())
    g.gain.value = ((blocked ? 0.36 : 1) * (kind === 'roam' ? 0.29 : 0.53)) / (1 + dist * dist * 0.048)
    stereo.pan.value = Math.max(-1, Math.min(1, pan))
    muffle.frequency.value = blocked ? 570 : Math.max(950, 4900 - dist * 279)
    src.connect(muffle).connect(g).connect(stereo).connect(sound.master)
    src.start()
  }
}
