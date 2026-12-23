import * as T from 'three'
import { group, contact } from './World.js'
import { dressInfected } from './InfectedArt.js'
import { InfectedMotion, offhand } from './InfectedMotion.js'
import { roles } from './InfectedRoles.js'
import { assets } from './AssetRegistry.js'

const { smoothstep, lerp } = T.MathUtils

// Local rigs face +Z and use metres. An actor's width in its bind pose
// includes both outstretched arms, so size these characters by height only.
export function infectedRig(parent, index) {
  const file = assets.instance(roles[index].model)
  if (!file) return null
  const { scene: body, animations } = file
  const actor = group(parent)
  const bounds = new T.Box3().setFromObject(body, true)
  const s = roles[index].height / (bounds.max.y - bounds.min.y)
  body.scale.multiplyScalar(s)
  body.position.y = -bounds.min.y * s
  const fx = dressInfected(body, index, roles[index].height)
  actor.add(body)
  contact(actor, 1.12, 0.75, 0, 0.006, 0, 0.95)
  const mixer = new T.AnimationMixer(body)
  const actions = {}
  const attack = animations.find((c) => c.name === 'Attack')
  for (const clip of attack ? [...animations, offhand(attack)] : animations) {
    const action = mixer.clipAction(clip)
    action.play()
    action.paused = true
    action.setEffectiveWeight(0)
    actions[clip.name] = action
  }
  const sample = (clip, time, weight) => {
    if (!clip) return
    clip.time = time % clip.getClip().duration
    clip.setEffectiveWeight(weight)
  }
  const idle = actions.Idle || Object.values(actions)[0]
  const walk = actions.Walk || actions.Crawl || idle
  const rig = { actor, fx, sample, idle, walk, actions, mixer }
  rig.motion = new InfectedMotion(rig, index)
  for (const side of ['Left', 'Right']) {
    const bone = actor.getObjectByName('mixamorig' + side + (index === 7 ? 'Hand' : 'Foot'))
    if (bone) rig.motion.marks.push({ bone, mesh: contact(actor, 0.41, 0.49, 0, 0.009, 0, 0.7) })
  }
  return rig
}
export function hallActor(parent, index) {
  const rig = infectedRig(parent, [0, 5, 2][index])
  if (!rig) return null
  const { actor, motion } = rig
  return (t, dt, slam, hit, inspect) => {
    actor.visible = !inspect
    if (inspect) return
    const rel = index === 0 ? hit : 10
    const cry = index !== 0 && Math.sin(t * 0.86 + index * 2.14) > 0.84 ? 0.92 + Math.sin(t * 1.5) * 0.44 : 0
    motion.update(t, dt, {
      age: rel + 0.65,
      windup: 0.65,
      alert: true,
      aim: Math.sin(t * 0.82 + index) * 0.29,
      cry,
      seed: index,
    })
    const drift = Math.sin(t * 0.72 + index * 1.75)
    const reach = smoothstep(rel, -0.56, 0.005) * (1 - smoothstep(rel, 0.04, 0.56))
    const turn = smoothstep(rel, -0.78, -0.08) * (1 - smoothstep(rel, 0.09, 0.79))
    actor.position.set(
      lerp([0.343, -0.92, -2.81][index] + drift * [0.198, 0.34, 0.32][index], 0.425, turn),
      0,
      lerp([1.17, 1.24, 1.15][index] + 0.118 * Math.sin(t * 1.13 + index * 1.95), 0.948, reach),
    )
    actor.rotation.y = lerp([2.72, 1.024, 0.91][index] + drift * [0.52, 0.49, 0.65][index], Math.PI, turn)
  }
}
