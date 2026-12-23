import { move } from './World.js'

export function gust(t) {
  const age = t % 8
  return {
    side: Math.floor(t / 8) % 2 === 0 ? 1 : -1,
    warning: age >= 4 && age < 6,
    active: age >= 6 && age < 7.35,
    seconds: Math.ceil(6 - age),
  }
}

// The metal fans block lateral movement. Players can brace against a crosswind.
// Heavy enemies keep their footing until an attack, flash or freezing burst stuns them.
export function roofFight(a, dt, player, brace) {
  const wind = gust(a.time)
  const { side, active, warning } = wind
  const alive = a.enemies.filter((e) => e.hp)
  const cycle = Math.floor(a.time / 8)
  for (const [i, s] of a.socks.entries()) {
    s.rotation.y = side === 1 ? 0 : Math.PI
    s.rotation.z = (active ? 0 : warning ? -0.22 : -0.87) + 0.13 * Math.sin(a.time * 16 + i)
  }
  for (const e of a.enemies) {
    if (e.overboard) {
      e.fall += dt
      e.actor.position.y = e.floor - 5 * e.fall ** 2
      e.actor.position.x += e.overboard * dt * 3.4
      e.actor.rotation.z -= e.overboard * dt * 3.75
      if (e.fall > 1.26) {
        e.actor.visible = false
        e.overboard = 0
      }
    }
  }
  if (!alive.length) {
    if (!a.cleared) {
      a.cleared = true
      a.sound.releaseGate()
      a.tell('车顶已肃清 · 从前方蓝色天窗下到司机室')
    }
    return
  }
  if (warning && a.whistle !== cycle) {
    a.whistle = cycle
    a.sound.warning()
  }
  if (!active) return
  if (a.blow !== cycle) {
    a.blow = cycle
    a.sound.hiss(2300, 240, 1.3, 0.2, 0, true)
  }
  if (!brace) {
    move(a, player, { x: side * dt * 2.07, z: 0 })
    if (player.x * side >= 1.72 && a.bruise !== cycle) {
      a.bruise = cycle
      if (!a.hurt) {
        a.hearts = Math.max(0, a.hearts - 1)
        a.hurt = 1.64
        a.sound.wound()
        a.tell('撞到边梁 · 下次阵风按住 C 稳住')
      }
    }
  }
  for (const e of alive) {
    const q = e.actor.position
    if (e.index === 4 && !e.stun) continue
    move(a, q, { x: side * dt * (e.stun ? 4.4 : 1.1), z: 0 })
    if (e.stun && q.x * side >= 1.72) {
      e.overboard = side
      e.hp = 0
      e.waiting = true
      e.fall = 0
      a.sound.play('woodhit', 0.27, 0.66)
      a.tell('横风卷走了' + e.role.name)
    }
  }
}

export function roofPrompt(task) {
  const a = task.area,
    w = gust(a.time)
  const count = a.enemies.filter((e) => e.hp).length
  if (!count) return task.show('车顶已安全 · 从蓝色天窗进入司机室')
  const dir = w.side === 1 ? '向右 →' : '← 向左'
  if (w.warning || w.active)
    return task.show(
      '横风' + dir + '　' + (w.active ? '按住 C 稳住身体' : w.seconds + ' 秒后抵达 · 按住 C，Q 击晕追兵'),
      w.active ? 1 : ((a.time % 8) - 4) / 2,
      true,
    )
  task.show(
    '车顶追兵 ' + count + '　/　横风还有 ' + w.seconds + ' 秒 · 让风吹走眩晕的敌人',
    count / a.enemies.length,
  )
}
