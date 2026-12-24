import { readdirSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LINES } from '../scripts/voice-lines'
import { Coach } from '../src/core/grade'
import { voiceFile } from '../src/core/voice'
import { SIGN_LIST } from '../src/data/signs'
import { film } from './fake'

const DIR = 'public/voice/'

describe('recorded voice', () => {
  it('has a recording for every line, and no leftovers', () => {
    expect(readdirSync(DIR).sort()).toEqual([...LINES.keys()].sort())
    for (const f of LINES.keys()) expect(statSync(DIR + f).size, f).toBeGreaterThan(1500)
  })

  it('leaves out what is only for reading', () => {
    expect(voiceFile('cut (with scissors)')).toBe('cut.mp3')
    expect(voiceFile("I'm Deaf.")).toBe('im-deaf.mp3')
  })

  it('covers every hint the coach gives, right- and left-handed', () => {
    const missing = new Set<string>()
    SIGN_LIST.forEach((sign, i) => {
      // Signing something else on purpose brings out the hints.
      for (const n of [7, 61]) {
        const coach = new Coach(sign, n === 61)
        for (const o of film(SIGN_LIST[(i + n) % SIGN_LIST.length], { fps: 8, noise: 1, leftHanded: n === 61 })) {
          const { hint } = coach.push(o)
          if (hint && !LINES.has(voiceFile(hint))) missing.add(hint)
        }
      }
    })
    expect([...missing]).toEqual([])
  })
})
