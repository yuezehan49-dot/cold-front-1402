import * as T from 'three'
import { clouds } from './SurfaceLab.js'
import { loadEffects, halo } from './DepotEffects.js'
import { random, share } from './World.js'

// The entire figure is skinned offline. _surface packs material class,
// upward exposure and visibility baked on the assembled garment.
let grain
function weatherMap() {
  if (grain) return grain
  const n = 256,
    data = new Uint8ClampedArray(n * n * 4)
  const coarse = clouds(n, 697, 4, 0.68),
    fine = clouds(n, 81, 22, 0.68),
    rng = random(1721)
  for (let i = 0; i < n * n; i++) {
    data[4 * i] = 128 + coarse[i] * 416
    data[4 * i + 1] = 128 + fine[i] * 489
    data[4 * i + 2] = rng() * 255
    data[4 * i + 3] = 255
  }
  grain = share(new T.DataTexture(new Uint8Array(data.buffer), n, n))
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.magFilter = T.LinearFilter
  grain.minFilter = T.LinearMipmapLinearFilter
  grain.generateMipmaps = grain.needsUpdate = true
  return grain
}

function winterMaterial(original, id, fx) {
  const ice = original.name === 'Glaze'
  const mat = ice
    ? new T.MeshPhysicalMaterial({
        color: 0xa9eaff,
        vertexColors: true,
        side: T.DoubleSide,
        roughness: 0.15,
        clearcoat: 0.93,
        clearcoatRoughness: 0.09,
        ior: 1.32,
        transparent: true,
        depthWrite: false,
        opacity: 0.76,
        flatShading: true,
      })
    : original.clone()
  fx[ice ? 'shell' : 'cloth'] = mat
  mat.customProgramCacheKey = () => (ice ? 'frostGlaze' : 'frostParka')
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      grain: { value: weatherMap() },
      role: { value: id },
      level: fx.frost,
      heat: fx.blink,
    })
    shader.vertexShader =
      'attribute vec4 _surface; varying vec3 vPatina, vBind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvBind=position; vPatina=_surface.xyz; vPatina.y=max(vPatina.y*.55, 255.*smoothstep(.36,.92,inverseTransformDirection(transformedNormal,viewMatrix).y));',
      )
    shader.fragmentShader =
      `
      varying vec3 vPatina, vBind;
      uniform sampler2D grain;
      uniform float role,level,heat;
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 p = vBind;
      vec2 st = vec2(p.x+p.z*.71,p.y+p.z*.37);
      vec3 cloud = texture2D(grain,st*2.13+role*.072).rgb;
      vec3 fleck = texture2D(grain,st*8.2).rgb;
      float k = vPatina.x;
      float exposed = vPatina.y/255.;
      float ao = vPatina.z/255.;
      float cloth = float(k<.5);
      float skin = float(k>3.5&&k<4.5);
      float lightOn = float(k>1.5&&k<2.5);
      float dirt = smoothstep(.3,.94,cloud.r*.73+fleck.r*.24+.32*(1.-smoothstep(-.9,-.27,p.y)));
      float seam = smoothstep(.71,.89,cloud.r*.48+fleck.g*.32+cloud.g*.24);
      vec3 base = diffuseColor.rgb;
      if(role==6. && cloth>.5){
        float camoMask = smoothstep(.55,.6,cloud.g*.8+fleck.r*.35);
        base *= mix(vec3(.62,.71,.62),vec3(1.5,1.49,1.51),camoMask);
      }
      base*= (1.-.34*dirt)*(.78+.39*fleck.g);
      base=mix(base,vec3(.054,.017,.021)*ao,seam*.69);
      base=mix(base,base*vec3(.88,.85,1.14)+vec3(.008,.006,.012),skin*.8);
      float snow=level*smoothstep(.6,1.2,cloud.g*.51+fleck.b*.41+exposed*.52+.25*cloud.r);
      snow*=clamp(exposed*1.25+.055,0.,1.)*ao*(1.-.89*skin);
      if(k>4.5&&k<5.5)snow=0.;
      diffuseColor.rgb=mix(base,vec3(.64,.74,.78)*(.64+.43*fleck.g),snow*.52);
      ${
        ice
          ? `diffuseColor.rgb+=vec3(.05,.11,.16)*fleck.g;
        diffuseColor.a*=.74+.23*fleck.g;`
          : ''
      }
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.32,float(k>2.5&&k<3.5));
      roughnessFactor=mix(roughnessFactor,.96,snow);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float edge = pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      outgoingLight+=vec3(.065,.149,.21)*edge*(.36+.64*ao);
      if(heat<=0. && lightOn>.5)outgoingLight*=.08;
      outgoingLight+=lightOn*(role==8.?vec3(1.,.018,.004):vec3(1.,.65,.28))*heat;
      #include <opaque_fragment>
    `,
        )
  }
  return mat
}
export function dressInfected(body, index, height) {
  const fx = { frost: { value: 1 }, blink: { value: 1 }, shell: null }
  body.updateMatrixWorld(true)
  body.traverse((m) => {
    if (!m.isSkinnedMesh) return
    m.material = winterMaterial(m.material, index, fx)
    m.boundingSphere = new T.Sphere(new T.Vector3(0, height * 0.5, 0.14), 2.1).applyMatrix4(
      m.matrixWorld.clone().invert(),
    )
    m.castShadow = m.receiveShadow = true
  })
  const head = body.getObjectByName('mixamorigHead')
  if (index === 0) {
    // A feathered shaft in the snow, with no extra shadow-casting light.
    const shaft = new T.CylinderGeometry(0.019, 0.45, 2.97, 16, 1, true)
    shaft.rotateX(-Math.PI / 2)
    fx.beam = new T.Mesh(
      shaft,
      new T.ShaderMaterial({
        uniforms: { brightness: fx.blink },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        vertexShader: `
        varying float power;
        varying vec3 eye,axis;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          eye=-p.xyz; axis=normalMatrix*normal;power=uv.y;
          gl_Position=projectionMatrix*p;
        }`,
        fragmentShader: `
        varying float power;
        varying vec3 eye,axis;
        uniform float brightness;
        void main(){
          float edge=abs(dot(normalize(eye),normalize(axis)));
          gl_FragColor=vec4(1.,.79,.46,.038*brightness*power*power*edge);
        }`,
      }),
    )
    fx.beam.position.set(0, 0.145, 1.66)
    head.add(fx.beam)
  }
  loadEffects().then(([smoke, flare]) => {
    if (index === 0) fx.lamp = halo(head, flare, 0xffca85, 0, 0.145, 0.174, 0.42, 0.34)
    fx.vapor = halo(head, smoke, 0xc5deef, 0, 0.02, 0.15, 0.15)
    fx.vapor.material.opacity = 0
  })
  return fx
}
