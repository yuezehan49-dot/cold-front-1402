import { tapeKnock } from './Knock.js'

// Each instrument produces the same three signals that the story log and
// checkpoint code expect. No unfinished panel is written to the save slot.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const frequencies = [1032, 876, 914]
const pressure = [68, 29, 54]
const knock = [
  [...tapeKnock].map(Number),
  [2, 1, 2, 1],
  [1, 2, 2, 1, 1],
]
export class FieldOperation {
  stage = 0
  solved = false
  dial = 964
  elapsed = 0
  errors = 0
  entered = []
  levels = [0, 0, 1]
  tip = ''
  constructor(leg, firstKnock = '') {
    this.leg = leg
    this.firstKnock = firstKnock ? [...firstKnock].map(Number) : knock[0]
  }
  get target() {
    return (this.leg === 1 ? frequencies : pressure)[this.stage]
  }
  get tolerance() {
    return Math.min(21, 10 + this.errors * 3)
  }
  get needle() {
    const u = (this.elapsed * (0.46 + this.stage * 0.075)) % 2
    return 100 * (1 - Math.abs(1 - u))
  }
  get pattern() {
    return this.stage === 0 ? this.firstKnock : knock[this.stage]
  }
  get showing() {
    return this.leg === 3 && this.elapsed < this.pattern.length * 0.76 + 0.45
  }
  tick(dt) {
    this.elapsed += dt
  }
  wrong(message) {
    this.errors++
    this.tip = message
    return 'miss'
  }
  pass() {
    this.stage++
    this.entered = []
    this.errors = 0
    this.elapsed = 0
    this.tip = ''
    this.solved = this.stage === 3
    return this.solved ? 'done' : 'pass'
  }
  input(code) {
    if (this.solved) return
    const confirm = ['Space', 'KeyF', 'Enter', 'NumpadEnter'].includes(code)
    if (this.leg === 1) {
      const n = {
        ArrowLeft: -2,
        ArrowRight: 2,
        ArrowUp: 20,
        ArrowDown: -20,
        KeyA: -2,
        KeyD: 2,
        KeyW: 20,
        KeyS: -20,
      }[code]
      if (n) {
        this.dial = clamp(this.dial + n, 860, 1080)
        this.tip = ''
        return 'move'
      }
      if (confirm)
        return this.dial === this.target
          ? this.pass()
          : this.wrong(this.dial > this.target ? '杂音太重，往低频调。' : '信号偏低，往高频调。')
    } else if (this.leg === 2 && confirm) {
      return Math.abs(this.needle - this.target) <= this.tolerance
        ? this.pass()
        : this.wrong('压力不稳，重试当前阀。之前锁住的阀门不会松开。')
    } else if (this.leg === 3) {
      if (code === 'KeyR') {
        this.elapsed = 0
        this.entered = []
        this.tip = ''
        return 'repeat'
      }
      if (this.showing) return
      const n = { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2 }[code]
      if (!n) return
      if (n !== this.pattern[this.entered.length]) {
        this.elapsed = 0
        this.entered = []
        return this.wrong('对方又敲了一遍。听不清时看亮起的长短条。')
      }
      this.entered.push(n)
      return this.entered.length === this.pattern.length ? this.pass() : 'tap'
    } else if (this.leg === 4) {
      if (code === 'KeyR') {
        this.levels = [0, 0, 1]
        this.tip = ''
        return 'repeat'
      }
      const key = /^(?:Digit|Numpad)([123])$/.exec(code)
      if (key) {
        const i = Number(key[1]) - 1
        for (const j of [i, (i + 1) % 3]) this.levels[j] = (this.levels[j] + 1) % 4
        this.errors++
        if (this.levels.every((n) => n === 3)) {
          this.solved = true
          return 'done'
        }
        if (this.errors >= 7) this.tip = '先按 R 复位，再试一次中段、两次东段、一次西段。'
        return 'tap'
      }
    }
  }
}
