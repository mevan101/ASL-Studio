import { describe, expect, it } from 'vitest'
import { Coach } from '../src/core/grade'
import { observeHand, toImage } from '../src/core/observe'
import { landmarks, placeKeys } from '../src/core/sign'
import type { V3 } from '../src/core/vec'
import { SIGNS } from '../src/data/signs'
import { cameraWish, Sides } from '../src/vision/tracker'
import { film } from './fake'

it('keeps calling a hand by the same side when the model wavers', () => {
  const s = new Sides()
  const see = (right: boolean, t: number) => s.label([{ x: 0.4 + t / 5000, y: 0.5, right, score: 0.9 }], t)[0]
  expect([true, true, true, false, true, false, true].map((r, i) => see(r, i * 40))).toEqual(Array(7).fill(true))
})
it('never sees two right hands', () => {
  const two = new Sides().label([{ x: 0.3, y: 0.5, right: true, score: 0.95 }, { x: 0.7, y: 0.5, right: true, score: 0.6 }], 0)
  expect(two).toEqual([true, false])
})

it('accepts a two-handed sign from one hand only when asked to', () => {
  const alone = film(SIGNS.book).map(({ left: _, ...o }) => o)
  const passes = (oneHand: boolean) => {
    const c = new Coach(SIGNS.book, false, 1, oneHand)
    return alone.some((o) => c.push(o).pass)
  }
  expect(passes(true)).toBe(true)
  expect(passes(false)).toBe(false)
})

it('finds a hand held towards the camera where it really is', () => {
  const body = { metres: 0.6, x: 0.66, y: 0.5 }
  const hand = landmarks(placeKeys(SIGNS.letter_b)[0].main)
  const mid = hand.reduce((a, p): V3 => [a[0] + p[0] / 21, a[1] + p[1] / 21, a[2] + p[2] / 21], [0, 0, 0] as V3)
  const image = hand.map((p): V3 => {
    const q = toImage(p, true, 4 / 3, body)
    return [q.x, q.y, 0]
  })
  const world = hand.map((p): V3 => [p[0] - mid[0], mid[1] - p[1], mid[2] - p[2]])
  const seen = observeHand(image, world, true, 4 / 3, body).points[9]
  expect(Math.hypot(seen[0] - hand[9][0], seen[1] - hand[9][1])).toBeLessThan(0.04)
})

describe('what we ask of the camera', () => {
  const pc = { deviceMemory: 8, hardwareConcurrency: 8 }
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'
  it.each([
    ['a computer', { ...pc, userAgent: mac, maxTouchPoints: 0 }, 960],
    ['an iPad, which says it is a Mac', { ...pc, userAgent: mac, maxTouchPoints: 5 }, 640],
    ['a phone', { ...pc, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', maxTouchPoints: 5 }, 640],
    ['a small laptop', { ...pc, hardwareConcurrency: 4 }, 640],
  ])('%s', (_, n, width) => expect(cameraWish(n).width).toEqual({ ideal: width }))
})
