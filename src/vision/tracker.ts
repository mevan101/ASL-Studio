import type { FaceLandmarker, HandLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision'
import { BrowLevel } from '../core/brow'
import type { V3 } from '../core/vec'
import { type BodyScale, bodyScale, observeHand, type Obs } from '../core/observe'

export interface Frame {
  obs: Obs
  /** Raw hand points in 0..1 of the unmirrored picture, for drawing. */
  hands: { right: boolean; points: NormalizedLandmark[] }[]
  faceSeen: boolean
  /** Where the learner's body is in the picture, to draw guides on it. */
  body: BodyScale
  aspect: number
}
export type TrackerState =
  | { at: 'idle' }
  | { at: 'loading'; what: string }
  | { at: 'running' }
  | { at: 'error'; title: string; fix: string }

const base = import.meta.env.BASE_URL
let models: Promise<{ hand: HandLandmarker; face: FaceLandmarker }> | undefined

async function loadModels() {
  const { FaceLandmarker, HandLandmarker } = await import('@mediapipe/tasks-vision')
  const files = { wasmLoaderPath: `${base}mediapipe/vision_wasm_internal.js`, wasmBinaryPath: `${base}mediapipe/vision_wasm_internal.wasm` }
  const make = async (delegate: 'GPU' | 'CPU') => {
    const hand = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: `${base}models/hand_landmarker.task`, delegate },
      runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.5, minTrackingConfidence: 0.5,
    })
    const face = await FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: `${base}models/face_landmarker.task`, delegate },
      runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true,
    })
    return { hand, face }
  }
  try {
    return await make('GPU')
  } catch {
    return make('CPU')
  }
}
/** Start fetching the models before the camera is needed. */
export const warmUp = () => (models ??= loadModels().catch((e) => {
  models = undefined
  throw e
}))

function explain(e: unknown): Extract<TrackerState, { at: 'error' }> {
  const name = (e as DOMException)?.name
  if (!navigator.mediaDevices) return { at: 'error', title: 'This page cannot use a camera', fix: 'Open it over https, or on localhost.' }
  if (name === 'NotAllowedError') return { at: 'error', title: 'The camera is blocked', fix: 'Allow the camera for this site in your browser, then try again.' }
  if (name === 'NotFoundError') return { at: 'error', title: 'No camera found', fix: 'Plug one in and try again, or carry on without it.' }
  if (name === 'NotReadableError') return { at: 'error', title: 'Another app is using the camera', fix: 'Close it there, then try again.' }
  return { at: 'error', title: 'The hand tracker did not load', fix: 'Check your connection and try again, or carry on without the camera.' }
}

/**
 * Remembers which hand is which. The model decides afresh in every frame and sometimes calls
 * a right hand left for a moment, which turns the whole hand inside out for the coach.
 */
export class Sides {
  private seen: { x: number; y: number; t: number; right: number }[] = []

  /** @param hands wrist-ish position in 0..1, the model's label and how sure it is */
  label(hands: { x: number; y: number; right: boolean; score: number }[], t: number): boolean[] {
    const old = this.seen.filter((s) => t - s.t < 500)
    const next = hands.map((h) => {
      let from: (typeof old)[number] | undefined
      for (const s of old) {
        const d = Math.hypot(s.x - h.x, s.y - h.y)
        if (d < 0.22 && (!from || d < Math.hypot(from.x - h.x, from.y - h.y))) from = s
      }
      if (from) old.splice(old.indexOf(from), 1)
      return { x: h.x, y: h.y, t, right: (from?.right ?? 0) * 0.85 + (h.right ? h.score : -h.score) }
    })
    this.seen = [...next, ...old]
    const out = next.map((n) => n.right > 0)
    // Two hands are never the same hand: the surer one keeps its side.
    if (out.length === 2 && out[0] === out[1]) out[Math.abs(next[0].right) >= Math.abs(next[1].right) ? 1 : 0] = !out[0]
    return out
  }
}

/** Owns the camera. Frames are read in place and never stored or sent. */
export class Tracker {
  private stream?: MediaStream
  private stopped = false
  private body?: BodyScale
  private bodyAt = 0
  private brow = new BrowLevel()
  private sides = new Sides()
  private lastFace: Obs['face']
  private n = 0
  private lastStamp = 0

  constructor(
    private video: HTMLVideoElement,
    private onState: (s: TrackerState) => void,
    private onFrame: (f: Frame) => void,
  ) {}

  async start() {
    try {
      this.onState({ at: 'loading', what: 'Starting your camera' })
      if (!navigator.mediaDevices) throw new Error('no media devices')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } })
      if (this.stopped) return stream.getTracks().forEach((t) => t.stop())
      this.stream = stream
      stream.getVideoTracks()[0].addEventListener('ended', () => !this.stopped && this.onState({ at: 'error', title: 'The camera was disconnected', fix: 'Plug it back in and try again.' }))
      this.video.srcObject = stream
      await this.video.play()
      this.onState({ at: 'loading', what: 'Loading the hand tracker' })
      const m = await warmUp()
      if (this.stopped) return
      this.onState({ at: 'running' })
      this.loop(m)
    } catch (e) {
      if (!this.stopped) this.onState(explain(e))
      this.release()
    }
  }

  private loop(m: Awaited<ReturnType<typeof loadModels>>) {
    const v = this.video
    const step = () => {
      if (this.stopped) return
      if (v.readyState >= 2 && !document.hidden) {
        try {
          this.detect(m)
        } catch (e) {
          console.error(e)
          this.onState({ at: 'error', title: 'The hand tracker stopped', fix: 'Try again. If it keeps happening, close other tabs that use a lot of graphics.' })
          return this.stop()
        }
      }
      if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(step)
      else requestAnimationFrame(step)
    }
    step()
  }

  private detect({ hand, face }: Awaited<ReturnType<typeof loadModels>>) {
    const v = this.video
    const now = Math.max(this.lastStamp + 1, performance.now())
    this.lastStamp = now
    const aspect = v.videoWidth / v.videoHeight
    const h = hand.detectForVideo(v, now)

    // The face moves less than the hands, so look at it every other frame.
    if (this.n++ % 2 === 0) {
      const f = face.detectForVideo(v, now)
      const p = f.faceLandmarks[0]
      if (p) {
        const next = bodyScale({ chin: p[152], top: p[10], sideA: p[234], sideB: p[454] }, aspect)
        const k = this.body ? 0.35 : 1
        const b = this.body ?? next
        this.body = { metres: b.metres + (next.metres - b.metres) * k, x: b.x + (next.x - b.x) * k, y: b.y + (next.y - b.y) * k }
        this.bodyAt = now
        const shape = Object.fromEntries((f.faceBlendshapes[0]?.categories ?? []).map((c) => [c.categoryName, c.score]))
        const up = ((shape.browInnerUp ?? 0) + (shape.browOuterUpLeft ?? 0) + (shape.browOuterUpRight ?? 0)) / 3
        const down = ((shape.browDownLeft ?? 0) + (shape.browDownRight ?? 0)) / 2
        const raw = up * 1.5 - down * 1.5
        const mid = (p[234].x + p[454].x) / 2
        const width = Math.abs(p[454].x - p[234].x) || 1
        this.lastFace = {
          brow: this.brow.push(raw),
          yaw: (Math.asin(Math.max(-1, Math.min(1, ((p[1].x - mid) / width) * 1.6))) * 180) / Math.PI,
          smile: ((shape.mouthSmileLeft ?? 0) + (shape.mouthSmileRight ?? 0)) / 2,
        }
      }
    }
    const faceSeen = now - this.bodyAt < 1800 && !!this.body
    const obs: Obs = { t: now / 1000, face: faceSeen ? this.lastFace : undefined }
    const hands: Frame['hands'] = []
    // Without a face, assume a head in the middle of the picture at a normal distance.
    const body = this.body ?? { metres: 0.205 / 0.34, x: aspect / 2, y: 0.5 }
    const sides = this.sides.label(
      h.landmarks.map((l, i) => ({ x: l[9].x, y: l[9].y, right: h.handedness[i][0].categoryName === 'Right', score: h.handedness[i][0].score ?? 1 })),
      now,
    )
    h.landmarks.forEach((points, i) => {
      const right = sides[i]
      hands.push({ right, points })
      const xyz = (l: { x: number; y: number; z: number }): V3 => [l.x, l.y, l.z]
      const o = observeHand(points.map(xyz), h.worldLandmarks[i].map(xyz), right, aspect, body)
      if (right) obs.right ??= o
      else obs.left ??= o
    })
    this.onFrame({ obs, hands, faceSeen, body, aspect })
  }

  private release() {
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = undefined
    this.video.srcObject = null
  }
  stop() {
    this.stopped = true
    this.release()
  }
}
