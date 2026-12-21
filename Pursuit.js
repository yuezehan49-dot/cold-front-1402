// Steering uses the same expanded rectangles as player collision. Path nodes
// sit just outside each corner so the two-axis slide cannot trap a walker.
export const range = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function clear(blocks, a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  for (const [l, r, f, t] of blocks) {
    if ((a.x <= l && b.x <= l) || (a.x >= r && b.x >= r) || (a.z <= f && b.z <= f) || (a.z >= t && b.z >= t))
      continue
    if (!dx || !dz) return false
    const x1 = (l - a.x) / dx,
      x2 = (r - a.x) / dx
    const z1 = (f - a.z) / dz,
      z2 = (t - a.z) / dz
    if (Math.max(0, Math.min(x1, x2), Math.min(z1, z2)) < Math.min(1, Math.max(x1, x2), Math.max(z1, z2)))
      return false
  }
  return true
}

export class Routes {
  constructor({ blocks, bounds }) {
    this.blocks = blocks
    const [lo, hi, near, far] = bounds
    const pts = (this.pts = [])
    for (const [l, r, f, t] of blocks)
      for (const x of [l - 0.09, r + 0.09])
        for (const z of [f - 0.09, t + 0.09])
          if (
            x > lo &&
            x < hi &&
            z > near &&
            z < far &&
            !blocks.some(([a, b, c, d]) => x > a && x < b && z > c && z < d)
          )
            pts.push({ x, z })
    const cost = (this.cost = pts.map((a) => pts.map((b) => (clear(blocks, a, b) ? range(a, b) : Infinity))))
    for (let k = 0; k < pts.length; k++)
      for (const row of cost)
        if (Number.isFinite(row[k]))
          for (let j = 0; j < pts.length; j++) row[j] = Math.min(row[j], row[k] + cost[k][j])
  }
  next(pos, goal) {
    const { pts, cost, blocks } = this
    if (clear(blocks, pos, goal)) return goal
    const end = pts.map((p) => (clear(blocks, p, goal) ? range(p, goal) : Infinity))
    let best = Infinity,
      via = goal
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i],
        d = range(pos, p)
      if (d < 0.04 || d >= best || !clear(blocks, pos, p)) continue
      for (let j = 0; j < pts.length; j++) {
        const length = d + cost[i][j] + end[j]
        if (length < best) {
          best = length
          via = p
        }
      }
    }
    return via
  }
}

export function detect(role, distance, dot, sightline, pace, hunting) {
  const running = pace === 'run'
  const quiet = pace === 'quiet'
  const inCone = dot > (hunting ? -0.48 : role.id === 0 ? 0.64 : 0.29)
  const seen =
    sightline &&
    (distance < 1.45 || (inCone && distance < role.sight * (quiet ? 0.62 : 1) * (hunting ? 1.25 : 1)))
  const heard = running
    ? distance < role.hearing * (sightline ? 1 : 0.71)
    : pace === 'walk' && distance < (role.id === 1 ? 6.4 : 2.65) * (sightline ? 1 : 0.6)
  return { seen, heard }
}
