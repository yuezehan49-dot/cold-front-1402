import * as T from 'three'
import { infectedRig } from './HallActors.js'
import { range, clear } from './Pursuit.js'
import { box, glow, mesh, move, groundY, sameFloor, group, rod, ellipsoid } from './World.js'

// Reuse the winter skeletons. Clean the fabric, warm the skin, remove the
// ice and use steady breathing rather than the infected head/stride layer.
function living(rig, tint, keepLamp = false) {
  if (!rig) return
  const mat = rig.fx.cloth
  const color = new T.Color(tint)
  mat.customProgramCacheKey = () => 'survivor'
  mat.onBeforeCompile = (s) => {
    s.uniforms.coat = { value: color }
    s.vertexShader =
      'attribute vec4 _surface; varying float vClass;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvClass=_surface.x;')
    s.fragmentShader =
      'uniform vec3 coat; varying float vClass;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    if(vClass<.5) diffuseColor.rgb=mix(diffuseColor.rgb,coat,.68)*(.54+dot(diffuseColor.rgb,vec3(.42)));
    if(abs(vClass-4.)<.5)diffuseColor.rgb=diffuseColor.rgb*vec3(1.65,1.12,.93)+vec3(.14,.057,.028);
    if(abs(vClass-2.)<.5)diffuseColor.rgb=vec3(1.);
   `,
      )
  }
  if (rig.fx.shell) rig.fx.shell.opacity = 0
  if (rig.fx.blink) rig.fx.blink.value = keepLamp ? 1.2 : 0
  if (rig.fx.beam) rig.fx.beam.visible = false
  if (rig.fx.vapor) rig.fx.vapor.visible = false
}
export function breathe(rig, t, dt, walk = 0, wave = false) {
  if (!rig) return
  const { idle, mixer, motion } = rig
  motion.restore()
  for (const action of Object.values(rig.actions)) action.setEffectiveWeight(0)
  rig.sample(walk ? rig.walk : idle, t * (walk ? 1 : 0.44), 1)
  mixer.update(0)
  // AnimationMixer skips a write when a sample repeats (including paused CCTV).
  // Save the sampled pose before layering breathing or a wave.
  for (const [bone, q] of motion.restores) q.copy(bone.quaternion)
  const j = motion.parts
  motion.original.copy(j.Hips.position)
  motion.applied = true
  j.Spine1.rotateX(-0.084 + 0.009 * Math.sin(t * 2))
  j.Head.rotateX(0.025)
  j.Head.rotateZ(0.14)
  if (wave) {
    j.RightArm.rotateZ(0.7)
    j.RightForeArm.rotateX(-1.47 + 0.14 * Math.sin(t * 4))
  }
}
export function neighbour(a, name, index, x, z, tint, scale = 1, keepLamp = false) {
  const rig = infectedRig(a.scene, index)
  living(rig, tint, keepLamp)
  const actor = rig?.actor ?? group(a.scene)
  if (!rig) {
    ellipsoid(actor, tint, 0.29, 0.4, 0.22, 0, 1.09, 0)
    ellipsoid(actor, 0xcb977b, 0.15, 0.19, 0.14, 0, 1.62, 0)
    ellipsoid(actor, tint, 0.18, 0.12, 0.16, 0, 1.74, 0)
    for (const s of [-1, 1]) {
      rod(actor, 0x1b303c, 0.1, [0.13 * s, 0.8, 0], [0.13 * s, 0.04, 0])
      rod(actor, tint, 0.084, [0.22 * s, 1.3, 0], [0.31 * s, 0.82, 0.1])
    }
  }
  actor.scale.setScalar(scale)
  const start = new T.Vector3(x, groundY(a, x, z), z)
  actor.position.copy(start)
  const ally = {
    faction: 'ally',
    actor,
    rig,
    name,
    start,
    cd: 0,
    tick(dt, p) {
      const q = actor.position,
        d = range(q, p),
        t = a.time
      const follow = name === '陈砚' && a.run.gave
      let walking = false
      if (follow && d > 2.4) {
        const via = a.routes.next(q, p)
        const delta = new T.Vector3(via.x - q.x, 0, via.z - q.z)
          .normalize()
          .multiplyScalar(dt * Math.min(4.6, d))
        move(a, q, delta)
        q.y = groundY(a, q.x, q.z)
        walking = true
      }
      this.cd = Math.max(0, this.cd - dt)
      if (follow && !this.cd) {
        const target = a.enemies.find(
          (e) =>
            e.hp && !e.hidden && range(e.actor.position, q) < 3.3 && clear(a.blocks, q, e.actor.position),
        )
        if (target) {
          this.cd = 12
          target.stop(3)
          a.sound.play('bolt', 0.33)
          a.tell('陈砚挡住了' + target.role.name + '，快走！')
        }
      }
      const aim = Math.atan2(p.x - q.x, p.z - q.z)
      actor.rotation.y +=
        Math.atan2(Math.sin(aim - actor.rotation.y), Math.cos(aim - actor.rotation.y)) * Math.min(1, dt * 4)
      breathe(rig, t, dt, walking, name === '小满' && d < 5)
    },
  }
  return ally
}
export function equipGuard(e, name) {
  e.faction = 'raider'
  e.role = { ...e.role, name, sight: 14, hearing: 11 }
  living(e.rig, name === '清户队长' ? 0x553e21 : 0x701e17)
  const target = e.actor
  const mark = glow(0xfa3e1a, 2.6)
  for (const s of [-1, 1]) box(target, mark, 0.076, 0.25, 0.036, s * 0.143, 1.37, 0.176).rotation.z = s * 0.52
  const geo = new T.CylinderGeometry(0.035, 1.24, 7, 18, 1, true)
  geo.rotateX(-Math.PI / 2)
  e.light = mesh(
    target,
    geo,
    new T.MeshBasicMaterial({
      color: 0xffecb5,
      transparent: true,
      opacity: 0.055,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    0,
    0.99,
    3.48,
  )
  e.light.rotation.x = 0.14
  e.laser = box(target, mark, 0.015, 0.015, 1, 0, 1.37, 0)
  e.laser.visible = false
  if (name !== '探照巡兵') {
    const weapon = group(target, -0.21, 1.22, 0.28, -0.08)
    box(weapon, 0x272727, 0.087, 0.106, 0.41, 0, 0, 0)
    box(weapon, 0x986239, 0.08, 0.084, 0.25, 0, 0.05, -0.17)
    box(weapon, 0x362920, 0.06, 0.113, 0.079, 0, -0.074, -0.065).rotation.x = 0.18
    rod(weapon, 0x435764, 0.025, [0, 0.02, 0.12], [0, 0.02, 0.39])
    box(weapon, mark, 0.024, 0.023, 0.07, 0, 0.033, 0.28)
  }
}
export function harm(a, e, n, stun = 0) {
  if (!e?.hp || e.armoured) return
  e.hp = Math.max(0, e.hp - n)
  if (stun) e.stop(Math.max(stun, e.stun))
  if (!e.hp) {
    e.fall = 0
    e.mode = '倒下'
    a.sound.play('hit', 0.26, 0.62)
  }
}
export function rival(a, e, p) {
  const pos = e.actor.position
  if (!a.siren?.intensity && range(p, pos) > 21 && !e.alert && !e.bait) return null
  let closest = null,
    dist = Math.min(e.faction === 'raider' ? 12 : 8, range(p, pos) < 1.75 ? range(p, pos) : Infinity)
  for (const other of a.enemies) {
    if (!other.hp || other.hidden || other.faction === e.faction) continue
    const q = other.actor.position,
      d = range(q, pos)
    if (d < dist && sameFloor(a, pos, q) && clear(a.blocks, pos, q)) {
      closest = other
      dist = d
    }
  }
  return closest
}
export function guardTick(e, a, t, dt, p, pace) {
  const q = e.actor.position,
    target = rival(a, e, p),
    pos = target?.actor.position || p
  const d = range(q, pos),
    yaw = Math.atan2(pos.x - q.x, pos.z - q.z)
  const view = Math.cos(yaw - e.actor.rotation.y)
  const spot =
    sameFloor(a, q, pos, 2.5) &&
    clear(a.blocks, q, pos) &&
    (target || d < 2.2 || (d < (pace === 'quiet' ? 6 : 14) && view > 0.63))
  e.previous.copy(q)
  for (const k of ['stun', 'cool', 'memory', 'bait']) e[k] = Math.max(0, e[k] - dt)
  e.light.visible = !e.stun
  e.laser.visible = false
  if (e.stun) {
    e.aimTime = 0
    return e.animate(t, dt)
  }
  if (spot || (!target && d < 8 && pace === 'run')) {
    if (!e.alert && !target) {
      a.sound.radio()
      a.tell('清户队：“车后有人！堵住南口！”')
      for (const other of a.enemies) if (other !== e && other.faction === 'raider') other.listen(p, 4)
    }
    e.lastSeen.copy(pos)
    e.memory = 4
    e.bait = 0
  }
  e.alert = e.memory > 0
  e.sees = !!spot
  const goal = e.alert ? e.lastSeen : e.path[e.patrol]
  if (!e.alert && range(q, goal) < 0.33) e.patrol = (e.patrol + 1) % e.path.length
  const gun = e.role.name !== '探照巡兵'
  const firing = spot && d < (gun ? 11 : 1.71)
  if (!e.via || a.time > (e.planAt ?? 0) || range(q, e.via) < 0.2) {
    e.via = a.routes.next(q, goal)
    e.planAt = a.time + 0.37
  }
  const via = e.via
  const axis = new T.Vector3(via.x - q.x, 0, via.z - q.z)
  const diff = (firing ? yaw : Math.atan2(axis.x, axis.z)) - e.actor.rotation.y
  e.actor.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 5)
  if (!firing && axis.length() > 0.25)
    move(a, q, axis.normalize().multiplyScalar(dt * (e.alert ? 2.21 : 0.81)))
  e.mode = firing ? '瞄准' : e.alert ? '包抄' : '警戒'
  if (firing && !e.cool) {
    e.aimTime = (e.aimTime || 0) + dt
    e.laser.visible = gun
    e.laser.scale.z = d
    e.laser.position.z = d / 2
    if (e.aimTime > (gun ? 1.55 : 0.9)) {
      e.cool = gun ? 3.65 : 2.6
      e.aimTime = 0
      a.sound.play('bolt', 0.48, 1.23, a.pan(q))
      if (target) harm(a, target, 36, 0.4)
      else {
        e.damage(a)
        if (e.role.name === '清户队长') a.interference = 0.69
      }
    }
  } else e.aimTime = 0
  breathe(e.rig, t, dt, range(e.previous, q) > 0.001)
}
