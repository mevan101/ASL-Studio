import { describe, expect, it } from 'vitest'
import type { HandSeen } from '../src/vision/detect'
import { mine } from '../src/vision/keep'
import { FaceFinder, type Spot, WHOLE, type Zone } from '../src/vision/zone'

/** Like the real model: finds a face that fills at least a fifth of what it is shown. */
const model = (z: Zone, f: Spot, aspect: number) =>
  f.size / Math.max(z.h, z.w * aspect) >= 0.2 && f.x > z.x && f.x < z.x + z.w && f.y - f.size / 2 > z.y && f.y + f.size / 2 < z.y + z.h ? f : undefined

describe('finding the face', () => {
  it.each([
    ['near', { x: 0.5, y: 0.4, size: 0.45 }, 4 / 3], ['a metre away', { x: 0.5, y: 0.35, size: 0.17 }, 16 / 9], ['far', { x: 0.52, y: 0.35, size: 0.11 }, 4 / 3],
    ['off to one side', { x: 0.24, y: 0.4, size: 0.15 }, 16 / 9], ['on a phone', { x: 0.5, y: 0.3, size: 0.16 }, 3 / 4],
  ] as [string, Spot, number][])('finds one %s within half a second, then stays on it', (_, face, aspect) => {
    const f = new FaceFinder()
    const seen = Array.from({ length: 30 }, () => {
      const spot = model(f.next, face, aspect)
      f.saw(spot, aspect)
      return !!spot
    })
    expect(seen.indexOf(true)).toBeLessThan(7)
    expect(seen.slice(10).every(Boolean)).toBe(true)
  })
  it('waits for a face behind a hand, then looks at the whole picture again', () => {
    const f = new FaceFinder()
    const face = { x: 0.5, y: 0.35, size: 0.12 }
    for (let i = 0; i < 12; i++) f.saw(model(f.next, face, 4 / 3), 4 / 3)
    const zone = f.next
    expect(zone).not.toEqual(WHOLE)
    f.saw(undefined, 4 / 3)
    f.saw(undefined, 4 / 3)
    expect(f.next).toEqual(zone)
    const later = Array.from({ length: 12 }, () => (f.saw(undefined, 4 / 3), f.next))
    expect(later).toContainEqual(WHOLE)
  })
  it('follows a face that moves', () => {
    const f = new FaceFinder()
    let missed = 0
    for (let i = 0; i < 60; i++) {
      const spot = model(f.next, { x: 0.3 + i * 0.006, y: 0.4, size: 0.14 }, 16 / 9)
      if (i > 10 && !spot) missed++
      f.saw(spot, 16 / 9)
    }
    expect(missed).toBe(0)
  })
  it('keeps every zone inside the picture', () => {
    const f = new FaceFinder()
    for (let i = 0; i < 20; i++) {
      f.saw(i % 7 === 3 ? { x: 0.95, y: 0.05, size: 0.1 } : undefined, 16 / 9)
      const { x, y, w, h } = f.next
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0)
      expect(Math.max(x + w, y + h)).toBeLessThanOrEqual(1.0001)
    }
  })
})

describe('whose hands', () => {
  const hand = (x: number, size = 0.12, score = 0.9): HandSeen => ({
    image: Array.from({ length: 21 }, (_, i) => ({ x: x + (i % 5) * size * 0.1, y: 0.6 - Math.floor(i / 4) * size * 0.4, z: 0, visibility: 1 })), world: [], right: true, score,
  })
  it('leaves out a hand found twice and people in the background', () => {
    const [a, b, again, friend] = [hand(0.3), hand(0.6), hand(0.302, 0.12, 0.6), hand(0.9, 0.04)]
    expect(mine([again, friend, a, b], 4 / 3)).toEqual([a, b])
  })
  it('stays with the hands it was watching', () => {
    const [a, b, new_] = [hand(0.3), hand(0.6), hand(0.85, 0.13)]
    expect(mine([new_, a, b], 4 / 3, [hand(0.31), hand(0.59)])).toEqual([a, b])
  })
})
