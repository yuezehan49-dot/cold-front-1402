// Metres travelled, so pushing against a solid object never produces footsteps.
export function floorAt(state, leg, x, z) {
  if (state === 'room') return Math.abs(x) < 1.75 && Math.abs(z - 0.37) < 1.195 ? 'carpet' : 'wood'
  if (state === 'north' && (leg === 1 || leg === 3 || (leg === 4 && z > -10))) return 'snow'
  return 'concrete'
}

export class Stride {
  phase = 0.54
  advance(metres, pace) {
    if (metres <= 0.0001) {
      this.phase = 0.54
      return false
    }
    this.phase += metres / (pace === 'run' ? 1.42 : pace === 'quiet' ? 0.77 : 1.18)
    if (this.phase < 1) return false
    this.phase %= 1
    return true
  }
}
