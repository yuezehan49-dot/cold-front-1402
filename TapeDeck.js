import { decodeEmbedded } from './Embedded.js'

// Four cuts of the same dry dialogue. Use sample time for both drawing and playback.
export const cuts = [
  [0, 1.56, '剪到“门”字。'],
  [1.56, 3.1, '她最疼这孩子。'],
  [3.1, 5.27, '等她出去找人，你把门带上。'],
  [5.27, 6.91, '先搬空一四零二。'],
]
const hints = [
  '先找贺川交代怎么剪带的那一句。',
  '剪完以后，他解释为什么这句话能骗到我。',
  '下一句说我离开后，谁来关门。',
  '最后才是他要搬空的门牌号。',
]
export class Splice {
  constructor() {
    this.reset()
  }
  reset() {
    this.order = [2, 0, 3, 1]
    this.selected = 0
  }
  move(from, to) {
    if (![from, to].every((n) => Number.isInteger(n) && n >= 0 && n < this.order.length)) return false
    this.order.splice(to, 0, ...this.order.splice(from, 1))
    this.selected = to
    return true
  }
  get mistake() {
    return this.order.findIndex((id, i) => id !== i)
  }
  get solved() {
    return this.mistake < 0
  }
}
const $ = (id) => document.getElementById(id)
export class TapeDeck {
  edit = new Splice()
  sources = []
  async load() {
    try {
      const embedded = $('sound-archive')
      const bytes = embedded
        ? decodeEmbedded(embedded)
        : await (await fetch('./audio/archive.wav')).arrayBuffer()
      this.buffer = await this.sound.ctx.decodeAudioData(bytes)
      if (this.active) this.draw()
    } catch {
      if (this.active) this.message('录音不可用，可根据片段字幕继续。')
    }
  }
  open(panel, finish) {
    this.sound = panel.sound
    this.finish = finish
    this.active = true
    panel.show(
      'splice',
      'B1　/　广播录音柜　　 母带 02',
      '谁剪掉了后半句？',
      '<div class="cutCaption">小满　“遥遥姐，开门<span>以前，要先看猫眼！你又忘啦？”</span></div>' +
        '<div class="tapeHead"><b>贺川　/　录音未停</b><span id="tapeTime">00.00　/　06.91 s</span></div>' +
        '<div id="tapeTrack" aria-label="四段磁带，拖动可调整顺序"></div>' +
        '<div id="tapeNote" role="status"></div>' +
        '<div class="tapeBar"><button id="rewind">重排 R</button><button id="playTape">▶ 连播　空格</button><button id="joinTape">接带　F</button></div>',
      '拖动波形换位，单击试听　 ·　1–4 选段试听　 ·　← → 移动所选片段',
    )
    const track = $('tapeTrack')
    this.nodes = cuts.map(([start, end, words], i) => {
      const b = document.createElement('button')
      b.className = 'tapeCut'
      b.innerHTML =
        '<small></small><canvas width="384" height="112"></canvas><span>' + words + '</span><i></i>'
      b.onpointerdown = (e) => {
        if (e.button !== 0 || this.drag) return
        this.stop()
        e.preventDefault()
        b.setPointerCapture(e.pointerId)
        this.drag = {
          id: e.pointerId,
          x: e.clientX,
          from: this.edit.order.indexOf(i),
          to: this.edit.order.indexOf(i),
        }
        this.edit.selected = this.drag.from
        this.paint()
        b.classList.add('grabbing')
      }
      b.onpointermove = (e) => {
        const d = this.drag
        if (d?.id !== e.pointerId) return
        const step = track.getBoundingClientRect().width / 4
        const dx = Math.max(-d.from * step, Math.min((3 - d.from) * step, e.clientX - d.x))
        d.to = d.from + Math.round(dx / step)
        this.edit.order.forEach((item, j) => {
          const delta =
            j === d.from ? dx : j > d.from && j <= d.to ? -step : j < d.from && j >= d.to ? step : 0
          this.nodes[item].style.transform = 'translateX(' + delta + 'px)'
        })
      }
      b.onpointerup = (e) => {
        const d = this.drag
        if (d?.id !== e.pointerId) return
        this.cancelDrag()
        if (d.to === d.from) this.play(d.from)
        else this.move(d.from, d.to)
      }
      b.onlostpointercapture = b.onpointercancel = () => this.cancelDrag()
      b.onclick = (e) => {
        if (!e.detail) this.play(this.edit.order.indexOf(i))
      }
      track.append(b)
      return b
    })
    $('rewind').onclick = () => this.input('KeyR')
    $('playTape').onclick = () => this.input('Space')
    $('joinTape').onclick = () => this.input('KeyF')
    this.paint()
    this.message('听清剪辑指令，接上动机、关门和最后的地址。')
    if (this.buffer) this.draw()
    else this.load()
  }
  cancelDrag() {
    this.drag = null
    for (const b of this.nodes) {
      b.classList.remove('grabbing')
      b.style.transform = ''
    }
  }
  paint() {
    this.edit.order.forEach((id, i) => {
      const b = this.nodes[id],
        selected = i === this.edit.selected
      b.style.order = i
      b.setAttribute('aria-pressed', selected)
      b.querySelector('small').textContent =
        '0' + (i + 1) + '　/　' + (cuts[id][1] - cuts[id][0]).toFixed(2) + 's'
    })
  }
  draw() {
    const samples = this.buffer.getChannelData(0),
      hz = this.buffer.sampleRate
    this.nodes.forEach((b, i) => {
      const [s, e] = cuts[i],
        ctx = b.querySelector('canvas').getContext('2d')
      ctx.clearRect(0, 0, 384, 112)
      ctx.fillStyle = '#9ee9d3'
      const stride = ((e - s) * hz) / 96
      for (let j = 0; j < 96; j++) {
        let peak = 0
        const a = Math.floor(s * hz + stride * j)
        for (let k = a; k < a + stride; k++) peak = Math.max(peak, Math.abs(samples[k] || 0))
        const h = 1 + Math.min(54, Math.sqrt(peak) * 65)
        ctx.fillRect(4 * j, 56 - h, 2.8, 2 * h)
      }
    })
    $('tapeTrack').dataset.ready = 'true'
  }
  message(copy) {
    $('tapeNote').textContent = copy
  }
  stop() {
    for (const src of this.sources) src.stop()
    this.sources = []
    cancelAnimationFrame(this.animation)
    for (const node of this.nodes) node.classList.remove('listening')
    $('playTape').textContent = '▶ 连播　空格'
    $('tapeTime').textContent = '00.00　/　06.91 s'
  }
  play(single) {
    this.stop()
    if (single !== undefined) {
      this.edit.selected = single
      this.paint()
    }
    const ctx = this.sound.ctx
    if (!this.buffer || !ctx) return this.message('可先按字幕调整顺序。')
    const start = ctx.currentTime + 0.03
    let total = 0
    const spans = []
    this.edit.order.forEach((id, i) => {
      if (single !== undefined && i !== single) return
      const [a, b] = cuts[id]
      const src = ctx.createBufferSource()
      src.buffer = this.buffer
      src.connect(this.sound.master)
      src.start(start + total, a, b - a)
      this.sources.push(src)
      spans.push({ id, start: total, end: total + b - a })
      total += b - a
    })
    $('playTape').textContent = '■ 停止　空格'
    const first = this.sources[0]
    const tick = () => {
      if (!this.active || this.sources[0] !== first) return
      const t = Math.max(0, ctx.currentTime - start)
      if (t >= total) {
        this.stop()
        return
      }
      $('tapeTime').textContent =
        t.toFixed(2).padStart(5, '0') + '　/　' + total.toFixed(2).padStart(5, '0') + ' s'
      for (const { id, start, end } of spans) {
        const b = this.nodes[id]
        b.classList.toggle('listening', t >= start && t < end)
        b.style.setProperty('--play', (100 * (t - start)) / (end - start) + '%')
      }
      this.animation = requestAnimationFrame(tick)
    }
    tick()
  }
  move(from, to) {
    this.stop()
    if (this.edit.move(from, to)) {
      this.sound.play('pack', 0.13)
      this.paint()
      this.message('已移动到第 ' + (to + 1) + ' 段。空格听整盘，F 检查接缝。')
    }
  }
  input(code) {
    if (this.drag) return
    if (/^(Digit|Numpad)[1-4]$/.test(code)) return this.play(+code.at(-1) - 1)
    if (code === 'Space') return this.sources.length ? this.stop() : this.play()
    if (['ArrowLeft', 'ArrowRight'].includes(code))
      return this.move(this.edit.selected, this.edit.selected + (code === 'ArrowLeft' ? -1 : 1))
    if (code === 'KeyR') {
      this.stop()
      this.edit.reset()
      this.paint()
      this.message('已退回最初的四段。')
      return
    }
    if (!['KeyF', 'Enter', 'NumpadEnter'].includes(code)) return
    this.stop()
    this.sound.relay(this.edit.solved)
    if (!this.edit.solved) {
      this.edit.selected = this.edit.mistake
      this.paint()
      return this.message('第 ' + (this.edit.mistake + 1) + ' 段接不上。' + hints[this.edit.mistake])
    }
    this.active = false
    this.finish()
  }
}
