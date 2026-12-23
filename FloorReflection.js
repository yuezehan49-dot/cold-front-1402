import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { cacheReflection, share } from './World.js'
import { clouds } from './SurfaceLab.js'

// The projected mirror image moves with the camera. Roughness, ripples and
// puddle boundaries must sample the floor's own UVs so they stay put.
function wetness() {
  const n = 512,
    large = clouds(n, 721, 5, 0.69),
    grit = clouds(n, 4, 38, 0.71)
  const pixels = new Uint8ClampedArray(n * n * 4)
  for (let i = 0; i < large.length; i++) {
    pixels[i * 4] = 117 + large[i] * 540 + grit[i] * 95
    pixels[i * 4 + 1] = 127 + grit[i] * 460
    pixels[i * 4 + 2] = 127 + grit[(i + 23647) % large.length] * 420
    pixels[i * 4 + 3] = 255
  }
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), n, n)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.needsUpdate = true
  return map
}
let mask
export function floorReflection(parent, w, d, z, depot) {
  const mirror = new Reflector(new T.PlaneGeometry(w, d), {
    textureWidth: 768,
    textureHeight: 480,
    multisample: 0,
    clipBias: 0.0015,
  })
  const m = mirror.material
  m.uniforms.surfaceMap = { value: (mask ??= share(wetness())) }
  m.uniforms.warehouse = { value: depot ? 1 : 0 }
  m.vertexShader =
    'varying vec2 surfaceUV;\n' +
    m.vertexShader.replace('vUv = textureMatrix', 'surfaceUV=uv; vUv = textureMatrix')
  m.fragmentShader =
    'varying vec2 surfaceUV; uniform sampler2D surfaceMap; uniform float warehouse;\n' +
    m.fragmentShader.replace(
      'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',
      `vec2 st=vUv.xy/vUv.w;
    vec3 wet=texture2D(surfaceMap,surfaceUV*vec2(1.7,2.8)).rgb;
    float film=smoothstep(.45,.63,wet.r);
    float blur=mix(.008,.0019,film);
    st+=(wet.gb-.5)*vec2(.006,.012)*mix(.56,1.,warehouse);
    vec3 sum=vec3(0.);
    for(int i=-4;i<=4;i++){
      vec2 d=vec2(sin(float(i)*4.22)*.45,float(i))*blur;
      sum+=min(texture2D(tDiffuse,st+d).rgb,vec3(2.6));
    }
    float opacity=mix(.115+.12*wet.r,.035+.31*film,warehouse);
    gl_FragColor=vec4(sum/9.,opacity);`,
    )
  m.transparent = true
  m.depthWrite = false
  mirror.rotation.x = -Math.PI / 2
  mirror.position.set(0, 0.001, z)
  mirror.renderOrder = -3
  cacheReflection(mirror)
  parent.add(mirror)
  return mirror
}
