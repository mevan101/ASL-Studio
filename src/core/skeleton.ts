import { add, cross, dist, dot, type Frame, len, mul, norm, reject, rotate, sub, type V3 } from './vec'

/**
 * Forward kinematics for one canonical right hand (metres, wrist at the origin).
 * Joint positions are the bind pose of the MIT-licensed WebXR "generic-hand" model,
 * so the same numbers place the 21 landmarks and skin the 3D mesh.
 */
export const BIND: V3[] = [
  [0, 0, 0],
  [0.028, 0.036, 0.0192], [0.045, 0.0592, 0.0343], [0.0669, 0.0831, 0.0437], [0.0779, 0.0917, 0.0489],
  [0.0236, 0.0885, 0.0073], [0.022, 0.1338, 0.0106], [0.0207, 0.1579, 0.0128], [0.0194, 0.1694, 0.0122],
  [0.0017, 0.0916, 0.0025], [-0.0026, 0.1381, 0.007], [-0.0057, 0.1654, 0.0098], [-0.0073, 0.1774, 0.0088],
  [-0.0175, 0.0847, 0.0065], [-0.0268, 0.1263, 0.0109], [-0.0332, 0.1519, 0.0142], [-0.0355, 0.1636, 0.0149],
  [-0.0351, 0.0739, 0.0137], [-0.0424, 0.1074, 0.0181], [-0.049, 0.1264, 0.021], [-0.0519, 0.1379, 0.0218],
]
export const PALM = dist(BIND[0], BIND[9])

/** Knuckle, middle and end joint bend, then sideways lean towards the thumb. Degrees. */
export type FingerPose = [mcp: number, pip: number, dip: number, lean: number]
/** Swing of the thumb base (two axes), roll, then bend at the two outer joints. Degrees. */
export type ThumbPose = [swingA: number, swingB: number, roll: number, mcp: number, ip: number]
export interface HandPose {
  fingers: [FingerPose, FingerPose, FingerPose, FingerPose]
  thumb: ThumbPose
}

export interface Bone {
  /** Landmark index of the joint this bone starts at. */
  joint: number
  frame: Frame
}
export interface Solved {
  points: V3[]
  bones: Bone[]
}

const mk = (y: V3, padHint: V3): Frame => {
  const z = norm(reject(padHint, y))
  return { x: cross(y, z), y, z }
}
const spin = (f: Frame, axis: V3, deg: number): Frame => ({
  x: rotate(f.x, axis, deg),
  y: rotate(f.y, axis, deg),
  z: rotate(f.z, axis, deg),
})

// Which way the finger pads face in the bind pose: thumb, then fingers.
const PAD: V3[] = [
  [-0.76, 0.56, 0.3],
  [0, 0, 1],
]
/** Frames of every bone in the bind pose; y runs along the bone, z out of the pad side. */
export const BIND_BONES: Bone[] = []
for (const base of [1, 5, 9, 13, 17]) {
  for (let k = 0; k < 3; k++) {
    const y = norm(sub(BIND[base + k + 1], BIND[base + k]))
    BIND_BONES.push({ joint: base + k, frame: mk(y, base === 1 ? PAD[0] : PAD[1]) })
  }
}
const THUMB_BASE = BIND_BONES[0].frame
const L = (i: number) => dist(BIND[i], BIND[i + 1])

function solveFinger(base: number, [mcp, pip, dip, lean]: FingerPose, out: Solved) {
  // Lean first (in the plane of the palm), then bend about the finger's own hinge.
  let f: Frame = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }
  f = spin(f, [0, 0, 1], -lean)
  let p = BIND[base]
  out.points[base] = p
  const bends = [mcp, pip, dip]
  for (let k = 0; k < 3; k++) {
    f = spin(f, f.x, bends[k])
    out.bones.push({ joint: base + k, frame: f })
    p = add(p, mul(f.y, L(base + k)))
    out.points[base + k + 1] = p
  }
}

function solveThumb([a, b, roll, mcp, ip]: ThumbPose, out: Solved) {
  let f = spin(THUMB_BASE, THUMB_BASE.x, a)
  f = spin(f, THUMB_BASE.z, b)
  f = spin(f, f.y, roll)
  let p = BIND[1]
  out.points[1] = p
  const bends = [0, mcp, ip]
  for (let k = 0; k < 3; k++) {
    f = spin(f, f.x, bends[k])
    out.bones.push({ joint: 1 + k, frame: f })
    p = add(p, mul(f.y, L(1 + k)))
    out.points[2 + k] = p
  }
}

export function solveHand(pose: HandPose): Solved {
  const out: Solved = { points: [[0, 0, 0]], bones: [] }
  solveThumb(pose.thumb, out)
  pose.fingers.forEach((fp, i) => solveFinger(5 + i * 4, fp, out))
  return out
}

/** Find a natural thumb pose that puts the thumb tip on `target`, optionally with its pad facing `pad`. */
export function reachThumb(target: V3, pad?: V3): ThumbPose {
  const cost = (t: ThumbPose) => {
    const s: Solved = { points: [], bones: [] }
    solveThumb(t, s)
    const miss = dist(s.points[4], target) / 0.01
    const face = pad ? 1 - dot(s.bones[2].frame.z, norm(pad)) : 0
    const strain =
      (t[0] / 45) ** 2 + (t[1] / 45) ** 2 + (t[2] / 50) ** 2 + ((t[3] - 12) / 40) ** 2 + ((t[4] - 14) / 40) ** 2
    const out =
      Math.max(0, -5 - t[3]) + Math.max(0, t[3] - 65) + Math.max(0, -22 - t[4]) + Math.max(0, t[4] - 85)
    return miss * miss * 6 + face * 3 + strain * 0.25 + out
  }
  let best: ThumbPose = [0, 0, 0, 12, 14]
  let c = cost(best)
  for (let step = 24; step > 0.4; step *= 0.6) {
    for (let moved = true; moved; ) {
      moved = false
      for (let i = 0; i < 5; i++) {
        for (const s of [step, -step]) {
          const t = [...best] as ThumbPose
          t[i] += s
          const ct = cost(t)
          if (ct < c - 1e-6) {
            best = t
            c = ct
            moved = true
          }
        }
      }
    }
  }
  return best
}

export const lerpPose = (a: HandPose, b: HandPose, t: number): HandPose => ({
  fingers: a.fingers.map((f, i) => f.map((v, k) => v + (b.fingers[i][k] - v) * t)) as HandPose['fingers'],
  thumb: a.thumb.map((v, k) => v + (b.thumb[k] - v) * t) as ThumbPose,
})

export { len }
