import { costume } from './InfectedCostume.js'
import * as T from 'three'
import { fitHead } from './ScannedHead.js'
import { sculptFace, skinMaterial } from './InfectedSkin.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clouds, finish } from './SurfaceLab.js'
import { group, rod, box, glow, random, pbr, mesh, TAU } from './World.js'

// A single tiling field shared across the cast. Sample in rest space so
// cloth stains and frost never slide across animated skin or UV seams.
let field
function weatherMap() {
  if (field) return field
  const n = 512,
    data = new Uint8ClampedArray(n * n * 4),
    rng = random(1702)
  const soil = clouds(n, 697, 4, 0.65),
    fine = clouds(n, 481, 32, 0.68)
  for (let i = 0; i < n * n; i++) {
    data[i * 4] = 128 + soil[i] * 465
    data[i * 4 + 1] = 128 + fine[i] * 512
    data[i * 4 + 2] = rng() * 255
    data[i * 4 + 3] = 255
  }
  field = new T.DataTexture(new Uint8Array(data.buffer), n, n)
  field.magFilter = T.LinearFilter
  field.minFilter = T.LinearMipMapLinearFilter
  field.wrapS = field.wrapT = T.RepeatWrapping
  field.generateMipmaps = field.needsUpdate = true
  return field
}
const materials = new WeakMap()
function fabric(original, index) {
  if (materials.has(original)) return materials.get(original)
  const mat = original.clone()
  const name = mat.name
  if (/^(North_|Skin_|Eye$|Gum$|Teeth$)/.test(name)) {
    skinMaterial(mat, index, weatherMap())
  } else {
    if (/Tank|Tee|HiVis|Sport|Camo/.test(name)) mat.side = T.DoubleSide
    if (/Hair/.test(name)) mat.alphaTest = 0.39
    if (/HiVis|Hat_Yellow/.test(name)) mat.color.setHex(0xd39e53)
    if (/Sport_Top/.test(name)) mat.color.setHex(0x9e7a82)
    mat.normalScale?.setScalar(0.89)
    mat.customProgramCacheKey = () => 'northWeather'
    mat.onBeforeCompile = (s) => {
      s.uniforms.patina = { value: weatherMap() }
      s.uniforms.seed = { value: index * 0.138 }
      s.vertexShader =
        'attribute vec3 rest; varying vec3 vRest;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=rest;')
      s.fragmentShader =
        'varying vec3 vRest; uniform sampler2D patina; uniform float seed;\n' +
        s.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
        #include <map_fragment>
        vec3 p=vRest;
        vec2 st=vec2(p.x+p.z*.63, p.y+p.z*.39);
        vec3 coarse=texture2D(patina, st*1.83+seed).rgb;
        vec3 pores=texture2D(patina, st*5.6+seed).rgb;
        vec3 drip=texture2D(patina,vec2(st.x*6.4+seed,st.y*.88)).rgb;
        float head=smoothstep(1.48,1.63,p.y);
        float face=head*(1.-smoothstep(.071,.115,abs(p.x)))*smoothstep(.027,.112,p.z);
        float floorDirt=1.-smoothstep(.04,.5,p.y);
        float value=dot(diffuseColor.rgb, vec3(.24,.61,.15));
        vec3 base=mix(diffuseColor.rgb,vec3(value)*vec3(.89,.971,1.),.24);
        // Concentrate oxidation along one cheek, collar and cuff, not the whole body.
        float cheek=face*smoothstep(.003,.074,-p.x+coarse.g*.028);
        float collar=1.-smoothstep(.04,.238,abs(p.y-(1.45-.25*seed))+abs(p.x+cos(seed*21.)*.096)*.72);
        float soil=smoothstep(.36,.83,coarse.r*.8+coarse.g*.22+floorDirt*.34);
        float rust=smoothstep(.57,.81,coarse.r*.53+pores.g*.23+drip.r*.22+collar*.32+cheek*.22);
        float salt=smoothstep(.65,.97,coarse.g*.36+pores.b*.69)*smoothstep(.43,.79,coarse.r);
        float fiber=sin(st.x*1230.)*sin(st.y*1683.);
        base *= (1.-soil*.56)*(.84+pores.g*.27+fiber*.034);
        base *= mix(vec3(1.),vec3(.49,.16,.128),rust);
        base += vec3(.052,.018,.012)*rust*rust;
        float cut=abs(p.x+.043+(p.y-1.706)*.31+.009*(coarse.g-.5));
        float scar=(1.-smoothstep(.001,.006,cut))*face*smoothstep(1.594,1.652,p.y)*(1.-smoothstep(1.722,1.787,p.y));
        base=mix(base,vec3(.058,.011,.009),scar*.84);
        base+=vec3(.15,.19,.212)*salt*(.8+head*.2);
        float frostEye=1.-smoothstep(.023,.076,distance(p.xy,vec2(-.048,1.683)));
        if(abs(seed-.414)<.02)base+=vec3(.25,.39,.49)*frostEye*(pores.r+.13)*smoothstep(.01,.063,p.z);
        diffuseColor.rgb=base;
      `,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor*.96+.07-rust*.28+pores.g*.08,.26,.97);
      `,
          )
    }
  }
  materials.set(original, mat)
  return mat
}
const dark = pbr(0x171c1e, 0.62, 0.39),
  tin = pbr(0x7f8c8c, 0.42, 0.77),
  brass = pbr(0x836549, 0.45, 0.69)
function tube(root, mat, points, r = 0.003) {
  const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)))
  return mesh(root, new T.TubeGeometry(path, Math.max(12, points.length * 3), r, 7, false), mat)
}
// Draped ellipses with an asymmetric seam, hem roll and compression wrinkles.
function cloth(root, mat, rings, wave = 0.003, tilt = 0, phase = 0) {
  const pos = [],
    uv = [],
    tri = []
  const n = 52
  for (let j = 0; j < rings.length; j++) {
    const [y, w, d, cz = 0] = rings[j]
    for (let i = 0; i <= n; i++) {
      const a = (TAU * i) / n,
        k = wave * (Math.sin(a * 11 + 0.5 * j) + 0.47 * Math.sin(24 * a - 0.35 * j))
      pos.push(
        Math.sin(a) * (w + k),
        y + tilt * Math.sin(a) + wave * 1.35 * Math.sin(3 * a + phase + j * 0.18),
        cz + Math.cos(a) * (d + k),
      )
      uv.push(i / n, j / (rings.length - 1))
      if (j * i) {
        const t = j * (n + 1) + i
        tri.push(t - n - 2, t - n - 1, t, t - n - 2, t, t - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(tri)
  geo.computeVertexNormals()
  // Average both normals on the UV seam of each folded ring.
  const attr = geo.attributes.normal
  const n0 = new T.Vector3(),
    n1 = new T.Vector3()
  for (let j = 0; j < rings.length; j++) {
    const start = j * (n + 1)
    n0.fromBufferAttribute(attr, start)
      .add(n1.fromBufferAttribute(attr, start + n))
      .normalize()
    attr.setXYZ(start, n0.x, n0.y, n0.z)
    attr.setXYZ(start + n, n0.x, n0.y, n0.z)
  }
  mat.side = T.DoubleSide
  mesh(root, geo, mat)
}
function filter(mount, x, y, z, r, angle) {
  const root = group(mount, x, y, z, angle)
  for (const [d, w, mat] of [
    [0, 1.05, dark],
    [0.011, 1, tin],
    [0.016, 1, dark],
    [0.03, 0.94, brass],
    [0.034, 0.91, dark],
  ]) {
    rod(root, mat, r * w, [0, 0, d], [0, 0, d + 0.009], r * w, 16)
  }
  for (let i = -4; i <= 4; i++)
    box(root, tin, r * Math.sqrt(1 - (i * i) / 22) * 1.45, 0.0012, 0.002, 0, i * r * 0.154, 0.043)
  for (let i = 0; i < 24; i++) {
    const a = (TAU * i) / 24
    box(root, dark, 0.002, 0.004, 0.016, r * Math.sin(a), r * Math.cos(a), 0.023).rotation.z = -a
  }
}
function respirator(root) {
  const rubber = finish(0x343e3b, 'stone', 0.57, 0, 0.34)
  cloth(
    root,
    rubber,
    [
      [-0.038, 0.027, 0.025, 0.085],
      [-0.027, 0.054, 0.059, 0.069],
      [0.012, 0.071, 0.074, 0.075],
      [0.04, 0.068, 0.069, 0.074],
      [0.058, 0.05, 0.05, 0.086],
      [0.076, 0.021, 0.022, 0.096],
      [0.079, 0.012, 0.01, 0.09],
    ],
    0.001,
  )
  for (const s of [-1, 1]) {
    tube(
      root,
      dark,
      [
        [0.078 * s, 0.076, -0.015],
        [0.078 * s, 0.061, 0.036],
        [0.058 * s, 0.04, 0.092],
        [0.027 * s, 0.021, 0.13],
      ],
      0.006,
    )
    tube(
      root,
      dark,
      [
        [0.078 * s, 0.072, -0.012],
        [0.07 * s, 0.025, 0.029],
        [0.048 * s, -0.012, 0.094],
      ],
      0.0045,
    )
    filter(root, 0.049 * s, 0.003, 0.114, 0.031, 0.76 * s)
  }
  filter(root, 0, 0.023, 0.134, 0.019, 0)
}

const collars = new Map()
function winterLayers(body, id) {
  const neck = body.getObjectByName('mixamorigNeck')
  const head = body.getObjectByName('mixamorigHead')
  if (!collars.has(id)) {
    const wool = finish(
      [0x343234, 0, 0x39292a, 0x2a3f46, 0x393630, 0x423422, 0x2b342e, 0x393532][id],
      'sack',
      0.83,
      0,
      1.15,
      4,
      2,
    )
    const trim = finish(
      [0x575450, 0, 0x453738, 0x4e6165, 0x443b35, 0x4d4338, 0x282e2c, 0x49443b][id],
      'sack',
      0.78,
      0,
      1.1,
      6,
      1,
    )
    const root = new T.Group()
    const w = id === 4 ? 1.04 : id === 0 ? 0.985 : id === 2 ? 0.985 : id === 7 || id === 3 ? 0.86 : 0.94
    const collar = group(root, 0, 0.014, 0.006)
    collar.scale.set(w, id === 4 ? 1.03 : 1, w)
    // A continuous high neck under the folded fabric covers the joint even
    // when the head pitches back. The wider lower band rests on the shoulders.
    cloth(
      collar,
      wool,
      [
        [-0.092, 0.054, 0.075, 0.006],
        [-0.058, 0.097, 0.106, 0.005],
        [-0.028, 0.124, 0.112, 0.009],
        [-0.006, 0.128, 0.112, 0.01],
        [0.026, 0.109, 0.101, 0.01],
        [0.04, 0.117, 0.096, 0.014],
        [0.052, 0.098, 0.087, 0.018],
        [0.079, 0.078, 0.07, 0.017],
        [0.107, 0.068, 0.06, 0.018],
        [0.134, 0.044, 0.036, 0.019],
      ],
      0.0027,
      0.007,
      id,
    )
    const wraps = id === 4 ? 1 : id === 6 || id === 2 ? 3 : 2
    for (let k = 0; k < wraps; k++) {
      const seam = group(collar, 0, -0.018 + k * 0.029, 0.013)
      seam.rotation.z = (k % 2 ? 0.092 : -0.11) + (id === 2 ? 0.095 : 0)
      seam.rotation.x = (id === 0 ? 0.33 : 0.18) + k * 0.083
      const r = 0.132 - k * 0.009
      cloth(
        seam,
        k % 2 ? trim : wool,
        [
          [-0.028, r - 0.019, r - 0.025],
          [-0.018, r - 0.002, r - 0.007],
          [-0.009, r + 0.004, r - 0.006],
          [0.004, r + 0.008, r - 0.003],
          [0.018, r, r - 0.009],
          [0.021, r - 0.006, r - 0.014],
          [0.029, r - 0.02, r - 0.035],
        ],
        0.0025,
        0.009,
        id + k,
      )
    }
    if (id === 4 || id === 6) {
      const leather = finish(id === 4 ? 0x34251c : 0x151c17, 'stone', 0.56, 0, 0.72)
      cloth(
        collar,
        leather,
        [
          [-0.029, 0.138, 0.134, 0.014],
          [-0.024, 0.146, 0.138, 0.014],
          [0.012, 0.144, 0.137, 0.014],
          [0.018, 0.139, 0.134, 0.014],
        ],
        0.0006,
        0.006,
      )
      const clasp = group(collar, -0.037, -0.006, 0.152, -0.25)
      box(clasp, brass, 0.048, 0.039, 0.006, 0, 0, 0, 0.002)
      box(clasp, leather, 0.039, 0.028, 0.008, 0, 0, 0, 0.002)
      box(clasp, tin, 0.034, 0.005, 0.006, -0.005, 0, 0.004)
      for (let i = 0; i < 5; i++)
        rod(
          collar,
          tin,
          0.0024,
          [0.022 + i * 0.013, -0.004, 0.15 - 0.003 * i],
          [0.022 + i * 0.013, -0.004, 0.155 - 0.003 * i],
          0.0024,
          6,
        )
    }
    const cap = new T.Group()
    if (id === 0) {
      const beanie = finish(0x252c30, 'sack', 0.8, 0, 1.47, 5, 3)
      cloth(
        cap,
        beanie,
        [
          [0.125, 0.086, 0.117, 0.002],
          [0.14, 0.088, 0.12, 0.001],
          [0.158, 0.086, 0.116],
          [0.177, 0.078, 0.105],
          [0.199, 0.067, 0.087],
          [0.216, 0.047, 0.069],
          [0.226, 0.032, 0.05],
          [0.233, 0.016, 0.021],
          [0.235, 0, 0],
        ],
        0.0014,
        0.002,
      )
      cloth(
        cap,
        trim,
        [
          [0.119, 0.084, 0.113],
          [0.121, 0.089, 0.122],
          [0.13, 0.091, 0.124],
          [0.159, 0.091, 0.12],
          [0.167, 0.086, 0.119],
          [0.17, 0.078, 0.11],
        ],
        0.0007,
        0.001,
      )
    }
    const liner = new T.Group()
    if (id !== 6) {
      const motionRoom = id === 4 ? 1.29 : id === 2 ? 1.07 : 1
      liner.scale.set(motionRoom, motionRoom, motionRoom)
      cloth(
        liner,
        wool,
        [
          [-0.012, 0.082, 0.075, 0.018],
          [0.046, 0.129, 0.103, 0.017],
          [0.071, 0.147, 0.112, 0.013],
          [0.12, 0.16, 0.104, 0.003],
          [0.143, 0.15, 0.096, 0.003],
          [0.162, 0.123, 0.085, 0.002],
          [0.185, 0.096, 0.071],
          [0.197, 0.066, 0.054],
          [0.206, 0.036, 0.032],
        ],
        0.0014,
        0.003,
        id,
      )
    }
    if (id === 2) {
      const scarf = group(liner, 0, 0.114, 0.021)
      scarf.rotation.x = 0.31
      cloth(
        scarf,
        trim,
        [
          [-0.083, 0.055, 0.062],
          [-0.057, 0.117, 0.093],
          [-0.036, 0.163, 0.118],
          [-0.02, 0.166, 0.125],
          [0.004, 0.162, 0.122],
          [0.013, 0.161, 0.119],
          [0.027, 0.15, 0.126],
          [0.047, 0.127, 0.119],
          [0.066, 0.088, 0.097],
          [0.08, 0.071, 0.075],
        ],
        0.003,
        -0.013,
      )
    }
    collars.set(id, [root, cap, liner])
  }
  const [root, cap, liner] = collars.get(id)
  body.getObjectByName('mixamorigSpine2').add(liner.clone())
  neck.add(root.clone())
  head.add(cap.clone())
}

const hardware = new Map()
function headGear(index) {
  if (hardware.has(index)) return hardware.get(index).clone()
  const g = new T.Group()
  if (index === 0) {
    const mount = group(g, 0.001, 0.144, 0.123)
    const steel = pbr(0x353937, 0.42, 0.72)
    box(mount, pbr(0x362e20, 0.73), 0.091, 0.042, 0.019, 0, 0, 0, 0.006)
    for (const s of [-1, 1]) {
      const strap = new T.CatmullRomCurve3([
        new T.Vector3(s * 0.027, 0, 0),
        new T.Vector3(s * 0.067, 0.003, -0.032),
        new T.Vector3(s * 0.089, 0.002, -0.115),
        new T.Vector3(s * 0.08, 0, -0.17),
        new T.Vector3(s * 0.046, -0.012, -0.23),
        new T.Vector3(0, -0.018, -0.244),
      ])
      mesh(mount, new T.TubeGeometry(strap, 18, 0.0058, 6), pbr(0x191615))
    }
    rod(mount, steel, 0.028, [0, 0, 0.003], [0, 0, 0.034], 0.026, 20)
    rod(mount, pbr(0xb0814b, 0.37, 0.83), 0.023, [0, 0, 0.033], [0, 0, 0.039], 0.024, 20)
    rod(mount, glow(0xffdaa0, 3.9), 0.017, [0, 0, 0.038], [0, 0, 0.041], 0.018, 20)
  }
  if (index === 6) respirator(group(g, 0, 0, 0.014))
  // Merge fixed parts in head-local coordinates, never merge across joints.
  const out = new T.Group(),
    sets = new Map()
  g.updateMatrixWorld()
  g.traverse((m) => {
    if (!m.isMesh) return
    if (!sets.has(m.material)) sets.set(m.material, [])
    sets
      .get(m.material)
      .push((m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld))
  })
  for (const [mat, list] of sets) mesh(out, mergeGeometries(list), mat)
  hardware.set(index, out)
  return out.clone()
}
export function dressInfected(body, index, height) {
  body.updateMatrixWorld(true)
  const scan = fitHead(body, index, weatherMap())
  const v = new T.Vector3()
  body.traverse((m) => {
    if (!m.isSkinnedMesh || !m.visible) return
    const g = m.geometry
    if (/^(North_|Skin_|Eye$|Gum$|Teeth$)/.test(m.material.name)) sculptFace(m, index)
    else if (!g.hasAttribute('rest')) {
      const attr = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
      for (let i = 0; i < attr.count; i++) {
        m.localToWorld(m.getVertexPosition(i, v))
        if (index === 7) v.y += 0.64
        else v.multiplyScalar(1.8 / height)
        attr.setXYZ(i, v.x, v.y, v.z)
      }
      g.setAttribute('rest', attr)
    }
    m.material = fabric(m.material, index)
    // One conservative animated bound per actor, not the flat T-pose bounds.
    m.boundingSphere = new T.Sphere(new T.Vector3(0, height * 0.5, 0.14), 1.62).applyMatrix4(
      m.matrixWorld.clone().invert(),
    )
    m.castShadow = m.receiveShadow = true
  })
  if (scan) winterLayers(body, index)
  costume(body, index)
  if (index === 0 || index === 6) body.getObjectByName('mixamorigHead')?.add(headGear(index))
}
