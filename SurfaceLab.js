import * as T from 'three'
import { random, pbr, share, TAU } from './World.js'
import { texture, rect } from './DecalTextureFactory.js'

const fields = new Map(),
  finishes = new Map()
const clamp = (x) => Math.max(0, Math.min(1, x))

// Tileable value noise is baked at startup. No per-frame procedural texture uploads.
export function clouds(n, seed = 56, start = 4, falloff = 0.56) {
  const rng = random(seed),
    f = new Float32Array(n * n)
  let total = 0
  for (let s = start, a = 1; s <= n; s *= 2, a *= falloff) {
    const lattice = Float32Array.from({ length: s * s }, () => rng() - 0.5)
    total += a
    for (let j = 0; j < n; j++) {
      let v = (j * s) / n
      const y = Math.floor(v),
        r = y * s,
        t = ((y + 1) % s) * s
      v -= y
      v *= v * (3 - 2 * v)
      for (let i = 0; i < n; i++) {
        let u = (i * s) / n
        const x = Math.floor(u),
          b = (x + 1) % s
        u -= x
        u *= u * (3 - 2 * u)
        f[j * n + i] +=
          a *
          ((1 - v) * (lattice[r + x] * (1 - u) + lattice[r + b] * u) +
            v * (lattice[t + x] * (1 - u) + lattice[t + b] * u))
      }
    }
  }
  for (let i = 0; i < f.length; i++) f[i] /= total
  return f
}

function dataMap(bytes, n) {
  const map = new T.DataTexture(bytes, n, n)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipMapLinearFilter
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}
// R and G of the normal texture encode the tangent-space slopes. A separate
// linear map stores the finish; glossy printing and the substrate need different lobes.
function field(kind) {
  if (fields.has(kind)) return fields.get(kind)
  const n = 512,
    f = clouds(n, 1442),
    rng = random(49)
  const height = new Float32Array(n * n),
    normal = new Uint8Array(n * n * 4),
    rough = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = x + y * n,
        v = f[i],
        grain = rng() - 0.5
      let h = v * 3 + grain * 0.08,
        r = 0.87 + v * 0.37 + grain * 0.09
      switch (kind) {
        case 'kraft': {
          const rib = Math.sin((TAU * x) / 8 + v * 0.86)
          h = grain * 0.089 + rib * 0.073 + v * 2.6 + 0.08 * Math.cos((x * TAU) / 64)
          r = 0.89 + rib * 0.035 + v * 0.48 + grain * 0.17
          break
        }
        case 'sack': {
          const u = TAU * (x / 8 + v * 0.41),
            w = TAU * (y / 8 + v * 0.38)
          h =
            (Math.sin(u) + Math.sin(w)) * 0.097 +
            0.15 * Math.sin(u * 0.5) * Math.cos(w * 0.5) +
            v * 2.85 +
            grain * 0.055
          r = 0.88 + v * 0.33 + grain * 0.1
          break
        }
        case 'brushed':
          h = 0.018 * grain + 0.026 * Math.sin((y * TAU * 117) / n) + v * 0.22
          r = 0.75 + grain * 0.24 + 0.12 * Math.sin((y * TAU * 79) / n) + v * 0.34
          break
        case 'timber':
          h = v * 0.9 + grain * 0.042
          r = 0.81 + v * 0.51 + grain * 0.12
          break
        case 'tape':
          h = 0.023 * Math.sin((TAU * y) / 4 + v * 3) + v * 1.04 + grain * 0.008
          r = 0.66 + v * 0.68 + grain * 0.27
          break
        case 'lacquer':
          h = 0.026 * grain + v * 0.35
          r = 0.84 + v * 0.67 + grain * 0.12
          break
        case 'soup':
          h = Math.sin(v * 46) * 0.048 + v * 1.74 + grain * 0.013
          r = 0.65 + v * 0.48 + grain * 0.26
          break
        case 'stone':
          h = 0.072 * grain + v * 0.76
          r = 0.75 + v * 0.66 + grain * 0.14
          break
      }
      height[i] = h
      rough.set([255, Math.round(clamp(r) * 255), 255, 255], i * 4)
    }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = x + y * n
      const a = height[((x + n - 1) % n) + y * n] - height[((x + 1) % n) + y * n]
      const b = height[x + ((y + n - 1) % n) * n] - height[x + ((y + 1) % n) * n]
      const l = 127 / Math.sqrt(1 + a * a + b * b)
      normal.set([128 + a * l, 128 + b * l, 128 + l, 255], i * 4)
    }
  const maps = [share(dataMap(normal, n)), share(dataMap(rough, n))]
  fields.set(kind, maps)
  return maps
}
// A blocker-depth estimate widens the filter under raised objects while
// preserving the sharp point of contact on the tabletop. Radius is in texels.
const shadowChunk = T.ShaderChunk.shadowmap_pars_fragment.replace(
  '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )',
  `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
  if(shadowRadius>1.01){
    vec2 uv0=shadowCoord.xy;
    float blocker=0.;
    for(int j=0;j<5;j++){
      float a=float(j)*2.4;
      vec2 delta=vec2(cos(a),sin(a))*sqrt(float(j)*.23)*shadowRadius/shadowMapSize;
      float z=unpackRGBAToDepth(texture2D(shadowMap,uv0+delta));
      blocker=max(blocker,shadowCoord.z-z);
    }
    float width=clamp((blocker-.002)*13.,.052,1.);
    float spin=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec2 jitter=vec2(cos(spin),sin(spin));
    float shade=0.;
    for(int i=0;i<22;i++){
      vec2 delta=jitter*sqrt((float(i)+.5)/22.)*shadowRadius*width/shadowMapSize;
      shade+=texture2DCompare(shadowMap,uv0+delta,shadowCoord.z);
      jitter=mat2(-.73737,.67549,-.67549,-.73737)*jitter;
    }
    return mix(1.,shade/22.,shadowIntensity);
  }`,
)
export function finish(source, kind, roughness, metalness = 0, strength = 1, u = 1, v = u) {
  const key = [source?.uuid || source, kind, roughness, metalness, strength, u, v].join('/')
  if (finishes.has(key)) return finishes.get(key)
  const base = pbr(source, roughness, metalness)
  const m = base.clone()
  m.onBeforeCompile = (shader) => {
    base.onBeforeCompile(shader)
    shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', shadowChunk)
  }
  const [normal, rough] = field(kind).map((t) => {
    if (u === 1 && v === 1) return t
    const copy = t.clone()
    copy.repeat.set(u, v)
    return copy
  })
  m.normalMap = normal
  m.normalScale.setScalar(strength)
  m.roughnessMap = rough
  finishes.set(key, share(m))
  return m
}

export function timber(type = 'walnut') {
  const isPallet = type === 'sawn'
  const color = texture('hardwood-' + type, 1536, 768, (c, w, h, rng) => {
    const n = 512,
      f = clouds(n, isPallet ? 206 : 445, 4, 0.61),
      image = c.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const j = (x + y * w) * 4
        const m = f[(((x * 0.31) | 0) % n) + (((y * 0.645) | 0) % n) * n]
        const dx = (x / w - 0.68) * 7.4,
          dy = (y / h - 0.28) * 19
        const radial = Math.sqrt(dx * dx + dy * dy)
        const knot = Math.exp(-radial * radial)
        const line = y + 27 * m + 6 * Math.sin(x * 0.005 + 2 * m) + Math.sign(dy) * knot * 17
        const growth = Math.sin(line * 0.56) + 0.49 * Math.sin(line * 2.74) + 0.24 * Math.cos(line * 6)
        const ray = f[(x >> 3) + (Math.abs(Math.floor(line * 2.3)) % n) * n]
        const grain = 5 * growth + 47 * m + 65 * ray - 20 * knot + 23 * (rng() - 0.5)
        const joint = y % 128
        const dark = joint < 2 ? 0.47 : joint < 4 ? 1.1 : 1
        image.data[j] = dark * ((isPallet ? 154 : 109) + grain)
        image.data[j + 1] = dark * ((isPallet ? 120 : 68) + grain * 0.81)
        image.data[j + 2] = dark * ((isPallet ? 83 : 45) + grain * 0.57)
        image.data[j + 3] = 255
      }
    c.putImageData(image, 0, 0)
    for (let i = 0; i < 2300; i++)
      rect(c, rng() * w, rng() * h, rng() * 62 + 5, rng() * 1.23, i % 2 ? '#230f0529' : '#f0bf7117')
    for (let i = 0; i < 370; i++) {
      const x = w * rng(),
        y = h * rng()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + rng() * 107, y + (rng() - 0.5) * 45)
      c.lineWidth = rng() * 1.7
      c.strokeStyle = '#eddab51f'
      c.stroke()
    }
  })
  return finish(color, 'timber', isPallet ? 0.9 : 0.56, 0, isPallet ? 0.92 : 0.58, 2, 1)
}
