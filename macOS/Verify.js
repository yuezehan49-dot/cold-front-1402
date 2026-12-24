// Used only by ColdFront --verify. This exercises the packaged game on WebKit.
;(() => {
  const send = (s) => window.webkit.messageHandlers.gameHost.postMessage(s)
  const mark = (name) => send('step: ' + name + '  ' + Math.round(performance.now()) + ' ms')
  // Only installed in the offscreen verification host. The game and the
  // pixel probes share the native clock so readPixels runs before presentation.
  let callbacks = [],
    steady = false,
    now = 0
  window.requestAnimationFrame = (callback) => callbacks.push(callback)
  window.verifyFrame = () => {
    now = steady ? now + 50 : performance.now()
    const queue = callbacks
    callbacks = []
    for (const callback of queue) callback(now)
  }
  mark('WebKit')
  document.addEventListener('visibilitychange', () => mark(document.visibilityState))
  window.addEventListener('blur', () => mark('blur'))
  window.addEventListener('DOMContentLoaded', () => mark('DOM'))
  window.addEventListener('gameInit', (e) => mark(e.detail))
  window.addEventListener('webglcontextlost', () => send('error: lost WebGL context'), true)
  window.addEventListener('error', (e) => send('error: ' + e.message + ' ' + e.lineno))
  window.addEventListener('unhandledrejection', (e) => send('error: ' + String(e.reason)))
  const error = console.error
  console.error = (...args) => {
    error(...args)
    send('error: ' + args.join(' '))
  }
  const el = (id) => document.getElementById(id)
  const frame = () => new Promise(requestAnimationFrame)
  const until = async (f) => {
    const start = performance.now()
    while (!f()) {
      if (performance.now() - start > 45000)
        throw Error(
          'Timed out waiting for ' +
            f.toString() +
            ' (paused=' +
            !el('pause').hidden +
            ', time=' +
            el('time').textContent +
            ', count=' +
            el('total').textContent +
            ')',
        )
      await frame()
    }
  }
  const key = (code) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code }))
    window.dispatchEvent(new KeyboardEvent('keyup', { code }))
  }
  async function pixels() {
    const gl = el('viewport').getContext('webgl2')
    const w = gl.drawingBufferWidth,
      px = new Uint8Array(w * 4)
    for (let i = 0; i < 20; i++) {
      await frame()
      if (i === 0) mark('sampling')
      gl.readPixels(0, Math.floor(gl.drawingBufferHeight * 0.43), w, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
      let sum = 0
      for (let j = 1; j <= 4; j++) {
        const x = 4 * Math.floor((j * w) / 5)
        sum += px[x] + px[x + 1] + px[x + 2]
      }
      if (sum > 35) {
        mark('pixels')
        return sum
      }
    }
    throw Error('no visible WebGL pixels')
  }
  window.addEventListener('load', async () => {
    mark('loaded')
    // A hidden WKWebView suspends the CSS animation timeline. Only the
    // verifier uses instantaneous fades. The game still controls the cut.
    el('cut').style.transition = 'none'
    el('loading').style.transition = 'none'
    await until(() => !el('play').disabled)
    mark('playable')
    const ids = el('viewport').dataset.models.split(', ')
    if (
      ![
        'patrol',
        'wreck',
        'apartment',
        'hospital',
        'tower',
        'broadcast',
        'zombie',
        'neighbor',
        'clerk',
        'flask',
        'fruit',
        'crate',
        'provisions',
        'barrier',
        'refuse',
        'runner',
        'signal',
        'hunter',
        'heavy',
        'low',
        'medkit',
        'torch',
        'pry',
        'rack',
        'cageLamp',
        'tins',
        'ammoBox',
        'transceiver',
      ].every((k) => ids.includes(k))
    )
      throw Error('incomplete local models: ' + ids)
    // The verifier's native slot is in memory. Exercise two real title reloads
    // without reading or modifying the player's preferences.
    if (performance.getEntriesByType('navigation')[0]?.type === 'reload' || history.state) {
      if (!['verify-new', 'verify-resume'].includes(history.state)) throw Error('lost verification stage')
      if (el('continueNorth').hidden) throw Error('missing continue button after title reload')
      key('KeyM')
      steady = true
      const fresh = history.state === 'verify-new'
      mark(history.state)
      el(fresh ? 'north' : 'continueNorth').click()
      await until(() => el('story').dataset.screen === 'brief')
      if (fresh) {
        if (!el('storyBody').textContent.includes('旧存档已保留')) throw Error('missing save warning')
        key('KeyF')
        key('KeyK')
        key('Digit3')
        key('KeyF')
        await frame()
        if (!el('weaponTitle').textContent.includes('钩刃')) throw Error('new run did not craft')
        history.replaceState('verify-resume', '')
        window.desktopPause()
        el('returnTitle').click()
        return
      }
      if (!el('storyBody').textContent.includes('护士推车')) throw Error('checkpoint overwritten')
      if (!el('storyBody').textContent.includes('长、短、短')) throw Error('lost knock on reload')
      key('KeyF')
      await frame()
      if (!el('weaponTitle').textContent.includes('重锤') || el('total').textContent !== '52')
        throw Error('resume lost equipment or supplies')
      key('KeyN')
      key('ArrowRight')
      if (!document.querySelector('.wmSend').disabled) throw Error('lost radio orders on resume')
      key('KeyN')
      send(
        'ok: world forecast, radio resume, 44 models, combat, CCTV timeline, tape splice, live signal, Echo ending, ward, title reload, protected checkpoint and resume',
      )
      return
    }
    send('step: title ' + (await pixels()))
    el('bestiary').click()
    for (let i = 1; i <= 9; i++) {
      key('Digit' + i)
      await frame()
      if (
        el('guideTitle').textContent !==
        ['巡线员', '寻声者', '调度员', '霜裂者', '破门工', '鸣哨人', '追迹者', '伏地者', '冻核清道夫'][i - 1]
      )
        throw Error('guide missing')
      send('step: ' + el('guideTitle').textContent + ' ' + (await pixels()))
    }
    key('Digit8')
    for (const action of ['爬行', '攻击', '受击', '待机']) {
      key('Space')
      await frame()
      if (!el('guidePose').textContent.includes(action)) throw Error('missing animation: ' + action)
    }
    for (const id of ['prevActor', 'nextActor', 'guideZoom', 'guidePose', 'guideExit']) {
      const button = el(id)
      const rect = button.getBoundingClientRect()
      if (document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) !== button)
        throw Error('covered guide control: ' + id)
    }
    el('guideExit').click()
    await frame()
    key('KeyM')
    const received = []
    const probeKey = (e) => {
      if (e.code === 'KeyW') received.push([e.type, e.defaultPrevented])
    }
    window.addEventListener('keydown', probeKey)
    window.addEventListener('keyup', probeKey)
    send('testKey')
    await until(() => received.length >= 2)
    window.removeEventListener('keydown', probeKey)
    window.removeEventListener('keyup', probeKey)
    if (
      received.length !== 2 ||
      received[0][0] !== 'keydown' ||
      !received[0][1] ||
      received[1][0] !== 'keyup'
    )
      throw Error('native key routing')
    send('step: native key down/repeat/up consumed')
    el('play').click()
    await until(() => !el('prompt').hidden)
    mark('aim')
    key('KeyF')
    await until(() => el('total').textContent === '64')
    key('KeyJ')
    if (el('story').hidden || !el('storyBody').textContent.includes('周守义')) throw Error('receipt')
    const remaining = el('time').textContent
    await frame()
    if (el('time').textContent !== remaining) throw Error('journal timer')
    key('KeyJ')
    send('step: store ' + (await pixels()))
    window.desktopPause()
    if (el('pause').hidden) throw Error('pause')
    el('resume').click()
    key('KeyT')
    await until(() => el('cut').classList.contains('show'))
    mark('cut')
    await until(
      () => el('time').textContent.includes('°') && getComputedStyle(el('cut')).visibility === 'hidden',
    )
    send('step: home ' + (await pixels()))
    for (const [event, title] of [
      ['testCola', '冰可乐'],
      ['testDoor', '入户防盗门'],
      ['testMonitor', '楼道监控'],
    ]) {
      send(event)
      await until(() => el('subject').textContent === title && !el('prompt').hidden)
      key('KeyF')
      send('step: ' + title)
    }
    await until(() => el('hud').classList.contains('watch'))
    for (const n of [4, 3, 2]) {
      key('Digit' + n)
      await frame()
      key('Space')
      await frame()
    }
    if (!el('feedback').textContent.includes('时间线已拼合')) throw Error('CCTV replay')
    key('Digit1')
    await frame()
    key('Space')
    send('step: monitor ' + (await pixels()))
    key('KeyF')
    await until(() => el('progress').textContent.includes('按 F 接听'))
    key('KeyB')
    if (el('story').dataset.screen !== 'packing') throw Error('packing')
    key('KeyB')
    key('KeyQ')
    if (el('story').dataset.screen !== 'call') throw Error('radio')
    key('Digit3')
    key('ArrowRight')
    key('ArrowLeft')
    key('ArrowLeft')
    key('Digit2')
    if (!el('storyBody').textContent.includes('是回音')) throw Error('accepted a recording')
    key('Digit1')
    if (!el('storyBody').textContent.includes('已核实')) throw Error('missed live signal')
    key('Digit2')
    await until(() => el('progress').textContent.includes('按 F 下楼'))
    key('KeyG')
    await until(
      () => el('chapter').textContent.includes('第七夜') && el('cut').classList.contains('show') === false,
    )
    if (
      el('viewport').dataset.effects !== '3' ||
      ![
        'chair',
        'deskLamp',
        'register',
        'cam',
        'cart',
        'handtruck',
        'stove',
        'lampPost',
        'megaphone',
        'barrel',
        'junction',
        'generator',
        'tools',
        'fuel',
        'pallet',
        'wrench',
      ].every((id) => el('viewport').dataset.models.split(', ').includes(id))
    )
      throw Error('depot assets missing')
    send('step: depot and particle maps ' + (await pixels()))
    if (el('total').textContent !== '64') throw Error('stock not carried over')
    // Deterministic walking on the verifier's clock. All input still goes through
    // the production camera, raycaster, targeting ranges and collision checks.
    steady = true
    const walk = async (code, frames) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code }))
      for (let i = 0; i < frames; i++) await frame()
      window.dispatchEvent(new KeyboardEvent('keyup', { code }))
      await frame()
    }
    const turn = async (x, y) => {
      window.desktopMove(x, y)
      await frame()
      await frame()
    }
    const use = async (name, code = 'KeyF') => {
      if (el('prompt').hidden || !el('subject').textContent.includes(name))
        throw Error(
          'aimed at ' + (el('prompt').hidden ? 'nothing' : el('subject').textContent) + ' expected ' + name,
        )
      key(code)
      await frame()
      await frame()
      mark(name)
    }
    await walk('KeyW', 25)
    await turn(-365, 25)
    await use('备用电芯', 'KeyF')
    await turn(365, -25)
    await walk('KeyW', 5)
    await walk('KeyD', 14)
    await turn(230, 17)
    await use('应急配电柜')
    if (el('story').dataset.screen !== 'loop') throw Error('broadcast')
    key('Digit2')
    if (el('story').dataset.screen !== 'splice') throw Error('missing tape editor')
    await until(() => el('tapeTrack').dataset.ready === 'true')
    key('Space')
    if (!el('playTape').textContent.includes('停止')) throw Error('missing tape playback')
    key('KeyF')
    if (el('story').dataset.screen !== 'splice') throw Error('accepted scrambled tape')
    for (const code of ['Digit2', 'ArrowLeft', 'Digit4', 'ArrowLeft', 'ArrowLeft', 'KeyF']) key(code)
    if (el('story').dataset.screen !== 'original') throw Error('master tape')
    key('Space')
    await frame()
    send('step: power ' + (await pixels()))
    await use('水泵')
    await turn(-84, 0)
    await use('供暖')
    await turn(166, 0)
    await use('货梯')
    if (el('health').hidden) throw Error('escape timer not running')
    window.desktopPause()
    const stamp = el('time').textContent
    await frame()
    if (stamp !== el('time').textContent) throw Error('pause timer')
    el('resume').click()
    steady = false
    await frame()
    steady = true
    await turn(-312, -17)
    await walk('KeyA', 14)
    await walk('KeyW', 23)
    await turn(-451, 31)
    await use('急救箱', 'KeyF')
    await turn(451, -31)
    await walk('KeyS', 48)
    await turn(1409, 0)
    await use('14F')
    if (el('decision').hidden) throw Error('choice missing')
    key('Digit3')
    await until(() => el('objective').textContent.includes('回声'))
    if (el('story').hidden || el('story').dataset.screen !== 'ending') throw Error('epilogue')
    key('KeyF')
    await until(() => el('total').textContent === '52')
    send('step: dawn ' + (await pixels()))
    await turn(195, 175)
    await use('拉环戒指')
    key('KeyG')
    await until(() => el('story').dataset.screen === 'brief')
    if (!el('storyBody').textContent.includes('回声')) throw Error('ending carryover')
    if (!el('storyBody').textContent.includes('长、短、短')) throw Error('missing night signal')
    key('KeyF')
    await frame()
    await walk('KeyW', 19)
    await use('值班台')
    if (!el('progress').textContent.includes('护士推车')) throw Error('north step')
    key('KeyN')
    if (el('story').dataset.screen !== 'world' || document.querySelectorAll('.wmSite').length !== 5)
      throw Error('rescue radio map')
    key('ArrowRight')
    key('Digit3')
    if (!document.querySelector('.wmOutcome').textContent.includes('供热站'))
      throw Error('missing adjacent station forecast')
    key('Digit1')
    key('KeyF')
    if (!el('story').hidden) throw Error('radio dispatch')
    await frame()
    await frame()
    key('KeyJ')
    if (!el('storyBody').textContent.includes('已存到本机')) throw Error('checkpoint')
    key('KeyJ')
    await turn(-700, 0)
    key('KeyR')
    if (!el('feedback').textContent.includes('投出')) throw Error('bait')
    key('Space')
    if (!el('feedback').textContent.includes('推挡')) throw Error('shove')
    send('step: north ' + (await pixels()))
    key('KeyK')
    if (el('story').dataset.screen !== 'forge') throw Error('workshop')
    key('Digit2')
    key('Digit5')
    key('KeyF')
    await frame()
    if (!el('weaponTitle').textContent.includes('重锤')) throw Error('assembly')
    key('KeyZ')
    await frame()
    if (el('swingMeter').style.transform === 'scaleX(1)') throw Error('strike')
    mark('return to title after crafting')
    history.replaceState('verify-new', '')
    window.desktopPause()
    el('returnTitle').click()
  })
})()
