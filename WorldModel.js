// One second of active play = one network update. The five rescue parties are
// field crews outside the main story's passenger list. Gameplay and forecasts
// share the same step, including the time left on every intervention.
export const stations = [
  { name: '医务点', crew: '担架组', people: 2, temp: -14, heat: 54, crowd: 32 },
  { name: '南街', crew: '巡查组', people: 3, temp: -32, heat: 25, crowd: 65 },
  { name: '供热站', crew: '维修组', people: 2, temp: 3, heat: 76, crowd: 27 },
  { name: '广播塔', crew: '值机员', people: 1, temp: -39, heat: 19, crowd: 38 },
  { name: '北岸总站', crew: '道岔班', people: 3, temp: -21, heat: 36, crowd: 53 },
]
export const population = stations.reduce((n, s) => n + s.people, 0)
export const orders = ['维持现状', '引导撤离', '临时供暖', '引开尸群']
export const receiver = (i) => (i === stations.length - 1 ? i - 1 : i + 1)
const valid = (x, max = 100) => Number.isFinite(x) && x >= 0 && x <= max
const clamp = (n) => Math.max(0, Math.min(100, n))
const index = (i) => Number.isInteger(i) && i >= 0 && i < stations.length

// A front travels along the line. Smaller waves produce lulls inside a storm.
function snow(t, i) {
  const x = ((t - i * 14) * Math.PI) / 66
  return clamp(48 + 37 * Math.cos(x - 0.6) + 10 * Math.sin(2.7 * x + 1.3) + 5 * Math.cos(0.13 * t - i))
}
export function conditions(zone, i) {
  const storm = zone.snow,
    heat = zone.heat
  const temp = stations[i].temp + Math.round((heat - stations[i].heat) * 0.16 - (storm - 40) * 0.085)
  const exposure = clamp(storm * 0.67 + 29 - heat * 0.76)
  const blocked = zone.crowd >= 70 ? '尸群封路' : exposure > 65 ? '风雪避险' : ''
  const status =
    zone.progress >= 100
      ? '已进避难所'
      : blocked || (zone.guided ? '正向避难所撤离' : zone.progress >= 50 ? '路口等待指引' : '正在探路')
  return {
    temp,
    exposure,
    blocked,
    status,
    // The regional crowd is a pressure index, not the number of 3D actors.
    pursuit: 0.84 + zone.crowd * 0.0036,
    senses: 0.9 + zone.crowd * 0.004 - storm * 0.0024,
    chill: Math.max(0, -temp) * 0.048 * (1 + exposure / 140) * (zone.stove ? 0.38 : 1),
    weather: storm >= 72 ? '暴雪' : storm >= 44 ? '大雪' : storm >= 22 ? '小雪' : '雪歇',
  }
}

export class WorldModel {
  constructor() {
    this.seconds = 0
    this.fraction = 0
    this.zones = stations.map(({ heat, crowd }, i) => ({
      heat,
      crowd,
      snow: snow(0, i),
      sound: 0,
      progress: 0,
      guided: false,
      stove: 0,
      decoy: 0,
    }))
  }
  get safe() {
    return this.zones.reduce((n, z, i) => n + (z.progress >= 100 ? stations[i].people : 0), 0)
  }
  get parties() {
    return this.zones.filter((z) => z.progress >= 100).length
  }
  read(i) {
    return conditions(this.zones[i], i)
  }
  noise(i, strength) {
    const z = this.zones[i]
    z.sound = clamp(z.sound + strength)
  }
  // One-off physical consequences are applied on the actual story transition.
  event(i, kind) {
    const z = this.zones[i]
    switch (kind) {
      case 'rescue':
        if (z.progress < 100) {
          z.guided = true
          z.progress = Math.min(99, z.progress + 15)
        }
        break
      case 'aid':
        z.heat = clamp(z.heat + 25)
        z.stove = Math.max(z.stove, 45)
        break
      case 'warning':
        z.guided = true
        break
      case 'power':
        for (const q of this.zones) {
          q.heat = clamp(q.heat + 18)
          q.stove = Math.max(q.stove, 40)
        }
        break
      case 'broadcast':
        this.noise(i, 65)
        break
      case 'silence':
        z.sound = 0
        break
    }
  }
  conflict(i, order) {
    if (!index(i) || ![1, 2, 3].includes(order)) return '请选择站点和指令'
    const z = this.zones[i]
    if (order === 1) return z.progress >= 100 ? '已抵达避难所' : z.guided ? '已发送路线' : ''
    if (order === 2) return z.stove ? '正在供暖' : ''
    if (z.decoy) return '诱导中'
    // Each transmitter and receiver can serve a single route at a time.
    const dst = receiver(i)
    return this.zones.some((q, j) => q.decoy && (receiver(j) === i || j === dst || receiver(j) === dst))
      ? '相邻诱导线路占用'
      : ''
  }
  unavailable(i, order, stock, kit) {
    const conflict = this.conflict(i, order)
    if (conflict) return conflict
    if (order === 2 && stock.total < 1) return '物资不足'
    if (order === 3 && kit.parts < 1) return '零件不足'
    return ''
  }
  #apply(i, order) {
    const z = this.zones[i]
    if (order === 1) {
      z.guided = true
      this.noise(i, 12)
    }
    if (order === 2) z.stove = 60
    if (order === 3) this.zones[i].decoy = 30
  }
  dispatch(i, order, stock, kit) {
    const err = this.unavailable(i, order, stock, kit)
    if (err) return err
    if (order === 2 && !stock.spend(1)) return '物资不足'
    if (order === 3) kit.parts--
    this.#apply(i, order)
    return ''
  }
  // Simultaneous edge flux prevents order-dependent cascades. Each edge
  // may use at most half of either endpoint's remaining capacity.
  step() {
    this.seconds++
    const old = this.zones
    const out = old.map((z, i) => {
      const storm = snow(this.seconds, i)
      const base = stations[i].heat + 6 - storm * 0.22 + (z.progress >= 100 ? 10 : 0)
      const target = z.stove ? 98 : base
      const adjacent = (old[i - 1]?.heat ?? z.heat) + (old[i + 1]?.heat ?? z.heat) - 2 * z.heat
      return {
        ...z,
        snow: storm,
        heat: clamp(z.heat + (target - z.heat) * (z.stove ? 0.09 : 0.022) + adjacent * 0.005),
        stove: Math.max(0, z.stove - 1),
        sound: z.sound * 0.92,
        decoy: Math.max(0, z.decoy - 1),
      }
    })
    const pull = old.map((z, i) => stations[i].crowd + z.sound * 0.95 - out[i].snow * 0.14 - z.crowd)
    for (let i = 0; i < old.length - 1; i++) {
      const a = old[i],
        b = old[i + 1]
      const drive =
        (pull[i + 1] - pull[i]) * 0.018 +
        (a.decoy && receiver(i) === i + 1 ? 2.65 : 0) -
        (b.decoy && receiver(i + 1) === i ? 2.65 : 0)
      const flow = Math.max(
        -b.crowd / 2,
        (a.crowd - 100) / 2,
        Math.min(a.crowd / 2, (100 - b.crowd) / 2, drive),
      )
      out[i].crowd -= flow
      out[i + 1].crowd += flow
    }
    for (const [i, z] of out.entries()) {
      z.crowd = clamp(z.crowd)
      if (z.progress >= 100) continue
      const { blocked, exposure } = conditions(z, i)
      if (blocked) continue
      const speed = Math.max(0.35, 2.82 + 0.009 * z.heat - 0.024 * z.crowd - 0.019 * exposure)
      // Unassisted scouts can reach the junction but need the route code to cross.
      z.progress = Math.min(z.guided ? 100 : 50, z.progress + speed * (z.guided ? 1 : 0.21))
    }
    this.zones = out
  }
  advance(dt, site, running = false) {
    if (!Number.isFinite(dt) || dt <= 0) return
    this.fraction += dt
    while (this.fraction >= 1 - 1e-9) {
      this.fraction = Math.max(0, this.fraction - 1)
      if (running) this.noise(site, 5)
      this.step()
    }
  }
  // No future player movement or additional events are assumed. No real
  // inventory, clocks or scene objects are touched by a hypothetical command.
  predict(i, order, seconds = 30) {
    const future = WorldModel.restore(this)
    if (order && !future.conflict(i, order)) future.#apply(i, order)
    future.advance(seconds)
    return future
  }
  static restore(data) {
    const world = new WorldModel()
    if (
      !data ||
      !Number.isSafeInteger(data.seconds) ||
      !valid(data.seconds, 1e9) ||
      !valid(data.fraction, 1) ||
      data.fraction >= 1 ||
      !Array.isArray(data.zones) ||
      data.zones.length !== stations.length
    )
      return world
    for (const [i, z] of data.zones.entries()) {
      if (
        !z ||
        ![z.heat, z.crowd, z.progress, z.sound].every((n) => valid(n)) ||
        typeof z.guided !== 'boolean' ||
        (!z.guided && z.progress > 50) ||
        !Number.isInteger(z.stove) ||
        !valid(z.stove, 60) ||
        !Number.isInteger(z.decoy) ||
        !valid(z.decoy, 30)
      )
        return new WorldModel()
      const { heat, crowd, progress, sound, guided, stove, decoy } = z
      world.zones[i] = { heat, crowd, snow: snow(data.seconds, i), sound, progress, guided, stove, decoy }
    }
    world.seconds = data.seconds
    world.fraction = data.fraction
    return world
  }
}
