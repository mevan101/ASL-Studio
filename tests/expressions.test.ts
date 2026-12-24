import { describe, expect, it } from 'vitest'
import { AGES } from '../src/data/ages'
import { COURSE } from '../src/data/course'
import { buildLesson, glossOf } from '../src/data/exercises'
import { ENGLISH, ENGLISH_IDIOM, IDIOM, IDIOMS } from '../src/data/idioms'
import { ALL_LESSONS } from '../src/data/paths'
import { SIGNS } from '../src/data/signs'
import { STORIES, storiesFor } from '../src/data/stories'
import { timeline } from '../src/core/sign'
import { GAMES } from '../src/screens/Practice'

describe('idioms and stories', () => {
  it('only uses signs that exist', () => {
    const all = [...IDIOMS, ...ENGLISH, ...STORIES.flatMap((s) => s.lines)].flatMap((x) => x.signs)
    expect(all.filter((s) => !SIGNS[s])).toEqual([])
  })
  it('teaches every idiom somewhere', () => {
    const lessons = COURSE.flatMap((u) => u.lessons)
    expect(new Set(lessons.flatMap((l) => l.idioms ?? []))).toEqual(new Set(Object.keys(IDIOM)))
    expect(new Set(lessons.flatMap((l) => l.english ?? []))).toEqual(new Set(Object.keys(ENGLISH_IDIOM)))
    expect(Object.keys(IDIOM).filter((id) => ENGLISH_IDIOM[id])).toEqual([])
  })
  it('offers three different answers, one of them right', () => {
    ALL_LESSONS.flatMap((l) => buildLesson(l, 5)).forEach((e) => {
      if (e.kind !== 'idiom' && e.kind !== 'english') return
      expect(new Set(e.options).size).toBe(3)
      expect(e.options).toContain(e.kind === 'idiom' ? IDIOM[e.id].en : glossOf(ENGLISH_IDIOM[e.id].signs))
    })
  })
  it('has stories for everyone, with a line to sign yourself', () => {
    AGES.forEach((a) => expect(storiesFor(a.id).length).toBeGreaterThan(1))
    STORIES.forEach((s) => {
      expect(s.lines[s.yours]).toBeDefined()
      s.asks.forEach((q) => expect(new Set([q.right, ...q.not]).size).toBe(3))
    })
  })
  it('lists only games that exist', () => {
    AGES.forEach((a) => a.games.forEach((g) => expect(GAMES.some((x) => x.id === g), g).toBe(true)))
  })
  it('slides a double letter outward', () => {
    const l = SIGNS.letter_l
    const tl = timeline([l, l], { bare: true })
    const at = (i: number) => tl.at(tl.marks[i].to - 0.05).main!.wrist[0]
    expect(Math.abs(at(1) - at(0))).toBeGreaterThan(0.03)
  })
})
