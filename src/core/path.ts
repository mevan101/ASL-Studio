import { solveArm, wristBend } from './arm'
import { type HandPose, lerpPose, solveHand } from './skeleton'
import { add, clamp, cross, dot, type Frame, frameFrom, len, mix, mul, norm, rotate, sub, toWorld, type V3 } from './vec'

/** How a hand gets from one pose to the next without doing anything a body could not. */
interface Hand {
  pose: HandPose
  wrist: V3
  frame: Frame
}
type Q = [number, number, number, number]

function toQ({ x, y, z }: Frame): Q {
  const t = x[0] + y[1] + z[2]
  if (t > 0) {
    const s = Math.sqrt(t + 1) * 2
    return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]
  }
  if (x[0] > y[1] && x[0] > z[2]) {
    const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2
    return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]
  }
  if (y[1] > z[2]) {
    const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2
    return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]
  }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2
  return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]
}
const fromQ = ([x, y, z, w]: Q): Frame => ({
  x: [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
  y: [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
  z: [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)],
})

/** An even turn from one frame to another. `long` goes the other way round. */
function turn(a: Frame, b: Frame, t: number, long = false): Frame {
  const p = toQ(a)
  let q = toQ(b)
  let c = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3]
  if (c < 0 !== long) {
    q = q.map((v) => -v) as Q
    c = -c
  }
  const angle = Math.acos(clamp(c, -1, 1))
  const s = Math.sin(angle)
  if (s < 1e-4) return t < 1 ? a : b
  const [u, v] = [Math.sin((1 - t) * angle) / s, Math.sin(t * angle) / s]
  return fromQ(p.map((x, i) => x * u + q[i] * v) as Q)
}
/** Degrees between two frames. */
export const turned = (a: Frame, b: Frame) => (Math.acos(clamp((dot(a.x, b.x) + dot(a.y, b.y) + dot(a.z, b.z) - 1) / 2, -1, 1)) * 180) / Math.PI

/** How deep a point is inside the head or the chest, in metres. */
export function inside(p: V3): number {
  const head = Math.hypot(p[0] / 0.093, (p[1] - 0.272) / 0.12, (p[2] - 0.022) / 0.104)
  const chest = p[1] < 0.04 && p[1] > -0.55 ? Math.hypot(p[0] / 0.15, p[2] / 0.096) : 1
  return Math.max(0, (1 - head) * 0.1, (1 - chest) * 0.096)
}
/** The deepest any joint of the hand, or its forearm, is inside the body. */
export function depth(h: Hand): number {
  let most = 0
  for (const p of solveHand(h.pose).points) most = Math.max(most, inside(add(h.wrist, toWorld(h.frame, p))))
  const { elbow, end } = solveArm(h.wrist, h.frame)
  for (const k of [0.55, 0.8]) most = Math.max(most, inside(mix(elbow, end, k)))
  return most
}

/** On the way, a hand bends at most about this far against its forearm. */
const BEND = 72
/** Turn the hand towards its forearm where the path would fold the wrist. Fades out at both ends. */
function ease(wrist: V3, f: Frame, t: number): Frame {
  const free = Math.min(1, 6 * Math.min(t, 1 - t)) // how much this may change the pose
  if (free <= 0) return f
  const { elbow, end } = solveArm(wrist, f)
  const arm = norm(sub(end, elbow))
  const bend = (Math.acos(clamp(dot(arm, f.y), -1, 1)) * 180) / Math.PI
  if (bend <= BEND) return f
  const axis = cross(f.y, arm)
  if (len(axis) < 1e-3) return f
  const by = (bend - BEND) * free * free * (3 - 2 * free)
  return frameFrom(rotate(f.y, norm(axis), by), rotate(f.z, norm(axis), by))
}

export interface Path {
  /** @param t 0..1 along the way  @param shape 0..1 of the change of handshape */
  at: (t: number, shape?: number) => Hand
}

const AROUND: V3[] = [[0, 0, 1], [-0.7, 0, 0.7], [-1, 0, 0], [0, 0.7, 0.7], [-0.7, 0.7, 0]]
const LOOKS = [0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88]

/** Plans the way between two poses: which way to turn, and how far to swing out around the body. */
export function pathBetween(a: Hand, b: Hand, arc: V3 = [0, 0, 0]): Path {
  const angle = turned(a.frame, b.frame)
  const make = (long: boolean, out: V3) => (t: number, shape = t): Hand => {
    const wrist = add(mix(a.wrist, b.wrist, t), mul(out, Math.sin(Math.PI * t)))
    return { pose: lerpPose(a.pose, b.pose, shape), wrist, frame: ease(wrist, turn(a.frame, b.frame, t, long), t) }
  }
  let long = false
  if (angle > 95) {
    // Past a quarter turn there are two ways round. Take the one that is kinder to the wrist.
    const cost = (way: boolean) => LOOKS.reduce((s, t) => {
      const w = add(mix(a.wrist, b.wrist, t), mul(arc, Math.sin(Math.PI * t)))
      return s + Math.max(0, wristBend(w, turn(a.frame, b.frame, t, way)) - 50)
    }, 0) + (way ? (360 - angle) * 0.9 : angle * 0.9)
    long = cost(true) < cost(false)
  }
  const allowed = Math.max(depth(a), depth(b), 0) + 0.004
  const clear = (at: Path['at']) => LOOKS.every((t) => depth(at(t)) <= allowed)
  const straight = make(long, arc)
  if (clear(straight)) return { at: straight }
  // Swing out by as little as will do: forward, to the hand's own side, or both.
  for (let by = 0.02; by <= 0.24; by += 0.02) {
    for (const way of AROUND) {
      const at = make(long, add(arc, mul(way, by)))
      if (clear(at)) return { at }
    }
  }
  return { at: make(long, add(arc, [0, 0, 0.12])) }
}
