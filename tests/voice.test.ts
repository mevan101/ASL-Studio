import { readdirSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LINES } from '../scripts/voice-lines'
import { Coach } from '../src/core/grade'
import { voiceDir, voiceFile } from '../src/core/voice'
import { AGES } from '../src/data/ages'
import { SIGN_LIST } from '../src/data/signs'
import { film } from './fake'

const DIR = 'public/voice/'

describe('recorded voice', () => {
  it('has a recording for every line, and no leftovers', () => {
    for (const age of AGES) {
      const dir = DIR + voiceDir(age.id)
      expect(readdirSync(dir).filter((f) => f.endsWith('.mp3')).sort(), age.id).toEqual([...LINES.keys()].sort())
      for (const f of LINES.keys()) expect(statSync(dir + f).size, dir + f).toBeGreaterThan(1200)
    }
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
