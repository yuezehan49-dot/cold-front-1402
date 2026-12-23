// One 1K atlas: the upper half is woven shell fabric, the lower half
// preserves the scan's UV layout. Pockets, creases and seams also get AO
// from the assembled character (baked in vertex colour by the mesh compiler).
import sharp from 'sharp'
import { MathUtils } from 'three'
const { lerp, clamp } = MathUtils
const size = 1024,
  rows = 496
const pixel = (x, y) => ((y + rows) % rows) * size + ((x + size) % size)
function field() {
  let seed = 72815
  const data = new Float32Array(size * rows)
  for (let step = 1; step <= 128; step *= 2) {
    const w = size / step,
      h = Math.round(rows / step)
    const a = Float32Array.from({ length: w * h }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      return seed / 4294967296
    })
    for (let y = 0; y < rows; y++) {
      const j = (y * h) / rows,
        b = Math.floor(j)
      for (let x = 0; x < size; x++) {
        const i = x / step,
          l = Math.floor(i),
          r = (l + 1) % w
        const line = (k) => lerp(a[k * w + l], a[k * w + r], i - l)
        data[y * size + x] += lerp(line(b), line((b + 1) % h), j - b) * Math.pow(step, 0.18)
      }
    }
  }
  return data
}
const grain = field()
const rgb = { width: size, height: size, channels: 3 }
export async function atlas(dermis) {
  const input = dermis.getRoot().listMaterials()[0]
  const skin = async (tex) =>
    sharp(tex.getImage()).resize(1024, 512, { fit: 'fill' }).removeAlpha().raw().toBuffer()
  const face = await skin(input.getBaseColorTexture())
  const relief = await skin(input.getNormalTexture())
  const color = Buffer.alloc(size * size * 3, 255)
  const normal = Buffer.alloc(size * size * 3, 128)
  const orm = Buffer.alloc(size * size * 3, 0)
  const u8 = (x) => clamp(Math.round(x), 0, 255)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 3
      orm[i] = 255
      if (y < rows) {
        const p = pixel(x, y),
          n = grain[p]
        const weave = Math.cos(Math.PI * (x + y * 0.5)) * Math.sin(Math.PI * (y + 0.3) * 0.5)
        const light = u8(216 + n * 21 + weave * 12)
        color[i] = light
        color[i + 1] = light
        color[i + 2] = u8(light + 3)
        normal[i] = u8(128 + (grain[pixel(x - 1, y)] - grain[pixel(x + 1, y)]) * 45 + weave * 27)
        normal[i + 1] = u8(128 + (grain[pixel(x, y - 1)] - grain[pixel(x, y + 1)]) * 49 - weave * 20)
        normal[i + 2] = 244
        orm[i + 1] = u8(220 + n * 18)
      } else if (y >= 512) {
        const j = i - 512 * size * 3,
          l = face[j] * 0.36 + face[j + 1] * 0.51 + face[j + 2] * 0.13
        for (let c = 0; c < 3; c++) {
          color[i + c] = u8((l * 0.62 + face[j + c] * 0.38) * [0.96, 1.05, 1.16][c])
          normal[i + c] = c === 1 ? 255 - relief[j + c] : relief[j + c]
        }
        orm[i + 1] = 172
      } else {
        normal[i + 2] = 255
        orm[i + 1] = 138
      }
    }
  // Woven service patches occupy a separate strip, with a guard band per insignia.
  const titles = ['供 电', '北 岸', '调 度', '救 援', '消 防', '执 勤', '巡 防', '017', 'BX-17']
  const badges = await sharp(
    Buffer.from(`<svg width="1024" height="72" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#282e31"/>
    ${titles
      .map(
        (t, i) => `<g transform="translate(${113 * i + 2} 10)">
    <rect x="3" y="3" width="103" height="46" fill="none" rx="3" stroke="#bbb9a7" stroke-width="2" stroke-dasharray="3 1"/>
    <text text-anchor="middle" x="54" y="37" font-family="PingFang SC, sans-serif" font-weight="bold" font-size="31" fill="#efe9d4">${t}</text></g>`,
      )
      .join('')}
  </svg>`),
  )
    .removeAlpha()
    .raw()
    .toBuffer()
  for (let i = 0; i < badges.length; i++) {
    const j = i + 418 * 1024 * 3
    color[j] = u8(badges[i] * (0.9 + grain[Math.floor(j / 3)] * 0.077))
  }
  return Promise.all(
    [color, normal, orm].map((a, i) =>
      sharp(a, { raw: rgb })
        .webp({ quality: [82, 77, 64][i] })
        .toBuffer(),
    ),
  )
}
