import { add, clamp, dot, type Frame, len, mul, norm, sub, type V3 } from './vec'

/** Lengths in metres. */
const UPPER = 0.265
const FORE = 0.25

export interface Arm {
  shoulder: V3
  elbow: V3
  /** Where the forearm meets the hand. */
  end: V3
}

/**
 * Where the shoulder and elbow go for a hand, in the hand's own space (-x is the hand's own side).
 * Every step is smooth in the hand's position and direction, so the elbow never snaps.
 */
export function solveArm(wrist: V3, frame: Frame, wide = 0.142): Arm {
  const end = add(wrist, mul(frame.y, -0.012))
  // A raised hand lifts its shoulder a little.
  const lift = clamp((wrist[1] - 0.05) / 0.35)
  let shoulder: V3 = [-wide, -0.016 + 0.02 * lift * lift * (3 - 2 * lift), -0.006]
  let d = sub(end, shoulder)
  // The shoulder gives on long or crossed reaches.
  const over = Math.max(0, len(d) - (UPPER + FORE) * 0.985)
  if (over) {
    shoulder = add(shoulder, mul(norm(d), Math.min(over, 0.05)))
    d = sub(end, shoulder)
  }
  const l = Math.min(len(d), (UPPER + FORE) * 0.999)
  const dir = norm(d)
  const a = (UPPER * UPPER - FORE * FORE + l * l) / (2 * l)
  const h = Math.sqrt(Math.max(0, UPPER * UPPER - a * a))
  // Reaching forward, the elbow hangs. Reaching up, it goes out and forward. Reaching down, back.
  const level = 1 - Math.abs(dir[1])
  let pole: V3 = [-0.5 - 0.05 * dir[1], -level - 0.15, (dir[1] > 0 ? 0.95 : 0.6) * dir[1]]
  // It also swings to where the hand comes from, which keeps the wrist straighter.
  // Not backwards, though: there the elbow would sink into the chest.
  pole = add(pole, mul([frame.y[0], frame.y[1], Math.min(0, frame.y[2])], -0.5))
  pole = norm(sub(pole, mul(dir, dot(pole, dir))))
  return { shoulder, elbow: add(add(shoulder, mul(dir, a)), mul(pole, h)), end }
}

/** How far the hand is bent against its forearm, in degrees. */
export function wristBend(wrist: V3, frame: Frame) {
  const { elbow, end } = solveArm(wrist, frame)
  return (Math.acos(clamp(dot(norm(sub(end, elbow)), frame.y), -1, 1)) * 180) / Math.PI
}
