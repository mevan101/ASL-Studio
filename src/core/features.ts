import { add, angle, cross, dist, dot, type Frame, mul, norm, reject, sub, toLocal, type V3 } from './vec'

/**
 * A hand is 21 points in MediaPipe order. Everything in `core` works on a
 * *canonical* hand: a right hand in a right-handed coordinate system. Left hands
 * are mirrored (x negated) before they get here.
 */
export type Hand = V3[]

const FINGERS = [5, 9, 13, 17] as const

export function handFrame(h: Hand): Frame {
  const y = norm(sub(mul(add(h[5], add(h[9], h[13])), 1 / 3), h[0]))
  const x = norm(reject(sub(h[5], h[17]), y))
  return { x, y, z: cross(x, y) }
}

export interface HandFeatures {
  /** Per finger: knuckle bend, middle-joint bend (degrees), and sideways lean at the knuckle. */
  mcp: number[]
  pip: number[]
  lean: number[]
  /** Thumb tip and thumb IP joint in the palm frame, in palm lengths. */
  tip: V3
  ip: V3
  /** Thumb tip distance to each fingertip, and to each finger's middle joint, in palm lengths. */
  touch: number[]
  mid: number[]
  /** How far the index tip sits on the thumb side of the middle tip (negative when crossed). */
  cross: number
  /** Gap between neighbouring fingertips (index-middle, middle-ring, ring-pinky). */
  gap: number[]
}

export function handFeatures(h: Hand): HandFeatures {
  const f = handFrame(h)
  const size = dist(h[0], h[9])
  const loc = (i: number) => mul(toLocal(f, sub(h[i], h[0])), 1 / size)
  const mcp: number[] = []
  const pip: number[] = []
  const lean: number[] = []
  for (const m of FINGERS) {
    const b = toLocal(f, sub(h[m + 1], h[m]))
    mcp.push((Math.atan2(b[2], b[1]) * 180) / Math.PI)
    lean.push((Math.atan2(b[0], Math.hypot(b[1], b[2])) * 180) / Math.PI)
    // Bend from the first bone to the last one: steadier than either joint alone.
    pip.push(angle(sub(h[m + 1], h[m]), sub(h[m + 3], h[m + 1])))
  }
  // A fully folded knuckle can read as -170 instead of 190.
  for (let i = 0; i < 4; i++) if (mcp[i] < -90) mcp[i] += 360
  const tips = [8, 12, 16, 20]
  return {
    mcp,
    pip,
    lean,
    tip: loc(4),
    ip: loc(3),
    touch: tips.map((t) => dist(h[4], h[t]) / size),
    mid: tips.map((t) => dist(h[4], h[t - 2]) / size),
    cross: dot(sub(h[8], h[12]), f.x) / size,
    gap: [dist(h[8], h[12]) / size, dist(h[12], h[16]) / size, dist(h[16], h[20]) / size],
  }
}
