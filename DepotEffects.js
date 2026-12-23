import * as T from 'three'
import { particleFiles } from './ModelFiles.js'
import { random, light, share } from './World.js'

const textures = new Map()
function loadMap(name) {
  if (!textures.has(name)) {
    const inline = document.getElementById('fx-' + name)
    const url = inline ? 'data:image/png;base64,' + inline.textContent : './particles/' + name + '.png'
    inline?.remove()
    const pending = new T.TextureLoader().loadAsync(url).then((texture) => {
      texture.colorSpace = T.SRGBColorSpace
      return share(texture)
    })
    textures.set(name, pending)
  }
  return textures.get(name)
}
export const loadFlare = () => loadMap(particleFiles[1])
export const loadEffects = () => Promise.all(particleFiles.map(loadMap))

export function halo(parent, map, color, x, y, z, width, height = width) {
  const material = new T.SpriteMaterial({
    map,
    color,
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    fog: false,
  })
  const sprite = new T.Sprite(material)
  sprite.scale.set(width, height, 1)
  sprite.position.set(x, y, z)
  parent.add(sprite)
  return sprite
}

// A fixed-size set of rotating vapour cards and a single GPU particle draw for
// incandescent chips. One burst clock also drives local light, flash and trails.
export class DepotEffects {
  constructor(scene, maps) {
    const [smoke, flare, spark] = maps,
      rand = random(812)
    this.flare = flare
    // Two shafts over the cold dock and motes caught in the working lights.
    // Both particle fields stay on the GPU. No full-screen raymarch or extra camera.
    const shafts = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.BackSide,
      vertexShader: `
      varying vec3 v; varying vec3 n; varying float h;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        v=-p.xyz; n=normalMatrix*normal; h=uv.y;
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `
      varying vec3 v; varying vec3 n; varying float h;
      void main(){
        float a=abs(dot(normalize(n),normalize(v)));
        gl_FragColor=vec4(.33,.64,.99,.141*a*a*smoothstep(.02,1.,h));
      }`,
    })
    const cone = new T.CylinderGeometry(0.25, 1.27, 3.12, 24, 1, true)
    for (const sign of [-1, 1]) {
      const beam = new T.Mesh(cone, shafts)
      beam.position.set(sign * 0.89, 1.53, -6.05)
      beam.rotation.x = -0.39
      scene.add(beam)
    }
    const dust = new T.BufferGeometry(),
      samples = new Float32Array(1320 * 3)
    for (let i = 0; i < samples.length; i++) samples[i] = rand()
    dust.setAttribute('position', new T.BufferAttribute(samples, 3))
    const motes = new T.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float time;varying float alpha;
      void main(){
        vec3 p=position*vec3(8.5,3.,11.)-vec3(4.25,0.,6.5);
        p.y=mod(p.y-time*(.04+position.x*.11),3.);
        p.x+=sin(time*.43+position.y*31.)*.26;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        alpha=smoothstep(.6,2.,-eye.z)*(.14+.13*sin(time+position.z*165.));
        gl_PointSize=clamp(5./max(.1,-eye.z),1.5,3.);
        gl_Position=projectionMatrix*eye;
      }`,
      fragmentShader: `
      varying float alpha;
      void main(){gl_FragColor=vec4(.68,.86,1.,alpha*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}
    `,
    })
    const specks = new T.Points(dust, motes)
    specks.frustumCulled = false
    scene.add(specks)
    this.dustTime = motes.uniforms.time
    this.time = 0
    this.clouds = []
    for (const [x, y, z, spread, col] of [
      [-3.89, 0.15, -2.37, 1.7, 0x84badb],
      [0.18, 0.12, -5.1, 2.15, 0x84d9f9],
      [2.24, 1.8, -1.22, 0.45, 0xf8c69c],
    ]) {
      for (let i = 0; i < 6; i++) {
        const s = halo(scene, smoke, col, x, y, z, 1)
        this.clouds.push({
          s,
          x,
          y,
          z,
          spread,
          offset: (i + rand() * 0.55) / 6,
          spin: rand() * 5,
          speed: 0.095 + rand() * 0.114,
        })
      }
    }
    this.flash = halo(scene, spark, 0xffedb2, 0, 0, 0, 1.54, 1.17)
    this.arc = light(scene, 0xff994b, 0, 2.6, 0, 0, 0)
    const n = 132,
      geo = new T.BufferGeometry()
    const seeds = new Float32Array(n * 3)
    for (let i = 0; i < seeds.length; i++) seeds[i] = rand()
    geo.setAttribute('position', new T.BufferAttribute(seeds, 3))
    const mat = new T.ShaderMaterial({
      uniforms: { age: { value: 4 }, strength: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
    uniform float age,strength;
    varying vec2 direction;
    varying float life;
    void main(){
      float t=max(0.,age-position.x*.19);
      vec3 vel=vec3((position.y-.57)*4.8,1.7+position.z*2.1-2.*position.x,2.6*position.x+.45)*strength;
      vec3 p=vel*t-vec3(0.,5.6*t*t,0.);
      vec4 eye=modelViewMatrix*vec4(p,1.);
      life=(1.-smoothstep(.08,.96,t))*step(.001,t);
      vec3 v=mat3(modelViewMatrix)*(vel-vec3(0.,11.2*t,0.));
      direction=normalize(v.xy*vec2(1.,-1.)+vec2(.0001));
      gl_PointSize=clamp((17.+30.*position.x)/max(.1,-eye.z),2.5,34.);
      gl_Position=projectionMatrix*eye;
    }`,
      fragmentShader: `
    varying vec2 direction;varying float life;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float hot=max(0.,1.-length(vec2(dot(p,direction)*2.,dot(p,vec2(-direction.y,direction.x))*10.)));
      gl_FragColor=vec4(9.,1.8+life*1.8,.41,life*hot);
    }`,
    })
    this.chips = new T.Points(geo, mat)
    this.chips.frustumCulled = false
    scene.add(this.chips)
    this.age = 4
  }
  burst(x, y, z, strength = 1) {
    this.age = 0
    for (const node of [this.flash, this.arc, this.chips]) node.position.set(x, y, z)
    this.chips.material.uniforms.strength.value = strength
  }
  update(dt) {
    this.time += dt
    this.dustTime.value = this.time
    this.age += dt
    const a = this.age
    this.chips.material.uniforms.age.value = a
    this.chips.visible = a < 1.2
    this.flash.visible = a < 0.29
    this.flash.material.rotation = a * 3.6
    const glow = Math.max(0, 1 - a * 3.55) ** 2 * (0.6 + 0.4 * Math.cos(a * 61))
    this.flash.material.opacity = glow * 1.65
    this.arc.intensity = glow * 5
    for (const { s, x, y, z, spread, offset, speed, spin } of this.clouds) {
      const f = (this.time * speed + offset) % 1
      s.position.set(
        x + spread * (f * 0.75 + Math.sin(spin) * 0.7),
        y + f * spread * 0.71,
        z + Math.cos(spin) * spread * 0.31,
      )
      s.material.opacity = Math.sin(Math.PI * f) * (spread < 1 ? 0.18 : 0.297)
      s.material.rotation = spin + f * 0.85
      s.scale.setScalar(spread * (0.54 + 1.06 * f))
    }
  }
}
