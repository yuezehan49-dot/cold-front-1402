import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Story } from '../Story.js'
import { Rescue, Supplies } from '../Rescue.js'

function voyage(story, amount = 64, kit = true) {
  const stock = new Supplies()
  if (amount) stock.store('noodles', amount)
  const r = new Rescue(stock, story.bonus)
  for (const id of ['cell', 'panel', 'switch1', 'switch0', 'switch2']) r.use(id)
  if (kit) r.use('aid')
  return r
}

test('The 40s battery survives retries without duplicating stock or evidence', () => {
  const story = new Story()
  story.groups = 4
  assert.equal(voyage(story).left, 32)
  story.groups++
  assert.ok(story.connect('archive'))
  assert.ok(story.recover())
  assert.equal(story.recover(), false)
  const r = voyage(story)
  r.tick(32)
  assert.equal(r.left, 8)
  r.tick(8)
  assert.equal(r.stage, 'down')
  r.retry()
  assert.equal(r.left, 40)
  assert.equal(r.stock.total, 64)
  assert.ok(r.picked.has('aid'))
  assert.deepEqual(
    story.missing.map((e) => e.id),
    ['order'],
  )
})

test('The auxiliary gate and broadcast cabinet are mutually exclusive', () => {
  const s = new Story()
  assert.equal(s.connect('bad'), false)
  assert.equal(s.recover(), false)
  assert.ok(s.connect('gate'))
  assert.equal(s.connect('archive'), false)
  assert.equal(s.delay, 5)
  assert.equal(s.recover(), false)
  const archive = new Story()
  assert.ok(archive.connect('archive'))
  assert.equal(archive.delay, 0)
  assert.equal(archive.connect('gate'), false)
})

test('Publishing requires all three clues, 12 supplies and medicine. Locked options never charge stock', () => {
  for (let mask = 0; mask < 32; mask++) {
    const s = new Story()
    s.groups = mask & 1
    s.order = Boolean(mask & 2)
    if (mask & 4) {
      s.connect('archive')
      s.recover()
    }
    const amount = mask & 8 ? 12 : 11
    const r = voyage(s, amount, !!(mask & 16))
    assert.equal(s.resolve(r, 3), false)
    r.use('exit')
    assert.equal(s.resolve(r, 3), mask === 31)
    if (mask === 31) {
      assert.equal(s.ending.name, '回声')
      assert.equal(r.stock.total, 0)
      assert.equal(r.stock.value, 0)
      assert.ok(r.aided)
      assert.equal(s.resolve(r, 1), false)
    } else {
      assert.equal(r.stock.total, amount)
      assert.equal(r.stage, 'choice')
      assert.equal(s.ending, null)
      assert.ok(s.resolve(r, 1))
      assert.equal(s.ending.name, '独守')
      assert.equal(r.stock.total, amount)
    }
  }
})

test('Direct chapter entry can deliver aid without unlocking the investigation', () => {
  const story = new Story()
  story.direct = true
  assert.equal(story.connect('archive'), false)
  const r = voyage(story, 0)
  for (const k of ['noodles', 'water', 'exit']) r.use(k)
  assert.equal(story.resolve(r, 3), false)
  assert.equal(story.resolve(r, 0), false)
  assert.ok(story.resolve(r, 2))
  assert.equal(r.stock.total, 0)
  assert.equal(story.ending.name, '接力')
  assert.equal(story.resolve(r, 2), false)
})
