import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Group } from 'three'
import { Arsenal, blueprint } from '../Arsenal.js'
import { growl } from '../Growls.js'
import { targets, resetBody, collapse } from '../Melee.js'
import { NorthLine } from '../NorthLine.js'
import { Supplies } from '../Rescue.js'
import { Assignment, carry, signal } from '../Assignments.js'
import { SceneNorth } from '../SceneNorth.js'
import { FieldOperation } from '../FieldOperation.js'

test('Nine builds, no duplicate charges or retry farming, kit survives old and new saves', () => {
  const run = new NorthLine(new Supplies())
  const kit = run.kit
  for (let id = 0; id < 9; id++) {
    const k = new Arsenal()
    assert.equal(k.equip(id), true)
    const n = k.parts
    assert.equal(k.equip(id), true)
    assert.equal(k.parts, n)
    assert.equal(k.spec.id, id)
  }
  assert.equal(kit.equip(8), true)
  assert.equal(kit.equip(1), false)
  assert.equal(kit.selected, 8)
  assert.equal(kit.collect(4, 4), 2)
  assert.equal(kit.collect(4, 4), 0)
  assert.equal(kit.collect(5, 4), 2)
  assert.equal(kit.equip(1), true)
  assert.deepEqual(NorthLine.restore(run.save()), run)
  const raw = JSON.parse(run.save())
  raw.kit.selected = 9
  // A malformed kit degrades to the starter baton instead of voiding the run.
  const degraded = NorthLine.restore(JSON.stringify(raw))
  assert.ok(degraded)
  assert.equal(degraded.leg, run.leg)
  assert.equal(degraded.stock.total, run.stock.total)
  assert.deepEqual(degraded.kit, Object.assign(new Arsenal(), { parts: 0 }))
  assert.equal(degraded.kit.selected, 0)
  assert.equal(degraded.kit.owned, 1)
  delete raw.kit
  assert.deepEqual(NorthLine.restore(JSON.stringify(raw)).kit, new Arsenal())
})
test('Melee checks cover, range, arc, closed gate, stagger and knockdown', () => {
  const p = new Vector3(),
    dir = new Vector3(0, 0, -1)
  const enemy = (x, z) => {
    const actor = new Group()
    actor.position.set(x, 0, z)
    const e = { actor, index: 0, slot: 1 }
    resetBody(e)
    return e
  }
  const e = enemy(0, -1),
    a = { blocks: [], enemies: [e, enemy(0, 1), enemy(-1, -1), enemy(1, -1), enemy(0, -4)] }
  assert.equal(targets(a, p, dir, blueprint(2), false).length, 3)
  assert.equal(targets(a, p, dir, blueprint(0), false)[0].e, e)
  a.blocks = [[-2, 2, -0.45, -0.32]]
  assert.equal(targets(a, p, dir, blueprint(2), true).length, 0)
  a.blocks = []
  e.shield = true
  assert.equal(targets(a, p, dir, blueprint(2), true).length, 2)
  e.shield = false
  e.hp = 0
  assert.equal(targets(a, p, dir, blueprint(2), true).length, 2)
  for (let i = 0; i < 20; i++) assert.equal(collapse(e, 0.06), true)
  assert.equal(e.actor.visible, false)
  resetBody(e)
  assert.equal(e.actor.visible, true)
  assert.equal(e.actor.rotation.z, 0)
})
test('Fragile package, can placement, valve swing, signal range and F input', () => {
  assert.ok(carry(80, 1, 'run', false) < 55)
  assert.ok(carry(20, 1, 'still', false) >= 55)
  assert.equal(carry(11, 0.1, 'walk', true), 0)
  const p = new Vector3(),
    dir = new Vector3(0, 0, -1)
  assert.ok(signal(p, dir, new Vector3(0, 0, -9)))
  assert.ok(!signal(p, dir, new Vector3(0, 0, -2)))
  assert.ok(!signal(p, dir, new Vector3(5, 0, -8)))
  const op = new FieldOperation(1)
  op.dial = op.target
  assert.equal(op.input('KeyE'), undefined)
  assert.equal(op.input('KeyF'), 'pass')
  const task = Object.assign(Object.create(Assignment.prototype), {
    area: { blocks: [], run: { step: 1 }, sound: { hiss() {} } },
    leg: 1,
    bait: new Vector3(0, 0, -9),
  })
  assert.ok(task.guideCan(p, dir))
  task.area.blocks = [[-1, 1, -4, -3]]
  assert.ok(!task.guideCan(p, dir))
  task.leg = 2
  task.valves = [new Vector3(0, 0, -1.55)]
  assert.ok(!task.strike(p, dir, 1.3))
  assert.ok(task.strike(p, dir, 1.9))
  assert.ok(!task.strike(p, dir, 1.9))
})
test('Station cannot finish on time alone and spawns the second wave only after the first', () => {
  const prev = globalThis.document
  globalThis.document = { getElementById: () => ({}) }
  try {
    const area = Object.assign(Object.create(SceneNorth.prototype), {
      enemies: Array.from({ length: 5 }, (_, slot) => ({
        slot,
        actor: new Group(),
        reset() {
          this.hp = 1
          this.actor.visible = true
        },
        listen() {},
      })),
      sound: { releaseGate() {}, dawn() {} },
      goal: { center: new Vector3() },
      run: { current: { verb: '上车' } },
    })
    const p = new Vector3()
    area.protect()
    area.defend(50, p)
    assert.equal(area.wave, 1)
    assert.equal(area.enemies.filter((e) => e.hp).length, 2)
    area.enemies.forEach((e) => (e.hp = 0))
    area.defend(2, p)
    assert.equal(area.wave, 2)
    assert.equal(area.enemies.filter((e) => e.hp).length, 3)
    area.enemies.forEach((e) => (e.hp = 0))
    area.defend(2, new Vector3(10, 0, 0))
    assert.ok(!area.onTrain)
    area.defend(2, p)
    assert.ok(area.onTrain)
  } finally {
    globalThis.document = prev
  }
})
test('Six non-silent creature calls have bounded peaks, fades and multiple takes', () => {
  for (const id of ['roam', 'hunt', 'slash', 'hurt', 'fall', 'call']) {
    const a = growl(id, 0),
      b = growl(id, 778)
    assert.ok(a.every((x) => Math.abs(x) <= 1))
    assert.ok(a.some((x) => Math.abs(x) > 0.82))
    assert.ok(Math.abs(a[0]) < 0.01 && Math.abs(a.at(-1)) < 0.01)
    assert.ok(a.some((v, i) => Math.abs(v - b[i]) > 0.34))
  }
})
