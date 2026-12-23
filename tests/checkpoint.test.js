import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NorthLine } from '../NorthLine.js'
import { NorthSlot } from '../NorthSlot.js'
import { Supplies } from '../Rescue.js'

function storage(data) {
  return {
    writes: 0,
    async postMessage(value) {
      if (value === 'load') return data
      this.writes++
      data = value
      return true
    },
  }
}

test('Side activities in a new run preserve the old slot until the duty desk', async () => {
  const old = new NorthLine(new Supplies(), '回声')
  old.leg = 4
  old.step = 5
  const store = storage(old.save())
  const slot = new NorthSlot(store)
  await slot.load()
  const run = new NorthLine(new Supplies())
  run.kit.equip(0)
  await slot.record(run)
  run.kit.equip(4)
  run.kit.collect(0, 1)
  run.findArchive()
  run.findLetter()
  run.stock.spend(1)
  await slot.record(run)
  assert.equal(store.writes, 0)
  assert.equal(slot.saved, false)
  assert.deepEqual(await new NorthSlot(store).load(), old)

  assert.equal(run.advance(), 'ok')
  await slot.record(run)
  assert.equal(store.writes, 1)
  assert.equal(slot.saved, true)
  assert.deepEqual(await new NorthSlot(store).load(), run)
})

test('Empty slots and resumed pre-desk saves can still record optional pickups', async () => {
  const store = storage('')
  const first = new NorthSlot(store)
  assert.equal(await first.load(), null)
  const run = new NorthLine(new Supplies())
  run.findLetter()
  await first.record(run)
  const second = new NorthSlot(store)
  const resumed = await second.load()
  assert.deepEqual(resumed, run)
  resumed.findArchive()
  await second.record(resumed)
  assert.equal(store.writes, 2)
  assert.deepEqual(await new NorthSlot(store).load(), resumed)
})

test('A refused write is not reported as a successful checkpoint', async () => {
  const slot = new NorthSlot({ postMessage: async () => { throw Error('storage unavailable') } })
  const run = new NorthLine(new Supplies())
  run.advance()
  await slot.record(run)
  assert.equal(slot.saved, false)
  assert.equal(slot.failed, true)
})

test('A failed write notifies the player and is retried on the next record', async () => {
  let fail = true
  const notes = []
  const store = {
    writes: 0,
    async postMessage(value) {
      if (value === 'load') return ''
      if (fail) throw Error('quota exceeded')
      this.writes++
      return true
    },
  }
  const slot = new NorthSlot(store)
  const run = new NorthLine(new Supplies())
  run.advance()
  await slot.record(run, (msg) => notes.push(msg))
  assert.equal(slot.saved, false)
  assert.equal(slot.failed, true)
  assert.ok(notes.length >= 1)
  assert.match(notes[0], /存档失败/)

  fail = false
  await slot.record(run, (msg) => notes.push(msg))
  assert.equal(slot.saved, true)
  assert.equal(slot.failed, false)
  assert.equal(store.writes, 1)
})

test('An invalid kit falls back to the starter baton without voiding the run', () => {
  const run = new NorthLine(new Supplies(), '回声')
  run.leg = 2
  run.step = 3
  run.findLetter()
  run.findArchive()
  run.kit.parts = 7
  const good = JSON.parse(run.save())
  for (const kit of [
    { parts: -1, selected: 0, owned: 1, salvage: 0 },
    { parts: 5, selected: 99, owned: 1, salvage: 0 },
    { parts: 5, selected: 0, owned: 0, salvage: 0 },
    { parts: 5, selected: 4, owned: 1, salvage: 0 },
    null,
    7,
  ]) {
    const restored = NorthLine.restore(JSON.stringify({ ...good, kit }))
    assert.ok(restored, 'checkpoint survives kit ' + JSON.stringify(kit))
    assert.equal(restored.leg, 2)
    assert.equal(restored.step, 3)
    assert.deepEqual(restored.letters, run.letters)
    assert.deepEqual(restored.archives, run.archives)
    assert.deepEqual(restored.kit, Object.assign(new (run.kit.constructor)(), { parts: 0 }))
    assert.equal(restored.kit.selected, 0)
    assert.equal(restored.kit.owned, 1)
    assert.equal(restored.kit.parts, 0)
    assert.equal(restored.kit.salvage, 0)
    assert.equal(restored.stock.total, run.stock.total)
  }
  const intact = NorthLine.restore(run.save())
  assert.equal(intact.kit.parts, 7)
  assert.equal(intact.kit.selected, run.kit.selected)
})

test('A newer checkpoint from another tab is not overwritten', async () => {
  const store = storage('')
  const tabA = new NorthSlot(store)
  const tabB = new NorthSlot(store)
  assert.equal(await tabA.load(), null)
  assert.equal(await tabB.load(), null)

  const runA = new NorthLine(new Supplies(), '独守')
  runA.leg = 1
  runA.step = 2
  assert.equal(await tabA.record(runA), true)
  assert.equal(tabA.saved, true)

  const runB = new NorthLine(new Supplies(), '回声')
  runB.leg = 0
  runB.step = 1
  const notes = []
  assert.equal(await tabB.record(runB, (msg) => notes.push(msg)), false)
  assert.equal(tabB.saved, false)
  assert.equal(tabB.stale, true)
  assert.ok(notes.some((n) => /更新的存档/.test(n)))
  assert.equal(store.writes, 1)
  const kept = await new NorthSlot(store).load()
  assert.equal(kept.leg, 1)
  assert.equal(kept.opening, '独守')

  // Once the tab reloads the newer stamp it may write again.
  const tabC = new NorthSlot(store)
  await tabC.load()
  runB.leg = 2
  assert.equal(await tabC.record(runB), true)
  assert.equal(tabC.saved, true)
  assert.equal((await new NorthSlot(store).load()).leg, 2)
})
