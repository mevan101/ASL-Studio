import { describe, expect, it } from 'vitest'
import { Coach } from '../src/core/grade'
import { LETTERS, readLetter } from '../src/core/letters'
import { landmarks, placeKeys } from '../src/core/sign'
import { Speller } from '../src/core/speller'
import type { V3 } from '../src/core/vec'
import { SIGNS } from '../src/data/signs'
import { film } from './fake'

const hand = (l: string) => landmarks(placeKeys(SIGNS[`letter_${l.toLowerCase()}`])[0].main)
const top = (h: V3[]) => {
  const p = readLetter(h as never)
  return LETTERS[p.indexOf(Math.max(...p))]
}

describe('reading letters', () => {
  it.each([...LETTERS])('reads our own signer: %s', (l) => expect(top(hand(l))).toBe(l))
  it('gives odds that add up to one', () => expect(readLetter(hand('A') as never).reduce((a, b) => a + b)).toBeCloseTo(1))
  // These point sideways or down. Learners could not get G accepted at all.
  it.each(['g', 'h', 'p', 'q'])('accepts %s and nothing else', (l) => {
    const pass = (target: string) => {
      const c = new Coach(SIGNS[`letter_${target}`])
      return film(SIGNS[`letter_${l}`]).some((o) => c.push(o).pass)
    }
    expect(pass(l)).toBe(true)
    for (const x of ['a', 'b', 's', 'u']) expect(pass(x), x).toBe(false)
  })
})

describe('spelling with the hand', () => {
  const at = (l: string, x = 0) => ({ hand: hand(l) as never, palm: [x, 0, 0] as V3 })
  const run = (list: [string | undefined, number, number?][]) => {
    const s = new Speller()
    let t = 0
    let out = ''
    for (const [l, secs, drift = 0] of list) for (let k = 0; k < secs * 15; k++) out += s.push(l ? at(l, k * drift) : undefined, (t += 1 / 15)).wrote ?? ''
    return out
  }
  it('writes a letter that is held', () => expect(run([['G', 1.3]])).toBe('G'))
  it('spells a word', () => expect(run([['M', 1.4], ['E', 1.4], ['A', 1.4], ['T', 1.4]])).toBe('MEAT'))
  it('ignores a letter that only passes by', () => expect(run([['A', 0.5], ['B', 1.3]])).toBe('B'))
  it('ignores a hand on the move', () => expect(run([['A', 2, 0.05]])).toBe(''))
  it('writes a double letter after letting go, or after waiting', () => {
    expect(run([['L', 1.2], [undefined, 0.3], ['L', 1.2]])).toBe('LL')
    expect(run([['L', 3.4]])).toBe('LL')
  })
})
