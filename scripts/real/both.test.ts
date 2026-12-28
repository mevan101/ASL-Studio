/**
 * Two-handed signs made with both hands: how many does the coach accept?
 *   LANDMARKS=dir npx vitest run --config scripts/real/vitest.config.ts both
 * Files are named sign__2__clip.json. See docs/RECOGNITION.md.
 */
import { readdirSync } from 'node:fs'
import { it, vi } from 'vitest'
import { Coach } from '../../src/core/grade'
import { rivalsOf } from '../../src/data/rivals'
import { SIGN_LIST, SIGNS } from '../../src/data/signs'
import { load, tick } from './load'

it('scores two-handed signs', { timeout: 600_000 }, () => {
  vi.spyOn(performance, 'now').mockImplementation(tick)
  const words = SIGN_LIST.filter((s) => !['letters', 'numbers'].includes(s.topic) && !s.id.startsWith('cl_')).filter((_, i) => i % 4 === 0)
  for (const dir of process.env.LANDMARKS!.split(',')) {
    for (const two of [true, false]) {
      let [n, ok, m, wrong] = [0, 0, 0, 0]
      const no: string[] = []
      for (const f of readdirSync(dir)) {
        const id = f.split('__')[0]
        if (!SIGNS[id] || !!SIGNS[id].other !== two) continue
        const o = load(`${dir}/${f}`)
        if (o.filter((x) => x.left || x.right).length < 3) continue
        // Either hand may lead: count the better one, for right and for wrong signs alike.
        const passes = (q: string) => [false, true].some((left) => {
          const c = new Coach(SIGNS[q], left, 1, false, rivalsOf(q))
          return o.some((x) => c.push(x).pass)
        })
        n++
        if (passes(id)) ok++
        else no.push(id)
        for (const q of words) if (q.id !== id) (m++, passes(q.id) && wrong++)
      }
      console.log(`${dir.split('/').pop()} ${two ? 'two' : 'one'}-handed: accepted ${ok} of ${n} (${((100 * ok) / n).toFixed(1)}%), wrong ${((100 * wrong) / m).toFixed(2)}%${process.env.LIST ? ' refused: ' + no.join(' ') : ''}`)
    }
  }
})
