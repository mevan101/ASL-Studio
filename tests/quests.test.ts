import { describe, expect, it } from 'vitest'
import { Coach } from '../src/core/grade'
import { AGES } from '../src/data/ages'
import { QUESTS, questsFor } from '../src/data/quests'
import { ASKED, FAMILIES } from '../src/data/replies'
import { rivalsOf } from '../src/data/rivals'
import { SIGNS, word } from '../src/data/signs'
import { GROUPS } from '../src/screens/Practice'
import { film } from './fake'

describe('stories you steer', () => {
  it.each(QUESTS.map((q) => [q.id, q] as const))('%s has no dead ends, and every stop can be reached', (_, q) => {
    const seen = new Set<string>()
    const visit = (id: string) => {
      if (seen.has(id)) return
      seen.add(id)
      expect(q.stops[id], id).toBeDefined()
      const picks = q.stops[id].picks
      if (picks) expect(Object.keys(picks).length, id).toBeGreaterThan(1)
      Object.values(picks ?? {}).forEach(visit)
    }
    visit('start')
    expect(Object.keys(q.stops).filter((s) => !seen.has(s))).toEqual([])
    // Wherever you are, an ending is still in reach.
    const ends = (id: string, past: string[] = []): boolean => !q.stops[id].picks || Object.values(q.stops[id].picks!).some((n) => !past.includes(n) && ends(n, [...past, id]))
    Object.keys(q.stops).forEach((s) => expect(ends(s), s).toBe(true))
    expect(Object.values(q.stops).flatMap((s) => [...s.they.signs, ...Object.keys(s.picks ?? {})]).filter((s) => !SIGNS[s])).toEqual([])
  })

  it('goes where you sign, for every age, with either hand', () => {
    const wrong: string[] = []
    for (const q of QUESTS) for (const [id, { picks }] of Object.entries(q.stops)) for (const want of Object.keys(picks ?? {})) {
      for (const age of AGES.filter((a) => q.ages.includes(a.id))) for (const leftHanded of [false, true]) {
        const coaches = Object.keys(picks!).map((s) => [s, new Coach(SIGNS[s], leftHanded, age.ease, false, rivalsOf(s))] as const)
        let got: string | undefined
        for (const o of film(SIGNS[want], { noise: 1, leftHanded })) if ((got = coaches.find(([, c]) => c.push(o).pass)?.[0])) break
        if (got !== want) wrong.push(`${q.id} ${id} ${age.id}: ${want} taken for ${got}`)
      }
    }
    expect(wrong).toEqual([])
  }, 60_000)

  it('has at least two for everybody', () => AGES.forEach((a) => expect(questsFor(a.id).length).toBeGreaterThan(1)))
})

describe('quick games', () => {
  it('asks things with three different replies', () => {
    ASKED.forEach((a) => expect(new Set([a.right, ...a.not]).size, a.they.en).toBe(3))
    expect(ASKED.flatMap((a) => a.they.signs).filter((s) => !SIGNS[s])).toEqual([])
  })
  it('never puts one sign in two families', () => {
    const all = FAMILIES.flatMap((f) => f.signs)
    expect(all.filter((s, i) => all.indexOf(s) !== i || !SIGNS[s])).toEqual([])
    expect(new Set(all.map((s) => word(SIGNS[s]))).size).toBe(all.length)
  })
  it('shows every game of every age on the practice page', () => {
    const shown = GROUPS.flatMap((g) => g.ids)
    AGES.forEach((a) => expect(a.games.filter((g) => !shown.includes(g)), a.id).toEqual([]))
  })
})
