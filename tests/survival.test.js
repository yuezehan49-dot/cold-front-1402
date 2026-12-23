import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { FieldOperation } from '../FieldOperation.js'
import { Story } from '../Story.js'
import { Supplies, Rescue } from '../Rescue.js'
import { clear, Routes, detect } from '../Pursuit.js'
import { roles } from '../InfectedRoles.js'
import { legs } from '../NorthLine.js'
import { Stride, floorAt } from '../Footsteps.js'
import { move } from '../World.js'

test('Packing spends supplies once and protects the retry without duplicating stock', () => {
  const s = new Story(),
    stock = new Supplies()
  assert.equal(s.prepare(stock, 2), false)
  stock.store('water', 10)
  assert.equal(s.prepare(stock, 1), true)
  assert.equal(s.prepare(stock, 2), false)
  assert.equal(stock.total, 8)
  const r = new Rescue(stock, s.bonus, s.kit === 1 ? 4 : 3)
  assert.equal(r.hearts, 4)
  r.stage = 'down'
  r.hearts = 0
  r.retry()
  assert.equal(r.hearts, 4)
  const s2 = new Story()
  s2.groups = 5
  assert.equal(s2.prepare(stock, 2), true)
  assert.equal(s2.bonus, 14)
})
test('Steps depend on distance, not input duration or blocked movement', () => {
  const stride = new Stride()
  for (let i = 0; i < 300; i++) assert.equal(stride.advance(0, 'run'), false)
  const steps = (n) => {
    const s = new Stride()
    let count = 0
    for (let k = 0; k < n; k++) if (s.advance(10 / n, 'walk')) count++
    return count
  }
  assert.equal(steps(120), steps(240))
  assert.equal(floorAt('room', null, 0, 0), 'carpet')
  assert.equal(floorAt('room', null, 2, 1), 'wood')
  assert.equal(floorAt('north', 1, 0, 0), 'snow')
  assert.equal(floorAt('depot', null, 0, 0), 'concrete')
})
test('Eight patrollers and the station boss appear; hearing, quiet movement and sight differ', () => {
  const patrol = new Set(legs.flatMap((l) => l.patrol))
  assert.equal(patrol.size, 8)
  assert.equal(legs.at(-1).boss, 8)
  assert.equal(patrol.has(8), false)
  assert.equal(roles[8].model, 'broadcast')
  assert.deepEqual(detect(roles[0], 5, -1, true, 'quiet', false), { heard: false, seen: false })
  assert.equal(detect(roles[1], 10, -1, false, 'run', false).heard, true)
  assert.equal(detect(roles[0], 10, -1, false, 'run', false).heard, false)
  assert.equal(detect(roles[0], 7, 1, true, 'walk', false).seen, true)
  assert.equal(detect(roles[0], 7, 1, true, 'quiet', false).seen, false)
  assert.equal(detect(roles[1], 2, 1, false, 'walk', true).seen, false)
})
test('A pursuer can turn two corners, cannot see through a thin obstacle', () => {
  const area = {
    bounds: [-10, 10, -9, 9],
    blocks: [
      [-1, 1, -3, 3],
      [2, 3, -1, 6],
    ],
  }
  const nav = new Routes(area),
    pos = new Vector3(-5, 0, 0),
    goal = new Vector3(6, 0, 2)
  assert.equal(clear(area.blocks, pos, goal), false)
  assert.equal(clear([[0.121, 0.125, -1, 1]], { x: 0, z: 0 }, { x: 1, z: 0 }), false)
  for (let k = 0; k < 400 && pos.distanceTo(goal) > 0.11; k++) {
    const p = nav.next(pos, goal)
    assert.ok(clear(area.blocks, pos, p))
    move(area, pos, new Vector3(p.x - pos.x, 0, p.z - pos.z).clampLength(0, 0.07))
  }
  assert.ok(pos.distanceTo(goal) < 0.12)
})
test('Wrong dial, valve timing and knock reset stay local to their instrument', () => {
  const dial = new FieldOperation(1)
  assert.equal(dial.input('Space'), 'miss')
  for (let i = 0; i < 60; i++) dial.input('ArrowUp')
  assert.equal(dial.dial, 1080)
  const valve = new FieldOperation(2)
  assert.equal(valve.input('KeyF'), 'miss')
  assert.ok(valve.tolerance > 10)
  valve.tick(1.5)
  assert.equal(valve.input('Space'), 'pass')
  assert.equal(valve.input('Space'), 'miss')
  assert.equal(valve.stage, 1)
  const echo = new FieldOperation(3)
  echo.input('ArrowLeft')
  assert.deepEqual(echo.entered, [])
  echo.tick(5)
  assert.equal(echo.input('ArrowRight'), 'miss')
  assert.ok(echo.showing)
  echo.tick(5)
  echo.input('ArrowLeft')
  assert.equal(echo.input('KeyR'), 'repeat')
  assert.ok(echo.showing)
  assert.deepEqual(echo.entered, [])
})
test('Bridge synchronizes adjacent jacks and can reset after a bad sequence', () => {
  const op = new FieldOperation(4)
  op.input('Digit3')
  assert.deepEqual(op.levels, [1, 0, 2])
  op.input('KeyR')
  for (const n of '2113') op.input('Digit' + n)
  assert.deepEqual(op.levels, [3, 3, 3])
  assert.ok(op.solved)
})

test('Footstep clips reference separate complete samples in the offline sound bank', async () => {
  const { readFile } = await import('node:fs/promises')
  const wav = await readFile(new URL('../public/audio/foley.wav', import.meta.url))
  const clips = JSON.parse(await readFile(new URL('../art/foley.json', import.meta.url)))
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE')
  assert.equal(wav.readUInt32LE(24), 24000)
  for (const surface of ['wood', 'carpet', 'snow', 'concrete']) assert.equal(clips[surface].length, 5)
  let end = 0
  for (const [start, length] of Object.values(clips).flat()) {
    assert.ok(start >= end && length > 2400)
    end = start + length
    assert.ok(44 + 2 * end <= wav.length)
  }
})
