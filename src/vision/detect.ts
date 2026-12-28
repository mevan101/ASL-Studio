import type { HandLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision'
import type { FaceBox } from '../core/observe'
import type { V3 } from '../core/vec'

/** What a model saw in one picture, as plain data that can cross between threads. */
export interface HandSeen {
  /** 0..1 of the unmirrored picture. */
  image: NormalizedLandmark[]
  /** Metres around the hand's own centre. */
  world: V3[]
  right: boolean
  score: number
}
export interface FaceSeen {
  box: FaceBox
  /** Raw eyebrow signal, before it is compared with this face at rest. */
  brow: number
  yaw: number
  smile: number
  /** Outline, eyebrows and lips, for drawing. */
  lines: P[][]
}
export interface P {
  x: number
  y: number
}
export interface Seen {
  hands: HandSeen[]
  face: FaceSeen | undefined
}
export type Kind = keyof Seen
export type Look<K extends Kind> = (picture: HTMLVideoElement | ImageBitmap | HTMLCanvasElement, t: number) => Seen[K]

/** Looking for four hands finds the learner's two more often: see docs/RECOGNITION.md. */
const HANDS = 4

/**
 * @param inWorker workers load the runtime as a module, pages as a script
 * @param cpu leave the graphics chip alone
 */
export async function load<K extends Kind>(kind: K, base: string, inWorker: boolean, cpu = false): Promise<Look<K>> {
  const { FaceLandmarker, HandLandmarker } = await import('@mediapipe/tasks-vision')
  const name = `${base}mediapipe/vision_wasm_${inWorker ? 'module_' : ''}internal`
  const files = { wasmLoaderPath: `${name}.js`, wasmBinaryPath: `${name}.wasm` }
  const make = async (delegate: 'GPU' | 'CPU'): Promise<Look<Kind>> => {
    const baseOptions = { modelAssetPath: `${base}models/${kind === 'hands' ? 'hand' : 'face'}_landmarker.task`, delegate }
    // Phones take the graphics chip away from pages in the background. After that the model
    // sees nothing and does not say so. With our own canvas we hear about it.
    const canvas = inWorker ? new OffscreenCanvas(1, 1) : undefined
    let lost = false
    canvas?.addEventListener('webglcontextlost', () => (lost = true))
    const check = () => {
      if (lost) throw new Error(LOST)
    }
    if (kind === 'hands') {
      const m = await HandLandmarker.createFromOptions(files, { baseOptions, canvas, runningMode: 'VIDEO', numHands: HANDS, minHandDetectionConfidence: 0.5, minTrackingConfidence: 0.5 })
      return (picture, t) => (check(), readHands(m.detectForVideo(picture, t)))
    }
    const m = await FaceLandmarker.createFromOptions(files, { baseOptions, canvas, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true })
    return (picture, t) => {
      check()
      const f = m.detectForVideo(picture, t)
      return readFace(f.faceLandmarks[0], Object.fromEntries((f.faceBlendshapes[0]?.categories ?? []).map((c) => [c.categoryName, c.score])))
    }
  }
  const known = await fetch(`${base}models/check.jpg`).then((r) => r.blob()).then((b) => createImageBitmap(b)).catch(() => undefined)
  const gpu = cpu ? undefined : await make('GPU').catch(() => undefined)
  const chip = gpu && trial(gpu, known)
  if (gpu && chip!.sees && (!inWorker || chip!.pace < SLOW)) return gpu as Look<K>
  // No graphics chip, a weak one, or one that gets it wrong: the processor is slower but sure.
  const slow = await make('CPU').catch((e) => {
    if (gpu) return gpu
    throw e
  })
  if (!gpu || slow === gpu || !chip!.sees) return slow as Look<K>
  return (trial(slow, known).pace < chip!.pace ? slow : gpu) as Look<K>
}
export const LOST = 'the graphics chip was taken away'

/** Milliseconds for one picture above which the graphics chip is not helping. */
const SLOW = 45
/**
 * Show the model a picture of our own signer, waving. Some graphics chips run the model and
 * see nothing at all, without any error. This also tells how long one look takes. The first
 * look is not counted: the model is still being set up.
 */
function trial(look: Look<Kind>, known?: ImageBitmap) {
  if (!known) return { sees: true, pace: 0 }
  try {
    look(known, 1)
    const from = performance.now()
    look(known, 2)
    const seen = look(known, 3)
    return { sees: Array.isArray(seen) ? seen.length > 0 : !!seen, pace: (performance.now() - from) / 2 }
  } catch {
    return { sees: false, pace: Infinity }
  }
}

function readHands(h: ReturnType<HandLandmarker['detectForVideo']>): HandSeen[] {
  return h.landmarks.map((image, i) => ({
    image,
    world: h.worldLandmarks[i].map((l): V3 => [l.x, l.y, l.z]),
    right: h.handedness[i][0].categoryName === 'Right',
    score: h.handedness[i][0].score ?? 1,
  }))
}

/** The parts of the face that carry grammar, and the outline that shows it was found. */
const LINES = [
  [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10],
  [70, 63, 105, 66, 107],
  [336, 296, 334, 293, 300],
  [61, 40, 37, 0, 267, 270, 291, 321, 314, 17, 84, 91, 61],
]

export function readFace(p: NormalizedLandmark[] | undefined, shape: Record<string, number>): FaceSeen | undefined {
  if (!p) return undefined
  const up = ((shape.browInnerUp ?? 0) + (shape.browOuterUpLeft ?? 0) + (shape.browOuterUpRight ?? 0)) / 3
  const down = ((shape.browDownLeft ?? 0) + (shape.browDownRight ?? 0)) / 2
  const mid = (p[234].x + p[454].x) / 2
  const width = Math.abs(p[454].x - p[234].x) || 1
  return {
    box: { chin: p[152], top: p[10], sideA: p[234], sideB: p[454] },
    brow: (up - down) * 1.5,
    yaw: (Math.asin(Math.max(-1, Math.min(1, ((p[1].x - mid) / width) * 1.6))) * 180) / Math.PI,
    smile: ((shape.mouthSmileLeft ?? 0) + (shape.mouthSmileRight ?? 0)) / 2,
    lines: LINES.map((l) => l.filter((i) => p[i]).map((i) => ({ x: p[i].x, y: p[i].y }))),
  }
}
