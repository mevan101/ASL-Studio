import { describe, expect, it } from 'vitest'
import { merge, packed } from '../src/state/merge'
import { fresh, get, importProfile, mend, type Profile, resetProfile, set } from '../src/state/store'
import { decode } from '../src/ui/route'

const p = (c: Partial<Profile>): Profile => ({ ...fresh(), ...c })
const phone = p({
  xp: 50, days: { '2026-01-01': 30, '2026-01-02': 20 }, lessons: { a: { stars: 1, at: 5 }, b: { stars: 3, at: 6 } }, best: { rush: 4 },
  memory: { hello: { gap: 1, due: 10, seen: 2, missed: 0 } }, age: 'teens', settled: 10, name: 'Sam', camera: 'on', sound: 'all',
})
const laptop = p({
  xp: 45, days: { '2026-01-02': 25, '2026-01-03': 20 }, lessons: { a: { stars: 3, at: 2 }, c: { stars: 2, at: 9 } }, best: { rush: 2, match: 7 },
  memory: { hello: { gap: 3, due: 99, seen: 5, missed: 1 }, cat: { gap: 1, due: 3, seen: 1, missed: 0 } }, age: 'seniors', settled: 20,
})

describe('one person, two devices', () => {
  const all = merge(phone, laptop)
  it('keeps the best of both', () => {
    expect(all.lessons).toEqual({ a: { stars: 3, at: 5 }, b: { stars: 3, at: 6 }, c: { stars: 2, at: 9 } })
    expect(all.days).toEqual({ '2026-01-01': 30, '2026-01-02': 25, '2026-01-03': 20 })
    expect(all.xp).toBe(75)
    expect(all.best).toEqual({ rush: 4, match: 7 })
    expect(all.memory.hello.seen).toBe(5)
    expect(all.memory.cat).toBeDefined()
  })
  it('takes the settings that changed last, but leaves camera, sound and name alone', () => {
    expect(all.age).toBe('seniors')
    expect([all.camera, all.sound, all.name]).toEqual(['on', 'all', 'Sam'])
    expect(merge(laptop, phone).age).toBe('seniors')
  })
  it('gives the same account whichever device comes first, and however often', () => {
    expect(packed(merge(laptop, phone))).toBe(packed(all))
    expect(packed(merge(all, laptop))).toBe(packed(all))
    expect(packed(merge(all, all))).toBe(packed(all))
  })
  it('does not bring back what was erased', () => {
    const erased = p({ wiped: 1000 })
    expect(merge(phone, erased).lessons).toEqual({})
    expect(merge(phone, erased).name).toBe('Sam')
    expect(merge(erased, phone).lessons).toEqual({})
  })
  it('never sends the name', () => expect(packed(phone)).not.toContain('Sam'))
})

describe('saved progress that got damaged', () => {
  it('always gives a profile the pages can use, and keeps the healthy parts', () => {
    const m = mend({ v: 1, age: '__proto__', signer: 99, goal: 0, speed: 'fast', xp: 12, days: null, lessons: { a: null, b: { stars: 2, at: 1 }, c: { stars: 9, at: 1 } }, memory: { hello: { gap: 1 } }, parts: [], best: { rush: 'x', match: 3 } })
    expect(m).toEqual({ ...fresh(), xp: 12, lessons: { b: { stars: 2, at: 1 } }, best: { match: 3 } })
    for (const bad of [null, 3, 'x', [], undefined]) expect(mend(bad)).toEqual(fresh())
  })
  it('keeps a healthy one as it is', () => expect(mend(JSON.parse(JSON.stringify(phone)))).toEqual(phone))
  it('refuses a file that is not a copy', () => {
    expect(importProfile('{"v":1,"xp":1,"lessons":null}')).toBe(false)
    expect(importProfile('hello')).toBe(false)
  })
})

it('notes when a setting changes, and when all is erased', () => {
  set({ xp: 5 })
  expect(get().settled).toBe(0)
  set({ leftHanded: true })
  expect(get().settled).toBeGreaterThan(0)
  resetProfile()
  expect(get()).toEqual({ ...fresh(), wiped: get().wiped })
  expect(get().wiped).toBeGreaterThan(0)
})

it('survives a link that was cut off', () => expect([decode('%'), decode('%E0'), decode('a%20b')]).toEqual(['%', '%E0', 'a b']))
