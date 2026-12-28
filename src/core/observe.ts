import { type HandFeatures, type Hand, handFeatures, handFrame } from './features'
import type { Part } from './sign'
import { add, dist, type Frame, mul, type V3 } from './vec'

/**
 * Turns raw tracker output into "observations" in signer space, the same space the
 * signs are written in. Distances are scaled by the size of the learner's face, so it
 * does not matter how far they sit from the camera.
 */
export interface HandObs {
  features: HandFeatures
  /** Palm frame in the hand's own space (x = contra). */
  frame: Frame
  /** Centre of the palm, metres, in the hand's own space. z is a rough guess from hand size. */
  palm: V3
  points: V3[]
  /** The hand alone, in right-hand space. */
  hand: Hand
}
export interface FaceObs {
  /** -1 furrowed … 1 raised, relative to the learner's resting face. */
  brow: number
  /** Head turn in degrees; positive is towards the learner's left. */
  yaw: number
  smile: number
}
export interface Obs {
  /** Seconds. */
  t: number
  right?: HandObs
  left?: HandObs
  face?: FaceObs
}

/** Where a part of the hand is, from its 21 landmarks. */
export function partOf(p: V3[], part: Part): V3 {
  const mean = (...i: number[]) => mul(i.reduce<V3>((s, k) => add(s, p[k]), [0, 0, 0]), 1 / i.length)
  switch (part) {
    case 'palm':
    case 'back': return mean(0, 5, 17)
    case 'wrist': return p[0]
    case 'heel': return mean(0, 0, 0, 9)
    case 'side': return mean(5, 6)
    case 'edge': return mean(0, 17)
    case 'knuckles': return mean(5, 9, 13)
    case 'thumb': return p[4]
    case 'index': return p[8]
    case 'middle': return p[12]
    case 'pinky': return p[20]
    case 'tips': return mean(8, 12, 16)
  }
}

export interface FaceBox {
  chin: { x: number; y: number }
  top: { x: number; y: number }
  /** Left and right edge of the face; keeps the scale honest when the head tips. */
  sideA: { x: number; y: number }
  sideB: { x: number; y: number }
}
/** The same measures on the 3D signer, metres. */
const SIGNER_CHIN_Y = 0.158
const SIGNER_FACE = 0.205

/** A typical webcam or phone, in image heights. */
const FOCAL = 1.15
/** How far the face is in front of the shoulders. */
const FACE_Z = 0.1

export function bodyScale(f: FaceBox, aspect: number) {
  const h = Math.hypot((f.chin.x - f.top.x) * aspect, f.chin.y - f.top.y)
  const w = Math.hypot((f.sideA.x - f.sideB.x) * aspect, f.sideA.y - f.sideB.y)
  const size = Math.max(h, w * 1.18)
  return { metres: SIGNER_FACE / size, x: ((f.sideA.x + f.sideB.x) / 2) * aspect, y: f.chin.y }
}
export type BodyScale = ReturnType<typeof bodyScale>

/**
 * @param image landmarks in 0..1 image coordinates of the *unmirrored* camera picture
 * @param world landmarks in metres around the hand's own centre
 */
export function observeHand(image: Hand, world: Hand, isRight: boolean, aspect: number, body: BodyScale): HandObs {
  const m = isRight ? 1 : -1 // left hands are mirrored into right-hand space
  const canon = world.map((p): V3 => [p[0] * m, -p[1], -p[2]])
  // Depth: compare how big the hand looks with how big it is, against the face.
  let num = 0
  let den = 0
  for (const [a, b] of [[0, 5], [0, 9], [0, 17], [5, 17], [5, 13]]) {
    num += Math.hypot((image[a][0] - image[b][0]) * aspect, image[a][1] - image[b][1])
    den += Math.hypot(world[a][0] - world[b][0], world[a][1] - world[b][1])
  }
  const faceDistance = FOCAL * body.metres
  const handDistance = den > 0.02 ? (FOCAL * den) / Math.max(num, 1e-4) : faceDistance
  const z = Math.min(0.6, Math.max(-0.2, faceDistance - handDistance))
  // A hand nearer the camera than the face looks further from the middle of the picture than it is.
  const pull = (faceDistance - z) / faceDistance
  const flat = (v: number, mid: number) => mid + (v - mid) * pull
  const points = image.map((p, i): V3 => [
    (flat(p[0] * aspect, aspect / 2) - body.x) * body.metres * m,
    (body.y - flat(p[1], 0.5)) * body.metres + SIGNER_CHIN_Y,
    z + canon[i][2],
  ])
  return { hand: canon, features: handFeatures(canon), frame: handFrame(canon), palm: partOf(points, 'palm'), points }
}

/** The way back: a point in a hand's own space to 0..1 of the unmirrored picture. */
export const toImage = (p: V3, isRight: boolean, aspect: number, body: BodyScale) => {
  const far = FOCAL * body.metres
  const push = far / (far - Math.min(0.4 * far, Math.max(-0.2, p[2] - FACE_Z)))
  const x = (p[0] * (isRight ? 1 : -1)) / body.metres + body.x
  const y = body.y - (p[1] - SIGNER_CHIN_Y) / body.metres
  return { x: (aspect / 2 + (x - aspect / 2) * push) / aspect, y: 0.5 + (y - 0.5) * push }
}

export const handSpan = (h: HandObs) => dist(h.points[0], h.points[9])
