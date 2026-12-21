import { FieldOperation } from '../FieldOperation.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NorthLine, legs, results } from '../NorthLine.js'
import { Supplies } from '../Rescue.js'
import { visible } from '../World.js'

function journey(opening, share, power, collect) {
  let r = new NorthLine(new Supplies(), opening)
  let count = 0
  while (r.current.decision !== 'final') {
    if (collect && r.step === 0) {
      assert.equal(r.findLetter(), true)
      assert.equal(r.findLetter(), false)
    }
    const stop = r.current
    const travel = r.step === 5
    let outcome
    if(stop.puzzle && r.leg){
      const op=new FieldOperation(r.leg)
      assert.equal(r.advance(op),'locked')
      assert.equal(r.advance(1),'locked')
      if(r.leg===1){
        for(const frequency of [1032,876,914]){
          const sign=op.dial<frequency?'ArrowRight':'ArrowLeft'
          for(let j=0;j<110 && op.dial!==frequency;j++) op.input(sign)
          op.input('Space')
        }
      }else if(r.leg===2){
        for(let j=0;j<3;j++){
          for(let k=0;k<100 && Math.abs(op.needle-op.target)>6;k++)op.tick(.04)
          op.input('Space')
        }
      }else if(r.leg===3){
        for(const code of ['112','2121','12211']){
          op.tick(5)
          for(const digit of code)op.input(digit==='1'?'ArrowLeft':'ArrowRight')
        }
      }else for(const n of '2113')op.input('Digit'+n)
      assert.ok(op.solved)
      outcome=r.advance(op)
    }else if (stop.puzzle) {
      assert.equal(r.advance(Number(r.map.code[1])), 'wrong')
      assert.equal(r.digits, '')
      assert.equal(r.advance(Number(r.map.code[0])), 'more')
      assert.equal(r.advance(Number(r.map.code[1])), 'more')
      outcome = r.advance(Number(r.map.code[2]))
    } else if (stop.decision) outcome = r.advance(stop.decision === 'share' ? share : power)
    else outcome = r.advance()
    assert.equal(outcome, travel ? 'travel' : 'ok')
    const restored = NorthLine.restore(r.save())
    assert.deepEqual(restored.stock, r.stock)
    assert.deepEqual(restored, r)
    r = restored
    count++
    assert.ok(count < 30)
  }
  assert.equal(count, 29)
  return r
}

test('Five distinct districts can be resumed after every interaction. No starting inventory is required', () => {
  assert.equal(legs.length, 5)
  assert.equal(new Set(legs.map((leg) => leg.place)).size, 5)
  for (const ending of ['独守', '接力', '回声']) {
    for (const collect of [true, false])
      for (const n of [1, 2])
        for (const power of [1, 2]) {
          const r = journey(ending, n, power, collect)
          assert.equal(r.stock.total, 18 + (collect ? 30 : 0) - (n === 1 ? 4 : 0))
          assert.equal(r.capacity, (ending === '独守' ? 3 : 4) + (n === 1 ? 1 : 0))
          assert.equal(r.cooldown, ending === '回声' || power === 2 ? 7 : 10)
          assert.equal(r.canStay, collect && n === 1)
          assert.equal(r.fare, power === 1 ? 4 : 8)
          for (let opt = 1; opt <= 3; opt++) {
            const branch = NorthLine.restore(r.save())
            if (opt === 3 && !r.canStay) {
              assert.equal(branch.advance(3), 'locked')
              assert.equal(branch.final, -1)
              continue
            }
            assert.equal(branch.advance(opt), 'end')
            assert.equal(branch.advance(opt), 'locked')
            assert.equal(branch.stock.total, r.stock.total - (opt === 2 ? r.fare : 0))
            assert.ok(results[branch.final].title)
          }
        }
  }
})
test('A missed donation cannot overdraw stock, but standard departure stays available', () => {
  const r = journey('独守', 2, 2, false)
  assert.ok(r.stock.spend(r.stock.total))
  assert.equal(r.stock.value, 0)
  assert.equal(r.advance(2), 'locked')
  assert.equal(r.advance(1), 'end')
})
test('A corrupt or partial local chapter cannot become a valid save', () => {
  const good = JSON.parse(new NorthLine(new Supplies()).save())
  for (const change of [
    { leg: 5 },
    { step: 6 },
    { opening: 'x' },
    { letters: [0, 0] },
    { letters: [4] },
    { lots: [{ amount: -5, cents: 100 }] },
  ])
    assert.equal(NorthLine.restore(JSON.stringify({ ...good, ...change })), null)
  assert.equal(NorthLine.restore('not json'), null)
})
test('Infection detection is occluded by solid cover', () => {
  const blocks = [[-1, 1, -1, 1]]
  assert.equal(visible(blocks, { x: -4, z: 0 }, { x: 4, z: 0 }), false)
  assert.equal(visible(blocks, { x: -4, z: 2 }, { x: 4, z: 2 }), true)
})
