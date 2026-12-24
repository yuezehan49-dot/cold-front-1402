import * as T from 'three'
import { clouds } from './SurfaceLab.js'
import { TAU } from './World.js'
import { halo } from './DepotEffects.js'
import { texture } from './DecalTextureFactory.js'

function mist() {
  return texture('mist', 128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#e7eff7')
    g.addColorStop(0.38, '#c7d6e484')
    g.addColorStop(1, '#c2deff00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
export class ParticleSystem {
  constructor(scene) {
    this.scene = scene
    this.effects = []
  }
  groundFog() {
    const bands=Array.from({length:9},(_,i)=>{
      const vapor=new T.Sprite(new T.SpriteMaterial({
        map:mist(),color:0xc8deef,transparent:true,depthWrite:false,opacity:.17,
      }))
      this.scene.add(vapor)
      vapor.scale.set(12+i%3*3,1.1+i%4*.3,1)
      vapor.position.set(0,.18,10-i*3.2)
      return vapor
    })
    this.effects.push(t=>{
      bands.forEach((s,i)=>{s.position.x=5.4*Math.sin(i*2.4+t*.11)})
      return true
    })
  }
  shatter(at,height,dir) {
    const origin=at.clone()
    if(dir)origin.addScaledVector(dir,-.27)
    origin.y+=height
    const chips=new T.InstancedMesh(new T.OctahedronGeometry(1),
      new T.MeshStandardMaterial({color:0x8fcfe7,roughness:.19,emissive:0x304557}),16)
    chips.frustumCulled=false
    const dust=new T.Sprite(new T.SpriteMaterial({map:mist(),color:0xcfefff,depthWrite:false,transparent:true}))
    dust.position.copy(origin)
    const paths=Array.from({length:chips.count},()=>new T.Vector3(
      Math.random()*3-1.5,Math.random()*3.1,Math.random()*3-1.5,
    ))
    const shard=new T.Object3D()
    this.scene.add(chips,dust)
    this.effects.push(t=>{
      if(t>.56){
        this.scene.remove(chips,dust)
        chips.dispose()
        chips.geometry.dispose()
        chips.material.dispose()
        dust.material.dispose()
        return false
      }
      paths.forEach((v,i)=>{
        shard.position.copy(origin).addScaledVector(v,t)
        shard.position.y-=5.8*t*t
        shard.rotation.set(t*9+i,v.x+t*8,v.z+t*13)
        shard.scale.set(.022,.051+i%3*.014,.014).multiplyScalar(1-t/.56)
        shard.updateMatrix()
        chips.setMatrixAt(i,shard.matrix)
      })
      chips.instanceMatrix.needsUpdate=true
      dust.scale.setScalar(.28+t*1.4)
      dust.material.opacity=.72*(1-t/.56)
      return true
    })
  }
  absorb(hit, camera) {
    const count = 285,
      geo = new T.BufferGeometry()
    const pos = new T.BufferAttribute(new Float32Array(count * 3), 3)
    const col = new T.BufferAttribute(new Float32Array(count * 3), 3)
    const blue = new T.Color(0.38, 4, 7),
      gold = new T.Color(8, 4, 0.48)
    const paths = Array.from({ length: count }, (_, i) => {
      col.setXYZ(i, ...(i % 4 ? blue : gold).toArray())
      const v = new T.Vector3().random().subScalar(0.5).applyMatrix4(hit.matrixWorld)
      pos.setXYZ(i, v.x, v.y, v.z)
      return { start: v, phase: Math.random() * TAU, delay: Math.random() * 0.28 }
    })
    geo.setAttribute('position', pos)
    geo.setAttribute('color', col)
    const points = new T.Points(
      geo,
      new T.PointsMaterial({
        vertexColors: true,
        map: mist(),
        size: 0.058,
        depthWrite: false,
        blending: T.AdditiveBlending,
        transparent: true,
      }),
    )
    points.frustumCulled = false
    const grid = new T.Mesh(
      new T.BoxGeometry(1, 1, 1, 12, 7, 9),
      new T.MeshBasicMaterial({
        color: blue,
        wireframe: true,
        opacity: 0.48,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    hit.matrixWorld.decompose(grid.position, grid.quaternion, grid.scale)
    const initial = grid.scale.clone(),
      end = new T.Vector3(),
      v = new T.Vector3()
    this.scene.add(points, grid)
    // One camera-facing pulse reframes a whole stack without an extra render pass.
    const pulse = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { phase: { value: 0 } },
        vertexShader: `
        varying vec2 v;
        void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,
        fragmentShader: `
        varying vec2 v;uniform float phase;
        void main(){
          float radius=length(v);
          float theta=atan(v.y,v.x)+phase*1.83;
          float r=.16+.71*pow(1.-phase,1.6);
          float dist=abs(radius-r);
          float ticks=smoothstep(.64,.85,cos(64.*theta));
          float band=exp(-100.*dist)+.18*exp(-15.*dist);
          band+=ticks*.44*exp(-130.*abs(dist-.048));
          float pulse=sin(3.14159*pow(phase,.621));
          vec3 tint=mix(vec3(.07,1.55,3.6),vec3(3.7,1.45,.22),smoothstep(.68,.96,sin(theta*3.)));
          gl_FragColor=vec4(tint,band*pulse*.94);
        }
      `,
      }),
    )
    pulse.position.copy(grid.position)
    pulse.quaternion.copy(camera.quaternion)
    const width = T.MathUtils.clamp(initial.length() * 0.79, 0.72, 2.76)
    pulse.scale.setScalar(width)
    this.scene.add(pulse)
    const flash =
      this.flare &&
      halo(this.scene, this.flare, 0x80e7ff, ...grid.position.toArray(), width * 1.43, width * 0.72)
    if (flash) flash.material.opacity = 0
    this.effects.push((t) => {
      end.set(0, -0.102, -0.245).applyMatrix4(camera.matrixWorld)
      paths.forEach(({ start, phase, delay }, i) => {
        const f = T.MathUtils.clamp((t - delay) / 0.61, 0, 1),
          amp = 0.14 * Math.sin(f * Math.PI)
        v.lerpVectors(start, end, f * f)
        const a = phase + f * 7
        pos.setXYZ(i, v.x + Math.sin(a) * amp, v.y + Math.cos(a) * amp + amp, v.z)
      })
      pos.needsUpdate = true
      const phase = Math.min(1, t / 0.675)
      pulse.material.uniforms.phase.value = phase
      pulse.position.lerpVectors(grid.position, end, phase * phase * 0.5)
      if (flash) {
        flash.position.copy(pulse.position)
        flash.material.opacity = Math.sin(phase * Math.PI) * 0.73
      }
      grid.scale.copy(initial).multiplyScalar(Math.max(0.001, 1 - t * 1.95))
      grid.material.opacity = Math.max(0, 0.48 - t)
      points.material.opacity = Math.min(1, (0.9 - t) * 4)
      if (t < 0.9) return true
      if (flash) {
        flash.removeFromParent()
        flash.material.dispose()
      }
      for (const o of [points, grid, pulse]) {
        o.removeFromParent()
        o.geometry.dispose()
        o.material.dispose()
      }
      return false
    })
  }
  setSnowfall(intensity) {
    // Draw a stable subset of the same flakes as the front reaches this area.
    for (const geo of this.snowFields ?? []) {
      const count = Math.round(geo.attributes.position.count * intensity / 100)
      geo.setDrawRange(0, count)
    }
  }
  snow() {
    const geo = new T.BufferGeometry(),
      count = 17600
    const xyz = new Float32Array(count * 3),
      seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      xyz[i * 3] = (Math.random() - 0.5) * 33
      xyz[i * 3 + 1] = Math.random() * 18 - 9
      xyz[i * 3 + 2] = -2.69 - Math.random() ** 1.65 * 19
      seed[i] = Math.random()
    }
    geo.setAttribute('position', new T.BufferAttribute(xyz, 3))
    geo.setAttribute('seed', new T.BufferAttribute(seed, 1))
    const mat = new T.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute float seed;uniform float time;
        varying float alpha;
        void main(){
          vec3 p=position;
          float speed=2.8+3.61*seed;
          p.x=mod(p.x+16.5+speed*time*1.04+.6*sin(time*1.36+position.z*.41)+.29*sin(time+seed*32.),33.)-16.5;
          p.y=mod(p.y+9.-speed*time+.33*cos(p.x*1.2+seed*81.),18.)-9.;
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp((13.+seed*41.)/(-mv.z),2.,29.);
          alpha=(.19+.56*seed)*exp(.068*p.z);
        }`,
      fragmentShader: `varying float alpha;
        void main(){
          vec2 p=gl_PointCoord-.5;
          float len=length(vec2(p.x+p.y, (p.x-p.y)*3.3));
          gl_FragColor=vec4(.66,.82,.99,alpha*(1.-smoothstep(.015,.63,len)));
        }`,
    })
    this.snowFields ??= []
    this.snowFields.push(geo)
    const snow = new T.Points(geo, mat)
    snow.frustumCulled = false
    this.scene.add(snow)
    this.effects.push((t) => {
      mat.uniforms.time.value = t
      return true
    })
  }
  bubbles(x, y, z) {
    const geo = new T.SphereGeometry(1, 10, 6)
    const dots = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({
        color: 0xffba67,
        transparent: true,
        opacity: 0.49,
        roughness: 0.18,
        metalness: 0.23,
      }),
      46,
    )
    const temp = new T.Object3D()
    const data = Array.from({ length: dots.count }, () => {
      const angle = Math.random() * TAU,
        r = 0.217 * Math.sqrt(Math.random())
      return [x + r * Math.cos(angle), z + r * Math.sin(angle), Math.random(), 0.76 + Math.random()]
    })
    dots.frustumCulled = false
    this.scene.add(dots)
    this.effects.push((t) => {
      data.forEach(([u, v, start, speed], i) => {
        const f = (start + t * speed) % 1,
          r = 0.007 * Math.sin(f * 3.14)
        temp.position.set(u, y - 0.008 + f * 0.009, v)
        temp.scale.set(r * 1.1, r, r * 1.1)
        temp.updateMatrix()
        dots.setMatrixAt(i, temp.matrix)
      })
      dots.instanceMatrix.needsUpdate = true
      return true
    })
  }
  steam(x, y, z) {
    const smoke = texture('vapor', 256, 256, (c, w, h) => {
      const noise = clouds(w, 103, 4, 0.63),
        pixels = c.createImageData(w, h)
      for (let i = 0; i < w * h; i++) {
        const x = (i % w) / w - 0.5,
          y = Math.floor(i / w) / h - 0.5
        const density = Math.max(0, 1 - 4 * (x * x + y * y)) ** 2
        pixels.data.set(
          [212, 209, 199, Math.max(0, Math.min(255, density * (101 + noise[i] * 585)))],
          i * 4,
        )
      }
      c.putImageData(pixels, 0, 0)
    })
    const wisps = Array.from({ length: 47 }, () => {
      const sprite = new T.Sprite(
        new T.SpriteMaterial({
          map: smoke,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      )
      this.scene.add(sprite)
      return [sprite, Math.random(), Math.random() * 0.32 - 0.16, Math.random() * 0.26 - 0.13]
    })
    this.effects.push((t) => {
      for (const [s, start, a, b] of wisps) {
        const f = (t * 0.65 + start) % 1
        s.position.set(x + a + Math.sin(12 * f + 9 * a) * f * 0.067, y + 0.53 * f, z + b + 0.06 * f)
        s.material.opacity = 0.064 * Math.sin(f * Math.PI)
        s.scale.setScalar(0.084 + 0.225 * f)
        s.scale.y *= 1.98
        s.material.rotation = Math.sin(14 * f + a * 32) * 0.31
      }
      return true
    })
  }
  update(dt) {
    this.effects = this.effects.filter((fn) => fn((fn.age = (fn.age || 0) + dt), dt))
  }
}
