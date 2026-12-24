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
export interface Seen {
  hands: HandSeen[]
  face: FaceSeen | undefined
}
export type Kind = keyof Seen
export type Look<K extends Kind> = (picture: HTMLVideoElement | ImageBitmap | OffscreenCanvas, t: number) => Seen[K]

/** @param inWorker workers load the runtime as a module, pages as a script */
export async function load<K extends Kind>(kind: K, base: string, inWorker: boolean): Promise<Look<K>> {
  const { FaceLandmarker, HandLandmarker } = await import('@mediapipe/tasks-vision')
  const name = `${base}mediapipe/vision_wasm_${inWorker ? 'module_' : ''}internal`
  const files = { wasmLoaderPath: `${name}.js`, wasmBinaryPath: `${name}.wasm` }
  const make = async (delegate: 'GPU' | 'CPU'): Promise<Look<Kind>> => {
    const baseOptions = { modelAssetPath: `${base}models/${kind === 'hands' ? 'hand' : 'face'}_landmarker.task`, delegate }
    if (kind === 'hands') {
      const m = await HandLandmarker.createFromOptions(files, { baseOptions, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.5, minTrackingConfidence: 0.5 })
      return (picture, t) => readHands(m.detectForVideo(picture, t))
    }
    const m = await FaceLandmarker.createFromOptions(files, { baseOptions, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true })
    return (picture, t) => {
      const f = m.detectForVideo(picture, t)
      return readFace(f.faceLandmarks[0], Object.fromEntries((f.faceBlendshapes[0]?.categories ?? []).map((c) => [c.categoryName, c.score])))
    }
  }
  const gpu = await make('GPU').catch(() => undefined)
  const pace = gpu && inWorker ? time(gpu) : 0
  if (gpu && pace < SLOW) return gpu as Look<K>
  // No graphics chip, or a weak one: the processor is often much quicker. Try it and keep the better one.
  const cpu = await make('CPU').catch((e) => {
    if (gpu) return gpu
    throw e
  })
  return (!gpu || time(cpu) < pace ? cpu : gpu) as Look<K>
}

/** Milliseconds for one picture above which the graphics chip is not helping. */
const SLOW = 45
/** How long one look takes. The first is not counted: the model is still being set up. */
function time(look: Look<Kind>) {
  if (typeof OffscreenCanvas === 'undefined') return 0
  const blank = new OffscreenCanvas(640, 480)
  blank.getContext('2d')!.fillRect(0, 0, 640, 480)
  look(blank, 1)
  const from = performance.now()
  look(blank, 2)
  look(blank, 3)
  return (performance.now() - from) / 2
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
