import { expect, it } from 'vitest'
import { BrowLevel } from '../src/core/brow'

const at = (rest: number) => {
  const b = new BrowLevel()
  for (let i = 0; i < 12; i++) b.push(rest + (i === 3 ? 0.4 : 0))
  return b
}
it.each([0, 0.4, 0.85])('reads brows relative to a resting level of %s', (rest) => {
  expect(at(rest).push(rest)).toBeCloseTo(0)
  expect(at(rest).push(rest + 0.3)).toBeGreaterThan(0.4)
  expect(at(rest).push(rest - 0.3)).toBeLessThan(-0.4)
})
it('does not take held brows for the new normal', () => {
  const b = at(0.3)
  let v = 0
  for (let i = 0; i < 300; i++) v = b.push(0.65)
  expect(v).toBeGreaterThan(0.6)
})
