import type { Sign } from '../core/sign'
import { CHANGES } from './course'
import { SIGN_LIST, SIGNS } from './signs'

const parts = (s: Sign) => [
  s.keys.map((k) => k.shape).join(),
  s.keys.map((k) => k.loc).join(),
  s.keys.map((k) => `${k.palm}/${k.dir}`).join(),
  JSON.stringify([s.motion?.circle?.plane, s.keys.slice(1).map((k, i) => k.o.map((v, a) => Math.round((v - s.keys[i].o[a]) * 20)))]),
]
const spelled = (s: Sign) => s.topic === 'letters' || s.topic === 'numbers'
/** More than one part differs, but a hand on its way home from one can look like the other. */
const ALSO = [['tomorrow', 'yesterday']]
const cache = new Map<string, Sign[]>()

/**
 * Signs that are one change away, like MOTHER and FATHER. Telling these apart is the lesson,
 * so the coach only accepts a sign when it fits better than each of them does.
 */
export function rivalsOf(id: string): Sign[] {
  let out = cache.get(id)
  if (!out) {
    const me = SIGNS[id]
    const mine = parts(me)
    out = SIGN_LIST.filter((s) => {
      // Spelled shapes that look alike are compared inside the coach.
      if (s.id === id || spelled(s) || spelled(me) || !s.other !== !me.other) return false
      if ([...CHANGES, ...ALSO].some(([a, b]) => (a === id && b === s.id) || (b === id && a === s.id))) return true
      const theirs = parts(s)
      return mine.filter((p, i) => p !== theirs[i]).length === 1
    }).slice(0, 4)
    cache.set(id, out)
  }
  return out
}
