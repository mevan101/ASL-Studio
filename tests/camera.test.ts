import { describe, expect, it } from 'vitest'
import type { HandSeen } from '../src/vision/detect'
import { Advisor, framingTip } from '../src/vision/framing'
import { Keep, mine } from '../src/vision/keep'

/** A hand of palm length 0.12 around a point. */
const hand = (x: number, y: number, right = true, score = 0.9): HandSeen => ({
  image: Array.from({ length: 21 }, (_, i) => ({ x: x + (i % 5) * 0.012, y: y - Math.floor(i / 4) * 0.05, z: 0, visibility: 1 })), world: [], right, score,
})
const body = { metres: 0.205 / 0.3, x: 0.66, y: 0.45 }

describe('framing advice', () => {
  const fine = { faceSeen: true, body, hands: [{ right: true, points: hand(0.4, 0.6).image }] }
  it('says nothing when all is well', () => expect(framingTip(fine, { all: 120, face: 110 })).toBeUndefined())
  it.each([
    [{ ...fine }, { all: 20 }, /dark/], [{ ...fine }, { all: 150, face: 30 }, /behind you/], [{ ...fine, faceSeen: false, hands: [] }, undefined, /can't see you/],
    [{ ...fine, body: { ...body, metres: 0.205 / 0.6 } }, undefined, /close/], [{ ...fine, body: { ...body, metres: 0.205 / 0.08 } }, undefined, /far/],
    [{ ...fine, body: { ...body, y: 0.85 } }, undefined, /chest/], [{ ...fine, hands: [{ right: true, points: hand(-0.01, 0.6).image }] }, undefined, /leaving/],
  ])('names the problem %#', (f, light, what) => expect(framingTip(f, light)).toMatch(what))
  it('does not nag about a face when it sees a hand', () => expect(framingTip({ ...fine, faceSeen: false }, { all: 120 })).toBeUndefined())
  it('does not flicker', () => {
    const a = new Advisor()
    expect(a.push('x', 0)).toBeUndefined()
    expect(a.push(undefined, 0.5)).toBeUndefined()
    a.push('x', 1)
    expect(a.push('x', 2.3)).toBe('x')
    expect(a.push(undefined, 2.5)).toBe('x')
    a.push(undefined, 3)
    expect(a.push(undefined, 4.4)).toBeUndefined()
  })
})

describe('two hands', () => {
  it('counts a hand found twice as one', () => {
    expect(mine([hand(0.5, 0.5, true, 0.6), hand(0.505, 0.5, false, 0.9)], 4 / 3)).toMatchObject([{ score: 0.9 }])
    expect(mine([hand(0.4, 0.5), hand(0.6, 0.5, false)], 4 / 3)).toHaveLength(2)
  })
  const pair = (x: number, y: number) => [{ h: hand(x, 0.5), right: true }, { h: hand(y, 0.5, false), right: false }]
  const seen = (k: Keep, x: number, y: number, times = 5) => Array.from({ length: times }, (_, i) => k.push(pair(x, y), i * 40, 4 / 3))
  const alone = [{ h: hand(0.41, 0.5), right: true }]
  it('keeps a hand that is covered by the other one, but not for long', () => {
    const k = new Keep()
    seen(k, 0.4, 0.55)
    expect(k.push(alone, 350, 4 / 3)).toHaveLength(2)
    expect(k.push(alone, 700, 4 / 3)).toHaveLength(1)
  })
  it.each([[0.4, 0.8, 5, 'far from the other'], [0.4, 0.42, 5, 'the same hand seen twice'], [0.4, 0.55, 1, 'only there for a moment']])('lets a hand go that was %s %s %s %s', (x, y, times) => {
    const k = new Keep()
    seen(k, x, y, times)
    expect(k.push(alone, times * 40, 4 / 3)).toHaveLength(1)
  })
})
