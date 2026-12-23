import * as T from 'three'

// Measurements in the neutral head joint's millimetre frame: eye half-spacing,
// height and depth, lip height, lateral shift. Each scan has its own hairline.
const features = [
  [39, 75, 158, 12, 0],
  [29, 77, 132, 11, 0],
  [42, 40, 184, -52, -2],
  [30, 85, 94, 29, 0],
  [36, 101, 111, 23, 0],
  [32, 89, 102, 20, 0],
  [32, 89, 102, 20, 0],
  [32, 88, 101, 21, 0],
]
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
const falloff = (x, y) => Math.exp(-x * x - y * y)
export function sculptFace(m, id) {
  const g = m.geometry
  if (g.hasAttribute('anatomy')) return
  const { position, skinIndex, skinWeight } = g.attributes
  const data = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const { bones, boneInverses } = m.skeleton
  const joint = bones.find((b) => b.name === 'mixamorigHead')
  const neck = bones.findIndex((b) => b.name === 'mixamorigNeck')
  const jaw = bones.findIndex((b) => b.name === 'mixamorigJaw')
  const head = bones.indexOf(joint)
  const toHead = joint.matrixWorld.clone().invert().multiply(m.matrixWorld)
  // Meshopt stores a uniformly quantized position in the inverse bind matrix.
  const scale = new T.Matrix4().multiplyMatrices(bones[0].matrixWorld, boneInverses[0]).elements[0]
  const [span, ey, depth, lip, cx] = features[id]
  const v = new T.Vector3()
  const p = new T.Vector3()
  const shaped = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const atlas = id < 3
  for (let i = 0; i < position.count; i++) {
    shaped.setXYZ(i, position.getX(i), position.getY(i), position.getZ(i))
    m.getVertexPosition(i, v).applyMatrix4(toHead).multiplyScalar(1000)
    const x = ((v.x - cx) * 32) / span,
      y = ((v.y - ey) * 66) / (ey - lip),
      z = v.z - depth
    data.setXYZ(i, x, y, z)
    if (y < -143 || y > 180 || z < -168 || Math.abs(x) > 134) continue
    const ax = Math.abs(x),
      side = Math.sign(x)
    const mask = smooth(z, -63, -12) * (1 - smooth(ax, 56, 85))
    const socket = falloff((ax - 32) / 18, y / 12)
    const brow = falloff((ax - 28) / 21, (y - 14) / 7)
    const cheek = falloff((ax - 43) / 18, (y + 24) / 15)
    const temple = falloff((ax - 59) / 18, (y - 4) / 35)
    const hollow = falloff((ax - 42) / 17, (y + 49) / 19)
    const bridge = falloff(x / 10, (y + 12) / 23)
    const lipEdge = falloff((ax - 24) / 11, (y + 65) / 13)
    const shift = (x > 0 ? 1 : -1) * (id % 2 ? -1 : 1)
    // Soften protruding eyeballs, break the symmetry of the brow, and give
    // the cheekbone an edge over the concave masseter and lower jaw.
    let dx = side * (cheek * 1.7 - hollow * 3.6 - temple * 1.3) * mask
    let dy = ((shift * 2 - 1.8) * brow + shift * 2.6 * lipEdge - y * socket * 0.16) * mask
    let dz = (brow * 4.5 - socket * (atlas ? 4 : 3.3) + cheek * 3.6 - hollow * 5 + bridge * 2.4) * mask
    if (atlas) {
      const crown = smooth(y, -145, -79) * (1 - smooth(ax, 70, 110)) * smooth(z, -174, -98)
      dx -= v.x * [0.09, 0.015, 0.101][id] * crown
      dz -= [25, 12, 55][id] * crown
      dy += [7, 5, 39][id] * crown
      if (id === 2) {
        dy -= 0.21 * (v.y - 47) * smooth(y, -162, -104)
        dz -= 0.096 * Math.max(0, 35 - v.y) * crown
      }
      // Original static meshes had no lower-lip weights. Blend into the neck
      // below the chin, but keep the teeth and brow on their respective joints.
      if (y > -124 && ax < 73 && z > -64) {
        const chin = smooth(y, -124, -94) * smooth(z, -64, -18) * (1 - smooth(ax, 53, 73))
        if (chin > 0) {
          const lower = (1 - smooth(y, -83, -60)) * chin * (1 - smooth(ax, 24, 56)) * (id === 2 ? 0.32 : 0.48)
          const neckW = (1 - chin) * (1 - smooth(y, -122, -60))
          const a = Math.round(lower * 255),
            b = Math.round(neckW * 255)
          skinIndex.setXYZW(i, head, jaw, neck, 0)
          skinWeight.setXYZW(i, (255 - a - b) / 255, a / 255, b / 255, 0)
        }
      }
    } else {
      const chin = falloff(x / 31, (y + 90) / 22) * mask
      dx += chin * (id === 4 ? -2.7 : id === 7 ? 3 : 1)
      dz -= chin * (id === 4 ? 5 : 8)
      dz += mask * falloff(x / 11, (y + 31) / 10) * (id === 3 ? 3.5 : -3)
    }
    p.fromBufferAttribute(position, i)
    const mm = 0.001 / scale
    shaped.setXYZ(i, p.x + dx * mm, p.y + dy * mm, p.z + dz * mm)
  }
  g.setAttribute('anatomy', data)
  // Do not wrap a raised brow or crown past the range of the original
  // quantized Int16 accessor. Keep the same inverse bind transform.
  g.setAttribute('position', shaped)
  g.boundingBox = g.boundingSphere = null
  if (atlas) skinWeight.needsUpdate = skinIndex.needsUpdate = true
}

// A single shader family for the face/body, eyes, teeth and gums. Coordinates
// stay in the bind pose even while the jaw moves and the head turns.
const functions = /* glsl */ `
  varying vec3 vTissue;
  uniform sampler2D grain;
  uniform float variant;
  float patchAt(vec2 d) {return exp(-dot(d,d));}
  vec3 irisLayer(vec2 point, float side, float fleck) {
    vec2 uv=point-vec2(sin(variant*4.3+side)*1.5,1.7+side*.75);
    float dist=length(uv);
    float streak=sin(atan(uv.y,uv.x)*29.+fleck*4.);
    float cloud=smoothstep(-.45,.48,sin(variant*2.3+side*1.7))*.79;
    vec3 sclera=mix(vec3(.26,.21,.165),vec3(.48,.49,.40),cloud);
    sclera*=1.-smoothstep(4.,13.,length(point*vec2(.8,1.2)))*.69;
    vec3 iris=mix(vec3(.047,.064,.052),vec3(.25,.32,.29),cloud);
    iris*=.94+streak*.19+fleck*.18;
    iris*=mix(.23+cloud*.47,1.,smoothstep(1.4,2.6,dist));
    iris*=1.-.64*smoothstep(4.,6.,dist);
    float glint=patchAt((uv-vec2(-2.2,2.7))/vec2(.92,.71));
    return mix(iris,sclera,smoothstep(5.4,6.45,dist))+vec3(.39,.52,.55)*glint;
  }
`
const layer = /* glsl */ `
  vec3 h=vTissue;
  vec2 q=h.xy;
  float side=sign(q.x);
  vec2 eye=vec2(abs(q.x)-32., q.y+.055*(abs(q.x)-32.));
  vec2 xy=q+vec2(.44,.28)*h.z;
  vec3 large=texture2D(grain,xy*.0034+variant*.17).rgb;
  vec3 small=texture2D(grain,xy*.014+variant*.37).rgb;
  vec3 grit=texture2D(grain,xy*.00144+variant*.63).rgb;
  float nearSkin=1.-smoothstep(1.6,5.,length(vViewPosition));
  float detail=0.;
  float gloss=0.;
  #ifdef CORNEA
    diffuseColor.rgb=irisLayer(eye,side,small.b);
    gloss=1.;
  #elif defined(ENAMEL) || defined(GINGIVA)
    float opening=abs(h.y+66.+4.*cos(q.x*.083));
    float cavity=smoothstep(5.,22.,opening+abs(h.x)*.21);
    #ifdef ENAMEL
      diffuseColor.rgb=mix(vec3(.39,.302,.182),vec3(.094,.039,.017),cavity)*(.64+.62*large.g);
      gloss=.49;
    #else
      diffuseColor.rgb=vec3(.105,.016,.018)*(.37+.8*large.r);
      gloss=.84;
    #endif
  #else
    float front=smoothstep(-49.,-12.,h.z)*(1.-smoothstep(50.,76.,abs(q.x)));
    float face=front*smoothstep(-128.,-90.,q.y)*(1.-smoothstep(34.,69.,q.y));
    float skin=1.;
    #ifdef SCANNED
      skin=max(face,smoothstep(-199.,-130.,q.y)*.23);
    #endif
    float socket=patchAt((eye+vec2(0.,3.))/vec2(22.,16.))*face;
    float lid=length(eye/vec2(12.,7.2));
    float lip=patchAt(vec2(q.x/28.,(q.y+66.)/12.))*face;
    float cheek=patchAt(vec2((abs(q.x)-42.)/20.,(q.y+33.)/19.))*face;
    float bruise=clamp(socket*1.36+cheek*(.73+side*.33)*large.r+lip*.6,0.,1.);
    float stain=smoothstep(.39,.88,grit.r*.71+large.r*.45+small.g*.24-.18);

    vec3 color=diffuseColor.rgb;
    float value=dot(color,vec3(.25,.63,.12));
    vec3 base=mix(color,vec3(value)*vec3(.91,.96,.94),.38);
    base*=mix(vec3(.81,.84,.85),vec3(1.17,1.09,.99),large.r);
    #ifdef DERMIS
      base=mix(base,vec3(value)*vec3(.85,.94,.93),.56);
      vec2 jawPoint=vec2(abs(q.x)-37.,q.y+65.);
      float beard=smoothstep(.18,.95,patchAt(jawPoint/vec2(34.,32.))+.7*patchAt(vec2(q.x/31.,(q.y+87.)/16.)))*front;
      if(variant<.1||abs(variant-7.)<.1)base*=1.-beard*(.25+.53*smoothstep(.32,.52,small.b));
      if(abs(variant-3.)<.1){
        float frost=patchAt((q-vec2(-41.,-8.))/vec2(41.,68.))*front;
        base=mix(base,vec3(.26,.38,.42),frost*smoothstep(.23,.82,large.g+.23*small.b)*.71);
      }
      if(abs(variant-7.)<.1)base*=mix(vec3(1.),vec3(.56,.22,.18),front*patchAt((q+vec2(27.,44.))/vec2(34.,39.)));
      if(abs(variant-2.)<.1){
        float hairline=1.-smoothstep(9.,38.,abs(q.x)*.24+q.y-12.-max(0.,h.z+95.)*.72);
        base*=mix(vec3(.15,.118,.104),vec3(1.),hairline);
      }
      base*=mix(vec3(.47,.19,.24),vec3(1.),smoothstep(.05,.85,grit.r*.54+large.g*.49+small.r*.22));
      base*=mix(vec3(.75,.67,.62),vec3(1.14,1.13,1.08),small.r);
    #endif
    base*=1.09-.39*stain;
    base=mix(base,base*vec3(.97,.99,1.12),.76*skin);
    base*=mix(vec3(1.),vec3(.56,.29,.35),bruise);
    base*=mix(vec3(1.),vec3(.69,.25,.21),lip);
    // Mottled capillaries under thin skin, nasolabial folds and eyelid creases.
    float warp=(large.g-.5)*3.5+(small.g-.5)*1.1;
    float fold=abs(abs(q.x)-18.-clamp((-q.y-35.)*.38,0.,14.)+warp*.44);
    float lines=exp(-fold*fold*.63)*patchAt(vec2(0.,(q.y+56.)/21.));
    lines+=.66*exp(-abs(lid-1.5+warp*.073)*9.)*smoothstep(1.,7.,-q.y);
    float brow=patchAt(vec2(q.x/39.,(q.y-24.)/14.));
    lines+=brow*.46*pow(.5+.5*cos(q.y*1.36+abs(q.x)*.19+warp),5.);
    float vein=1.-smoothstep(.004,.021,abs(grit.r+.11*large.g-.52));
    vec2 wound=q;
    wound.x*=mod(variant,2.)<.5?1.:-1.;
    wound.x-=39.+sin(variant*5.)*8.;
    wound.y+=32.+13.*cos(variant*3.);
    float path=abs(wound.x+(.23+.24*cos(variant))*wound.y+warp*1.6);
    float endCut=1.-smoothstep(11.,34.,abs(wound.y)+grit.g*8.);
    float split=(1.-smoothstep(.48,3.1,path+small.r*1.26))*endCut;
    float flesh=(1.-smoothstep(2.,9.,path+2.8*small.g))*endCut;
    float flecks=smoothstep(.63,.88,large.g*.54+small.g*.45+.21*grit.b)*flesh;
    float trickle=(1.-smoothstep(.42,1.75,abs(abs(q.x)-19.+(q.y+66.)*.121+warp*.59)))*
      patchAt(vec2(0.,(q.y+78.)/19.))*smoothstep(-2.,13.,q.x*sign(sin(variant+1.)));
    float scab=clamp((split+flecks+trickle*.81)*face,0.,1.);
    base*=1.-lines*face*.48*nearSkin;
    base*=mix(vec3(1.),vec3(.65,.55,.66),nearSkin*vein*skin*.54);
    base*=mix(vec3(1.),vec3(.89,.29,.26),flesh*face);
    base=mix(base,vec3(.084,.008,.006)*(.35+large.g),scab);
    base*=1.-.51*split*face;
    if(abs(variant-3.)<.1)base+=face*socket*smoothstep(0.,.45,-side)*vec3(.065,.124,.156)*small.r;
    gloss=clamp(socket*.57+lip*.55+scab+flesh*.42*face,0.,1.);
    detail=nearSkin*skin*((small.b-.5)*.000085+(grit.b-.5)*.00018
      +(large.g-.5)*.00048+(small.g-.5)*.00018-face*(lines*.00049+split*.0012)+scab*.00037);
    #ifdef SCANNED
      float eyeball=(1.-smoothstep(.67,1.13,lid+warp*.026))*face;
      base=mix(base,irisLayer(eye,side,small.b),eyeball*.96);
      gloss=max(gloss,eyeball);
      detail*=1.-eyeball;
    #endif
    #ifdef SCANNED
      // The first three meshes share one material between the face and clothes.
      float cloth=(1.-smoothstep(-140.,-95.,q.y))*(1.-skin);
      float collar=patchAt(vec2((q.x+45.*cos(variant*3.))/111.,(q.y+217.)/145.));
      float stainEdge=grit.r*.46+large.g*.39+small.g*.13+collar*.28;
      float soaked=smoothstep(.55,.8,stainEdge);
      color*=mix(vec3(.89,.86,.82),vec3(.39,.077,.058),soaked*cloth);
      color*=1.-grit.g*cloth*.29;
      detail+=cloth*nearSkin*(small.g-.5)*.00014;
    #else
      float injury=patchAt(vec2((h.x-68.*cos(variant*2.))/162.,(h.y+341.)/204.));
      base*=mix(vec3(1.),vec3(.55,.165,.12),smoothstep(.64,.89,large.r*.46+grit.r*.58+injury*.31)*injury);
    #endif
    if(abs(variant-1.)<.1)base*=mix(vec3(1.),vec3(.79,.82,.86),front);
    diffuseColor.rgb=mix(color,base,skin);
  #endif
`
export function skinMaterial(mat, id, map) {
  const kind =
    mat.name === 'Tissue'
      ? 'DERMIS'
      : mat.name === 'Eye'
        ? 'CORNEA'
        : mat.name === 'Gum'
          ? 'GINGIVA'
          : mat.name === 'Teeth'
            ? 'ENAMEL'
            : id < 3
              ? 'SCANNED'
              : 'SKIN'
  mat.defines = { ...mat.defines, [kind]: 1 }
  mat.metalness = 0
  mat.normalScale?.setScalar(id < 3 ? 0.45 : 0.74)
  mat.customProgramCacheKey = () => 'infected-dermis-' + kind
  mat.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: map }
    s.uniforms.variant = { value: id }
    s.vertexShader =
      'attribute vec3 anatomy; varying vec3 vTissue;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTissue=anatomy;')
    s.fragmentShader =
      functions +
      s.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n' + layer)
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
     roughnessFactor=mix(clamp(roughnessFactor,.58,.82),.23,gloss);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
      vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition);
      vec3 tx=cross(sy,normal), ty=cross(normal,sx);
      float det=dot(sx,tx);
      vec3 grad=(tx*dFdx(detail)+ty*dFdy(detail))*sign(det);
      normal=normalize(normal-grad/max(abs(det),1.e-9));`,
        )
  }
}
