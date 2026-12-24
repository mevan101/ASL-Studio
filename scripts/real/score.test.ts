/**
 * How often does the coach accept real signers? After fetch.py and track.py:
 *   LANDMARKS=dir npx vitest run --config scripts/real/vitest.config.ts
 * Tune on the "tuning" rows only. The "held back" signers are there to keep us honest.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { it, vi } from 'vitest'
import { Coach } from '../../src/core/grade'
import type { Obs } from '../../src/core/observe'
import { rivalsOf } from '../../src/data/rivals'
import { SIGN_LIST, SIGNS } from '../../src/data/signs'
import { type FaceSeen, type HandSeen, readFace } from '../../src/vision/detect'
import { Tracker } from '../../src/vision/tracker'

type P = [number, number, number]
interface Recorded { w: number; h: number; fr: { h: [string, P[], P[], number?][]; f?: [Record<string, P>, Record<string, number>] | null }[] }
const dir = process.env.LANDMARKS!
const point = ([x, y, z]: P) => ({ x, y, z })

/** Play recorded landmarks through the app's own tracker. */
let clock = 1e6
function load(file: string): Obs[] {
  const d: Recorded = JSON.parse(readFileSync(`${dir}/${file}`, 'utf8'))
  const out: Obs[] = []
  const t = new Tracker({ videoWidth: d.w, videoHeight: d.h } as HTMLVideoElement, () => {}, (f) => out.push(f.obs)) as unknown as {
    sawHands(h: HandSeen[], t: number): void
    sawFace(f: FaceSeen | undefined, t: number): void
  }
  clock += 5000
  for (const { h, f } of d.fr) {
    clock += 1000 / 15
    t.sawFace(f ? readFace(Object.fromEntries(Object.entries(f[0]).map(([k, v]) => [k, point(v)])) as never, f[1]) : undefined, clock)
    t.sawHands(h.map(([side, image, world, score]) => ({ image: image.map(point) as HandSeen['image'], world, right: side === 'Right', score: score ?? 1 })), clock)
  }
  return out
}
function leftHanded(o: Obs[]) {
  const seen = (s: 'left' | 'right') => o.map((x) => x[s]).filter((h) => !!h)
  const travel = (h: ReturnType<typeof seen>) => h.slice(1).reduce((d, x, i) => d + Math.hypot(x.palm[0] - h[i].palm[0], x.palm[1] - h[i].palm[1]), 0)
  const [l, r] = [seen('left'), seen('right')]
  return r.length < 3 || (l.length >= r.length * 0.7 && travel(l) > travel(r) * 1.3)
}

it('scores the coach on real signers', { timeout: 600_000 }, () => {
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  const words = SIGN_LIST.filter((s) => !['letters', 'numbers'].includes(s.topic) && !s.id.startsWith('cl_'))
  // SHARD=1/4 to 4/4 scores a quarter each, so that four can run at once.
  const [part, of] = (process.env.SHARD ?? '1/1').split('/').map(Number)
  const files = readdirSync(dir).filter((f, i) => f.endsWith('.json') && i % of === part - 1)
  for (const [group, held] of [['tuning', false], ['held back', true]] as const) {
    // The signers hold the phone, so they make two-handed signs with one hand.
    for (const two of [false, true]) {
      for (const ease of [1, 1.1]) {
        let [n, ok, m, wrong] = [0, 0, 0, 0]
        for (const f of files) {
          const id = f.split('__')[0]
          if (!SIGNS[id] || f.includes('__test__') !== held || !!SIGNS[id].other !== two) continue
          const o = load(f)
          if (o.filter((x) => x.left || x.right).length < 4) continue
          const left = leftHanded(o)
          const passes = (q: string) => {
            const c = new Coach(SIGNS[q], left, ease, two && !!SIGNS[q].other, rivalsOf(q))
            return o.some((x) => c.push(x).pass)
          }
          n++
          if (passes(id)) ok++
          for (const q of words.filter((_, i) => i % 4 === 0)) {
            if (q.id === id) continue
            m++
            if (passes(q.id)) wrong++
          }
        }
        console.log(`${group}, ${two ? 'two-handed signs made with one' : 'one-handed signs'}, ease ${ease}: accepted ${ok} of ${n} (${((100 * ok) / n).toFixed(1)}%), other signs wrongly accepted ${wrong} of ${m} (${((100 * wrong) / m).toFixed(1)}%)`)
      }
    }
  }
})
