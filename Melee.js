import { hitBroadcast, resetBroadcast } from './Broadcast.js'
import * as T from 'three'
import { clear, range } from './Pursuit.js'
import { move, sameFloor } from './World.js'
import { WeaponView } from './WeaponView.js'

export function resetBody(e) {
  e.hp = e.maxHp = [80, 68, 76, 73, 154, 78, 102, 56, 198][e.index]
  if (e.index === 8) resetBroadcast(e)
  if (e.rig?.fx) {
    const fx = e.rig.fx
    fx.frost.value = 1
    if (fx.shell) fx.shell.opacity = 0.76
  }
  e.fall = 0
  e.actor.visible = true
  e.actor.rotation.x = e.actor.rotation.z = 0
  e.actor.position.y = 0
  e.nextGroan = 0
}
export function collapse(e, dt) {
  if (e.hp > 0) return false
  if (e.laser) e.laser.visible = e.light.visible = false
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
  e.actor.position.y = (e.floor ?? 0) - T.MathUtils.smoothstep(u, 0.68, 1) * (crawl ? 0.81 : 0.53)
  return true
}
export function targets(area, p, forward, b, heavy) {
  const reach = b.reach + (heavy ? 0.16 : 0)
  return area.enemies
    .flatMap((e) => {
      const q = e.actor.position,
        d = range(q, p)
      if (!e.hp || e.shield || d > reach || !sameFloor(area, p, q) || !clear(area.blocks, p, q)) return []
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
    const env = area.task?.strike(p, dir, spec.reach) || area.field?.strike(p, dir, spec.reach, heavy)
    if (!hits.length && !env) return
    this.mark = 0.21
    this.shake(heavy ? 0.058 : 0.025)
    area.sound.play(env ? 'bolt' : 'hit', 0.57, heavy ? 0.68 : 0.87)
    area.sound.play('woodhit', 0.28, heavy ? 0.55 : 0.79, 0, 0.045)
    let dead = 0,
      gain = 0
    for (const { e, d } of hits) {
      const q = e.actor.position
      let damage = Math.round(spec.damage * (heavy ? 1.88 : 1))
      if (e.iced) {
        area.particles.shatter(q, 1.3, dir)
        if (!heavy) continue
        area.field.melt(e)
        damage = Math.round(damage * 0.45)
      }
      const boss = e.index === 8
      if (boss) damage = hitBroadcast(e, p, heavy, damage)
      if ([0, 3, 8].includes(e.index)) area.particles.shatter(q, e.role.height * 0.68, dir)
      if (!damage) continue
      e.hp = Math.max(0, e.hp - damage)
      const fx = e.rig?.fx
      if (fx) {
        const fraction = e.hp / e.maxHp
        fx.frost.value = Math.min(fx.frost.value, 0.12 + 0.88 * fraction)
        if (fx.shell) fx.shell.opacity = Math.min(fx.shell.opacity, 0.76 * fraction)
      }
      e.stop(Math.max(boss ? e.stun : 0, (heavy ? 1.08 : 0.52) * ([4, 8].includes(e.index) ? 0.52 : 1)))
      if (e.faction !== 'raider') area.sound.voice(e.hp ? 'hurt' : 'fall', e.index, d, area.pan(q))
      if (!e.hp) {
        dead++
        if (!area.ride) gain += kit.collect(area.run.leg ?? 5, e.slot)
      }
      const push = q.clone().sub(p)
      push.y = 0
      push
        .normalize()
        .multiplyScalar(
          (heavy ? 0.124 : 0.031) * (spec.head === 1 ? 1.35 : 1) * ([4, 8].includes(e.index) ? 0.57 : 1),
        )
      for (let k = 0; k < 6; k++) move(area, q, push)
    }
    document.getElementById('hitMark').classList.toggle('kill', !!dead)
    area.run.world?.noise(area.run.leg ?? 0, heavy ? 12 : 6)
    if (gain) this.save()
    if (dead) this.notify('击倒 × ' + dead + (gain ? '　零件 +' + gain : ''))
    else if (hits.length) {
      const { e } = hits[0]
      if (e.iced) return this.notify('厚冰弹开轻击 · 重击破冰或引入高温')
      if (e.armoured) return this.notify('冰甲挡住了攻击　/　把它引到橙色火桶边')
      this.notify(
        e.role.name +
          '　' +
          Math.ceil(e.hp) +
          ' / ' +
          e.maxHp +
          (hits.length > 1 ? '　横扫 × ' + hits.length : ''),
      )
    }
  }
}
