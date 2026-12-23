import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { hitBroadcast, updateBroadcast } from '../Broadcast.js'
import { resetBody } from '../Melee.js'

function boss() {
  const e = {
    index: 8,
    actor: new Group(),
    stop(seconds) {
      this.stun = seconds
    },
    rig: { fx: { shell: { opacity: 0.76 }, frost: { value: 1 }, blink: { value: 1 } } },
  }
  resetBody(e)
  return e
}
test('BX-17 pulses on a seven second clock, ice absorbs damage until near a heater', () => {
  const e = boss()
  const p = new Vector3(0, 0, -1)
  assert.equal(hitBroadcast(e, p, true, 50), 0)
  assert.equal(updateBroadcast(e, 6.98, [], false), undefined)
  assert.equal(updateBroadcast(e, 0.04, [], false), 'pulse')
  assert.ok(Math.abs(e.pulseIn - 6.98) < 1e-5)
  assert.equal(updateBroadcast(e, 0.01, [{ x: 3, z: 0 }], false), undefined)
  assert.equal(updateBroadcast(e, 0.01, [{ x: 1, z: 0 }], false), 'melt')
  assert.equal(e.stun, 4.5)
  assert.equal(e.rig.fx.shell.opacity, 0)
  assert.equal(updateBroadcast(e, 0.01, [{ x: 1, z: 0 }], false), undefined)
  assert.equal(hitBroadcast(e, p, false, 50), 50)
  assert.equal(hitBroadcast(e, p.clone().negate(), true, 50), 50)
  assert.equal(e.broadcasting, true)
  assert.equal(hitBroadcast(e, p, true, 50), 150)
  assert.equal(e.broadcasting, false)
  assert.equal(updateBroadcast(e, 9, [], false), undefined)
  assert.equal(hitBroadcast(e, p, true, 50), 50)
})
test('Donation lengthens the opening. Rear damage rotates with the rig and resets on retry', () => {
  const e = boss()
  e.actor.rotation.y = Math.PI * 0.5
  updateBroadcast(e, 0, [{ x: 1, z: 0 }], true)
  assert.equal(e.stun, 6.5)
  assert.equal(hitBroadcast(e, new Vector3(-1, 0, 0), true, 40), 120)
  assert.equal(e.rig.fx.blink.value, 0)
  resetBody(e)
  assert.ok(e.broadcasting && e.armoured && e.rig.fx.shell.opacity > 0)
  assert.equal(e.rig.fx.frost.value, 1)
  assert.equal(e.pulseIn, 7)
})
