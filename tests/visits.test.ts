import { afterEach, expect, it, vi } from 'vitest'
import { arrive, ask, tell } from '../src/state/visits'

afterEach(() => vi.unstubAllGlobals())

it('knows a new person from somebody who comes back', () => {
  const now = 1e12
  expect(arrive(undefined, now)).toEqual({ person: true, visit: true })
  expect(arrive(now - 5 * 60_000, now)).toEqual({ person: false, visit: false })
  expect(arrive(now - 31 * 60_000, now)).toEqual({ person: false, visit: true })
})
it('tells people and average time, and never invents a number', () => {
  expect(tell({ people: 0, visits: 0, halves: 0 })).toBe('')
  expect(tell({ people: 1, visits: 1, halves: 0 })).toBe('1 person has visited')
  expect(tell({ people: 1204, visits: 2000, halves: 18000 })).toBe('1,204 people have visited · 4 min 30 s average visit')
  expect(tell({ people: 4, visits: 4, halves: 4 })).toBe('4 people have visited · 30 s average visit')
  expect(tell({ people: 4, visits: 2, halves: 8 })).toBe('4 people have visited · 2 min average visit')
})
it('sends nothing but "one more", and reads a missing counter as zero', async () => {
  const fetch = vi.fn(async () => ({ ok: false, status: 404 }))
  vi.stubGlobal('fetch', fetch)
  expect(await ask('hit', 'visits')).toBe(0)
  expect(fetch).toHaveBeenCalledWith('https://abacus.jasoncameron.dev/hit/mevan101-asl-studio/visits', expect.objectContaining({ referrerPolicy: 'no-referrer', credentials: 'omit' }))
  vi.stubGlobal('fetch', async () => ({ ok: false, status: 500 }))
  await expect(ask('get', 'visits')).rejects.toThrow()
})
