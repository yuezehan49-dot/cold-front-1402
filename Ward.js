import { neighbour } from './People.js'
import { light } from './World.js'
const callers = [
  [
    0,
    0xb58529,
    '“我是老周徒弟陈砚。胳膊蹭破了，我就不进屋了，小满的糖纸给我留一张？”',
    '灯帽工陈砚怕传染孩子，只在门外隔门递东西。',
    3,
  ],
  [
    6,
    0xa12718,
    '“巡检！贺队让我们挨户收粮，点名册和钥匙一起交出来。”',
    '点名册里只有受困住户，贺川一伙专门清户抢粮。',
    2,
  ],
  [
    1,
    0x2e705e,
    '“我是 1206 的宋大姐，刚退烧，门禁卡和点名册都对得上，楼道太冷了……”',
    '信息与点名册一致且已退烧，可以收入留观病房。',
    1,
  ],
]
export class Ward {
  constructor(a) {
    this.a = a
    this.people = callers.map(([index, tint], i) =>
      neighbour(a, i === 0 ? '陈砚' : '访客', index, 8.91, -8, tint, 1, i === 0),
    )
    this.lamp = light(a.scene, 0xffc691, 0, 3, 8.47, 1.86, -8)
  }
  reset() {
    this.index = -1
    this.correct = this.a.run.step === 5 ? this.a.run.checks : 0
    this.checked = false
    this.prep = 0
    this.fight = false
    this.done = false
    this.started = false
    for (const person of this.people) person.actor.visible = false
    this.lamp.intensity = 0
    document.getElementById('peephole').hidden = true
    for (const e of this.a.enemies) {
      e.hp = 0
      e.waiting = true
      e.actor.visible = false
    }
  }
  get inspecting() {
    return this.index >= 0
  }
  next() {
    const el = document.getElementById('peephole')
    this.index++
    for (const [i, person] of this.people.entries()) person.actor.visible = i === this.index
    if (this.index === callers.length) {
      el.hidden = true
      this.lamp.intensity = 0
      this.index = -1
      this.checked = true
      this.a.run.checks = this.correct
      return true
    }
    this.a.sound.knock(1)
    this.lamp.intensity = 2.3
    el.hidden = false
    const row = callers[this.index]
    el.querySelector('small').textContent = '1204　/　门外第 ' + (this.index + 1) + ' 批　　' + row[3]
    el.querySelector('strong').textContent = row[2]
    return false
  }
  answer(n) {
    if (n === callers[this.index][4]) this.correct++
    this.a.sound.relay(n === callers[this.index][4])
    return this.next()
  }
  view(dt, cam) {
    const actor = this.people[this.index]
    cam.position.set(8.18, 1.54, -8)
    cam.lookAt(8.91, 1.48, -8)
    cam.fov = 81
    cam.updateProjectionMatrix()
    actor.actor.rotation.y = -Math.PI / 2
    this.a.time += dt
    actor.tick(dt, cam.position)
  }
  start() {
    this.started = true
    this.prep = 35
    this.a.tell('35 秒布防 · F 钉窗或拉绊线，可请老周帮忙。到消防连廊 F 提前迎击')
  }
  attack() {
    this.prep = 0
    this.fight = true
    const a = this.a
    const boards = a.field.objects.filter((f) => f.type === 'board' && f.active)
    for (const [i, e] of a.enemies.entries()) {
      e.reset()
      e.hp = e.maxHp = 24
      const x = e.actor.position.x
      const blocked = boards.some((f) => x * f.center.x > 0)
      e.stop(this.correct * 0.72 + (blocked ? 9 : 0) + 0.42 * i)
    }
    a.sound.siren()
    this.clock = 26
    a.grace = 0
  }
  tick(dt, p) {
    const a = this.a
    if (a.run.step !== 5 || this.done) return
    if (!this.started) this.start()
    if (this.prep > 0) {
      this.prep = Math.max(0, this.prep - dt)
      const count = a.field.objects.filter((f) => f.active && ['wire', 'board'].includes(f.type)).length
      a.task.show(
        '布防 ' + count + '/3 · ' + Math.ceil(this.prep) + ' 秒　到连廊按 F 提前迎击',
        this.prep / 35,
      )
      if (!this.prep) this.attack()
    } else if (this.fight) {
      this.clock = Math.max(0, this.clock - dt)
      const n = a.enemies.filter((e) => e.hp).length
      a.task.show(
        '掩护病房 · 挡住 ' + n + ' 名追兵或再坚持 ' + Math.ceil(this.clock) + ' 秒',
        this.clock / 26,
        true,
      )
      if (!n || !this.clock) {
        this.fight = false
        this.done = true
        a.sound.releaseGate()
        for (const e of a.enemies) if (e.hp) e.stop(8)
        a.goal.verb = '通过消防连廊'
        a.tell('病人已经撤走，去消防连廊！')
      }
    }
  }
}
