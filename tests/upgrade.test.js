import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Story } from '../Story.js'
import { NorthLine, legs } from '../NorthLine.js'
import { Supplies } from '../Rescue.js'
import { modelFiles } from '../ModelFiles.js'

test('v2.0 Story supports flash capacitor kit, shortwave radio scanning and alert bonus', () => {
  const stock = new Supplies()
  stock.store('water', 6)
  const story = new Story()
  assert.equal(story.hasFlash, false)
  assert.equal(story.prepare(stock, 3), true)
  assert.equal(story.hasFlash, true)
  assert.equal(stock.total, 4)

  assert.equal(story.scanRadio(1), true)
  assert.equal(story.scanRadio(3), true)
  assert.equal(story.radioScanned, 5)
  assert.equal(story.sendAlert(), true)
  assert.equal(story.sendAlert(), false)
  assert.equal(story.bonus, 3)
})

test('v2.0 NorthLine archives grant supplies, persist in saves, and unlock trueEcho with all 5 letters', () => {
  const stock = new Supplies()
  stock.store('noodles', 10)
  const run = new NorthLine(stock, '回声')
  assert.equal(legs.length, 5)
  for (let i = 0; i < legs.length; i++) {
    run.leg = i
    assert.ok(run.findLetter())
    const arch = run.findArchive()
    assert.ok(arch && arch.name && arch.text)
    assert.equal(run.findArchive(), false)
  }
  assert.equal(run.archives.length, 5)
  assert.equal(run.trueEcho, true)
  const restored = NorthLine.restore(run.save())
  assert.ok(restored)
  assert.deepEqual(restored.archives, [0, 1, 2, 3, 4])
  assert.equal(restored.trueEcho, true)
})

test('v2.0 ModelFiles registers all 10 new CC0 PBR models', () => {
  for (const key of [
    'stove',
    'lampPost',
    'megaphone',
    'ammoBox',
    'chair',
    'deskLamp',
    'register',
    'cam',
    'cart',
    'handtruck',
  ]) {
    assert.ok(key in modelFiles, 'missing ' + key)
  }
})
