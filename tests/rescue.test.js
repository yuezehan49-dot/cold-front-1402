import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Rescue, Supplies, escapeWindow } from '../Rescue.js'

function power(r) {
  for (const id of ['cell', 'panel', 'switch1', 'switch0', 'switch2']) r.use(id)
  assert.equal(r.stage, 'run')
}
test('An out-of-order relay resets the chain, never the stock or cell', () => {
  const stock = new Supplies(),
    r = new Rescue(stock)
  assert.equal(r.use('panel'), 'missing')
  assert.equal(r.use('aid'), 'locked')
  assert.equal(r.use('exit'), 'offline')
  r.use('cell')
  r.use('water')
  r.use('panel')
  assert.equal(r.use('switch1'), 'advance')
  assert.equal(r.use('switch1'), undefined)
  assert.equal(r.use('switch2'), 'trip')
  assert.equal(r.chain, 0)
  assert.equal(stock.total, 6)
  assert.equal(r.active('cell'), false)
})
test('Direct entry with empty stock can earn the rescue ending exactly once', () => {
  const r = new Rescue(new Supplies())
  power(r)
  for (const name of ['water', 'water', 'noodles', 'aid']) r.use(name)
  assert.equal(r.stock.total, 12)
  assert.equal(r.stock.value, 418.8)
  r.use('exit')
  assert.equal(r.leave(true), true)
  assert.equal(r.leave(true), false)
  assert.equal(r.stock.total, 0)
  assert.equal(r.stock.value, 0)
})
test('The original market value is carried through the emergency run, donations use FIFO', () => {
  const s = new Supplies()
  s.store('oil', 7)
  s.store('water', 12)
  const r = new Rescue(s)
  power(r)
  r.use('aid')
  r.use('exit')
  assert.ok(r.leave(true))
  assert.equal(s.total, 7)
  assert.equal(s.value, 139.3)
})
test('Missing either requirement keeps the solo route open, without deductions', () => {
  for (const [kits, n] of [
    [false, 12],
    [true, 11],
    [false, 0],
  ]) {
    const s = new Supplies()
    s.store('rice', n)
    const r = new Rescue(s)
    power(r)
    if (kits) r.use('aid')
    r.use('exit')
    r.tick(999)
    assert.equal(r.stage, 'choice')
    assert.equal(r.leave(true), false)
    assert.equal(r.leave(false), true)
    assert.equal(r.aided, false)
    assert.equal(s.total, n)
  }
})
test('Timeout and damage both support retries without duplicating supplies', () => {
  const r = new Rescue(new Supplies())
  power(r)
  r.use('aid')
  r.use('water')
  r.tick(escapeWindow)
  assert.equal(r.stage, 'down')
  assert.equal(r.use('exit'), undefined)
  r.retry()
  assert.equal(r.left, escapeWindow)
  assert.equal(r.hurt(), true)
  assert.equal(r.hurt(), false)
  r.tick(2)
  r.hurt()
  r.tick(2)
  r.hurt()
  assert.equal(r.stage, 'down')
  r.retry()
  assert.equal(r.hearts, 3)
  assert.ok(r.picked.has('aid'))
  assert.equal(r.use('water'), undefined)
  assert.equal(r.stock.total, 6)
})
