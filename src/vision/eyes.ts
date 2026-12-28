import { type Kind, load, type Seen } from './detect'
import type { Answer, Ask } from './worker'
import { WHOLE, type Zone } from './zone'

/** Looks at the camera without making the page wait. One picture at a time. */
export interface Eye<K extends Kind> {
  /** What it sees is given in 0..1 of the zone. */
  see(v: HTMLVideoElement, t: number, zone?: Zone): Promise<Seen[K]>
}
export interface Eyes {
  hands: Eye<'hands'>
  /** Comes a little later, so that the hands need not wait for it. */
  face: Promise<Eye<'face'>>
}

const base = new URL(import.meta.env.BASE_URL, globalThis.document?.baseURI ?? 'http://localhost').href

/** The models look at 192 to 256 pixel crops, so a smaller copy is as good and quicker to send. */
const LOOK_WIDTH = 640
/** No answer for this long, in milliseconds, means the thread has died. */
const DEAD = 12_000

const cut = (v: HTMLVideoElement, z: Zone) => {
  const [w, h] = [v.videoWidth, v.videoHeight]
  const [cw, ch] = [Math.round(z.w * w), Math.round(z.h * h)]
  const k = Math.min(1, LOOK_WIDTH / cw)
  return { x: Math.round(z.x * w), y: Math.round(z.y * h), cw, ch, w: Math.round(cw * k), h: Math.round(ch * k) }
}
function draw(c: HTMLCanvasElement | OffscreenCanvas, v: HTMLVideoElement, z: Zone) {
  const s = cut(v, z)
  if (c.width !== s.w || c.height !== s.h) Object.assign(c, { width: s.w, height: s.h })
  const x = c.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
  x.drawImage(v, s.x, s.y, s.cw, s.ch, 0, 0, s.w, s.h)
}
let shy = false
async function shot(v: HTMLVideoElement, z: Zone): Promise<ImageBitmap> {
  if (!shy) {
    const s = cut(v, z)
    try {
      return await createImageBitmap(v, s.x, s.y, s.cw, s.ch, { resizeWidth: s.w, resizeHeight: s.h, resizeQuality: 'low' })
    } catch {
      shy = true // Some browsers cannot cut and shrink a video in one go.
    }
  }
  const c = new OffscreenCanvas(1, 1)
  draw(c, v, z)
  return c.transferToImageBitmap()
}

function onThread<K extends Kind>(kind: K, cpu: boolean): Promise<Eye<K>> & { end: () => void } {
  const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  let done: ((a: Answer) => void) | undefined
  const answer = (a: Answer) => {
    done?.(a)
    done = undefined
  }
  w.onmessage = (e: MessageEvent<Answer>) => answer(e.data)
  w.onerror = (e) => answer({ failed: e.message || 'worker failed' })
  const ask = (q: Ask, give: Transferable[] = [], wait?: number) => new Promise<Answer>((ok, no) => {
    const late = wait && setTimeout(() => answer({ failed: 'no answer' }), wait)
    done = (a) => {
      if (late) clearTimeout(late)
      if ('failed' in a) no(new Error(a.failed))
      else ok(a)
    }
    w.postMessage(q, give)
  })
  const eye: Eye<K> = {
    async see(v, t, zone = WHOLE) {
      const picture = await shot(v, zone)
      const a = await ask({ picture, t }, [picture], DEAD)
      return (a as { seen: Seen[K] }).seen
    },
  }
  return Object.assign(ask({ kind, base, cpu }).then(() => eye), { end: () => w.terminate() })
}

/** For browsers that cannot track on another thread. */
async function onPage<K extends Kind>(kind: K, cpu: boolean): Promise<Eye<K>> {
  const look = await load(kind, base, false, cpu)
  const part = document.createElement('canvas')
  return {
    async see(v, t, zone = WHOLE) {
      if (zone === WHOLE) return look(v, t)
      draw(part, v, zone)
      return look(part, t)
    },
  }
}

async function open(cpu: boolean): Promise<Eyes> {
  if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap !== 'undefined') {
    const hands = onThread('hands', cpu)
    try {
      const eye = await hands
      const face = onThread('face', cpu)
      ends = [hands.end, face.end]
      return { hands: eye, face }
    } catch (e) {
      console.warn('Tracking on the page instead of in the background.', e)
      hands.end()
    }
  }
  // One after the other: both runtimes start through the same global.
  const hands = await onPage('hands', cpu)
  return { hands, face: onPage('face', cpu) }
}

let eyes: Promise<Eyes> | undefined
/** Once the graphics chip has let us down, it stays out of it until the page is loaded again. */
let sure = false
/** Stops the background threads of the models in use. */
let ends: (() => void)[] = []
/** Load the models, once. Call it early and the camera starts sooner. */
export const warmUp = () => (eyes ??= open(sure).catch((e) => {
  eyes = undefined
  throw e
}))
/**
 * Forget models that stopped working, so that trying again starts clean and they stop taking memory.
 * @param cpu next time, do not use the graphics chip
 */
export function forget(cpu = false) {
  sure ||= cpu
  eyes = undefined
  ends.forEach((end) => end())
  ends = []
}

/**
 * Fetch the tracker's files ahead of time, about 15 MB, so that the camera starts at once. Only for
 * learners who use the camera, and not when they are saving data.
 */
export async function fetchAhead() {
  const { connection } = navigator as { connection?: { saveData?: boolean; effectiveType?: string } }
  if (eyes || connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? '')) return
  const inWorker = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined'
  for (const f of ['models/hand_landmarker.task', 'models/face_landmarker.task', `mediapipe/vision_wasm_${inWorker ? 'module_' : ''}internal.wasm`]) {
    if (eyes) return
    await fetch(base + f, { priority: 'low' }).then((r) => r.arrayBuffer()).catch(() => {})
  }
}
