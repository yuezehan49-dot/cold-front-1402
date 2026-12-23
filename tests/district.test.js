import { Surveillance } from '../Surveillance.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { checkpoint, floorPlan } from '../District.js'
import { groundY, sameFloor, move } from '../World.js'
import { targets as meleeTargets, resetBody } from '../Melee.js'
import { blueprint } from '../Arsenal.js'
import { NorthLine } from '../NorthLine.js'
import { Supplies } from '../Rescue.js'
import { clear, range } from '../Pursuit.js'
import { pay, Tactics } from '../Tactics.js'
import { rival } from '../People.js'
import { Ward } from '../Ward.js'

function scenario(leg, ride = false, crossing = '') {
  const run = new NorthLine(new Supplies())
  Object.assign(run, { leg, ride, crossing, step: ride ? 5 : 0 })
  return { run, ride, ...floorPlan(run) }
}

// Flood the actual player movement grid. Check each transition for a gap in
// the walkway or an accidental shortcut between two elevations.
function walkable(a) {
  const [x, z] = a.spawn.map((n) => Math.round(n * 4) / 4)
  const list = [{ x, z }],
    visited = new Set([x + ',' + z])
  for (const v of list) {
    for (const [dx, dz] of [
      [0, 0.25],
      [0, -0.25],
      [0.25, 0],
      [-0.25, 0],
    ]) {
      const key = v.x + dx + ',' + (v.z + dz)
      if (visited.has(key)) continue
      visited.add(key)
      const pos = { ...v }
      move(a, pos, { x: dx, z: dz })
      if (pos.x !== v.x + dx || pos.z !== v.z + dz) continue
      assert.ok(Math.abs(groundY(a, v.x, v.z) - groundY(a, pos.x, pos.z)) < 0.16, key)
      list.push(pos)
    }
  }
  return list
}
for (const [i, name] of [
  'ward',
  'street',
  'boiler',
  'radio tower',
  'station',
  'express',
  'roof',
  'cab',
].entries()) {
  test(name + ' has walkable objectives, patrols, checkpoints and controls', () => {
    const a = scenario(Math.min(4, i), i >= 5, i > 5 ? name : '')
    const cells = walkable(a)
    const free = ([x, z]) =>
      assert.ok(
        cells.some((p) => range(p, { x, z }) < 0.21),
        name + ' unreachable at ' + x + ',' + z,
      )
    for (const path of a.paths) for (const v of path) free(v)
    for (let step = 0; step < 6; step++) free(checkpoint({ leg: a.run.leg, step }, a.spawn))
    for (const [kind, x, z] of a.fixtures) {
      const blocks = a.blocks.filter((b) => kind !== 'hatch' || b !== a.busDoor)
      assert.ok(
        cells.some((p) => range(p, { x, z }) < 1.94 && clear(blocks, p, { x, z })),
        kind,
      )
    }
    for (const q of a.locations) {
      const blocks = a.blocks.filter(([l, r, f, t]) => !(q.x > l && q.x < r && q.z > f && q.z < t))
      assert.ok(
        cells.some((p) => range(p, q) < 1.93 && clear(blocks, p, q)),
        q.name,
      )
    }
  })
}
test('A retry preserves the usable alarm window and does not restart a climb', () => {
  const a = scenario(1)
  const [x, z] = checkpoint({ leg: 1, step: 4 }, a.spawn)
  assert.ok(range({ x, z }, a.locations[4]) < 34)
  const tower = scenario(3)
  assert.equal(groundY(tower, ...checkpoint({ leg: 3, step: 5 }, tower.spawn)), 22.5)
  assert.equal(groundY(tower, 7.5, 14), 30)
  const heat = scenario(2)
  assert.deepEqual(
    [10, -6, -14].map((z) => groundY(heat, 0, z)),
    [0, 3, 5],
  )
})
test('Fire bottles prefer oil, debit value exactly and fail without partial charges', () => {
  const r = new NorthLine(new Supplies())
  r.stock.store('water', 3)
  const before = r.stock.value
  r.stock.store('oil', 1)
  assert.ok(pay(r, 0))
  assert.equal(r.stock.value, before)
  assert.equal(r.stock.total, 3)
  assert.ok(pay(r, 0))
  assert.equal(r.stock.total, 1)
  const saved = r.save(1)
  assert.ok(!pay(r, 0))
  assert.equal(r.save(1), saved)
  assert.ok(pay(r, 1))
  assert.ok(!pay(r, 3))
  assert.equal(r.kit.parts, 1)
  assert.deepEqual(NorthLine.restore(r.save()).stock, r.stock)
})
test('Guards and infected acquire visible enemies but cannot see through cover', () => {
  const actor = (faction, x) => ({ faction, hp: 20, actor: { position: new Vector3(x, 0, 0) } })
  const guard = actor('raider', 0),
    ally = actor('raider', 1),
    zed = actor('infected', 4)
  const a = { blocks: [], enemies: [guard, ally, zed] }
  const player = new Vector3(0, 1.58, 8)
  assert.equal(rival(a, guard, player), zed)
  assert.equal(rival(a, zed, player), ally)
  a.blocks = [[2, 3, -1, 1]]
  assert.equal(rival(a, guard, player), null)
  assert.equal(rival(a, zed, player), null)
  a.blocks = []
  zed.hidden = true
  assert.equal(rival(a, guard, player), null)
})
test('A carriage gate stops movement and shields enemies from dry ice, opens on timeout and on retry', () => {
  const a = Object.assign(scenario(4, true), {
    scene: new Scene(),
    sound: { releaseGate() {}, hiss() {} },
    particles: { shatter() {} },
    enemies: [],
  })
  const field = new Tactics(a)
  field.reset()
  const p = new Vector3(0, 1.58, 3.16),
    gate = field.near(p)
  assert.equal(gate.type, 'gate')
  const initial = a.blocks.length
  assert.match(field.use(gate, new Vector3(0, 1.58, 4)), /阻挡/)
  assert.equal(a.blocks.length, initial)
  field.use(gate, p)
  assert.ok(!clear(a.blocks, p, { x: 0, z: 6 }))
  for (let i = 0; i < 18; i++) move(a, p, { x: 0, z: 0.1 })
  assert.ok(p.z < 4)
  const vent = field.near(new Vector3(0, 1.58, 5.7))
  assert.equal(vent.type, 'freeze')
  a.enemies = [3, 6].map((z) => ({
    hp: 3,
    actor: { position: new Vector3(0, 0, z) },
    stop(n) {
      this.stun = n
    },
  }))
  field.use(vent, vent.center)
  assert.equal(a.enemies[0].stun, undefined)
  assert.equal(a.enemies[1].stun, 5)
  field.tick(14.9, p, 'still')
  assert.ok(gate.active)
  field.tick(0.11, p, 'still')
  assert.equal(a.blocks.length, initial)
  field.use(gate, new Vector3(0, 1.58, 5))
  field.reset()
  assert.equal(a.blocks.length, initial)
  assert.ok(!vent.done)
})
test('Southern bus side door can be pried open from either side and stays unlocked on resume', () => {
  for (const tool of [false, true]) {
    const a = Object.assign(scenario(1), { save() {}, sound: { bolt() {} } })
    // Avoid spawning optional full character models in the geometry test.
    const field = Object.assign(Object.create(Tactics.prototype), { a })
    const f = { type: 'hatch', root: { visible: true }, block: a.busDoor }
    const p = { x: 5, z: -29 },
      q = { x: 8, z: -29 }
    if (tool) a.run.findArchive()
    assert.ok(!clear(a.blocks, p, q))
    field.use(f, tool ? p : q)
    assert.ok(clear(a.blocks, p, q))
    assert.equal(a.run.kit.parts, tool ? 5 : 4)
    const reloaded = NorthLine.restore(a.run.save())
    const resumed = Object.assign(floorPlan(reloaded), { run: reloaded })
    const restored = Object.assign(Object.create(Tactics.prototype), {
      a: resumed,
      props: [],
      allies: [],
      objects: [{ type: 'hatch', block: resumed.busDoor, root: {}, on: {}, off: { position: {} } }],
    })
    restored.reset()
    assert.ok(clear(resumed.blocks, p, q))
    assert.equal(field.use(f, p), '')
    assert.equal(a.run.kit.parts, tool ? 5 : 4)
  }
})
test('Ward defences delay their own side and preserve a fixed 26-second holdout', () => {
  const enemies = [-6, 6].map((x) => ({
    actor: { position: { x } },
    reset() {},
    stop(n) {
      this.stun = n
    },
  }))
  const a = {
    field: { objects: [{ type: 'board', active: true, center: { x: -4.5 } }] },
    enemies,
    sound: { siren() {} },
  }
  const ward = Object.assign(Object.create(Ward.prototype), { a, correct: 3 })
  ward.attack()
  assert.equal(enemies[0].hp, 24)
  assert.ok(enemies[0].stun > 11)
  assert.ok(enemies[1].stun < 3)
  assert.equal(ward.clock, 26)
  assert.ok(ward.fight)
})
test('Only a completed platform step can resume onboard, and old checkpoints still load', () => {
  const run = scenario(4, true).run
  run.checks = 3
  run.claimed = 18
  assert.deepEqual(NorthLine.restore(run.save()), run)
  const data = JSON.parse(run.save())
  for (const change of [{ leg: 2 }, { step: 4 }, { checks: 4 }, { ride: 'yes' }, { claimed: -1 }]) {
    assert.equal(NorthLine.restore(JSON.stringify({ ...data, ...change })), null)
  }
  delete data.ride
  delete data.checks
  delete data.claimed
  const legacy = NorthLine.restore(JSON.stringify(data))
  assert.equal(legacy.ride, false)
  assert.equal(legacy.checks, 0)
  assert.equal(legacy.claimed, 0)
})

test('Replay timestamps have to be marked in order and only pay out once', () => {
  const recorder = Object.create(Surveillance.prototype)
  recorder.marked = ''
  function tag(channel) {
    recorder.channel = channel - 1
    return recorder.mark()
  }
  assert.equal(tag(3), false)
  assert.equal(tag(4), false)
  assert.equal(tag(2), false)
  assert.equal(recorder.marked, '')
  assert.deepEqual([4, 3, 2].map(tag), [false, false, true])
  assert.deepEqual([4, 3, 2].map(tag), [false, false, false])
})

test('Lures wait three seconds after landing and a trap stops a pursuer without a second charge', () => {
  let calls = 0,
    stuns = 0
  const a = Object.assign(scenario(4, true), {
    scene: new Scene(),
    enemies: [],
    save() {},
    tell() {},
    pan() {
      return 0
    },
    sound: {
      play() {},
      lure() {
        calls++
      },
      bolt() {},
    },
  })
  const field = new Tactics(a)
  field.reset()
  const player = new Vector3(0, 1.58, 13)
  const camera = { getWorldDirection: (v) => v.set(0, 0, -1) }
  field.throw(1, player, camera)
  field.toolsTick(0.52, player)
  field.toolsTick(2.98, player)
  assert.equal(calls, 0)
  field.toolsTick(0.03, player)
  assert.equal(calls, 1)
  field.throw(2, player, camera)
  field.throw(2, player, camera)
  assert.equal(a.run.kit.parts, 2)
  a.enemies.push({
    hp: 60,
    actor: { position: player.clone() },
    stun: 0,
    stop(seconds) {
      stuns++
      this.stun = seconds
    },
  })
  field.toolsTick(0.1, player)
  field.toolsTick(0.1, player)
  assert.equal(a.enemies[0].hp, 27)
  assert.equal(a.enemies[0].stun, 4)
  assert.equal(stuns, 1)
  field.reset()
  assert.ok(field.props.every((tool) => !tool.root.visible))
})

test('Multi-level elevation isolates melee, blast area and rival sight across floors', () => {
  const heat = scenario(2)
  const low = new Vector3(0, 0, 10) // groundY = 0
  const high = new Vector3(0, 3, -8) // groundY = 3
  assert.equal(sameFloor(heat, low, high), false)
  const nearLow = new Vector3(0.5, 0, 10)
  assert.equal(sameFloor(heat, low, nearLow), true)
  const makeEnemy = (x, y, z, faction = 'infected') => {
    const e = { faction, index: 0, slot: 0, actor: { position: new Vector3(x, y, z), rotation: { y: 0 } } }
    resetBody(e)
    e.actor.position.set(x, y, z)
    return e
  }
  const upperArea = {
    zones: [
      [-10, 10, 0, 10, 0],
      [-10, 10, -10, 0, 3.5],
    ],
    ramps: [],
    blocks: [],
    enemies: [makeEnemy(0, 3.5, -0.5), makeEnemy(0, 0, 0.5)],
  }
  const player = new Vector3(0, 1.58, 1.5) // groundY = 0
  const hit = meleeTargets(upperArea, player, new Vector3(0, 0, -1), blueprint(2), false)
  assert.equal(hit.length, 1)
  assert.equal(hit[0].e, upperArea.enemies[1])
  const field = Object.assign(Object.create(Tactics.prototype), { a: upperArea })
  const caught = field.around(new Vector3(0, 0, 0.5), 4)
  assert.deepEqual(caught, [upperArea.enemies[1]])
  upperArea.enemies[0].faction = 'raider'
  assert.equal(rival(upperArea, upperArea.enemies[0], player), null)
})

test('Ward peephole verifies Chen Yan via pass-through, rejects raiders and admits checked residents', () => {
  const dom = {
    hidden: true,
    q: { small: { textContent: '' }, strong: { textContent: '' } },
    querySelector(sel) {
      return this.q[sel]
    },
  }
  const prev = globalThis.document
  globalThis.document = { getElementById: () => dom }
  try {
    const ward = Object.assign(Object.create(Ward.prototype), {
      a: {
        run: { step: 4, checks: 0 },
        sound: { knock() {}, relay() {} },
        enemies: [],
      },
      people: [0, 1, 2].map(() => ({ actor: { visible: false } })),
      lamp: { intensity: 0 },
    })
    ward.reset()
    assert.equal(ward.next(), false)
    assert.match(dom.q.strong.textContent, /陈砚/)
    assert.equal(ward.answer(3), false) // pass items under door to Chen Yan
    assert.equal(ward.answer(2), false) // reject fake inspector
    assert.equal(ward.answer(1), true) // admit verified resident
    assert.equal(ward.correct, 3)
    assert.equal(ward.a.run.checks, 3)
  } finally {
    globalThis.document = prev
  }
})
