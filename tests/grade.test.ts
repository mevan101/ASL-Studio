import { describe, expect, it } from 'vitest'
import { Coach } from '../src/core/grade'
import { SIGN_LIST, SIGNS } from '../src/data/signs'
import { film } from './fake'

const watch = (target: string, performed: string, opts = {}) => {
  const c = new Coach(SIGNS[target], (opts as { leftHanded?: boolean }).leftHanded)
  return film(SIGNS[performed], opts).some((o) => c.push(o).pass)
}

describe('coach', () => {
  it.each(SIGN_LIST.map((s) => s.id))('accepts a good %s, right- or left-handed, with tracker noise', (id) => {
    expect(watch(id, id)).toBe(true)
    expect(watch(id, id, { noise: 1, leftHanded: true })).toBe(true)
  })

  it.each([
    ['mother', 'father'], ['father', 'mother'], ['please', 'sorry'], ['sorry', 'please'], ['summer', 'ugly'], ['ugly', 'dry'],
    ['apple', 'onion'], ['letter_a', 'letter_s'], ['letter_u', 'letter_v'], ['letter_r', 'letter_u'], ['letter_k', 'letter_p'],
    ['num_3', 'num_6'], ['give_you', 'give_me'], ['help_you', 'help_me'], ['tomorrow', 'yesterday'], ['brother', 'sister'], ['good', 'bad'],
    ['see', 'letter_v'], ['now', 'stop'],
  ])('does not accept %s when shown %s', (target, performed) => {
    expect(watch(target, performed)).toBe(false)
  })

  it('names the parameter that is wrong', () => {
    const worst = (target: string, performed: string) => {
      const c = new Coach(SIGNS[target])
      film(SIGNS[performed]).forEach((o) => c.push(o))
      return c.bestVerdict!.worst
    }
    expect(worst('mother', 'father')).toBe('place')
    expect(worst('please', 'sorry')).toBe('shape')
  })
})
