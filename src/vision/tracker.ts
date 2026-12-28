import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { BrowLevel } from '../core/brow'
import type { V3 } from '../core/vec'
import { type BodyScale, bodyScale, observeHand, type Obs } from '../core/observe'
import { type FaceSeen, type HandSeen, type Kind, LOST, type P, type Seen } from './detect'
import { Keep, mine } from './keep'
import { type Eye, type Eyes, forget, warmUp } from './eyes'
import { FaceFinder, WHOLE, type Zone } from './zone'

export interface Frame {
  obs: Obs
  /** Raw hand points in 0..1 of the unmirrored picture, for drawing. */
  hands: { right: boolean; points: NormalizedLandmark[] }[]
  /** Whether we know where the learner's head is. */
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
export function cameraWish(n: { userAgent?: string; maxTouchPoints?: number; deviceMemory?: number; hardwareConcurrency?: number } = navigator): MediaTrackConstraints {
  // An iPad calls itself a Mac, but no Mac has a touch screen.
  const tablet = /Macintosh/.test(n.userAgent ?? '') && (n.maxTouchPoints ?? 0) > 1
  const light = tablet || /Mobi|Android|iPhone|iPad/i.test(n.userAgent ?? '') || (n.deviceMemory ?? 8) <= 4 || (n.hardwareConcurrency ?? 8) <= 4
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

/** Height of a face in metres, as `bodyScale` has it. */
const FACE = 0.205
/**
 * Milliseconds between looks for the head. We do not follow the face: one glance a second tells
 * where the chin is, and signs are judged from there. Only the eyebrow exercises read a face.
 */
const GLANCE = 1000
const READ = 66
/** While we do not know where the head is, look a little more often. */
const SEARCH = 300
/** Milliseconds a head is taken to be where it was. */
const HEAD = 5000

/** Owns the camera. Frames are read in place and never stored or sent. */
export class Tracker {
  private stream?: MediaStream
  private stopped = false
  private body?: BodyScale
  private bodyAt = 0
  private brow = new BrowLevel()
  private sides = new Sides()
  private keep = new Keep()
  private finder = new FaceFinder()
  private lastHands: HandSeen[] = []
  private lastFace: Obs['face']
  /** Read eyebrows too, for the exercises that are about them. */
  readFace = false
  /** Counts up whenever tracking starts again, so that an old round stops. */
  private round = 0
  /** Times that tracking or the camera was brought back without asking the learner. */
  private rescues = 0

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
      stream.getVideoTracks()[0].addEventListener('ended', () => this.unplugged(stream))
      this.video.srcObject = stream
      await this.video.play()
      document.addEventListener('visibilitychange', this.back)
      await this.track('Loading the hand tracker')
    } catch (e) {
      if (!this.stopped) this.onState(explain(e))
      this.stop()
    }
  }

  private async track(what: string) {
    this.onState({ at: 'loading', what })
    const m = await warmUp()
    if (this.stopped) return
    this.onState({ at: 'running' })
    this.loop(m)
  }

  /** Phones pause the video when you leave the page, and do not always start it again. */
  private back = () => {
    if (!document.hidden && !this.stopped) void this.video.play().catch(() => {})
  }

  /** A phone takes the camera away for a call, or when the page has been away. Ask for it again once. */
  private unplugged(stream: MediaStream) {
    if (this.stopped || stream !== this.stream) return
    if (this.rescues++ < 2) {
      this.round++
      this.release()
      const again = () => {
        if (document.hidden) return document.addEventListener('visibilitychange', again, { once: true })
        if (!this.stopped) void this.start()
      }
      return again()
    }
    this.onState({ at: 'error', title: 'The camera was disconnected', fix: 'Plug it back in and try again.' })
    this.stop()
  }

  /**
   * Hands are looked at as fast as this device can manage, always in the newest picture. A slow device skips pictures. It never falls behind.
   */
  private loop(eyes: Eyes) {
    const v = this.video
    const round = ++this.round
    const stamp = { hands: 0, face: 0 }
    const busy = { hands: false, face: false }
    // The hands come first.
    let nextFace = performance.now() + 400
    let head: Awaited<Eyes['face']> | undefined
    void eyes.face.then((e) => (head = e), (e) => console.warn('No head to measure from.', e))
    const fail = (e: unknown) => {
      if (this.stopped || round !== this.round) return
      this.round++
      console.error(e)
      // Mostly the graphics chip. Carry on without it: the learner only sees a short wait.
      forget(!String(e).includes(LOST))
      const giveUp = () => {
        if (this.stopped) return
        this.onState({ at: 'error', title: 'The hand tracker stopped', fix: 'Try again. If it keeps happening, close other tabs that use a lot of graphics.' })
        this.stop()
      }
      if (this.rescues++ < 2) this.track('Waking up the hand tracker').catch(giveUp)
      else giveUp()
    }
    const look = async <K extends Kind>(kind: K, eye: Eye<K>, zone: Zone, use: (seen: Seen[K], t: number) => void) => {
      busy[kind] = true
      const t = (stamp[kind] = Math.max(stamp[kind] + 1, performance.now()))
      try {
        const seen = await eye.see(v, t, zone)
        if (!this.stopped && round === this.round) use(seen, t)
      } catch (e) {
        fail(e)
      }
      busy[kind] = false
      return performance.now() - t
    }
    const step = () => {
      if (this.stopped || round !== this.round) return
      if (v.readyState >= 2 && v.videoWidth && !document.hidden) {
        if (!busy.hands) void look('hands', eyes.hands, WHOLE, (seen, t) => this.sawHands(seen, t))
        if (head && !busy.face && performance.now() >= nextFace) {
          const zone = this.finder.next
          void look('face', head, zone, (seen, t) => this.sawFace(seen, t, zone)).then((took) => {
            const pause = this.readFace ? READ : performance.now() - this.bodyAt < GLANCE * 2 ? GLANCE : SEARCH
            // On a slow device it rests as long as it worked, so the hands get their turn.
            nextFace = performance.now() + Math.max(pause - took, took)
          })
        }
      }
      wait()
    }
    // The browser says when there is a new picture. Some forget to after the video has moved
    // to another part of the page, so look now and then anyway.
    const wait = () => {
      let went = false
      const go = () => {
        if (went) return
        went = true
        clearTimeout(late)
        step()
      }
      const late = setTimeout(go, 500)
      if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(go)
      else requestAnimationFrame(go)
    }
    step()
  }

  private sawFace(f: FaceSeen | undefined, now: number, zone: Zone = WHOLE) {
    const whole = (p: P) => ({ x: zone.x + p.x * zone.w, y: zone.y + p.y * zone.h })
    const box = f && { chin: whole(f.box.chin), top: whole(f.box.top), sideA: whole(f.box.sideA), sideB: whole(f.box.sideB) }
    const next = box && bodyScale(box, this.aspect)
    this.finder.saw(box && next && { x: (box.sideA.x + box.sideB.x) / 2, y: (box.chin.y + box.top.y) / 2, size: FACE / next.metres }, this.aspect)
    if (!f || !next) return
    const k = this.body ? (this.readFace ? 0.35 : 0.7) : 1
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
    const once = mine(found, aspect, this.lastHands)
    this.lastHands = once
    const sides = this.sides.label(once.map((h) => ({ x: h.image[9].x, y: h.image[9].y, right: h.right, score: h.score })), now)
    const seen = this.keep.push(once.map((h, i) => ({ h, right: sides[i] })), now, aspect)
    const faceSeen = now - this.bodyAt < HEAD && !!this.body
    const obs: Obs = { t: now / 1000, face: this.readFace && faceSeen ? this.lastFace : undefined }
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
    // Another tracker may have the video by now.
    if (this.stream && this.video.srcObject === this.stream) this.video.srcObject = null
    this.stream = undefined
  }
  stop() {
    this.stopped = true
    document.removeEventListener('visibilitychange', this.back)
    this.release()
  }
}
