import { FieldOperation } from './FieldOperation.js'
const modes = [
  null,
  [
    '南街中继器',
    '老周',
    '车载广播里有两个人在抢话。对准手抄频点，每听清一个，就把它锁住。',
    '← → 微调 0.2　 ↑ ↓ 粗调 2.0　 F 锁定',
  ],
  [
    '供热管网',
    '检修员',
    '红、蓝、白。等指针进入浅色区域再拧扳手，别让管壁再裂一次。',
    'F 锁阀　 /　 错过可等下一次',
  ],
  [
    '塔顶回波',
    '林遥',
    '我把低、高、中三段回波拆开，里面藏着三串敲击。等对面停下，照原样敲回去。',
    '← 短敲　 → 长敲　 R 重播',
  ],
  [
    '桥面联动试验',
    '老周',
    '把三段桥面升到同一条白线。每次升起选中段和右边一段，西段连着东段。到顶再升会回到底部。',
    '1 东段　 2 中段　 3 西段　 R 复位',
  ],
]
const el = (id) => document.getElementById(id)
const fmt = (n) => (n / 10).toFixed(1)
export class Instruments {
  open(panel, run) {
    this.op = new FieldOperation(run.leg)
    this.sound = panel.sound
    this.beat = -1
    const [name, who, line, keys] = modes[run.leg]
    panel.show(
      'instrument',
      '北岸来信　 /　 ' + name,
      run.current.verb,
      '<div class="quote"><b>' +
        who +
        '</b><span>' +
        line +
        '</span></div>' +
        '<canvas id="device" width="1200" height="376"></canvas><div id="deviceTip"></div>',
      '<span>' + keys + '</span><span><kbd>J</kbd>返回</span>',
    )
    this.draw()
  }
  update(dt) {
    const op = this.op
    if (op.leg !== 2 && op.leg !== 3) return
    op.tick(dt)
    if (op.leg === 3 && op.showing) {
      const i = Math.floor(op.elapsed / 0.76)
      if (i !== this.beat && i < op.pattern.length) {
        this.beat = i
        this.knock(op.pattern[i])
      }
    }
    this.draw()
  }
  knock(n) {
    this.sound.play('woodhit', 0.32, n === 1 ? 1.12 : 0.58)
    if (n === 2) this.sound.hiss(224, 102, 0.57, 0.23, 0, true, 0.8)
  }
  press(code) {
    const op = this.op,
      prev = op.stage
    const result = op.input(code)
    if (!result) return
    if (op.leg === 3 && (result === 'tap' || result === 'pass' || result === 'done'))
      this.knock(['ArrowLeft', 'KeyA'].includes(code) ? 1 : 2)
    if (result !== 'move' && op.leg !== 3) this.sound.relay(result !== 'miss')
    if (result === 'done') return true
    if (prev !== op.stage || result === 'miss' || result === 'repeat') this.beat = -1
    this.draw()
    return false
  }
  draw() {
    const op = this.op,
      c = el('device').getContext('2d')
    const ink = '#c9f3e8',
      mint = '#78e8cf',
      gold = '#f5bb74',
      dim = '#668785',
      line = '#335050'
    function rect(x, y, w, h, col) {
      c.fillStyle = col
      c.fillRect(x, y, w, h)
    }
    function label(t, x, y, size = 28, color = ink, align = 'left') {
      c.fillStyle = color
      c.font = '600 ' + size + 'px "SF Mono",monospace'
      c.textAlign = align
      c.fillText(t, x, y)
    }
    rect(0, 0, 1200, 376, '#071a20')
    for (let i = 0; i <= 40; i++) rect(i * 30, 0, 1, 376, '#10282f')
    for (let i = 0; i <= 13; i++) rect(0, i * 30, 1200, 1, '#10282f')
    const step = op.stage
    label(
      [
        '',
        'FM　/　信号分离',
        'BAR　/　锁压',
        ['低频', '高频', '中频'][step] + '　/　回波',
        '北岸大桥　/　联动千斤顶',
      ][op.leg],
      50,
      58,
      29,
      mint,
    )
    if (op.leg !== 4)
      for (let i = 0; i < 3; i++) rect(904 + i * 83, 36, 72, 12, i < step ? mint : i === step ? gold : line)
    let tip = ''
    if (op.leg === 1 || op.leg === 2) {
      const radio = op.leg === 1,
        x = (n) => 64 + (radio ? (n - 860) / 220 : n / 100) * 1072
      const value = radio ? op.dial : op.needle,
        target = op.target
      const good = radio ? value === target : Math.abs(value - target) <= op.tolerance
      label(
        radio ? fmt(value) + ' MHz' : String(Math.round(value)).padStart(2, '0') + ' %',
        51,
        144,
        58,
        good ? mint : ink,
      )
      label(
        radio ? '目标　' + fmt(target) + ' MHz' : ['红　/　泄压', '蓝　/　回流', '白　/　进水'][step],
        1144,
        143,
        39,
        gold,
        'right',
      )
      const width = radio ? 5 : op.tolerance * 10.72
      rect(x(target) - width, 182, width * 2, 85, '#336659')
      rect(x(target) - width, 181, width * 2, 4, mint)
      for (let i = 0; i <= 100; i++) {
        const pos = 64 + i * 10.72
        rect(pos, 269 - (i % 5 === 0 ? 48 : 20), 2, i % 5 === 0 ? 48 : 20, dim)
        if (i % 20 === 0) label(radio ? fmt(860 + i * 2.2) : i, pos, 330, 24, dim, 'center')
      }
      rect(x(value) - 4, 172, 8, 116, good ? mint : gold)
      tip = good
        ? '已对准，按 F 锁定。'
        : radio
          ? '接收顺序　103.2 → 87.6 → 91.4 MHz'
          : '保持压力　/　浅色区内按 F'
    } else if (op.leg === 3) {
      const i = Math.floor(op.elapsed / 0.76)
      label(op.showing ? '接收中　·　请记住长短' : '轮到你了　·　按顺序回应', 52, 131, 39, gold)
      op.pattern.forEach((n, k) => {
        const x = 62 + k * 217
        rect(x, 284, 183, 3, line)
        if ((op.showing && k <= i) || k < op.entered.length || op.errors >= 2) {
          const color = k < op.entered.length ? mint : op.showing && k === i ? gold : dim
          rect(x, 195, n === 1 ? 48 : 168, 48, color)
          label(n === 1 ? '短' : '长', x, 334, 26, color)
        } else label('?', x, 240, 42, dim)
      })
      tip = op.showing ? '等回波停止再输入。' : '← 短敲，→ 长敲。按 R 可再听一遍。'
    } else {
      rect(52, 120, 1096, 4, ink)
      op.levels.forEach((v, i) => {
        const x = 70 + 360 * i,
          y = 120 + v * -46 + 138
        rect(x + 127, y + 8, 78, 296 - y, dim)
        rect(x, y, 330, 24, v === 3 ? mint : gold)
        for (let j = 0; j < 4; j++) rect(x + 18 + j * 83, y + 5, 34, 4, '#0b2834')
        label(
          i + 1 + '　' + ['东段', '中段', '西段'][i] + '　' + v + '/3',
          x + 165,
          349,
          30,
          v === 3 ? mint : ink,
          'center',
        )
      })
      tip = '东带中，中带西，西带东。三段全部到 3 时自动锁定。'
    }
    const status = op.tip || tip
    if (el('deviceTip').textContent !== status) el('deviceTip').textContent = status
  }
}
