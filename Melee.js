import * as T from 'three'
import { clear, range } from './Pursuit.js'
import { move } from './World.js'
import { WeaponView } from './WeaponView.js'

export function resetBody(e) {
  e.hp = e.maxHp = [80, 68, 76, 73, 154, 78, 102, 56][e.index]
  e.fall = 0
  e.actor.visible = true
  e.actor.rotation.x = e.actor.rotation.z = 0
  e.actor.position.y = 0
  e.nextGroan = 0
}
export function collapse(e, dt) {
  if (e.hp > 0) return false
  const u = Math.min(1, (e.fall += dt))
  if (u >= 1) {
    e.actor.visible = false
    return true
  }
  const crawl = e.index === 7
  e.rig?.motion.update(e.fall, dt, { stunned: 1, recoil: u * 0.56 })
  // Fold the knees and let the weight carry the torso over, rather than
  // rotating the entire mesh around the ankles.
  if (!crawl && e.rig) {
    const j = e.rig.motion.parts
    const bend = T.MathUtils.smoothstep(u, 0.05, 0.61)
    for (const leg of e.rig.motion.feet) {
      leg.upper.rotateX(-0.92 * bend)
      leg.knee.rotateX(1.48 * bend)
    }
    j.Hips.position.y -= 0.46 * bend
    j.Spine1.rotateX(0.76 * bend)
    j.Neck.rotateX(0.47 * bend)
  }
  e.actor.rotation.z = (e.slot % 2 ? -1 : 1) * T.MathUtils.smoothstep(u, 0.21, 0.92) * (crawl ? 0.32 : 1.24)
  e.actor.position.y = -T.MathUtils.smoothstep(u, 0.68, 1) * (crawl ? 0.81 : 0.53)
  return true
}
export function targets(area, p, forward, b, heavy) {
  const reach = b.reach + (heavy ? 0.16 : 0)
  return area.enemies
    .flatMap((e) => {
      const q = e.actor.position,
        d = range(q, p)
      if (!e.hp || e.shield || d > reach || !clear(area.blocks, p, q)) return []
      const dot = (forward.x * (q.x - p.x) + forward.z * (q.z - p.z)) / Math.max(0.001, d)
      return dot >= b.dot - (heavy ? 0.14 : 0) || d < 0.35 ? [{ e, d, rank: d + 1.4 * (1 - dot) }] : []
    })
    .sort((a, b) => a.rank - b.rank)
    .slice(0, b.limit)
}
export class Melee {
  view = new WeaponView()
  forward = new T.Vector3()
  constructor(notify, shake, save) {
    this.notify = notify
    this.shake = shake
    this.save = save
  }
  reset() {
    this.attack = null
    this.mark = 0
    this.view.root.removeFromParent()
    for (const id of ['weapon', 'hitMark', 'assignment']) document.getElementById(id).hidden = true
  }
  begin(kit, heavy = false) {
    if (this.attack) return
    const spec = kit.spec
    this.attack = {
      age: 0,
      spec,
      heavy,
      duration: spec.duration * (heavy ? 1.56 : 1),
      contact: heavy ? 0.45 : 0.34,
    }
  }
  update(area, p, cam, kit, dt, t) {
    const a = this.attack
    if (a) {
      a.age += dt
      if (!a.whoosh && a.age >= a.duration * (a.contact - 0.16)) {
        a.whoosh = true
        area.sound.hiss(890, 120, 0.32, a.heavy ? 0.64 : 0.39, 0, true, 0.67, 1500)
      }
      if (!a.hit && a.age >= a.duration * a.contact) {
        a.hit = true
        this.connect(area, p, cam, kit, a)
      }
      if (a.age >= a.duration) this.attack = null
    }
    this.mark = Math.max(0, this.mark - dt)
    document.getElementById('hitMark').hidden = !this.mark
    const node = document.getElementById('weaponTitle')
    document.getElementById('weapon').hidden = false
    const label = kit.spec.name + '　 /　零件 ' + kit.parts + '　 K 制作'
    if (node.textContent !== label) node.textContent = label
    document.getElementById('swingMeter').style.transform =
      'scaleX(' + (this.attack ? a.age / a.duration : 1) + ')'
    this.view.show(area.scene, cam, a?.spec || kit.spec, t, this.attack)
  }
  connect(area, p, cam, kit, { spec, heavy }) {
    const dir = cam.getWorldDirection(this.forward)
    dir.y = 0
    dir.normalize()
    const hits = targets(area, p, dir, spec, heavy)
    const env = area.task?.strike(p, dir, spec.reach)
    if (!hits.length && !env) return
    this.mark = 0.21
    this.shake(heavy ? 0.058 : 0.025)
    area.sound.play(env ? 'bolt' : 'hit', 0.57, heavy ? 0.68 : 0.87)
    area.sound.play('woodhit', 0.28, heavy ? 0.55 : 0.79, 0, 0.045)
    let dead = 0,
      gain = 0
    for (const { e, d } of hits) {
      const q = e.actor.position
      const damage = Math.round(spec.damage * (heavy ? 1.88 : 1))
      e.hp = Math.max(0, e.hp - damage)
      e.stop((heavy ? 1.08 : 0.52) * (e.index === 4 ? 0.52 : 1))
      area.sound.voice(e.hp ? 'hurt' : 'fall', e.index, d, area.pan(q))
      if (!e.hp) {
        dead++
        gain += kit.collect(area.run.leg ?? 5, e.slot)
      }
      const push = q.clone().sub(p)
      push.y = 0
      push
        .normalize()
        .multiplyScalar((heavy ? 0.124 : 0.031) * (spec.head === 1 ? 1.35 : 1) * (e.index === 4 ? 0.57 : 1))
      for (let k = 0; k < 6; k++) move(area, q, push)
    }
    document.getElementById('hitMark').classList.toggle('kill', !!dead)
    if (gain) this.save()
    if (dead) this.notify('击倒 × ' + dead + (gain ? '　零件 +' + gain : ''))
    else if (hits.length) {
      const { e } = hits[0]
      this.notify(
        e.role.name + '　' + e.hp + ' / ' + e.maxHp + (hits.length > 1 ? '　横扫 × ' + hits.length : ''),
      )
    }
  }
}
