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

/**
 * Looking for four hands finds the learner's two more often (see docs/RECOGNITION.md), but takes
 * half as long again. A device that is slow already is better off with more pictures a second.
 */
const HANDS = 4
const FEWER = 2
/** Milliseconds for one picture above which we look for two. */
const BUSY = 18

/**
 * @param inWorker workers load the runtime as a module, pages as a script
 * @param cpu leave the graphics chip alone
 */
export async function load<K extends Kind>(kind: K, base: string, inWorker: boolean, cpu = false): Promise<Look<K>> {
  const { look, pace } = await choose(kind, base, inWorker, cpu)
  if (pace > BUSY) await look.lighten?.()
  return look as Look<K>
}
type Model = Look<Kind> & { lighten?: () => Promise<void> }

async function choose(kind: Kind, base: string, inWorker: boolean, cpu: boolean): Promise<{ look: Model; pace: number }> {
  const { FaceLandmarker, HandLandmarker } = await import('@mediapipe/tasks-vision')
  const name = `${base}mediapipe/vision_wasm_${inWorker ? 'module_' : ''}internal`
  const files = { wasmLoaderPath: `${name}.js`, wasmBinaryPath: `${name}.wasm` }
  const make = async (delegate: 'GPU' | 'CPU'): Promise<Model> => {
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
      return Object.assign((picture: Parameters<Look<Kind>>[0], t: number) => (check(), readHands(m.detectForVideo(picture, t))), { lighten: () => m.setOptions({ numHands: FEWER }) })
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
  if (gpu && chip!.sees && (!inWorker || chip!.pace < SLOW)) return { look: gpu, pace: chip!.pace }
  // No graphics chip, a weak one, or one that gets it wrong: the processor is slower but sure.
  const slow = await make('CPU').catch((e) => {
    if (gpu) return gpu
    throw e
  })
  if (slow === gpu) return { look: gpu, pace: chip!.pace }
  const { pace } = trial(slow, known)
  return gpu && chip!.sees && chip!.pace <= pace ? { look: gpu, pace: chip!.pace } : { look: slow, pace }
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
  }
}
