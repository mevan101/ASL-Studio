import { type Param, placeName } from '../core/grade'
import { SHAPES } from '../core/shapes'
import { direction, type Sign } from '../core/sign'
import { len, sub, type V3 } from '../core/vec'

const facing = (words: string): string => {
  const [x, y, z] = direction(words)
  const a = [x, y, z].map(Math.abs)
  if (a[1] >= a[0] && a[1] >= a[2]) return y > 0 ? 'up' : 'down'
  if (a[2] >= a[0]) return z > 0 ? 'away from you' : 'towards you'
  return x > 0 ? 'across your body' : 'out to the side'
}
const join = (l: string[]) => [...new Set(l)].join(', then ')
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

function movement(s: Sign): string {
  const m = s.motion ?? {}
  if (m.circle) return m.alternate ? 'Circles, one hand after the other' : 'A circle'
  if (m.wiggle) return 'Wiggle your fingers'
  if (s.keys.length === 1) return 'Hold it still'
  const [a, b] = [s.keys[0], s.keys[s.keys.length - 1]]
  const again = m.repeat ? ', twice' : ''
  if (a.shape !== b.shape && a.loc === b.loc && len(sub(a.o, b.o)) < 0.04) return `Your handshape changes${again}`
  if (a.loc !== b.loc && b.loc.startsWith('other:') && a.loc.startsWith('other:')) return `Along your other hand${again}`
  if (a.loc !== b.loc) return `From ${placeName(a.loc)} to ${placeName(b.loc)}${again}`
  const d = sub(b.o, a.o)
  if (len(d) < 0.03) return `A turn of the wrist${again}`
  if (b.loc.startsWith('other:') && len(b.o) < len(a.o)) return `Your hands come together${again}`
  const [x, y, z] = d.map(Math.abs) as V3
  const way = y >= x && y >= z ? (d[1] > 0 ? 'up' : 'down') : z >= x ? (d[2] > 0 ? 'forward' : 'towards you') : d[0] > 0 ? 'across' : 'outward'
  return `${cap(way)}${again}`
}

/** The four parts of a sign made with the hands, in plain words. */
export const describe = (s: Sign): Record<Exclude<Param, 'face'>, string> => ({
  shape: join(s.keys.map((k) => SHAPES[k.shape].name)),
  palm: `Facing ${join(s.keys.map((k) => facing(k.palm)))}`,
  place: cap(join(s.keys.map((k) => placeName(k.loc)))),
  move: movement(s),
})
