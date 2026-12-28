import { readFileSync } from 'node:fs'
import type { Obs } from '../../src/core/observe'
import { type HandSeen, readFace } from '../../src/vision/detect'
import { Tracker } from '../../src/vision/tracker'

type P = [number, number, number]
interface Recorded { w: number; h: number; fps?: number; fr: { h: [string, P[], P[], number?][]; f?: [Record<string, P>, Record<string, number>] | null }[] }
const point = ([x, y, z]: P) => ({ x, y, z })
let clock = 1e6
/** Stands in for performance.now(). */
export const tick = () => clock

/** Play recorded landmarks through the app's own tracker. */
export function load(path: string): Obs[] {
  const d: Recorded = JSON.parse(readFileSync(path, 'utf8'))
  const out: Obs[] = []
  const t = new Tracker({ videoWidth: d.w, videoHeight: d.h } as HTMLVideoElement, () => {}, (f) => out.push(f.obs)) as unknown as {
    sawHands(h: HandSeen[], t: number): void
    sawFace(f: ReturnType<typeof readFace>, t: number): void
  }
  clock += 5000
  for (const { h, f } of d.fr) {
    clock += 1000 / (d.fps ?? 15)
    if (f !== undefined) t.sawFace(f ? readFace(Object.fromEntries(Object.entries(f[0]).map(([k, v]) => [k, point(v)])) as never, f[1]) : undefined, clock)
    t.sawHands(h.map(([side, image, world, score]) => ({ image: image.map(point) as HandSeen['image'], world, right: side === 'Right', score: score ?? 1 })), clock)
  }
  return out
}
