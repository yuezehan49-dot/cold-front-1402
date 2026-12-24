import { stations, population, orders, receiver } from './WorldModel.js'

const node = (id) => document.getElementById(id)
const pct = (x) => Math.floor(x) + '%'
const round = Math.round
const num = (n) => String(n).padStart(2, '0')
const points = [
  [79, 250],
  [191, 158],
  [306, 205],
  [409, 85],
  [537, 148],
]
const names = stations.map((s) => s.name)
const route =
  'M79 250 L119 210 H139 L191 158 H238 L285 205 H306 L351 160 V115 L381 85 H409 L446 122 H511 L537 148'
const river = 'M-25 150 Q75 98 110 125 C190 180 70 320 248 282 S372 160 477 191 S520 295 651 236'

// Static street blocks stay fixed as the fronts, crew positions and routes change.
function baseMap() {
  let blocks = ''
  let seed = 170
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let x = -100; x < 750; x += 41) {
    for (let y = -130; y < 490; y += 30) {
      if (rand() < 0.14) continue
      const w = 7 + Math.round(rand() * 18)
      blocks +=
        '<path d="M' +
        x +
        ' ' +
        y +
        'h' +
        w +
        'v22h-' +
        w +
        'z m' +
        (w + 3) +
        ' 0h' +
        (32 - w) +
        'v22h-' +
        (32 - w) +
        'z" fill="' +
        (rand() < 0.55 ? '#27434a' : '#1c353e') +
        '"/>'
    }
  }
  const contours = Array.from(
    { length: 11 },
    (_, i) =>
      '<path d="M-20 ' +
      (38 + i * 7) +
      ' C73 ' +
      (29 + i * 8) +
      ' 60 ' +
      (-24 + i * 10) +
      ' 183 ' +
      (12 + i * 8) +
      ' S278 ' +
      (72 + i * 5) +
      ' 334 -20"/>',
  ).join('')
  return (
    '<defs><pattern id="wmGrid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M0 40V0H40" stroke="#c5ffef" fill="none" opacity=".12"/></pattern>' +
    '<radialGradient id="wmSnow"><stop stop-color="#b0dfff" stop-opacity=".82"/><stop offset="1" stop-color="#75c5f1" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="wmCrowd"><stop stop-color="#ff7049" stop-opacity=".76"/><stop offset="1" stop-color="#ff6439" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="620" height="350" fill="#10252d"/><g transform="rotate(-16 310 172)">' +
    blocks +
    '</g>' +
    '<g fill="none" stroke="#80ada6" opacity=".22">' +
    contours +
    '<g transform="translate(620 350) rotate(180)">' +
    contours +
    '</g></g>' +
    '<path d="' +
    river +
    '" fill="none" stroke="#42616a" stroke-width="35"/><path d="' +
    river +
    '" fill="none" stroke="#092029" stroke-width="31"/>' +
    '<path d="' +
    river +
    '" fill="none" stroke="#87ccdc" opacity=".42" stroke-width="1.5" stroke-dasharray="9 10"/>' +
    '<rect width="620" height="350" fill="url(#wmGrid)"/><text x="389" y="232" font-size="12" letter-spacing="6" fill="#89aebb" transform="rotate(-14 389 232)">北岸江</text>' +
    '<path d="M577 56l8-22 8 22-8-6z" fill="#abe6da"/><text x="585" y="26" fill="#abe6da" text-anchor="middle" font-size="12">N</text>'
  )
}
let terrain
function drawMap(world, focus, here) {
  terrain ??= baseMap()
  let haze = '',
    links = '',
    markers = ''
  for (const [i, z] of world.zones.entries()) {
    const [x, y] = points[i],
      active = i === focus,
      safe = z.progress >= 100
    const c = safe ? '#97f2c8' : world.read(i).blocked ? '#ff9976' : z.guided ? '#aee0ff' : '#ffdb95'
    const dy = i === 1 || i === 4 ? -66 : 34
    haze +=
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ')"><ellipse cy="-26" rx="135" ry="117" fill="url(#wmSnow)" opacity="' +
      z.snow / 115 +
      '"/>' +
      '<circle r="' +
      (14 + z.crowd * 0.69) +
      '" fill="url(#wmCrowd)"/><circle r="' +
      (11 + z.crowd * 0.46) +
      '" stroke="#ff9273" opacity=".7" stroke-dasharray="2 5" fill="none"/></g>'
    if (z.decoy) {
      const [a, b] = points[receiver(i)]
      links +=
        '<path class="wmPulse" d="M' +
        x +
        ' ' +
        y +
        ' Q' +
        (x + a) / 2 +
        ' ' +
        (Math.min(y, b) - 34) +
        ' ' +
        a +
        ' ' +
        b +
        '" stroke="#ff936f" stroke-dasharray="7 5" stroke-width="3" fill="none"/>'
    }
    markers +=
      '<g data-station="' +
      i +
      '" transform="translate(' +
      x +
      ' ' +
      y +
      ')" class="wmSite" role="button" aria-label="' +
      names[i] +
      '">' +
      '<path d="M0 0V' +
      (dy + 16) +
      '" stroke="' +
      (active ? '#f2fcfd' : '#a0bfc3') +
      '" stroke-width="1.5"/>' +
      (active
        ? '<circle r="22" stroke="#f6feff" fill="none" stroke-width="2"/><circle r="26" stroke="#cfffef" fill="none" stroke-dasharray="1 6" stroke-width="3"/>'
        : '') +
      '<circle r="12" fill="#142931" stroke="' +
      c +
      '" stroke-width="2.5"/><circle r="5" fill="' +
      c +
      '"/>' +
      (i === here ? '<path d="M-7 0L7 0L0 9Z" fill="#fff" transform="translate(0 -28)"/>' : '') +
      '<rect x="-54" y="' +
      dy +
      '" width="108" height="39" rx="3" fill="' +
      (active ? '#b1f2df' : '#07171e') +
      '" stroke="' +
      (active ? '#beffed' : '#6f919a') +
      '"/>' +
      '<text y="' +
      (dy + 16) +
      '" text-anchor="middle" font-weight="700" font-size="14.7" fill="' +
      (active ? '#072726' : '#f3fbfd') +
      '">' +
      names[i] +
      '</text>' +
      '<text y="' +
      (dy + 32) +
      '" text-anchor="middle" font-size="12.7" fill="' +
      (active ? '#144945' : c) +
      '">' +
      (safe ? '全员安全' : world.read(i).blocked || world.read(i).weather + ' · ' + pct(z.progress)) +
      '</text></g>'
  }
  return (
    '<svg viewBox="0 0 620 350" aria-label="北岸五站实况图">' +
    terrain +
    haze +
    '<path d="' +
    route +
    '" stroke="#08202a" fill="none" stroke-width="7"/><path d="' +
    route +
    '" stroke="#b5e5de" fill="none" stroke-width="2.5" stroke-dasharray="8 4"/>' +
    links +
    markers +
    '</svg>'
  )
}
const plans = [
  '',
  '发送路线，带队通过路口。电台声会引来尸群。',
  '供暖 60 秒，减缓失温，帮助队员穿过风雪。',
  '',
]
function row(label, now, baseline, after, style = '', format = round) {
  return (
    '<div class="wmRow ' +
    style +
    '"><span>' +
    label +
    '</span><span>' +
    format(now) +
    '</span><span>' +
    format(baseline) +
    '</span><b>' +
    format(after) +
    '</b></div>'
  )
}
export class WorldRadio {
  open(panel, world, here, stock, kit, done) {
    Object.assign(this, { panel, world, here, stock, kit, done, focus: here, order: 1, horizon: 30 })
    this.show()
    panel.editPointer(true)
  }
  show() {
    const { world, here, focus: i, stock, kit, horizon, order } = this
    const station = stations[i],
      z = world.zones[i],
      c = world.read(i)
    const err = world.unavailable(i, order, stock, kit)
    const active = world.conflict(i, order)
    const baseline = world.predict(i, 0, horizon)
    const after = active ? baseline : world.predict(i, order, horizon)
    const b = baseline.zones[i],
      a = after.zones[i],
      j = receiver(i)
    const costs = ['', '免费', '1 件物资', '1 个零件']
    const destination =
      names[j] + '压力 ' + Math.floor(baseline.zones[j].crowd) + ' → ' + Math.floor(after.zones[j].crowd)
    const mode =
      order === 3
        ? '诱导 30 秒 · ' + destination + (after.read(j).blocked === '尸群封路' ? '（封路）' : '')
        : plans[order]
    const reason = active ? active + '，显示当前安排的结果。' : mode
    const timeline = [15, 30, 60]
      .map(
        (h) => '<button data-time="' + h + '" aria-pressed="' + (h === horizon) + '">+' + h + ' 秒</button>',
      )
      .join('')
    const buttons = [1, 2, 3]
      .map(
        (k) =>
          '<button data-plan="' +
          k +
          '" aria-pressed="' +
          (k === order) +
          '"><small>0' +
          k +
          '</small>' +
          orders[k] +
          '<em>' +
          costs[k] +
          '</em></button>',
      )
      .join('')
    const current = world.zones
      .map((s, n) =>
        s.stove || s.decoy
          ? names[n] +
            (s.stove ? ' 供暖 ' + s.stove + '秒' : '') +
            (s.decoy ? ' 诱导至' + names[receiver(n)] + ' ' + s.decoy + '秒' : '')
          : '',
      )
      .filter(Boolean)
    const content =
      '<div class="wmTop"><b>北岸电台</b><span>外勤救援　<strong>' +
      world.safe +
      ' / ' +
      population +
      '</strong> 人安全</span><span>物资 ' +
      stock.total +
      '　零件 ' +
      kit.parts +
      '</span><button data-close="1">返回　×</button></div>' +
      '<div class="wmGrid"><div><div class="wmMap">' +
      drawMap(world, i, here) +
      '</div>' +
      '<div class="wmLegend"><span>▼ 所在地</span><span>风雪</span><span>尸群</span><span>线路 · 撤离进度</span></div>' +
      '<div class="wmNotes">' +
      (current.length ? current.join('　') : '各队探路至 50% 后等待指引。每救出一队，获得 1 个零件。') +
      '<br>' +
      (c.blocked === '风雪避险'
        ? '风雪迫使队员停下。试试临时供暖，或等风雪减弱。'
        : '本站噪声 ' + round(z.sound) + '　·　奔跑和撞击吸引尸群，压力达到 70 时封路。') +
      '</div></div>' +
      '<div class="wmDetail"><div class="wmHead"><b>' +
      station.name +
      '</b><span>' +
      c.weather +
      '　' +
      c.temp +
      '°C</span></div>' +
      '<div class="wmCrew">' +
      station.crew +
      ' · ' +
      station.people +
      ' 人　' +
      c.status +
      '</div>' +
      '<div class="wmTime"><span>预演时长</span>' +
      timeline +
      '</div>' +
      '<div class="wmRow wmColumns"><span>区域状态</span><span>现在</span><span>不干预</span><b>执行后</b></div>' +
      row('风雪', z.snow, b.snow, a.snow) +
      row('供暖', z.heat, b.heat, a.heat) +
      row('尸群压力', z.crowd, b.crowd, a.crowd, 'wmRisk', Math.floor) +
      row('撤离进度', z.progress, b.progress, a.progress, '', pct) +
      '<div class="wmPlans">' +
      buttons +
      '</div><div class="wmOutcome" role="status">' +
      reason +
      '<br>预计' +
      horizon +
      '秒后 · ' +
      after.read(i).status +
      '</div>' +
      '<button class="wmSend" data-send="1" ' +
      (err ? 'disabled' : '') +
      '>' +
      (err || 'F　发送指令 · ' + orders[order]) +
      '</button></div></div>'
    const story = node('story')
    const top = this.panel.screen === 'world' ? story.scrollTop : 0
    this.panel.show(
      'world',
      'FM 103.2　 /　 世界模型　　　 ' +
        num(Math.floor(world.seconds / 60)) +
        ':' +
        num(world.seconds % 60) +
        '　 ·　 已暂停',
      '北岸电台',
      content,
      '← → 选站　　1–3 预演　　空格 切换时长　　F 发送　　N 返回　　<span>预测假设没有新行动</span>',
    )
    story.scrollTop = top
    node('storyBody').onclick = (e) => {
      const d = e.target.closest('button, [data-station]')?.dataset
      if (!d) return
      if (d.close) return this.input('KeyN')
      if (d.send) return this.input('KeyF')
      if (d.station !== undefined) this.focus = +d.station
      if (d.plan) this.order = +d.plan
      if (d.time) this.horizon = +d.time
      this.show()
    }
  }
  input(code) {
    const { world, focus: i, stock, kit, order } = this
    let message = ''
    if (['KeyF', 'Enter', 'NumpadEnter'].includes(code)) {
      if (world.dispatch(i, order, stock, kit)) return
      message = names[i] + ' · ' + orders[order] + '指令已发送'
    } else if (code !== 'KeyN') {
      if (['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].includes(code)) {
        this.focus = (i + (['ArrowLeft', 'KeyA'].includes(code) ? -1 : 1) + stations.length) % stations.length
      } else if (/^(Digit|Numpad)[123]$/.test(code)) this.order = Number(code.at(-1))
      else if (code === 'Space') this.horizon = { 15: 30, 30: 60, 60: 15 }[this.horizon]
      else return
      return this.show()
    }
    node('storyBody').onclick = null
    this.panel.close()
    this.panel.editPointer(false)
    this.done(message)
  }
}
