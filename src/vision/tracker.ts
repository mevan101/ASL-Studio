import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { BrowLevel } from '../core/brow'
import type { V3 } from '../core/vec'
import { type BodyScale, bodyScale, observeHand, type Obs } from '../core/observe'
import type { FaceSeen, HandSeen } from './detect'
import { Keep, single } from './keep'
import { type Eyes, forget, warmUp } from './eyes'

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

/** Phones and small machines get a lighter picture: the tracker gains nothing from more pixels. */
export function cameraWish(n: { userAgent?: string; deviceMemory?: number; hardwareConcurrency?: number } = navigator): MediaTrackConstraints {
  const light = /Mobi|Android|iPhone|iPad/i.test(n.userAgent ?? '') || (n.deviceMemory ?? 8) <= 4 || (n.hardwareConcurrency ?? 8) <= 4
  return { facingMode: 'user', width: { ideal: light ? 640 : 960 }, height: { ideal: light ? 480 : 720 }, frameRate: { ideal: 30, max: 30 } }
}

/** Some cameras refuse even hints. Then any picture at all is better than none. */
async function openCamera() {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: false, video: cameraWish() })
  } catch (e) {
    if ((e as DOMException)?.name !== 'OverconstrainedError') throw e
    return navigator.mediaDevices.getUserMedia({ audio: false, video: true })
  }
}

/** Milliseconds between looks at the face. */
const FACE_EVERY = 66

/** Owns the camera. Frames are read in place and never stored or sent. */
export class Tracker {
  private stream?: MediaStream
  private stopped = false
  private body?: BodyScale
  private bodyAt = 0
  private brow = new BrowLevel()
  private sides = new Sides()
  private keep = new Keep()
  private lastFace: Obs['face']

  constructor(
    private video: HTMLVideoElement,
    private onState: (s: TrackerState) => void,
    private onFrame: (f: Frame) => void,
  ) {}

  async start() {
    try {
      this.onState({ at: 'loading', what: 'Starting your camera' })
      if (!navigator.mediaDevices) throw new Error('no media devices')
      // Models load while the camera starts. If they fail, the await below reports it.
      warmUp().catch(() => {})
      const stream = await openCamera()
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

  /**
   * Hands and face are each looked at as fast as this device can manage, on their own, always
   * in the newest picture. A slow device skips pictures. It never falls behind.
   */
  private loop(eyes: Eyes) {
    const v = this.video
    const stamp = { hands: 0, face: 0 }
    const busy = { hands: false, face: false }
    let nextFace = 0
    const fail = (e: unknown) => {
      if (this.stopped) return
      console.error(e)
      forget()
      this.onState({ at: 'error', title: 'The hand tracker stopped', fix: 'Try again. If it keeps happening, close other tabs that use a lot of graphics.' })
      this.stop()
    }
    const look = async <K extends keyof Eyes>(kind: K, use: (seen: Awaited<ReturnType<Eyes[K]['see']>>, t: number) => void) => {
      busy[kind] = true
      const t = (stamp[kind] = Math.max(stamp[kind] + 1, performance.now()))
      try {
        const seen = await eyes[kind].see(v, t)
        if (!this.stopped) use(seen as Awaited<ReturnType<Eyes[K]['see']>>, t)
      } catch (e) {
        fail(e)
      }
      busy[kind] = false
      return performance.now() - t
    }
    const step = () => {
      if (this.stopped) return
      if (v.readyState >= 2 && v.videoWidth && !document.hidden) {
        if (!busy.hands) void look('hands', (seen, t) => this.sawHands(seen, t))
        if (!busy.face && performance.now() >= nextFace) {
          // The face moves less than the hands: 15 looks a second are plenty, and on a slow
          // device it rests as long as it worked, so the hands get their turn.
          void look('face', (seen, t) => this.sawFace(seen, t)).then((took) => (nextFace = performance.now() + Math.max(FACE_EVERY - took, took > FACE_EVERY ? took : 0)))
        }
      }
      if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(step)
      else requestAnimationFrame(step)
    }
    step()
  }

  private sawFace(f: FaceSeen | undefined, now: number) {
    if (!f) return
    const next = bodyScale(f.box, this.aspect)
    const k = this.body ? 0.35 : 1
    const b = this.body ?? next
    this.body = { metres: b.metres + (next.metres - b.metres) * k, x: b.x + (next.x - b.x) * k, y: b.y + (next.y - b.y) * k }
    this.bodyAt = now
    this.lastFace = { brow: this.brow.push(f.brow), yaw: f.yaw, smile: f.smile }
  }

  private get aspect() {
    return this.video.videoWidth / this.video.videoHeight || 4 / 3
  }

  private sawHands(found: HandSeen[], now: number) {
    const aspect = this.aspect
    const once = single(found, aspect)
    const sides = this.sides.label(once.map((h) => ({ x: h.image[9].x, y: h.image[9].y, right: h.right, score: h.score })), now)
    const seen = this.keep.push(once.map((h, i) => ({ h, right: sides[i] })), now, aspect)
    const faceSeen = now - this.bodyAt < 1800 && !!this.body
    const obs: Obs = { t: now / 1000, face: faceSeen ? this.lastFace : undefined }
    const hands: Frame['hands'] = []
    // Without a face, assume a head in the middle of the picture at a normal distance.
    const body = this.body ?? { metres: 0.205 / 0.34, x: aspect / 2, y: 0.5 }
    seen.forEach(({ h, right }) => {
      hands.push({ right, points: h.image })
      const o = observeHand(h.image.map((l): V3 => [l.x, l.y, l.z]), h.world, right, aspect, body)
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
