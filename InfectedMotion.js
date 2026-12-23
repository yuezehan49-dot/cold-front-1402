import * as T from 'three'
import { roles } from './InfectedRoles.js'

const { clamp, lerp, smoothstep, damp } = T.MathUtils
const pi = Math.PI
const sin = Math.sin
const vec = () => new T.Vector3()
const reflected = new WeakMap()
// Reflect the animation tracks in sagittal space, not the rendered mesh.
// The other arm leads while scars, attachments and UVs stay on their side.
export function offhand(clip) {
  if (!reflected.has(clip)) {
    const flipped = clip.clone()
    flipped.name = 'Offhand'
    for (const track of flipped.tracks) {
      track.name = track.name.replace(/Left|Right/, (s) => (s === 'Left' ? 'Right' : 'Left'))
      const v = track.values
      if (track.name.endsWith('.quaternion'))
        for (let i = 0; i < v.length; i += 4) {
          v[i + 1] *= -1
          v[i + 2] *= -1
        }
      if (track.name.endsWith('.position')) for (let i = 0; i < v.length; i += 3) v[i] *= -1
    }
    reflected.set(clip, flipped)
  }
  return reflected.get(clip)
}

// Measured forward hand extension in the source motions, in seconds.
const contactTime = [0.69, 0.66, 0.69, 0.66, 0.77, 0.69, 0.69, 0.89, 0.77]
export function strikePose(id, age, windup) {
  const u = age / windup
  const peak = contactTime[id]
  // Load the shoulder, briefly hang, then accelerate through contact.
  const clock =
    u <= 0
      ? 0
      : u < 0.64
        ? peak * 0.61 * smoothstep(u, 0, 0.64)
        : u < 1
          ? peak * (0.61 + 0.39 * Math.pow((u - 0.64) / 0.36, 1.65))
          : peak + (age - windup) * 0.89
  const weight = smoothstep(u, 0, 0.31) * (1 - smoothstep(age - windup, 0.115, 0.58))
  const impact = smoothstep(u, 0.66, 1) * (1 - smoothstep(age - windup, 0.036, 0.42))
  const load = smoothstep(u, 0, 0.52) * (1 - smoothstep(u, 0.62, 0.98))
  return { clock: Math.min(clock, id === 7 ? 1.28 : 1.39), weight, load, impact }
}
export const stepIn = (age, delay) => smoothstep(age / delay, 0.62, 1)

// Two-link leg solve. Keep the knee on the bent side of the animated leg,
// limit reach, preserve ankle orientation and release the foot on toe-off.
const a = vec(),
  b = vec(),
  c = vec(),
  axis = vec(),
  pole = vec(),
  start = vec(),
  end = vec(),
  correction = vec(),
  target = vec()
const parentQ = new T.Quaternion(),
  turnQ = new T.Quaternion(),
  ankleQ = new T.Quaternion()
function rotateToward(bone, from, to) {
  bone.parent.getWorldQuaternion(parentQ).invert()
  from.applyQuaternion(parentQ).normalize()
  to.applyQuaternion(parentQ).normalize()
  bone.quaternion.premultiply(turnQ.setFromUnitVectors(from, to))
  bone.updateWorldMatrix(false, false)
}
class Foot {
  constructor(get, side, id) {
    this.id = id
    this.upper = get(side + 'UpLeg')
    this.knee = get(side + 'Leg')
    this.ankle = get(side + 'Foot')
    this.toe = get(side + 'ToeBase')
    this.anchor = vec()
    this.pinned = false
    this.pressure = 0
  }
  solve(mix, down, dt) {
    const { upper, knee, ankle, toe } = this
    ankle.getWorldPosition(c)
    toe.getWorldPosition(end)
    // Check the heel and toe tips, not just the centre of the ankle.
    const sole = [4, 8].includes(this.id) ? 0.105 : this.id === 1 ? 0.084 : 0.091
    const heelHeight = c.y - sole * ankle.matrixWorld.elements[5] - 0.057 * ankle.matrixWorld.elements[9]
    const toeHeight = end.y - 0.026 * toe.matrixWorld.elements[5] + 0.075 * toe.matrixWorld.elements[9]
    const gap =
      Math.min(heelHeight, toeHeight, end.y - 0.026 * toe.matrixWorld.elements[5]) -
      (this.id === 2 ? 0.009 : 0)
    if (down && !this.pinned) this.anchor.copy(c)
    this.pinned = down
    this.pressure = damp(this.pressure, down ? 1 : 0, down ? 36 : 20, dt)
    correction
      .subVectors(this.anchor, c)
      .setY(0)
      .clampLength(0, 0.135)
      .multiplyScalar(this.pressure * mix)
    correction.y = clamp(-gap, -0.041, 0.055) * (gap < 0 ? 1 : this.pressure * mix)
    if (correction.lengthSq() < 1e-7) return
    ankle.getWorldQuaternion(ankleQ)
    upper.getWorldPosition(a)
    knee.getWorldPosition(b)
    target.copy(c).add(correction)
    const thigh = a.distanceTo(b),
      shin = b.distanceTo(c)
    axis.subVectors(target, a)
    const reach = clamp(axis.length(), Math.abs(thigh - shin) + 0.001, thigh + shin - 0.00015)
    axis.normalize()
    const x = (thigh * thigh - shin * shin + reach * reach) / (2 * reach)
    pole.subVectors(b, a)
    pole.addScaledVector(axis, -pole.dot(axis))
    if (pole.lengthSq() < 0.000001) return
    pole.setLength(Math.sqrt(Math.max(0, thigh * thigh - x * x))).addScaledVector(axis, x)
    rotateToward(upper, start.subVectors(b, a), end.copy(pole))
    knee.getWorldPosition(b)
    ankle.getWorldPosition(c)
    rotateToward(knee, start.subVectors(c, b), end.copy(a).addScaledVector(axis, reach).sub(b))
    ankle.quaternion.copy(knee.getWorldQuaternion(parentQ).invert()).multiply(ankleQ)
    ankle.updateWorldMatrix(false, true)
  }
}

export class InfectedMotion {
  constructor(rig, id) {
    this.rig = rig
    this.marks = []
    this.id = id
    const bone = (name) => rig.actor.getObjectByName('mixamorig' + name)
    this.fx = rig.fx
    this.parts = {}
    for (const key of [
      'Hips',
      'Spine',
      'Spine1',
      'Spine2',
      'Neck',
      'Head',
      'Jaw',
      'LeftShoulder',
      'RightShoulder',
      'LeftArm',
      'RightArm',
      'RightForeArm',
      'LeftForeArm',
      'LeftHand',
      'RightHand',
    ]) {
      this.parts[key] = bone(key)
    }
    this.feet = id === 7 ? [] : ['Left', 'Right'].map((side) => new Foot(bone, side, id))
    this.restores = [...Object.values(this.parts), ...this.feet.flatMap((f) => [f.upper, f.knee, f.ankle])]
      .filter(Boolean)
      .map((bone) => [bone, bone.quaternion.clone()])
    this.original = vec()
    this.reset()
  }
  reset() {
    this.cycle = (this.id * 0.237) % 1
    this.speed = 0
    this.effort = this.look = this.attention = this.stagger = this.shout = this.cryTime = 0
    for (const f of this.feet) {
      f.pinned = false
      f.pressure = 0
    }
  }
  // 'metres' always comes from resolved movement. On the turntable the
  // caller supplies virtual travel, so the identical gait can be inspected.
  update(
    t,
    dt,
    {
      metres = 0,
      age = 10,
      windup = roles[this.id].windup,
      alternate = false,
      aim = 0,
      alert = false,
      stunned = 0,
      recoil = 2,
      cry = 0,
      preview = false,
      seed = 0,
    } = {},
  ) {
    const { sample, actions, idle, walk, mixer } = this.rig
    const id = this.id,
      crawl = id === 7,
      heavy = id === 4 || id === 8
    const { clock, weight, load, impact } = strikePose(id, age, windup)
    const delta = clamp(dt, 0, 0.08)
    const blend = (from, to, speed) => (!delta ? to : damp(from, to, speed, delta))
    const velocity = dt > 0 ? Math.min(6.2, metres / dt) : 0
    this.speed = blend(this.speed, velocity, 12)
    const sprint = actions.Run ? smoothstep(this.speed, 1.55, 2.26) : 0
    this.effort = blend(this.effort, velocity > 0.04 ? 1 : 0, velocity > 0.04 ? 12 : 9)
    this.look = blend(this.look, clamp(aim, -0.53, 0.53), 8)
    this.attention = blend(this.attention, alert ? 1 : 0, 6)
    this.shout = blend(this.shout, cry > 0 ? 1 : 0, 13)
    this.stagger = blend(this.stagger, stunned > 0 ? 1 : 0, stunned ? 22 : 11)
    const stride = crawl ? 1.26 : lerp(heavy ? 1.25 : id === 3 ? 1.16 : 1.07, 2.24, sprint)
    this.cycle = (this.cycle + Math.min(0.27, metres / stride)) % 1
    const theta = this.cycle * 2 * pi
    const phase =
      this.cycle + (heavy ? 0.056 : 0.026 + 0.011 * (id % 3)) * sin(theta) + 0.014 * (1 - Math.cos(theta))
    const time = t * (0.8 + id * 0.026) + id * 1.91 + seed
    const shake = sin(time * 1.57) + 0.38 * sin(time * 3.33)
    const recoilAge = Math.min(recoil, 0.84)
    const hurt = this.stagger * (1 - 0.65 * smoothstep(recoilAge, 0.31, 0.78))
    const attack = weight * (1 - hurt)
    const scream = actions.Scream ? this.shout * (1 - hurt - attack) : 0
    const gait = this.effort * Math.max(0, 1 - hurt - attack - scream)
    this.restore()
    sample(walk, phase * walk.getClip().duration, gait * (1 - sprint))
    const runPhase = (phase + ([1, 5].includes(id) ? 0.5 : 0)) % 1
    sample(actions.Run, runPhase * (actions.Run?.getClip().duration ?? 0), gait * sprint)
    sample(idle, time * 0.91, Math.max(0, 1 - gait - attack - hurt - scream))
    this.cryTime = cry || Math.min(2.53, this.cryTime + delta)
    sample(actions.Scream, this.cryTime, scream)
    sample(actions.Hit, recoilAge, hurt)
    sample(actions.Attack, clock, alternate ? 0 : attack)
    sample(actions.Offhand, clock, alternate ? attack : 0)
    mixer.update(0)
    const j = this.parts
    for (const [bone, q] of this.restores) q.copy(bone.quaternion)
    this.original.copy(j.Hips.position)
    this.applied = true
    const lead = alternate ? -1 : 1
    const drift = sin(theta - 0.55) * gait * (id === 1 || id === 5 ? -1 : 1)
    const weightShift = heavy ? 0.046 : crawl ? 0.018 : 0.027
    const recoilPulse = sin(13 * recoilAge) * hurt
    const breath = 0.016 * shake + 0.038 * this.stagger * sin(t * 4.32)
    j.Hips.position.x += weightShift * drift
    j.Hips.position.y -= crawl
      ? 0
      : 0.014 * gait * (1 - sprint) * Math.abs(sin(theta * 2)) + 0.039 * load + 0.024 * impact
    j.Hips.position.z += (heavy ? 0.056 : 0.043) * impact - 0.029 * load
    j.Hips.rotateY(0.058 * drift + lead * (load * 0.105 - impact * 0.084))
    j.Spine.rotateZ(-0.078 * drift + 0.029 * shake)
    j.Spine1.rotateX(
      (crawl ? 0.018 : 0.076) * this.attention + breath - 0.092 * load + 0.108 * impact - 0.098 * recoilPulse,
    )
    j.Spine2.rotateY(lead * (0.17 * load - 0.19 * impact) - 0.1 * drift + 0.25 * this.look)
    j.Spine2.rotateZ(0.029 * sin(time * 2.5 + 1) + lead * (load * 0.045 - impact * 0.092))
    const stalk = this.attention * (1 - attack)
    j.Neck.rotateY(0.49 * this.look + 0.027 * sin(time * 2.16))
    j.Neck.rotateX(-0.052 * stalk - 0.08 * impact + 0.07 * load)
    j.Head.rotateX(
      (crawl ? 0 : -0.048) -
        0.056 * stalk +
        0.033 * sin(time * 2.82) -
        0.16 * recoilPulse +
        0.14 * this.stagger -
        (crawl ? 0.04 : 0.23) * impact -
        (id === 2 ? 0.094 : 0),
    )
    j.Head.rotateY(0.25 * this.look + 0.069 * sin(time * 1.29) * (1 - stalk) - 0.2 * lead * impact)
    j.Head.rotateZ(0.041 * sin(time * 1.96) + 0.034 * drift - 0.08 * recoilPulse)
    j.Jaw?.rotateX(0.047 * shake + 0.059 * stalk + 0.104 * impact + 0.066 * this.stagger)
    const tic = (time + id * 0.93) % (2.74 + 0.14 * (id % 5))
    j.Head.rotateZ(
      (id === 1 ? -0.27 - 0.064 * sin(time * 1.4) : 0) +
        0.245 * Math.exp(-((tic - 0.24) ** 2) / 0.006) * (1 - hurt),
    )
    if (id === 5) j.Head.rotateX(-0.24 * this.shout)
    if (this.fx) {
      const fx = this.fx
      if (fx.vapor) {
        const exhale = cry > 0 ? cry : age < 0.95 ? age : time % 3.41
        const u = clamp(exhale / 0.91, 0, 1)
        const steam = fx.vapor
        steam.visible = u > 0 && u < 1
        steam.position.set(0.022 * sin(3 * u + id), 0.02 + u * u * 0.103, 0.153 + u * 0.304)
        steam.scale.set(0.059 + u * 0.29, 0.061 + u * 0.208, 1)
        steam.material.rotation = 0.73 * u + id
        steam.material.opacity = sin(pi * u) * (cry || age < 0.95 ? 0.63 : 0.29)
      }
      if (id === 0) {
        fx.beam.visible = !preview
        fx.blink.value = 3.5 + 0.6 * sin(time * 4) - 2.25 * Math.max(0, sin(time * 5)) ** 24
        if (fx.lamp) fx.lamp.material.opacity = 0.128 * fx.blink.value
      }
      if (id === 8 && preview) fx.blink.value = 1.1 + 6.8 * (1 - smoothstep(t % 7, 0, 0.7))
    }
    for (const side of [-1, 1]) {
      const prefix = side < 0 ? 'Right' : 'Left'
      const follow = sin(theta - 0.83 + side * 0.59) * gait
      j[prefix + 'Shoulder'].rotateY(-side * (0.046 * follow + 0.096 * stalk + breath + 0.09 * impact))
      j[prefix + 'ForeArm'].rotateY(-side * (0.114 * follow + 0.039 * shake + 0.097 * stalk))
      j[prefix + 'Hand'].rotateZ(side * (0.105 * follow + 0.046 * sin(time * 3.15) + 0.13 * impact))
    }
    // Raise the descending strike to chest height on contact, then carry the
    // original swipe down past the target. Preserve the clip's elbow bend.
    if (impact > 0.001) {
      const arm = alternate ? 'Left' : 'Right'
      const shoulder = j[arm + 'Arm']
      shoulder.getWorldPosition(a)
      j[arm + 'Hand'].getWorldPosition(c)
      end.set(
        -lead * 0.04,
        crawl ? 0.39 : heavy ? 1.4 : id === 1 ? 1.19 : 1.34,
        crawl ? 0.98 : heavy ? 1.16 : 0.94,
      )
      this.rig.actor.localToWorld(end).sub(a).normalize()
      start.subVectors(c, a).normalize()
      end.lerpVectors(start, end, impact * (alternate ? 0.89 : 0.98)).normalize()
      rotateToward(shoulder, start, end)
    }
    if (!crawl) {
      const base = sprint > 0.5 ? runPhase : phase
      const leftFirst = sprint < 0.5 && (id === 1 || id === 5)
      const footMix = preview ? 0 : gait * (1 - sprint * 0.58)
      for (const [i, f] of this.feet.entries()) {
        const u = (base + (i === +leftFirst ? 0 : 0.5) + 1) % 1
        f.solve(footMix, gait > 0.14 && u > 0.22 && u < (sprint > 0.5 ? 0.45 : 0.64), delta)
      }
    }
    for (const mark of this.marks) {
      mark.bone.getWorldPosition(c)
      this.rig.actor.worldToLocal(c)
      const weight = 1 - smoothstep(c.y, crawl ? 0.065 : 0.106, crawl ? 0.25 : 0.31)
      mark.mesh.visible = weight > 0.01
      mark.mesh.position.set(c.x, 0.009, c.z + (crawl ? 0.01 : 0.048))
      mark.mesh.scale.set(0.41 * weight, 0.49 * weight, 1)
    }
  }
  restore() {
    if (!this.applied) return
    for (const [bone, q] of this.restores) bone.quaternion.copy(q)
    this.parts.Hips.position.copy(this.original)
    this.applied = false
  }
}
