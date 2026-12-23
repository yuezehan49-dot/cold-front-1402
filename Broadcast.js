// The BX-17 is a back-mounted target. Its phase is local to this fight,
// so a checkpoint or a retry can never leave the armour half-initialised.
export const period = 7
export function resetBroadcast(enemy) {
  enemy.armoured = true
  enemy.broadcasting = true
  enemy.pulseIn = period
  if (enemy.rig) enemy.rig.fx.blink.value = 1
}

export function updateBroadcast(enemy, dt, heaters, assisted) {
  const pos = enemy.actor.position
  if (!enemy.hp || !enemy.broadcasting) return
  const fx = enemy.rig?.fx
  if (enemy.armoured && heaters.some((h) => Math.hypot(h.x - pos.x, h.z - pos.z) < 2.5)) {
    enemy.armoured = false
    enemy.stop(assisted ? 6.5 : 4.5)
    if (fx) {
      fx.shell.opacity = 0
      fx.frost.value = 0.18
    }
    return 'melt'
  }
  enemy.pulseIn -= dt
  if (enemy.pulseIn <= 0) {
    enemy.pulseIn += period
    if (fx) fx.blink.value = 10
    return 'pulse'
  }
  if (fx) fx.blink.value = 1.45 + 6.3 * Math.max(0, 1 - enemy.pulseIn)
}

// Every weapon can finish the fight. A heavy blow to the exposed rear
// disables the transmitter and stops subsequent pulses.
export function hitBroadcast(enemy, player, heavy, damage) {
  if (enemy.armoured) return 0
  const { position, rotation } = enemy.actor
  const dx = player.x - position.x,
    dz = player.z - position.z
  const behind = dx * Math.sin(rotation.y) + dz * Math.cos(rotation.y) < -0.29 * Math.hypot(dx, dz)
  if (heavy && behind && enemy.broadcasting) {
    enemy.broadcasting = false
    if (enemy.rig) enemy.rig.fx.blink.value = 0
    return damage * 3
  }
  return damage
}
