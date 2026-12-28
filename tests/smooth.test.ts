import { expect, it } from 'vitest'
import { Pace } from '../src/signer/pace'
import { Steady } from '../src/vision/smooth'

/** A hand that moves along `where`, filmed 30 times a second, tracked with noise and some delay. */
function follow(where: (t: number) => number, noise: number) {
  const s = new Steady()
  const LATE = 0.04
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2
  const raw: number[] = []
  const drawn: number[] = []
  for (let i = 0; i < 90; i++) {
    const t = 1 + i / 30
    const x = where(t) + rnd() * noise
    s.push(Array.from({ length: 21 }, () => ({ x, y: 0.5 })), t)
    if (i < 15) continue
    raw.push(x - where(t + LATE))
    drawn.push(s.at(t + LATE)[0].x - where(t + LATE))
  }
  const rms = (a: number[]) => Math.sqrt(a.reduce((q, v) => q + v * v, 0) / a.length)
  return { raw: rms(raw), drawn: rms(drawn) }
}

it('holds a still hand steadier than the tracker does', () => {
  const r = follow(() => 0.5, 0.004)
  expect(r.drawn).toBeLessThan(r.raw * 0.75)
})
it('keeps up with a waving hand at least as well as the raw points', () => {
  const r = follow((t) => 0.5 + 0.12 * Math.sin(t * 2 * Math.PI * 1.2), 0.002)
  expect(r.drawn).toBeLessThan(r.raw)
})
it('jumps with a hand that comes back somewhere else', () => {
  const s = new Steady()
  const at = (x: number) => Array.from({ length: 21 }, () => ({ x, y: 0.5 }))
  s.push(at(0.2), 1)
  s.push(at(0.8), 1.03)
  expect(s.at(1.03)[0].x).toBeCloseTo(0.8)
})

const run = (p: Pace, gap: () => number, seconds: number) => {
  for (let t = 1; t < seconds * 1000; ) {
    const g = gap()
    t += g
    p.push(g, t)
  }
  return p.sharp
}
it('stays sharp on a device that keeps up', () => expect(run(new Pace(2), () => 16.7, 20)).toBe(2))
it('gets softer when that makes it smoother', () => {
  const p = new Pace(2)
  expect(run(p, () => 12 + 14 * p.sharp, 30)).toBeLessThan(1.6)
})
it('stays sharp when the screen itself is slow, like a phone saving power', () => expect(run(new Pace(3), () => 33.3, 30)).toBe(2))

it('does not draw a hand that has moved on', () => {
  const at = (speed: number, every = 0.2) => {
    const s = new Steady()
    for (let i = 0; i < 4; i++) s.push(Array.from({ length: 21 }, () => ({ x: 0.1 + speed * i * every, y: 0.5 })), 1 + i * every)
    return s
  }
  const last = 1 + 3 * 0.2
  expect(at(0).trust(last + 0.3)).toBe(1)
  expect(at(0.4).trust(last + 0.05)).toBe(1)
  expect(at(0.8).trust(last + 0.25)).toBe(0)
  // Two pictures a second: too slow to follow, but still fast enough to know that it moved.
  expect(at(0.5, 0.5).trust(2.5 + 0.3)).toBe(0)
})
