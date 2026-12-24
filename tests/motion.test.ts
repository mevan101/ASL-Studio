import { describe, expect, it } from 'vitest'
import { solveArm, wristBend } from '../src/core/arm'
import { depth, turned } from '../src/core/path'
import { type Placed, type Timeline, timeline } from '../src/core/sign'
import { dist } from '../src/core/vec'
import { SENTENCES } from '../src/data/course'
import { SIGN_LIST, SIGNS } from '../src/data/signs'

/** The worst things that happen while a timeline plays, at 40 pictures a second. */
function worst(tl: Timeline) {
  const w = { inside: 0, bend: 0, elbow: 0, turn: 0, brow: 0 }
  const step = 1 / 40
  for (const hand of ['main', 'other'] as const) {
    let last: { h: Placed; elbow: ReturnType<typeof solveArm>['elbow'] } | undefined
    for (let t = 0; t <= tl.duration; t += step) {
      const h = tl.at(t)[hand]
      if (!h) continue
      const { elbow } = solveArm(h.wrist, h.frame)
      w.inside = Math.max(w.inside, depth(h))
      w.bend = Math.max(w.bend, wristBend(h.wrist, h.frame))
      if (last) {
        w.elbow = Math.max(w.elbow, dist(elbow, last.elbow) / step)
        w.turn = Math.max(w.turn, turned(h.frame, last.h.frame) / step)
      }
      last = { h, elbow }
    }
  }
  for (let t = step; t <= tl.duration; t += step) w.brow = Math.max(w.brow, Math.abs((tl.at(t).face.brow ?? 0) - (tl.at(t - step).face.brow ?? 0)) / step)
  return w
}

describe('the signer moves like a person', () => {
  it.each([
    ...SIGN_LIST.map((s) => [s.id, [s.id], undefined] as const),
    ...Object.values(SENTENCES).map((s) => [s.id, s.signs, s.faces] as const),
  ])('%s', (_, signs, faces) => {
    const w = worst(timeline(signs.map((s) => SIGNS[s]), { faces }))
    // No hand through the head or the chest. Fingertips may press a little.
    expect(w.inside).toBeLessThan(0.04)
    expect(w.bend).toBeLessThan(130)
    // Nothing jumps from one picture to the next.
    expect(w.elbow).toBeLessThan(12)
    expect(w.turn).toBeLessThan(2600)
    expect(w.brow).toBeLessThan(16)
  })
})
