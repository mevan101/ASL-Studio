import { describe, expect, it } from 'vitest'
import { CHANGES, COURSE, SENTENCES } from '../src/data/course'
import { AGES } from '../src/data/ages'
import { ALL_LESSONS as LESSONS, KIDS, lessonsFor } from '../src/data/paths'
import { buildLesson } from '../src/data/exercises'
import { SIGN_LIST, SIGNS } from '../src/data/signs'
import { dueSigns, nextMemory, streak } from '../src/state/store'

const letters = (w: string) => [...w].map((c) => `letter_${c}`)

describe('course', () => {
  it('only uses signs that exist, and has no unknown sentences', () => {
    for (const l of LESSONS) {
      const used = [...l.signs, ...(l.note?.show ?? []), ...(l.words ?? []).flatMap(letters)]
      expect(used.filter((s) => !SIGNS[s])).toEqual([])
      expect((l.sentences ?? []).filter((s) => !SENTENCES[s])).toEqual([])
    }
    expect(Object.values(SENTENCES).flatMap((s) => s.signs).filter((s) => !SIGNS[s])).toEqual([])
    expect(CHANGES.flatMap(([a, b]) => [a, b]).filter((s) => !SIGNS[s])).toEqual([])
  })
  it('teaches every sign once', () => {
    const taught = COURSE.flatMap((u) => u.lessons.flatMap((l) => l.signs))
    expect(taught.filter((s, i) => taught.indexOf(s) !== i)).toEqual([])
    expect(SIGN_LIST.map((s) => s.id).filter((s) => !taught.includes(s))).toEqual([])
  })
  it('never teaches a sign twice to children', () => {
    const taught = KIDS.flatMap((u) => u.lessons.flatMap((l) => l.signs))
    expect(taught.filter((s, i) => taught.indexOf(s) !== i)).toEqual([])
  })
  it.each(AGES.map((a) => a.id))('teaches %s signs before a sentence or word needs them', (age) => {
    const known = new Set<string>()
    const early: string[] = []
    for (const l of lessonsFor(age)) {
      l.signs.forEach((s) => known.add(s))
      const need = [...(l.sentences ?? []).flatMap((s) => SENTENCES[s].signs), ...(l.words ?? []).flatMap(letters)]
      need.filter((s) => !known.has(s)).forEach((s) => early.push(`${l.id}: ${s}`))
    }
    expect(early).toEqual([])
  })
  it('uses every sentence', () => {
    const used = new Set(LESSONS.flatMap((l) => l.sentences ?? []))
    expect(Object.keys(SENTENCES).filter((s) => !used.has(s))).toEqual([])
  })
})

describe('exercises', () => {
  it.each(LESSONS.map((l) => [l.id, l] as const))('%s is fair', (_, l) => {
    for (let seed = 1; seed < 12; seed++) {
      const list = buildLesson(l, seed)
      expect(list.length).toBeGreaterThan(2)
      for (const e of list) {
        if ('sign' in e) expect(SIGNS[e.sign]).toBeDefined()
        if (e.kind === 'meaning' || e.kind === 'pick') {
          expect(e.options).toContain(e.sign)
          expect(new Set(e.options.map((o) => SIGNS[o].en[0])).size).toBe(e.options.length)
          expect(e.options.length).toBe((e.kind === 'pick' ? 3 : 4) - (l.young ? 1 : 0))
        }
        if (e.kind === 'sentence') expect(new Set(e.options).size).toBe(3)
        if (e.kind === 'order') expect(e.tiles.slice(0, e.sentence.signs.length)).not.toEqual(e.sentence.signs)
      }
    }
  })
})

describe('memory', () => {
  const now = 1e12
  it('spaces out right answers and brings wrong ones back', () => {
    let m = nextMemory(undefined, true, now)
    expect(m.gap).toBe(1)
    expect(nextMemory(m, true, now + 1000).due).toBe(m.due)
    m = nextMemory(m, true, m.due)
    expect(m.gap).toBeCloseTo(2.3)
    m = nextMemory(m, false, m.due)
    expect(m).toMatchObject({ gap: 0, missed: 1 })
    expect(dueSigns({ memory: { a: m } } as never, m.due)).toEqual(['a'])
  })
  it('counts days in a row without breaking before today is over', () => {
    const d = new Date(2026, 0, 10)
    expect(streak({ '2026-01-08': 5, '2026-01-09': 5 }, d)).toBe(2)
    expect(streak({ '2026-01-08': 5, '2026-01-09': 5, '2026-01-10': 5 }, d)).toBe(3)
    expect(streak({ '2026-01-07': 5 }, d)).toBe(0)
  })
})
