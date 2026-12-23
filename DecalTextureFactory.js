import * as T from 'three'
import { random, share, TAU } from './World.js'

export const PAPER = '#D5D1C7'
const ink = '#271e1c',
  red = '#da1312',
  gold = '#ffce32',
  cream = '#fff0b8'
const cache = new Map()
export const items = {
  noodles: ['红烧牛肉面', '24袋整箱装', '惊爆价', 49.9, '箱'],
  rice: ['东北长粒香大米', '10kg', '店长力荐', 52.8, '袋'],
  water: ['饮用天然水', '24瓶', '囤货特惠', 19.9, '箱'],
  oil: ['压榨花生油', '5L', '超值装', 89.9, '桶'],
  meat: ['午餐肉罐头', '340g', '特惠', 15.9, '罐'],
}
export function texture(key, w, h, paint) {
  if (cache.has(key)) return cache.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')
  paint(c, w, h, random(127))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  cache.set(key, share(map))
  return map
}
export function rect(c, x, y, w, h, col, r = 0) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = col
  c.fill()
}
export function text(
  c,
  str,
  x,
  y,
  size,
  color = ink,
  weight = 800,
  align = 'center',
  max = 1600,
  family = '"PingFang SC","Microsoft YaHei",sans-serif',
  stroke = null,
  width = 3,
) {
  c.font = weight + ' ' + size + 'px ' + family
  c.lineJoin = 'round'
  c.textAlign = align
  c.textBaseline = 'middle'
  if (stroke) {
    c.lineWidth = width
    c.strokeStyle = stroke
    c.strokeText(str, x, y, max)
  }
  c.fillStyle = color
  c.fillText(str, x, y, max)
}
function oval(c, x, y, w, h, col, a = 0) {
  c.beginPath()
  c.ellipse(x, y, w, h, a, 0, TAU)
  c.fillStyle = col
  c.fill()
}
function gradient(c, x, y, u, v, ...colors) {
  const g = c.createLinearGradient(x, y, u, v)
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
  return g
}
function noise(c, w, h, rng, strength = 20) {
  const img = c.getImageData(0, 0, w, h)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (rng() - 0.5) * strength
    for (let k = 0; k < 3; k++) img.data[i + k] += v
  }
  c.putImageData(img, 0, 0)
}
function bars(c, x, y, w, h, rng) {
  rect(c, x, y, w, h, PAPER)
  for (let i = 6; i < w - 6; i += 3 + rng() * 4) rect(c, x + i, y + 4, 1 + rng() * 3, h * 0.68, ink)
  text(c, '6 951402 000350', x + w / 2, y + h * 0.85, h * 0.18, ink, 500, 'center', w * 0.92, 'monospace')
}
function brand(c, x, y, scale = 1) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.rotate(-0.045)
  rect(c, -102, -34, 204, 68, cream, 28)
  rect(c, -98, -30, 196, 60, '#a90911', 24)
  text(c, '好滋味', 0, 2, 49, cream, 900, 'center', 169, 'STKaiti,serif')
  c.restore()
}
function beefBowl(c, rng) {
  c.save()
  c.translate(822, 456)
  c.rotate(-0.16)
  oval(c, 5, 48, 288, 173, '#680e0a')
  oval(c, 0, 20, 285, 171, gradient(c, 0, -160, 0, 172, '#f7b936', '#fff3b0', '#bc511d'))
  oval(c, 0, 0, 271, 151, '#7f1e07')
  oval(c, 0, 0, 261, 139, '#ca4806')
  for (let i = 0; i < 155; i++) {
    const a = rng() * TAU,
      x = Math.cos(a) * rng() * 194,
      y = Math.sin(a) * rng() * 95
    c.beginPath()
    c.moveTo(x - 43, y)
    for (let j = 0; j < 4; j++)
      c.bezierCurveTo(x - 40 + j * 21, y - 26, x - 29 + j * 21, y + 20, x - 22 + j * 21, y)
    c.lineWidth = 8
    c.strokeStyle = '#973008'
    c.stroke()
    c.lineWidth = 5.5
    c.strokeStyle = rng() < 0.5 ? '#ffb634' : '#ffe37e'
    c.stroke()
  }
  for (let i = 0; i < 22; i++) {
    const x = rng() * 145 - 80,
      y = rng() * 46 - 119
    oval(c, x, y, 21, 53, gradient(c, x - 14, y, x + 16, y, '#124610', '#6fb204', '#a8d00f'), rng() * 3)
  }
  for (const [x, y, a] of [
    [-112, -35, 0.3],
    [121, -30, -0.2],
    [26, -6, 0.1],
    [-64, 32, -0.14],
    [98, 40, 0.22],
  ]) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    rect(c, -48, -26, 101, 75, gradient(c, 0, -31, 0, 51, '#742107', '#c14907', '#631101'), 19)
    rect(c, -49, -38, 97, 52, gradient(c, 0, -45, 0, 22, '#ffb659', '#da6520', '#9b2b06'), 16)
    for (let i = 0; i < 96; i++)
      oval(
        c,
        rng() * 87 - 44,
        rng() * 64 - 32,
        rng() * 8 + 1,
        1 + rng() * 4,
        i % 2 ? '#59140256' : '#ffd46b75',
        -0.45,
      )
    c.restore()
  }
  for (let i = 0; i < 90; i++)
    oval(c, rng() * 350 - 172, rng() * 150 - 84, rng() * 8 + 3, 3, i % 3 ? '#80a810' : '#ffdb97', rng() * 3)
  c.restore()
}
export function pack(kind) {
  return texture('pack' + kind, 1024, 576, (c, w, h, rng) => {
    if (kind === 'noodles') {
      rect(c, 0, 0, w, h, gradient(c, 0, 0, 320, 550, '#870805', '#f71908', '#d50c07', '#a40b05'))
      for (let j = 0; j < 55; j++) {
        c.beginPath()
        c.moveTo(360, 260)
        c.lineTo(360 + 850 * Math.cos(j * 0.116), 260 + 850 * Math.sin(j * 0.116))
        c.lineTo(360 + 850 * Math.cos(j * 0.116 + 0.04), 260 + 850 * Math.sin(j * 0.116 + 0.04))
        c.fillStyle = '#ffaf2e13'
        c.fill()
      }
      oval(c, 267, 718, 540, 309, '#ffeba2', -0.06)
      oval(c, 267, 735, 566, 311, gradient(c, 0, 426, 0, 575, '#ffbb0d', '#ff8f02'), -0.06)
      beefBowl(c, rng)
      brand(c, 155, 75)
      text(c, '经典美味   ·   大块牛肉  浓郁汤头', 956, 80, 27, cream, 600, 'right')
      c.save()
      c.translate(50, 283)
      c.rotate(-0.09)
      c.transform(1, 0, -0.14, 1, 0, 0)
      for (const [dy, col, out, thick] of [
        [13, '#450800', '#610900', 22],
        [1, gold, '#fff19c', 6],
      ]) {
        text(c, '红烧牛肉面', 0, dy, 174, col, 1000, 'left', 809, '"STKaiti","Songti SC",serif', out, thick)
      }
      c.restore()
      text(c, 'BRAISED BEEF NOODLES', 59, 396, 24, cream, 700, 'left', 385, 'Arial')
      text(c, '24', 119, 502, 108, '#a80e06', 900, 'center', 130, 'Impact, sans-serif')
      text(c, '袋整箱装', 193, 509, 48, '#a80e06', 900, 'left')
      text(c, '图片仅供参考', 952, 550, 15, cream)
    } else if (kind === 'water') {
      rect(c, 0, 0, w, h, gradient(c, 0, 0, 0, h, '#007cb4', '#72c9de', PAPER, '#208ddb'))
      for (let i = 0; i < 8; i++) {
        c.beginPath()
        c.moveTo(i * 170 - 195, 263)
        c.lineTo(i * 170, rng() * 100 + 62)
        c.lineTo(i * 170 + 150, 270)
        c.fillStyle = i % 2 ? '#c0dde4' : '#719ebb'
        c.fill()
      }
      oval(c, 532, 633, 773, 259, '#0368b7', 0.06)
      text(c, '山  泉  谷', 512, 113, 72, '#064374', 900, 'center', 600, 'serif', PAPER, 9)
      text(c, '饮用天然水', 512, 298, 156, '#003e74', 900, 'center', 900, undefined, '#cbefff', 11)
      text(c, '源自长白山   /   550mL × 24瓶', 512, 477, 56, '#cfebfc')
    } else if (kind === 'rice') {
      rect(c, 0, 0, w, h, PAPER)
      rect(c, 0, 0, 117, h, '#11412c')
      rect(c, 906, 0, 118, h, '#11412c')
      for (let i = 0; i < 12; i++)
        oval(c, rng() * 1024, rng() * 60 + 550, 410, 135, i % 2 ? '#be9a3c' : '#65924f', -0.14)
      text(c, '原 产 地 直 供   ·   五 常 稻 香', 512, 104, 38, '#19512d')
      rect(c, 162, 162, 705, 203, '#174b33', 20)
      text(c, '东北长粒香大米', 512, 268, 123, '#f6da8a', 900, 'center', 680, 'serif')
      text(c, '优质粳米  |  净含量 10kg', 512, 413, 42, ink)
      for (let i = 0; i < h; i += 5) rect(c, 0, i, w, 2, '#211a1414')
    } else {
      const oil = kind === 'oil'
      rect(c, 0, 0, w, h, oil ? '#f39e13' : '#184175')
      rect(c, 0, 108, w, 367, oil ? '#af0b07' : '#e3ae63')
      brand(c, 503, 73)
      text(
        c,
        oil ? '花生油' : '午餐肉',
        512,
        275,
        182,
        oil ? gold : '#8e1116',
        900,
        'center',
        940,
        'serif',
        cream,
        6,
      )
      text(
        c,
        oil ? '物理压榨     一 级     5 L' : 'PORK LUNCHEON MEAT  ·  340g',
        512,
        418,
        42,
        oil ? cream : ink,
      )
      text(c, oil ? '浓香纯正   滴滴醇香' : '经 典 原 味', 512, 529, 39, cream)
    }
    for (let i = 0; i < w; i += 10) rect(c, i, 0, 2, h, '#40190c0c')
    rect(c, 0, 0, w, h, gradient(c, 0, 0, 0, h, '#47100335', '#47100300', '#47100300', '#20080046'))
    c.strokeStyle = '#39180980'
    c.lineWidth = 9
    c.strokeRect(0, 0, w, h)
    noise(c, w, h, rng, 24)
  })
}
export function cartonSide(kind) {
  return texture('side' + kind, 704, 576, (c, w, h, rng) => {
    rect(c, 0, 0, w, h, kind === 'water' ? '#1276af' : '#b70e06')
    rect(c, 24, 39, 656, 491, PAPER, 7)
    text(c, items[kind][0], 52, 111, 64, ink, 900, 'left')
    text(c, '↑↑     ☂    ◇', 642, 116, 57, ink, 800, 'right', 220)
    rect(c, 47, 168, 591, 3, ink)
    ;[
      '储存方法  请置于阴凉干燥处，避免阳光直射',
      '生产日期  见箱体喷码    保质期  12个月',
      '产品标准号  GB 17400   合格品',
      '食品生产许可证编号  SC10731011700035',
      '客服热线  400-000-1402',
    ].forEach((s, i) => text(c, s, 51, 205 + 42 * i, 22, ink, 500, 'left'))
    bars(c, 378, 405, 253, 103, rng)
    text(c, '24 × 1', 180, 457, 74, ink)
    noise(c, w, h, rng)
  })
}
export function cartonTop(kind) {
  return texture('top' + kind, 768, 512, (c, w, h, rng) => {
    rect(c, 0, 0, w, h, kind === 'water' ? '#2388b3' : '#be1809')
    text(c, items[kind][0], 386, 120, 80, cream)
    rect(c, 0, 252, w, 8, '#411508')
    rect(c, 0, 205, w, 100, '#e6c18e80')
    for (let i = 0; i < 100; i++) rect(c, rng() * w, 205 + rng() * 99, rng() * 130, 2, '#ffeaac33')
    text(c, '此 面 向 上      ↑↑    防 潮    易 碎', 381, 408, 38, cream)
    noise(c, w, h, rng)
  })
}
export function sign(kind, priceOnly = false) {
  const [name, spec, tag, price, unit] = items[kind]
  return texture('sign' + kind + priceOnly, 960, 614, (c, w, h, rng) => {
    rect(c, 0, 0, w, h, '#b80a0e')
    rect(c, 12, 12, w - 24, h - 24, '#ffda33')
    rect(c, 21, 23, w - 42, 132, '#ce1110')
    text(c, '【' + tag + '】', 478, 94, 100, '#fff1b4', 1000)
    text(c, name + '  ' + spec, 480, 218, 65, ink, 900, 'center', 876)
    rect(c, 58, 270, 838, 3, '#a23c10')
    text(c, '¥', 150, 456, 148, '#b11108', 900, 'center', 150, 'Arial')
    text(c, String(price), 491, 448, 301, '#c31308', 900, 'center', 552, 'Impact,"Arial Black",sans-serif')
    text(c, '/' + unit, 811, 517, 56, ink)
    for (let i = 0; i < 90; i++) rect(c, 33 + i * 10, 582, 5, 4, '#991407')
    noise(c, w, h, rng, 12)
  })
}
export function burst() {
  return texture('burst', 512, 512, (c, w, h) => {
    c.translate(256, 256)
    for (const [r, color] of [
      [256, '#c51005'],
      [238, '#ffdb0a'],
    ]) {
      c.beginPath()
      for (let j = 0; j < 36; j++) {
        const a = (j * TAU) / 36,
          len = j % 2 ? r * 0.74 : r
        c.lineTo(len * Math.cos(a), len * Math.sin(a))
      }
      c.closePath()
      c.fillStyle = color
      c.fill()
    }
    c.rotate(-0.22)
    text(c, '特价', 0, 4, 151, '#d10707', 1000, 'center', 349, undefined, '#fff2ad', 10)
  })
}
export function shelfTag(kind) {
  const [name, , , price] = items[kind]
  return texture('tag' + kind, 512, 206, (c, w, h, rng) => {
    rect(c, 0, 0, w, h, '#ffd739')
    rect(c, 0, 0, 57, h, '#c80c07')
    text(c, name, 75, 48, 41, ink, 800, 'left')
    bars(c, 73, 89, 149, 92, rng)
    text(c, '¥' + price, 493, 134, 86, '#990a07', 900, 'right', 250, 'Arial')
  })
}

export function notice(type) {
  const descriptions = {
    limit: ['温馨提示', ['因暴雪高速封路，', '米面油水泡面', '每人每日限购2件', '— 惠万家生活超市']],
    warning: ['【警告】', ['24小时红外监控，', '门体已改装双层防爆钢板，', '强行破坏后果自负！']],
    threat: ['1402的，', ['闻见你煮肉味了！', '断电三天了，分两箱水', '两袋米，别装死不开门！！']],
    official: [
      '滨江雅苑物业',
      [
        '停水停电紧急通知',
        '受极端寒潮影响，即日起',
        '小区全面暂停供水供电。',
        '请各住户紧闭门窗，',
        '严禁外出，等待救援。',
        '滨江雅苑物业管理处',
      ],
    ],
    lock: ['播音器调拨单', ['BX-17　共十二台', '签收人　贺川']],
    gift: ['遥遥姐', ['等雪停了', '我来敲门！', '小满　♡']],
    note: ['✓ 电源100%', ['✓ 门窗钢板', '○ 24:00后', '绝不开门！']],
  }
  return texture(type, 768, type === 'official' ? 940 : 620, (c, w, h, rng) => {
    const yellow = type === 'note' || type === 'warning',
      hand = type === 'note' || type === 'threat' || type === 'gift'
    const [title, lines] = descriptions[type],
      blue = type === 'lock'
    const fg = yellow || hand ? ink : blue ? '#154590' : '#bb1811'
    const font = hand ? '"STKaiti","Kaiti SC","Songti SC",serif' : undefined
    rect(c, 0, 0, w, h, yellow ? '#ffda56' : PAPER)
    if (!hand) {
      c.strokeStyle = fg
      c.lineWidth = 12
      c.strokeRect(19, 19, w - 38, h - 38)
      rect(c, 45, 159, 677, 6, fg)
    }
    text(c, title, 384, 98, hand ? 101 : 95, fg, 900, 'center', 663, font)
    lines.forEach((s, i) => {
      c.save()
      c.translate(384, hand ? 230 + i * 139 : 231 + i * ((h - 234) / lines.length))
      if (hand) c.rotate((rng() - 0.5) * 0.095)
      text(
        c,
        s,
        0,
        0,
        hand ? 90 : type === 'official' ? 53 : blue ? 88 : 75,
        (type === 'limit' && i === 2) || (type === 'note' && i === 2) ? red : blue ? fg : ink,
        hand ? 700 : 800,
        'center',
        664,
        font,
      )
      c.restore()
    })
    if (type === 'official') {
      c.translate(533, 778)
      c.rotate(-0.38)
      c.strokeStyle = '#ba0904c4'
      c.lineWidth = 9
      c.beginPath()
      c.arc(0, 0, 123, 0, TAU)
      c.stroke()
      text(c, '★', 0, 0, 99, '#c41e10b5')
      const seal = '滨江雅苑物业管理处'
      c.rotate(-1.9)
      for (const char of seal) {
        text(c, char, 0, -94, 36, '#c8110eba')
        c.rotate(0.47)
      }
    }
    noise(c, w, h, rng, 29)
  })
}
export function banner(title, subtitle = '', bg = '#a80808', col = cream) {
  return texture('banner' + [title, subtitle, bg, col], 1024, 256, (c, w, h) => {
    rect(c, 0, 0, w, h, bg)
    rect(c, 0, h - 11, w, 9, col)
    text(c, title, w / 2, subtitle ? 95 : 129, subtitle ? 134 : 150, col, 900, 'center', 927)
    if (subtitle) text(c, subtitle, 512, 204, 43, col, 600, 'center', 916)
  })
}
export function surface(style) {
  return texture(style, 1024, 1024, (c, w, h, rng) => {
    if (style === 'tiles') {
      rect(c, 0, 0, w, h, '#afbbc1')
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          rect(
            c,
            i * 256 + 1,
            j * 256 + 1,
            254,
            254,
            gradient(c, 0, 0, w, h, '#a8afb1', '#bec7c8', '#99a1a4'),
          )
          rect(c, i * 256, j * 256, 256, 2, '#344146')
          rect(c, i * 256, j * 256, 2, 256, '#3b484c')
          rect(c, i * 256 + 2, j * 256 + 2, 254, 1, '#d1cec7')
        }
      // Thin trolley tracks and chips around the grout.
      for (let k = 0; k < 24; k++) {
        const x = rng() * w,
          y = rng() * h,
          angle = rng() * 6.28
        c.save()
        c.translate(x, y)
        c.rotate(angle)
        for (let i = 0; i < 7; i++) {
          c.strokeStyle = '#2632350c'
          c.lineWidth = 0.45 + rng() * 1.6
          c.beginPath()
          c.arc(0, 0, 67 + rng() * 8, 0.78 + rng() * 0.1, 1.18 + rng() * 0.84)
          c.stroke()
        }
        c.restore()
      }
      for (let i = 0; i < 1700; i++) {
        const a = 256 * Math.floor(rng() * 4) + rng() * 3
        oval(c, a, rng() * h, rng() * 2.8, rng() * 7, '#20282538')
        oval(c, rng() * w, a, rng() * 4.5, rng() * 2, '#15201e51')
      }
      for (let i = 0; i < 34000; i++)
        oval(c, rng() * w, rng() * h, rng() * 2, 1, i % 2 ? '#16121422' : '#ededed55')
    } else if (style === 'wood') {
      rect(c, 0, 0, w, h, '#56331d')
      for (let j = 0; j < 8; j++)
        rect(c, 0, j * 128 + 2, w, 124, ['#976541', '#805131', '#996a46'][Math.floor(rng() * 3)])
      for (let j = 0; j < 8400; j++)
        oval(
          c,
          rng() * w,
          rng() * h,
          8 + rng() * 240,
          rng() * 2.5,
          j % 2 ? '#29100018' : '#ffa8530d',
          rng() * 0.012,
        )
    } else {
      rect(c, 0, 0, w, h, '#848384')
      for (let j = 0; j < 2400; j++)
        oval(c, rng() * w, rng() * h, rng() * 90, rng() * 58, j % 2 ? '#06030208' : '#e1e2e208')
      for (let j = 0; j < 1100; j++) rect(c, rng() * w, rng() * h, 1 + rng() * 6, rng() * 134, '#1c171111')
    }
    noise(c, w, h, rng, style === 'wall' ? 38 : 19)
  })
}
export function cola() {
  return texture('soda', 1024, 640, (c, w, h, rng) => {
    rect(c, 0, 0, w, h, '#c2040b')
    for (const i of [250, 755]) {
      c.save()
      c.translate(i, 287)
      c.rotate(-0.36)
      text(c, '冰爽可乐', 0, 0, 132, '#f1debb', 900, 'center', 481, 'STKaiti,serif')
      text(c, 'ICE   COLA', 0, 112, 70, '#fddeb0', 800, 'center', 399, 'Impact, sans-serif')
      c.restore()
    }
    text(c, '经典原味   ·   330 mL', 501, 582, 26, PAPER)
    for (let i = 0; i < 190; i++) oval(c, w * rng(), h * rng(), 2, 5, '#ffeec886')
  })
}
export function broth() {
  return texture('broth', 1024, 1024, (c, w, h, rng) => {
    for (let j = 0; j < 2; j++) {
      if (j) {
        c.beginPath()
        c.moveTo(512, 0)
        c.bezierCurveTo(937, 383, 87, 641, 512, 1024)
        c.lineTo(1024, 1024)
        c.lineTo(1024, 0)
        c.closePath()
        c.clip()
      }
      rect(c, 0, 0, w, h, j ? '#e9ca93' : '#aa2204')
      for (let i = 0; i < 4200; i++) {
        const x = rng() * w,
          y = rng() * h,
          r = rng() ** 4 * 26 + 2
        oval(c, x, y, r, r, j ? '#d3932244' : '#fa680585')
        oval(c, x, y, r * 0.8, r * 0.8, j ? '#ffe7bb88' : '#8a100588')
        oval(c, x + r * 0.48, y - r * 0.48, r * 0.23, r * 0.13, '#fff6bb99')
      }
    }
  })
}
