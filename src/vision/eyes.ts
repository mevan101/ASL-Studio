import { type Kind, load, type Seen } from './detect'
import type { Answer, Ask } from './worker'

/** Looks at the camera without making the page wait. One picture at a time. */
export interface Eye<K extends Kind> {
  see(v: HTMLVideoElement, t: number): Promise<Seen[K]>
}
export interface Eyes {
  hands: Eye<'hands'>
  face: Eye<'face'>
}

const base = new URL(import.meta.env.BASE_URL, globalThis.document?.baseURI ?? 'http://localhost').href

/** The models look at 192 to 256 pixel crops, so a smaller copy is as good and much quicker to make and send. */
const LOOK_WIDTH = 640
const shrink = (v: HTMLVideoElement): ImageBitmapOptions =>
  v.videoWidth > LOOK_WIDTH ? { resizeWidth: LOOK_WIDTH, resizeHeight: Math.round((v.videoHeight * LOOK_WIDTH) / v.videoWidth), resizeQuality: 'low' } : {}

function onThread<K extends Kind>(kind: K): Promise<Eye<K>> & { end: () => void } {
  const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  let done: ((a: Answer) => void) | undefined
  const answer = (a: Answer) => {
    done?.(a)
    done = undefined
  }
  w.onmessage = (e: MessageEvent<Answer>) => answer(e.data)
  w.onerror = (e) => answer({ failed: e.message || 'worker failed' })
  const ask = (q: Ask, give: Transferable[] = []) => new Promise<Answer>((ok, no) => {
    done = (a) => ('failed' in a ? no(new Error(a.failed)) : ok(a))
    w.postMessage(q, give)
  })
  const eye: Eye<K> = {
    async see(v, t) {
      const picture = await createImageBitmap(v, shrink(v))
      const a = await ask({ picture, t }, [picture])
      return (a as { seen: Seen[K] }).seen
    },
  }
  return Object.assign(ask({ kind, base }).then(() => eye), { end: () => w.terminate() })
}

/** For browsers that cannot track on another thread. */
async function onPage<K extends Kind>(kind: K): Promise<Eye<K>> {
  const look = await load(kind, base, false)
  return { see: async (v, t) => look(v, t) }
}

async function open(): Promise<Eyes> {
  if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap !== 'undefined') {
    const threads = [onThread('hands'), onThread('face')] as const
    try {
      const [hands, face] = await Promise.all(threads)
      ends = threads.map((t) => t.end)
      return { hands, face }
    } catch (e) {
      console.warn('Tracking on the page instead of in the background.', e)
      threads.forEach((t) => t.end())
    }
  }
  // One after the other: both runtimes start through the same global.
  return { hands: await onPage('hands'), face: await onPage('face') }
}

let eyes: Promise<Eyes> | undefined
/** Stops the background threads of the models in use. */
let ends: (() => void)[] = []
/** Load the models, once. Call it early and the camera starts sooner. */
export const warmUp = () => (eyes ??= open().catch((e) => {
  eyes = undefined
  throw e
}))
/** Forget models that stopped working, so that trying again starts clean and they stop taking memory. */
export function forget() {
  eyes = undefined
  ends.forEach((end) => end())
  ends = []
}
