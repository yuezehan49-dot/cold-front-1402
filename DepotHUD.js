import { Vector3, MathUtils } from 'three'
import { sequence } from './Rescue.js'
const el = (id) => document.getElementById(id)
const position = new Vector3()
export function marker(id, camera, target, focus, caption) {
  const tag = el(id)
  tag.hidden = !target || target === focus
  if (tag.hidden) return
  position.copy(target.center).applyMatrix4(camera.matrixWorldInverse)
  const dist = position.length(),
    rear = position.z >= -0.025,
    side = position.x >= 0 ? 1 : -1
  position.applyMatrix4(camera.projectionMatrix)
  const horizontal = rear ? side * 1.2 : position.x
  const up = rear ? 0 : position.y
  const edge = Math.abs(horizontal) > 0.86 || Math.abs(up) > 0.71
  const x = MathUtils.clamp(horizontal, -0.86, 0.86)
  const y = MathUtils.clamp(up, -0.69, 0.69)
  const top = 50 - 43 * y + (edge && id === 'aux' ? 9 : !edge && id === 'trail' ? -6 : 0)
  // Leave the radar clear, including markers for objectives behind the player.
  const radar = !el('radar').hidden && top > 31 && top < 65
  tag.style.left = Math.min(radar ? 74 : 100, 50 + 45 * x) + '%'
  tag.style.top = top + '%'
  const text = caption + '  ' + dist.toFixed(1) + ' m'
  const value = edge
    ? (horizontal < -0.86 ? '◀ ' : horizontal > 0.86 ? '▶ ' : up > 0 ? '▲ ' : '▼ ') + text
    : text
  if (tag.lastElementChild.textContent !== value) tag.lastElementChild.textContent = value
  tag.classList.toggle('rim', edge)
}
export function track(area, camera, focus) {
  const r = area.run
  const id =
    r.stage === 'switch'
      ? 'switch' + sequence[r.chain]
      : { search: 'cell', connect: 'panel', run: 'exit' }[r.stage]
  const target = (key) => area.targets.find((t) => t.id === key)
  const point = target(id)
  marker('trail', camera, point, focus, id === 'exit' ? '货梯' : point?.label)
  const second =
    r.stage === 'run' && !r.picked.has('aid')
      ? target('aid')
      : r.stock.total < 12
        ? target('water') || target('noodles')
        : null
  marker('aux', camera, second, focus, second?.label)
  const wound = el('wound')
  wound.style.opacity = r.cooldown > 0 ? r.cooldown * 0.66 : 0
  el('health').hidden = r.stage !== 'run'
  if (r.stage === 'run') {
    const health =
      '体力  ' +
      '▰ '.repeat(r.hearts) +
      '▱ '.repeat(r.capacity - r.hearts) +
      '　/　急救箱 ' +
      (r.picked.has('aid') ? '已取' : '未取')
    if (el('health').textContent !== health) el('health').textContent = health
  }
}
export function clearTrack() {
  for (const id of ['health', 'aux', 'trail']) el(id).hidden = true
  el('wound').style.opacity = 0
}
export function decision(r, story) {
  clearTrack()
  const choice = r.stage === 'choice'
  el('decision').hidden = false
  el('station').textContent = choice ? 'B1  /  货梯对讲机　·　十二楼' : 'B1  /  撤离失败'
  el('headline').textContent = choice ? '“遥遥姐，我没去敲你的门。”' : r.reason
  el('message').textContent = choice
    ? (story.direct
        ? '老周的孙女小满发着高烧。上一世，有人用她的录音把我骗出了家门。'
        : story.tape
          ? '录音里，贺川说要搬空我家。隔着货梯，真正的小满第一次叫了我的名字。'
          : '七秒过去，声音没有重复。小满咳了两下，问爷爷能不能把她的那份留给我。') +
      '老周接过话筒。“别开门。你要是方便，把药和吃的留在轿厢里就好。”'
    : '这次，别在闸门前停太久。按住 Shift 冲向绿色灯带标记的货梯。'
  const need = [
    !r.picked.has('aid') ? '急救箱' : '',
    r.stock.total < 12 ? 12 - r.stock.total + ' 件物资' : '',
  ].filter(Boolean)
  const choose = (n, title, missing = []) =>
    '<div class="' +
    (missing.length ? 'locked' : '') +
    '"><kbd>' +
    n +
    '</kbd>' +
    title +
    (missing.length ? '<small>缺少' + missing.join('、') + '</small>' : '') +
    '</div>'
  el('orders').innerHTML = choice
    ? choose(1, '直达 14 楼，保留全部物资') +
      choose(2, '停在 12 楼，留下急救箱和 12 件物资', need) +
      choose(3, '援助十二楼，并向全楼公开原带', [...need, ...story.missing.map((c) => c.title)])
    : choose('F', '从合闸点重试，保留已收物资')
}
