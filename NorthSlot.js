import { NorthLine } from './NorthLine.js'

const saveKey = 'cold-front.north.17'

function readRev(raw) {
  try {
    const rev = JSON.parse(raw)?.rev
    return Number.isInteger(rev) && rev > 0 ? rev : 0
  } catch {
    return 0
  }
}

// One slot per platform. The title screen owns the original checkpoint until
// the new run completes the duty desk or the player resumes that checkpoint.
export class NorthSlot {
  constructor(native) {
    this.native = native
    this.checkpoint = null
    this.saved = false
    this.failed = false
    this.stale = false
    // Highest revision this tab has loaded or written. Another tab that
    // saved a newer run leaves a higher rev in storage; refuse to clobber it.
    this.rev = 0
  }
  async load() {
    try {
      const data = this.native ? await this.native.postMessage('load') : localStorage.getItem(saveKey)
      this.rev = readRev(data)
      this.checkpoint = NorthLine.restore(data)
    } catch {
      this.checkpoint = null
      this.rev = 0
    }
    return this.checkpoint
  }
  protectsPrevious(run) {
    return !!this.checkpoint && run !== this.checkpoint && run.leg === 0 && run.step === 0
  }
  async record(run, onNotice) {
    if (this.protectsPrevious(run)) return false
    try {
      const existing = this.native ? await this.native.postMessage('load') : localStorage.getItem(saveKey)
      const seen = readRev(existing)
      if (seen > this.rev) {
        this.saved = false
        this.failed = false
        this.stale = true
        onNotice?.('已存在更新的存档　/　本次进度未覆盖，可回标题读取')
        return false
      }
      const rev = Math.max(Date.now(), this.rev + 1)
      const data = run.save(rev)
      if (this.native) await this.native.postMessage(data)
      else localStorage.setItem(saveKey, data)
      this.rev = rev
      this.saved = true
      this.failed = false
      this.stale = false
      return true
    } catch {
      this.saved = false
      this.failed = true
      this.stale = false
      onNotice?.('存档失败　/　完成下一步时将自动重试')
      return false
    }
  }
}
