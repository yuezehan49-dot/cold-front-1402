import { items } from './DecalTextureFactory.js'

// Only food and water from the store or the depot occupy tradeable slots.
// Quest items never change the cash valuation of that stock.
export class Supplies {
  lots = []
  total = 0
  value = 0
  store(kind, amount) {
    const cents = Math.round(items[kind][3] * 100)
    this.lots.push({ amount, cents })
    this.total += amount
    this.value = Math.round(this.value * 100 + cents * amount) / 100
  }
  donate() {
    return this.spend(12)
  }
  spend(amount) {
    if (!Number.isInteger(amount) || amount <= 0 || this.total < amount) return false
    let n = amount,
      removed = 0
    for (const lot of this.lots) {
      const use = Math.min(lot.amount, n)
      lot.amount -= use
      removed += use * lot.cents
      n -= use
      if (!n) break
    }
    this.total -= amount
    this.value = (Math.round(this.value * 100) - removed) / 100
    return true
  }
}

export const sequence = [1, 0, 2]
export const escapeWindow = 32
export class Rescue {
  constructor(stock, bonus = 0, capacity = 3) {
    this.capacity = capacity
    this.stock = stock
    this.duration = escapeWindow + bonus
    this.picked = new Set()
    this.stage = 'search'
    this.chain = 0
    this.hearts = this.capacity
    this.cooldown = 0
    this.left = this.duration
    this.aided = false
    this.reason = ''
  }
  get live() {
    return ['search', 'connect', 'switch', 'run'].includes(this.stage)
  }
  get canHelp() {
    return this.stock.total >= 12 && this.picked.has('aid')
  }
  active(id) {
    if (!this.live || this.picked.has(id)) return false
    if (['water', 'noodles', 'aid', 'cell'].includes(id)) return true
    if (id === 'panel') return this.stage !== 'switch' && this.stage !== 'run'
    if (id.startsWith('switch'))
      return this.stage === 'switch' && !sequence.slice(0, this.chain).includes(Number(id.at(-1)))
    return id === 'exit'
  }
  use(id) {
    if (!this.active(id)) return
    if (id === 'aid' && this.stage !== 'run') return 'locked'
    if (id === 'cell' || id === 'aid' || id === 'water' || id === 'noodles') {
      this.picked.add(id)
      if (id === 'cell') this.stage = 'connect'
      if (id === 'water' || id === 'noodles') this.stock.store(id, 6)
      return 'pickup'
    }
    if (id === 'exit') {
      if (this.stage !== 'run') return 'offline'
      return (this.stage = 'choice')
    }
    if (id === 'panel') {
      if (this.stage === 'search') return 'missing'
      return (this.stage = 'switch')
    }
    if (id !== 'switch' + sequence[this.chain]) {
      this.chain = 0
      return 'trip'
    }
    if (++this.chain === 3) return (this.stage = 'run')
    return 'advance'
  }
  tick(dt) {
    if (this.stage !== 'run') return
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.left = Math.max(0, this.left - dt)
    if (!this.left) {
      this.stage = 'down'
      this.reason = '货梯断电'
    }
  }
  hurt() {
    if (this.stage !== 'run' || this.cooldown > 0) return false
    this.cooldown = 1.34
    if (--this.hearts === 0) {
      this.stage = 'down'
      this.reason = '被感染者包围'
    }
    return true
  }
  retry() {
    if (this.stage !== 'down') return
    this.left = this.duration
    this.hearts = this.capacity
    this.cooldown = 0
    this.stage = 'run'
  }
  leave(help) {
    if (this.stage !== 'choice' || (help && (!this.canHelp || !this.stock.donate()))) return false
    this.aided = help
    this.stage = 'done'
    return true
  }
}
