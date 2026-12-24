import type { HandFeatures } from './features'
import { type FingerPose, type HandPose, reachThumb, solveHand } from './skeleton'
import { add, clamp, dist, mul, type V3 } from './vec'

/**
 * The handshape inventory. Each entry has two halves:
 *  - `pose`: how the 3D signer's hand is posed (anatomical joint angles)
 *  - `see`:  what the camera should measure when a learner makes it. The numbers
 *            follow medians measured on real photos (see docs/RECOGNITION.md), because
 *            MediaPipe under-reads knuckle bend on closed fists.
 */

// ---- what the 3D hand does ----
const E: FingerPose = [2, 6, 3, 0] // extended
const F: FingerPose = [80, 100, 55, 0] // folded into the palm
const O: FingerPose = [56, 52, 30, 0] // rounded, tip meeting the thumb
const C: FingerPose = [34, 42, 26, 0] // open curve
const K: FingerPose = [4, 66, 42, 0] // clawed
const B: FingerPose = [78, 8, 5, 0] // flat, bent at the knuckle
const lean = (f: FingerPose, d: number, mcp = 0): FingerPose => [f[0] + mcp, f[1], f[2], d]
const SPREAD = [13, 2, -9, -21]
const wide = (f: FingerPose) => SPREAD.map((d) => lean(f, d)) as HandPose['fingers']
const all = (f: FingerPose): HandPose['fingers'] => [f, lean(f, -1), lean(f, -2), lean(f, -3)]

type ThumbTarget = { at: V3; pad?: V3 } | { touch: number[]; pad?: V3 }
const OUT: ThumbTarget = { at: [0.088, 0.082, 0.022] } // straight out to the side
const ACROSS: ThumbTarget = { at: [0.004, 0.084, 0.066], pad: [0, 0, -1] } // over a closed fist
const TUCKED: ThumbTarget = { at: [-0.004, 0.08, 0.026], pad: [-0.5, 0, -0.8] } // flat across the palm
const ALONG: ThumbTarget = { at: [0.043, 0.112, 0.014], pad: [-1, 0, 0] } // resting beside the index
const HOLD: ThumbTarget = { at: [-0.012, 0.086, 0.064], pad: [0, 0, -1] } // holding ring and pinky down

// ---- what the camera sees ----
/** Knuckle bend, middle bend as measured by `handFeatures`. */
type Seen = [mcp: number, pip: number]
const e: Seen = [5, 18]
const f: Seen = [48, 116]
const o: Seen = [42, 68]
const c: Seen = [28, 35]
const k: Seen = [10, 66]
const b: Seen = [66, 24]

export interface See {
  fingers: [Seen, Seen, Seen, Seen]
  /** Thumb tip in the palm frame, in palm lengths, and how much it matters. */
  tip: V3
  thumb?: number
  /** Thumb tip should meet this fingertip (0 index … 3 pinky). */
  meets?: number
  /** Largest thumb-to-fingertip gap that still counts as touching. The camera over-reads some. */
  reach?: number
  /** Thumb and index must stay clearly apart (C, not O or F). */
  open?: boolean
  /** Index and middle: held apart, held together, or crossed. */
  pair?: 'apart' | 'together' | 'crossed'
}

export interface Shape {
  id: string
  name: string
  /** One plain sentence on how to make it. */
  how: string
  pose: HandPose
  see: See
}

const T = {
  out: [0.86, 1.08, 0.24] as V3,
  across: [-0.15, 1.05, 0.33] as V3,
  tucked: [-0.05, 0.93, 0.42] as V3,
  beside: [0.38, 1.46, 0.05] as V3,
  round: [0.58, 0.96, 0.55] as V3,
}

function thumbFor(fingers: HandPose['fingers'], t: ThumbTarget) {
  if ('at' in t) return reachThumb(t.at, t.pad)
  const s = solveHand({ fingers, thumb: [0, 0, 0, 0, 0] })
  let p: V3 = [0, 0, 0]
  let n: V3 = [0, 0, 0]
  for (const i of t.touch) {
    const bone = s.bones.find((x) => x.joint === i - 1)!
    p = add(p, mul(add(s.points[i], mul(bone.frame.y, 0.006)), 1 / t.touch.length))
    n = add(n, mul(bone.frame.z, 1 / t.touch.length))
  }
  // Meet pad to pad: stop one finger-thickness short.
  return reachThumb(add(p, mul(n, 0.013)), t.pad ?? mul(n, -1))
}

const make = (
  id: string,
  name: string,
  how: string,
  fingers: HandPose['fingers'],
  thumb: ThumbTarget,
  see: See,
): Shape => {
  let pose: HandPose | undefined
  return {
    id,
    name,
    how,
    // Solved on first use: each thumb takes a few hundred FK steps.
    get pose() {
      return (pose ??= { fingers, thumb: thumbFor(fingers, thumb) })
    },
    see,
  }
}

const list: Shape[] = [
  make('A', 'A hand', 'Close your fist and rest the thumb against the side of your index finger.', all(F),
    { at: [0.043, 0.114, 0.034], pad: [-1, 0, 0] }, { fingers: [f, f, f, f], tip: T.beside }),
  make('S', 'S hand', 'Close your fist and wrap the thumb across the front of your fingers.', all(F), ACROSS,
    { fingers: [f, f, f, f], tip: [-0.1, 1.08, 0.3] }),
  make('thumb', 'Thumb-up hand', 'Close your fist and stick the thumb out.', all(F), { at: [0.09, 0.09, 0.02] },
    { fingers: [f, f, f, f], tip: [0.75, 1.2, 0.05] }),
  make('T', 'T hand', 'Close your fist with the thumb poking up between index and middle.',
    [[66, 88, 40, 5], F, lean(F, -2), lean(F, -3)], { at: [0.012, 0.112, 0.048], pad: [0, 0, -1] },
    { fingers: [[40, 100], f, f, f], tip: [0.18, 1.3, 0.28] }),
  make('N', 'N hand', 'Tuck the thumb under two fingers: index and middle.',
    [[72, 76, 26, 0], [72, 76, 26, 0], F, F], { at: [-0.006, 0.098, 0.046], pad: [0, 0, 1] },
    { fingers: [[66, 78], [58, 90], [66, 100], [64, 92]], tip: [0.08, 1.17, 0.39] }),
  make('M', 'M hand', 'Tuck the thumb under three fingers: index, middle and ring.',
    [[72, 76, 26, 0], [72, 76, 26, 0], [72, 76, 26, 0], F], { at: [-0.018, 0.092, 0.046], pad: [0, 0, 1] },
    { fingers: [[67, 72], [55, 82], [62, 74], [58, 68]], tip: [0.05, 1.14, 0.45] }),
  make('E', 'E hand', 'Curl all four fingertips down to rest on a folded thumb.', all([42, 104, 52, 0]),
    { at: [-0.01, 0.072, 0.04], pad: [0, 0.6, 0.6] }, { fingers: [[33, 109], [36, 115], [39, 116], [28, 108]], tip: [-0.15, 0.88, 0.37] }),
  make('B', 'B hand', 'Four fingers up and together, thumb folded across the palm.', all(E), TUCKED,
    { fingers: [e, e, e, e], tip: T.tucked, pair: 'together' }),
  make('flat', 'Flat hand', 'All fingers together and flat, thumb resting alongside.', all(E), ALONG,
    { fingers: [e, e, e, e], tip: [0.5, 1.1, 0.25], thumb: 0.45, pair: 'together' }),
  make('bent', 'Bent hand', 'Fingers together and flat, bent only at the big knuckles.', all(B),
    { at: [0.04, 0.1, 0.03], pad: [-1, 0, 0] }, { fingers: [b, b, b, b], tip: [0.5, 1.05, 0.35], thumb: 0.4 }),
  make('bent5', 'Folded 5 hand', 'Thumb out, the four fingers folded forward at the big knuckles.', all(B), OUT,
    { fingers: [b, b, b, b], tip: [0.8, 1.05, 0.3], thumb: 0.6 }),
  make('5', '5 hand', 'Spread all five fingers wide.', wide(E), OUT,
    { fingers: [e, e, e, e], tip: T.out, pair: 'apart' }),
  make('4', '4 hand', 'Four fingers up and spread, thumb folded across the palm.', wide(E), TUCKED,
    { fingers: [e, e, e, e], tip: T.tucked, pair: 'apart' }),
  make('claw', 'Claw hand', 'Spread your fingers, then curl them like you are holding a softball.', wide(K),
    { at: [0.07, 0.092, 0.05] }, { fingers: [k, k, k, k], tip: [0.68, 1.0, 0.42], thumb: 0.5 }),
  make('C', 'C hand', 'Curve your fingers and thumb into the letter C.', all(C),
    { at: [0.022, 0.066, 0.08], pad: [0, 1, 0.2] }, { fingers: [c, c, c, c], tip: [0.71, 0.97, 0.56], open: true }),
  make('O', 'O hand', 'Round every fingertip to meet the thumb, like the letter O.', all(O), { touch: [8, 12] },
    { fingers: [o, o, o, o], tip: [0.56, 1.0, 0.54], meets: 0 }),
  make('flatO', 'Flat O hand', 'Bunch your fingertips flat against the thumb.', all([66, 30, 14, 0]), { touch: [8, 12] },
    { fingers: [[52, 40], [54, 40], [54, 42], [50, 40]], tip: [0.46, 1.1, 0.62], meets: 0 }),
  make('1', '1 hand', 'Point the index finger, thumb over the other fingers.', [E, F, F, F], ACROSS,
    { fingers: [e, f, f, f], tip: [-0.05, 1.1, 0.4], thumb: 0.6 }),
  make('D', 'D hand', 'Index finger up; the other fingertips meet the thumb in a circle.', [E, O, O, O], { touch: [12] },
    { fingers: [e, [44, 72], [50, 76], [40, 56]], tip: [0.6, 0.93, 0.55], meets: 1, reach: 0.55 }),
  make('F', 'F hand', 'Touch index fingertip to thumb; fan out the other three.',
    [[52, 56, 32, 2], lean(E, 2), lean(E, -9), lean(E, -21)], { touch: [8] },
    { fingers: [[46, 54], [18, 34], [10, 34], [2, 30]], tip: [0.44, 1.14, 0.45], meets: 0 }),
  make('G', 'G hand', 'Point index and thumb the same way, parallel, a small gap between.', [E, F, F, F],
    { at: [0.046, 0.122, 0.034], pad: [-1, 0, 0] }, { fingers: [[-8, 18], f, f, f], tip: [0.32, 1.36, 0.2], thumb: 0.7 }),
  make('babyO', 'Pinch hand', 'Pinch index fingertip and thumb; keep the other fingers closed.', [[52, 48, 26, 0], F, F, F],
    { touch: [8] }, { fingers: [[38, 55], f, f, f], tip: [0.4, 1.15, 0.45], meets: 0 }),
  make('babyC', 'Open pinch hand', 'Hold index finger and thumb apart, as if measuring an inch.', [[52, 16, 8, 0], F, F, F],
    { at: [0.018, 0.062, 0.088], pad: [0, 1, 0] }, { fingers: [[38, 30], f, f, f], tip: [0.55, 1.0, 0.6], thumb: 0.6, open: true }),
  make('beak', 'Closed-beak hand', 'Snap index and middle finger down onto the thumb.', [[60, 26, 14, 0], [62, 26, 14, 0], F, F],
    { touch: [8, 12] }, { fingers: [[46, 40], [46, 42], f, f], tip: [0.35, 1.18, 0.52], meets: 0 }),
  make('U', 'U hand', 'Index and middle finger straight up, side by side.', [lean(E, -2), lean(E, 1), F, F], HOLD,
    { fingers: [e, e, f, f], tip: [-0.22, 1.0, 0.3], pair: 'together' }),
  make('H', 'Ear hand', 'Index and middle finger out together, thumb out to the side.', [lean(E, -2), lean(E, 1), F, F], OUT,
    { fingers: [e, e, f, f], tip: [0.83, 1.07, 0.24], thumb: 0.6, pair: 'together' }),
  make('bentH', 'Folded ear hand', 'Index and middle finger together, bent at the big knuckles, thumb out.', [B, lean(B, -1), F, F], OUT,
    { fingers: [b, b, f, f], tip: [0.8, 1.05, 0.3], thumb: 0.5 }),
  make('openBeak', 'Open-beak hand', 'Hold two fingers and your thumb apart, like an open beak.', [[48, 12, 8, 0], [50, 12, 8, 0], F, F],
    { at: [0.018, 0.062, 0.088], pad: [0, 1, 0] }, { fingers: [[36, 28], [36, 28], f, f], tip: [0.55, 1.0, 0.6], thumb: 0.6, open: true }),
  make('V', 'V hand', 'Index and middle finger up in a V.', [lean(E, 13), lean(E, -8), F, F], HOLD,
    { fingers: [e, e, f, f], tip: [-0.23, 0.98, 0.33], pair: 'apart' }),
  make('bentV', 'Bent V hand', 'Make a V, then hook both fingers.', [lean(K, 12), lean(K, -7), F, F], HOLD,
    { fingers: [k, k, f, f], tip: [-0.2, 1.0, 0.33], thumb: 0.6 }),
  make('bent3', 'Bent 3 hand', 'Thumb out, index and middle finger apart and hooked.', [lean(K, 12), lean(K, -7), F, F], OUT,
    { fingers: [k, k, f, f], tip: [0.8, 1.05, 0.3], thumb: 0.6 }),
  make('K', 'K hand', 'Index up, middle angled forward, thumb tip touching the middle finger.',
    [lean(E, 8), [32, 6, 3, -3], F, F], { at: [0.012, 0.118, 0.026], pad: [-0.8, 0, 0] },
    { fingers: [e, [18, 16], f, f], tip: [-0.05, 1.24, 0.35], pair: 'apart' }),
  make('R', 'R hand', 'Cross your middle finger over your index finger.', [lean(E, -9, 8), lean(E, 13, -5), F, F], HOLD,
    { fingers: [e, e, f, f], tip: [-0.23, 1.0, 0.38], pair: 'crossed' }),
  make('3', '3 hand', 'Thumb, index and middle finger out.', [lean(E, 13), lean(E, -6), F, F], OUT,
    { fingers: [e, e, f, f], tip: [0.83, 1.07, 0.24], pair: 'apart' }),
  make('L', 'L hand', 'Index up and thumb out, like the letter L.', [lean(E, 2), F, F, F], OUT,
    { fingers: [[-8, 20], f, f, f], tip: [0.9, 1.2, 0.18] }),
  make('X', 'X hand', 'Point your index finger, then hook it.', [[14, 88, 46, 0], F, F, F], ACROSS,
    { fingers: [[18, 58], f, f, f], tip: [-0.08, 1.05, 0.38], thumb: 0.6 }),
  make('I', 'I hand', 'Fist closed, pinky finger up.', [F, F, F, lean(E, -8)], ACROSS,
    { fingers: [f, f, f, e], tip: [-0.13, 1.04, 0.3], thumb: 0.8 }),
  make('Y', 'Y hand', 'Stick out thumb and pinky, other fingers closed.', [F, F, F, lean(E, -16)], OUT,
    { fingers: [f, f, f, [-8, 20]], tip: [0.78, 1.18, 0.02] }),
  make('ILY', 'I-love-you hand', 'Thumb, index and pinky out; middle and ring down.', [lean(E, 6), F, F, lean(E, -16)], OUT,
    { fingers: [e, f, f, e], tip: [0.85, 1.1, 0.15] }),
  make('W', 'W hand', 'Three middle fingers up and spread, thumb holding the pinky.',
    [lean(E, 13), E, lean(E, -11), [62, 66, 36, 8]], { touch: [20] },
    { fingers: [e, e, [12, 20], [40, 72]], tip: [-0.23, 0.94, 0.41], meets: 3 }),
  make('7', '7 hand', 'Ring fingertip meets the thumb, the others stay up.',
    [lean(E, 13), lean(E, 2), [60, 60, 34, 2], lean(E, -19)], { touch: [16] },
    { fingers: [e, e, [42, 80], [12, 20]], tip: [-0.14, 1.01, 0.47], meets: 2 }),
  make('8', '8 hand', 'Middle fingertip meets the thumb, the others stay up.',
    [lean(E, 11), [58, 56, 32, 0], lean(E, -9), lean(E, -20)], { touch: [12] },
    { fingers: [e, [32, 74], [17, 16], [-2, 22]], tip: [0.06, 1.1, 0.43], meets: 1 }),
  make('feel', 'Bent-middle hand', 'Spread your hand, then bend just the middle finger forward.',
    [lean(E, 13), [48, 14, 6, 0], lean(E, -9), lean(E, -21)], OUT,
    { fingers: [e, [46, 26], e, e], tip: [0.8, 1.05, 0.3], thumb: 0.5 }),
]

export const SHAPES: Record<string, Shape> = Object.fromEntries(list.map((s) => [s.id, s]))
export const SHAPE_LIST = list

// ---- scoring ----
const FINGER_NAMES = ['index finger', 'middle finger', 'ring finger', 'pinky'] as const

const fingerMiss = (m: number, p: number, [tm, tp]: Seen) =>
  // Overall curl is steadier than either joint, so it carries most of the weight.
  Math.hypot((m + p - tm - tp) / 42, (p - tp) / 46, (m - tm) / 52) / 1.25

export interface ShapeScore {
  score: number
  /** Worst part first, in the learner's words. */
  hint: string
}

export function scoreShape(h: HandFeatures, shape: Shape): ShapeScore {
  const { see } = shape
  const miss: [number, string][] = []
  for (let i = 0; i < 4; i++) {
    const m = fingerMiss(h.mcp[i], h.pip[i], see.fingers[i])
    const more = h.mcp[i] + h.pip[i] < see.fingers[i][0] + see.fingers[i][1]
    miss.push([m, `${more ? 'Curl' : 'Straighten'} your ${FINGER_NAMES[i]}${more ? ' more' : ''}`])
  }
  const tw = see.thumb ?? 1
  const t = dist(h.tip, see.tip)
  const dx = see.tip[0] - h.tip[0]
  miss.push([
    (t / 0.34) * tw,
    dx > 0.25 ? 'Move your thumb out to the side' : dx < -0.25 ? 'Bring your thumb across your palm' : 'Adjust your thumb',
  ])
  if (see.meets !== undefined) {
    miss.push([clamp((h.touch[see.meets] - (see.reach ?? 0.3)) / 0.28, 0, 2), `Touch your thumb to your ${FINGER_NAMES[see.meets]}`])
  }
  if (see.open) miss.push([clamp((0.58 - h.touch[0]) / 0.2, 0, 1.6), 'Open a gap between your thumb and fingers'])
  if (see.pair) {
    const g = h.gap[0]
    const m =
      see.pair === 'apart'
        ? clamp((0.36 - g) / 0.14, 0, 1.6)
        : see.pair === 'together'
          ? clamp(Math.max((g - 0.27) / 0.14, (0.1 - h.cross) / 0.09), 0, 1.6)
          : clamp((h.cross - 0.06) / 0.09, 0, 1.6)
    miss.push([
      m,
      see.pair === 'apart' ? 'Spread your index and middle fingers' : see.pair === 'together' ? 'Keep your fingers together' : 'Cross your middle finger over your index',
    ])
  }
  miss.sort((a, z) => z[0] - a[0])
  // Mostly the worst miss, softened by the rest, so one wrong finger is never averaged away.
  const rms = Math.sqrt(miss.reduce((s, [m]) => s + m * m, 0) / miss.length)
  const d = 0.55 * miss[0][0] + 0.45 * rms
  return { score: Math.exp(-0.5 * d * d), hint: miss[0][1] }
}

/** Rank a set of shapes for this hand, best first. */
export function rankShapes(h: HandFeatures, ids: string[] = list.map((s) => s.id)) {
  return ids.map((id) => ({ id, ...scoreShape(h, SHAPES[id]) })).sort((x, y) => y.score - x.score)
}
