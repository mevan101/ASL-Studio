import { describe, expect, it } from 'vitest'
import { AGES } from '../src/data/ages'
import { SIGNS } from '../src/data/signs'
import { PHRASES, SCENES, scenesFor, withName } from '../src/data/talk'
import { hasPicture } from '../src/ui/Picture'

describe('conversations', () => {
  it('only use signs we have', () => {
    const lines = [...SCENES.flatMap((s) => [s.end, ...s.turns.flatMap((t) => [t.they, ...t.you])]), ...PHRASES.flatMap((p) => p.list)]
    for (const l of lines) for (const s of l.signs) expect(SIGNS[s], `${s} in "${l.en}"`).toBeDefined()
  })
  it('always leave a way forward', () => {
    for (const s of SCENES) for (const t of s.turns) expect(t.you.some((r) => !r.off), s.title).toBe(true)
  })
  it('exist for every age', () => {
    for (const a of AGES) expect(scenesFor(a.id).length).toBeGreaterThanOrEqual(3)
  })
  it("sign the learner's own name", () => {
    const r = SCENES.find((s) => s.id === 'meet')!.turns[0].you[0]
    const mine = withName(r, ['letter_r', 'letter_o'], 'Ro')
    expect(mine.signs.slice(-2)).toEqual(['letter_r', 'letter_o'])
    expect(mine.en).toContain('Ro')
    expect(withName(r, [], '')).toBe(r)
  })
  it('has unique phrase ids', () => {
    const ids = PHRASES.flatMap((p) => p.list.map((x) => x.id))
    expect(new Set(ids).size).toBe(ids.length)
  })
})
describe('pictures', () => {
  it('cover every animal in the parade', () => {
    for (const a of ['cat', 'dog', 'fish', 'cow', 'horse', 'duck', 'elephant', 'bear', 'monkey', 'mouse', 'rabbit', 'turtle', 'bird', 'butterfly', 'pig']) {
      expect(SIGNS[a], a).toBeDefined()
      expect(hasPicture(a), a).toBe(true)
    }
  })
})
