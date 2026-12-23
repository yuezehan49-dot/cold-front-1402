import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group } from 'three'
import { cuts, Splice } from '../TapeDeck.js'
import { Plow, bridgeLength, snowBanks, roadblocks } from '../Plow.js'
import { gust, roofFight } from '../Roof.js'
import { NorthLine } from '../NorthLine.js'
import { Supplies } from '../Rescue.js'
import { layout } from '../District.js'

test('Every cut has audio and only the intact recording passes the splice check', () => {
  const wav = readFileSync(new URL('../public/audio/archive.wav', import.meta.url))
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE')
  const size = wav.indexOf('data') + 4
  const duration = wav.readUInt32LE(size) / wav.readUInt32LE(28)
  let end = 0
  for (const [a, b, line] of cuts) {
    assert.equal(a, end)
    assert.ok(line && b > a)
    end = b
  }
  assert.ok(Math.abs(end - duration) < 0.002)
  const tape = new Splice()
  const queue = [tape.order.slice()]
  const seen = new Set()
  let solved = 0
  for (const order of queue) {
    if (seen.has(order.join())) continue
    seen.add(order.join())
    tape.order = order
    if (tape.solved) solved++
    else
      assert.equal(
        tape.mistake,
        order.findIndex((v, i) => v !== i),
      )
    for (let i = 0; i < 3; i++) {
      tape.order = order.slice()
      tape.move(i, i + 1)
      queue.push(tape.order)
    }
  }
  assert.equal(seen.size, 24)
  assert.equal(solved, 1)
  tape.reset()
  assert.equal(tape.move(0, -1), false)
  tape.move(1, 0)
  assert.equal(tape.mistake, 1)
  tape.move(3, 1)
  assert.ok(tape.solved)
  tape.reset()
  assert.equal(tape.solved, false)
})

const forward = { gas: 1, steer: 0, brake: false }
for (const dt of [1 / 60, 0.065])
  test('Bridge crossing at ' + dt.toFixed(3) + ' s per frame requires both blade locks', () => {
    const v = new Plow()
    function driveUntil(stop, steer = 0) {
      for (let t = 0; t < 18; t += dt) {
        if (stop()) return
        const event = v.step(dt, { ...forward, steer })
        assert.notEqual(event, 'crash')
      }
      assert.fail(JSON.stringify(v))
    }
    driveUntil(() => v.x >= 2.55, 1)
    driveUntil(() => v.locked)
    assert.equal(v.banks, 2)
    const at = v.distance
    v.step(dt, forward)
    assert.equal(v.distance, at)
    assert.equal(v.interact({}), 'exit')
    assert.equal(v.interact(v.cab), undefined)
    const [l, r] = v.locks
    assert.equal(v.repair(v.cab, true, 2), false)
    v.repair(l, true, 0.8)
    v.repair(l, false, 0.01)
    v.repair(l, true, 0.6)
    assert.equal(v.repair(r, true, 0.6), false)
    assert.equal(v.ice, 3)
    assert.equal(v.repair(r, true, 0.6), true)
    assert.equal(v.interact(v.cab), undefined)
    assert.equal(v.repair(l, true, 1.16), true)
    assert.equal(v.interact(l), undefined)
    assert.equal(v.interact(v.cab), 'return')
    driveUntil(() => v.x <= -2.55, -1)
    driveUntil(() => v.distance > roadblocks[1].at + 9)
    driveUntil(() => v.x >= 2.55, 1)
    driveUntil(() => v.mode === 'arrived')
    assert.equal(v.banks, snowBanks.length)
    assert.equal(v.distance, bridgeLength)
    assert.equal(v.hull, 4)
    assert.equal(v.interact({}), 'board')
  })

test('Slow approach, braking, reverse and concrete crashes have separate outcomes', () => {
  const v = new Plow()
  v.distance = snowBanks[0] - 0.01
  assert.equal(v.step(0.05, forward), 'slow')
  assert.equal(v.banks, 0)
  assert.equal(v.hull, 4)
  v.step(0.05, forward)
  assert.ok(v.speed < 0)
  v.reset()
  for (let i = 0; i < 18; i++) v.step(0.05, forward)
  const d = v.distance
  for (let i = 0; i < 8; i++) v.step(0.05, { ...forward, brake: true })
  assert.equal(v.speed, 0)
  assert.ok(v.distance > d)
  for (let i = 0; i < 8; i++) v.step(0.05, { ...forward, gas: -1 })
  assert.ok(v.speed < 0)
  let hits = 0
  for (let i = 0; i < 550; i++) if (v.step(0.05, forward) === 'crash') hits++
  assert.equal(hits, 4)
  assert.equal(v.mode, 'wreck')
  assert.equal(v.interact({}), undefined)
  v.reset()
  assert.deepEqual(v, new Plow())
})

function rooftop() {
  const a = layout(4, true, 'roof')
  a.enemies = [4, 1].map((index) => ({
    index,
    hp: 30,
    stun: 0,
    actor: new Group(),
    role: { name: '追兵' },
    floor: 2.9,
  }))
  for (const e of a.enemies) e.actor.position.set(1.6, 2.9, -15)
  const events = []
  a.sound = Object.fromEntries(
    ['warning', 'hiss', 'wound', 'play', 'releaseGate'].map((k) => [k, () => events.push(k)]),
  )
  return Object.assign(a, { hearts: 3, socks: [], events, tell() {}, time: 6.1 })
}
test('Crosswind alternates, warns once, respects cover and hurts at most once per gust', () => {
  const a = rooftop(),
    p = { x: 1.68, z: -15 }
  assert.equal(gust(3.99).warning, false)
  assert.equal(gust(4).warning, true)
  assert.equal(gust(6).active, true)
  assert.equal(gust(7.36).active, false)
  assert.equal(gust(14).side, -gust(6).side)
  for (const t of [4, 4.2, 6.2, 6.6]) {
    a.time = t
    a.hurt = 0
    roofFight(a, 0.05, p, false)
  }
  assert.equal(a.hearts, 2)
  assert.deepEqual(a.events, ['warning', 'hiss', 'wound'])
  const behindFan = { x: 0.58, z: -17.2 }
  roofFight(a, 0.06, behindFan, false)
  assert.equal(behindFan.x, 0.58)
})
test('Bracing holds the player steady. Stunned pursuers fall and unlock the hatch exactly once', () => {
  const a = rooftop(),
    p = { x: 1.68, z: -15 }
  a.enemies[1].stun = 1
  roofFight(a, 0.06, p, true)
  assert.equal(a.hearts, 3)
  assert.equal(p.x, 1.68)
  assert.equal(a.enemies[0].actor.position.x, 1.6)
  assert.equal(a.enemies[1].hp, 0)
  assert.ok(!a.cleared)
  a.enemies[0].stun = 1
  roofFight(a, 0.06, p, true)
  for (let i = 0; i < 30; i++) roofFight(a, 0.05, p, true)
  assert.ok(a.cleared)
  assert.ok(a.enemies.every((e) => e.waiting && !e.actor.visible))
  assert.equal(a.events.filter((k) => k === 'releaseGate').length, 1)
})
test('Checkpoint round trips preserve each crossing and put legacy train saves in the cars', () => {
  let r = new NorthLine(new Supplies(), '接力', '121')
  assert.equal(r.nextSegment(), false)
  Object.assign(r, { leg: 4, step: 5 })
  for (const segment of ['station', 'plow', 'cars', 'roof', 'cab']) {
    const saved = r.save()
    r = NorthLine.restore(saved)
    assert.equal(r.segment, segment)
    if (segment === 'cars') assert.ok(!Object.hasOwn(JSON.parse(saved), 'crossing'))
    assert.equal(r.knock, '121')
    if (segment !== 'cab' && segment !== 'station') assert.equal(r.advance(1), 'locked')
    assert.equal(r.nextSegment(), segment !== 'cab')
  }
  const data = JSON.parse(r.save())
  for (const change of [{ ride: false }, { step: 4 }, { crossing: 'plow' }, { crossing: 'unknown' }])
    assert.equal(NorthLine.restore(JSON.stringify({ ...data, ...change })), null)
  assert.equal(r.advance(1), 'end')
})
