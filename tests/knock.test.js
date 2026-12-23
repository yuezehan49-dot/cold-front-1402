import { test } from 'node:test'
import assert from 'node:assert/strict'
import { channels, describe, replyTo } from '../Knock.js'
import { FieldOperation } from '../FieldOperation.js'
import { Story } from '../Story.js'
import { StoryPanel } from '../StoryPanel.js'
import { NorthLine, legs } from '../NorthLine.js'
import { finish, inquiry, journal, letters } from '../NorthPanel.js'
import { Supplies } from '../Rescue.js'

function makePanel() {
  const panel = new StoryPanel(new Story(), { radio() {}, knock() {} })
  panel.show = (screen, slug, title, body) => Object.assign(panel, { screen, title, body })
  return panel
}

test('Every three-beat challenge has one live answer, independent of the power route', () => {
  for (const pattern of ['111', '112', '121', '122', '211', '212', '221', '222']) {
    const panel = makePanel()
    const s = panel.story
    panel.call()
    panel.input('Digit3')
    for (const tap of pattern) panel.input(tap === '1' ? 'ArrowLeft' : 'ArrowRight')
    const tracks = channels(pattern)
    const reply = [...pattern].map((n) => n === '1' ? '2' : '1').join('')
    assert.equal(replyTo(pattern), reply)
    panel.input('Digit' + (tracks.indexOf(pattern) + 1))
    assert.equal(panel.screen, 'signal')
    assert.equal(s.knock, '')
    panel.input('Numpad' + (tracks.indexOf(reply) + 1))
    assert.equal(panel.screen, 'call')
    assert.equal(s.knock, pattern)
    assert.equal(s.route, null)
    assert.ok(!s.tuneReply('112', 2))
    assert.ok(s.connect('archive'))
    assert.ok(s.recover())
    const op = new FieldOperation(3, pattern)
    assert.equal(op.pattern.join(''), pattern)
    op.tick(5)
    for (const tap of pattern) op.input(tap === '1' ? 'ArrowLeft' : 'ArrowRight')
    assert.equal(op.stage, 1)
    assert.equal(op.pattern.join(''), '2121')
  }
})

test('Clearing or leaving the call never commits a partial challenge or changes the original route', () => {
  const panel = makePanel()
  panel.call()
  for (const code of ['Digit3', 'ArrowLeft', 'KeyR', 'ArrowRight', 'Digit2']) panel.input(code)
  assert.equal(panel.beats, '2')
  panel.input('KeyQ')
  assert.equal(panel.screen, 'call')
  assert.equal(panel.story.knock, '')
  assert.ok(panel.story.connect('gate'))
  assert.ok(!panel.story.tuneReply('112', 2))
  assert.equal(panel.story.delay, 5)
})

test('Sharing buys one cycle on South Street, including after resume, and changes the log', () => {
  for (const give of [true, false]) {
    const run = new NorthLine(new Supplies())
    run.stock.store('water', 4)
    run.step = 4
    assert.equal(run.advance(give ? 1 : 2), 'ok')
    const panel = makePanel()
    journal(panel, run, { protectsPrevious: () => false, saved: true })
    assert.ok(panel.body.includes(give ? '陈砚' : '糖纸'))
    assert.equal(run.advance(), 'travel')
    const south = NorthLine.restore(run.save())
    assert.equal(south.alarmSeconds, give ? 42 : 35)
    assert.ok(south.report(legs[1].steps[3]).includes(south.alarmSeconds + ' 秒'))
  }
})

test('Live signal or backup tape enables the fourth ending only with tower power and a matching reply', () => {
  for (const knock of ['', '221'])
    for (const heat of [true, false])
      for (const tape of [true, false]) {
        const run = new NorthLine(new Supplies(), '独守', knock)
        const panel = makePanel()
        run.leg = 2
        run.step = 4
        assert.equal(run.advance(heat ? 1 : 2), 'ok')
        assert.equal(run.advance(), 'travel')
        if (tape) {
          const archive = run.findArchive()
          letters(panel, run)
          assert.ok(panel.body.includes(archive.text))
          assert.ok(archive.text.includes(describe(knock || '112')))
        }
        run.leg = 4
        run.step = 5
        const r = NorthLine.restore(run.save())
        const allowed = !heat && Boolean(tape || knock)
        assert.equal(r.choices[3][2], allowed)
        assert.equal(r.knock, knock)
        inquiry(panel, r)
        assert.equal(panel.body.includes('对讲机怎么响了'), allowed)
        const before = r.save(1)
        assert.equal(r.advance(4), 'locked')
        assert.equal(r.advance(4, knock || '112'), 'locked')
        assert.equal(r.save(1), before)
        assert.equal(r.advance(4, knock ? '112' : '221'), allowed ? 'end' : 'locked')
        if (allowed) {
          assert.equal(r.final, 3)
          finish(panel, r)
          assert.equal(panel.title, '第十三行')
          assert.equal(r.advance(4, '112'), 'locked')
        } else assert.equal(r.final, -1)
        assert.equal(NorthLine.restore(before).advance(1), 'end')
      }
})

test('A pre-knock checkpoint still loads. Malformed signals cannot become saved markup', () => {
  const old = JSON.parse(new NorthLine(new Supplies()).save())
  delete old.knock
  assert.equal(NorthLine.restore(JSON.stringify(old)).knock, '')
  for (const knock of ['1', '023', '1111', 111, null, ['112'], '<b>'])
    assert.equal(NorthLine.restore(JSON.stringify({ ...old, knock })), null)
})
