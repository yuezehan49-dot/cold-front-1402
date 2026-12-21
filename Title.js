import { random } from './World.js'

// Four hand-cut display glyphs. Draw once at print resolution, including worn ink.
export function drawTitle(canvas) {
  const c = canvas.getContext('2d'),
    rng = random(1933)
  c.save()
  c.translate(61, 72)
  c.transform(1, -0.022, -0.103, 1, 0, 0)
  c.fillStyle = '#f2f1e9'
  const cut = (d) => c.fill(new Path2D(d), 'evenodd')
  const bar = (x, y, w, h) => c.fillRect(x, y, w, h)
  bar(11, 59, 397, 62)
  bar(40, 164, 342, 62)
  bar(175, 6, 72, 410)
  cut('M145 215H207L181 277Q124 361 26 405L4 336Q96 297 145 215')
  cut('M274 215H213L237 277Q302 361 394 405L417 335Q331 298 274 215')
  c.translate(442, 0)
  cut('M14 23H373V415H298V393H89V415H14Z M89 88V172H298V88Z M89 234V329H298V234Z')
  c.translate(416, 0)
  cut('M12 18H413V414H347V396H77V414H12Z M77 76V340H347V76Z')
  bar(95, 114, 234, 40)
  cut('M180 87H239V274H282L287 253L336 266L326 322H206Q180 322 180 295Z')
  cut('M99 171H153V206H270V171H324V247H99Z')
  c.translate(441, 0)
  cut('M103 2L179 10L139 63V168H69V118L25 142L0 90Q62 56 103 2')
  cut(
    'M195 10H264V52Q321 36 375 10L412 58L264 98V117H345Q355 117 357 84L419 99Q414 165 375 165H228Q195 165 195 132Z',
  )
  cut('M39 185H382V325H310V240H111V325H39Z')
  cut('M176 249H250V271Q250 383 24 419L5 358Q176 334 176 271Z')
  cut('M243 304L419 361L394 421L199 350Z')
  c.restore()
  c.save()
  c.translate(1870, 238)
  c.rotate(0.084)
  c.fillStyle = '#dc311c'
  c.beginPath()
  c.roundRect(-100, -177, 200, 354, 16)
  c.fill()
  c.strokeStyle = '#49130b'
  c.lineWidth = 5
  c.beginPath()
  c.roundRect(-89, -166, 178, 332, 10)
  c.stroke()
  c.font = '900 153px "Songti SC",serif'
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.fillStyle = '#170e09'
  c.strokeStyle = c.fillStyle
  c.lineWidth = 4
  for (const [i, l] of ['重', '生'].entries()) {
    c.fillText(l, 0, -75 + 151 * i)
    c.strokeText(l, 0, -75 + 151 * i)
  }
  c.restore()
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 24500; i++) {
    const x = rng() * 2020,
      y = rng() * 538
    c.fillStyle = 'rgba(0,0,0,' + (0.22 + rng() * 0.74) + ')'
    const r = rng() ** 5 * 3 + 0.3
    c.fillRect(x, y, r, r * 0.7)
    if (i % 61 === 0) {
      for (let j = 0; j < 38; j++) c.fillRect(x + rng() * 27, y + rng() * 15, rng() * 5, rng() * 3)
    }
    if (i % 185 === 0) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + rng() * 112, y - rng() * 25)
      c.lineTo(x - 7, y + 1.9)
      c.fill()
    }
  }
}
