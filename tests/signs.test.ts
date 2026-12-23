import { describe, expect, it } from 'vitest'
import { timeline } from '../src/core/sign'
import { len, sub } from '../src/core/vec'
import { SIGN_LIST } from '../src/data/signs'

describe('vocabulary', () => {
  it('has unique ids', () => {
    expect(new Set(SIGN_LIST.map((s) => s.id)).size).toBe(SIGN_LIST.length)
  })
  it.each(SIGN_LIST.map((s) => [s.id, s] as const))('%s plays, stays in reach, and never jumps', (_, s) => {
    const tl = timeline([s])
    let last = tl.at(0).main!.wrist
    for (let t = 0; t <= tl.duration; t += 1 / 60) {
      const m = tl.at(t)
      for (const [h, side] of [[m.main, -0.158], [m.other, -0.158]] as const) {
        if (!h) continue
        expect(h.wrist.every(Number.isFinite)).toBe(true)
        expect(len(sub(h.wrist, [side, -0.012, 0]))).toBeLessThan(0.58)
      }
      expect(len(sub(m.main!.wrist, last))).toBeLessThan(0.075)
      last = m.main!.wrist
    }
  })
})
