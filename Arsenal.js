// The parts pouch is independent of donated food. Crafted combinations can
// be re-equipped at no cost. One salvage award per district and enemy slot.
export const heads = [
  ['包铁短棍', 31, 1.96, 0.5, 0.65, 1, 2, '出手快，适合连续打断'],
  ['道钉重锤', 61, 2.08, 0.93, 0.68, 1, 4, '破防重击，击退更远'],
  ['长柄钩刃', 39, 2.56, 0.78, 0.41, 3, 4, '扇形横扫，最多命中三人'],
]
export const handles = [
  ['帆布握把', '轻便，挥击快 15%'],
  ['延长柄', '距离 +0.36 米'],
  ['配重环', '伤害 +15，挥击慢 12%'],
]
const specs = Array(9)
export function blueprint(id) {
  const slot = (id % 9 + 9) % 9
  if (specs[slot]) return specs[slot]
  const head = slot % 3,
    grip = Math.floor(slot / 3)
  const [name, damage, reach, speed, dot, limit, price, tip] = heads[head]
  return (specs[slot] = {
    id: slot,
    head,
    grip,
    name,
    tip,
    damage: damage + (grip === 2 ? 15 : 0),
    reach: reach + (grip === 1 ? 0.36 : 0),
    duration: speed * [0.85, 1, 1.12][grip],
    dot,
    limit,
    cost: price + (grip ? 1 : 0),
  })
}
export class Arsenal {
  parts = 5
  selected = 0
  owned = 1
  salvage = 0
  get spec() {
    return blueprint(this.selected)
  }
  cost(id) {
    return this.owned & (1 << id) ? 0 : blueprint(id).cost
  }
  equip(id) {
    if (!Number.isInteger(id) || id < 0 || id > 8) return false
    const price = this.cost(id)
    if (this.parts < price) return false
    this.parts -= price
    this.selected = id
    this.owned |= 1 << id
    return true
  }
  collect(area, slot) {
    const bit = 1 << (area * 5 + slot)
    if (this.salvage & bit) return 0
    this.salvage |= bit
    this.parts += 2
    return 2
  }
  // A malformed kit must never void the rest of the checkpoint. Fall back to
  // the starter baton with no parts so legs, letters and stock survive.
  static restore(data) {
    const kit = new Arsenal()
    if (data === undefined) return kit
    const fallback = () => Object.assign(new Arsenal(), { parts: 0 })
    if (!data || typeof data !== 'object') return fallback()
    const { parts, selected, owned, salvage } = data
    if (
      ![parts, selected, owned, salvage].every(Number.isInteger) ||
      parts < 0 ||
      parts > 1000 ||
      selected < 0 ||
      selected > 8 ||
      owned < 1 ||
      owned > 511 ||
      !(owned & 1) ||
      !(owned & (1 << selected)) ||
      salvage < 0 ||
      salvage >= 2 ** 30
    )
      return fallback()
    return Object.assign(kit, { parts, selected, owned, salvage })
  }
}
const stat = (label, n, v) =>
  '<div class="forgeStat"><small>' +
  label +
  '</small><i><em style="width:' +
  Math.min(100, n * 100) +
  '%"></em></i><b>' +
  v +
  '</b></div>'
export function workshop(panel, kit, id, error = '') {
  const b = blueprint(id),
    price = kit.cost(id)
  const rows = (items, choice, keys) =>
    '<div class="forgeRow">' +
    items
      .map(
        ([name], i) =>
          '<span class="' +
          (choice === i ? 'fitted' : '') +
          '"><kbd>' +
          keys[i] +
          '</kbd>' +
          name +
          '</span>',
      )
      .join('') +
    '</div>'
  const action = price ? '制作并装备 · ' + price + ' 零件' : id === kit.selected ? '已装备' : '免费换装'
  panel.show(
    'forge',
    '便携工坊　 /　 零件 × ' + kit.parts + '　 /　 已装备 ' + kit.spec.name,
    b.name + ' · ' + handles[b.grip][0],
    rows(heads, b.head, '123') +
      rows(handles, b.grip, '456') +
      '<p>' +
      b.tip +
      '　 /　 ' +
      handles[b.grip][1] +
      '</p>' +
      stat('伤害', b.damage / 76, b.damage) +
      stat('距离', b.reach / 3, b.reach.toFixed(2) + ' m') +
      stat('挥速', 0.425 / b.duration, b.duration.toFixed(2) + ' s / 击') +
      '<div class="forgeCost">' +
      (error || action) +
      '</div><small>左键轻击，右键或 Z 重击。同一批丧尸首次击倒每名可回收 2 个零件。</small>',
    '<span><kbd>1–3</kbd>选武器</span><span><kbd>4–6</kbd>选握把</span><span><kbd>F</kbd>确认</span><span><kbd>K</kbd>收起</span>',
  )
}
