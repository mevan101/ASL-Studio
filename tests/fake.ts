import type { HandFeatures } from '../src/core/features'
import { handFrame } from '../src/core/features'
import type { HandObs, Obs } from '../src/core/observe'
import { partOf } from '../src/core/observe'
import { SHAPES } from '../src/core/shapes'
import { type Key, landmarks, type Placed, type Sign, timeline } from '../src/core/sign'
import { clamp, lerp, type V3 } from '../src/core/vec'

/** What the camera would measure for a perfectly made shape. */
export function idealFeatures(shape: string): HandFeatures {
  const s = SHAPES[shape].see
  const touch = [0.8, 0.8, 0.8, 0.8]
  if (s.meets !== undefined) touch[s.meets] = 0.28
  const gap = s.pair === 'apart' ? 0.5 : s.pair === 'crossed' ? 0.15 : 0.2
  return {
    mcp: s.fingers.map((f) => f[0]), pip: s.fingers.map((f) => f[1]), lean: [0, 0, 0, 0], tip: s.tip, ip: s.tip, touch,
    mid: touch, cross: s.pair === 'crossed' ? 0 : 0.2, gap: [gap, 0.3, 0.3],
  }
}
const mixF = (a: HandFeatures, b: HandFeatures, t: number): HandFeatures => {
  const m = <T extends number[]>(x: T, y: T) => x.map((v, i) => lerp(v, y[i], t)) as T
  return { mcp: m(a.mcp, b.mcp), pip: m(a.pip, b.pip), lean: a.lean, tip: m(a.tip, b.tip), ip: m(a.ip, b.ip), touch: m(a.touch, b.touch), mid: m(a.mid, b.mid), cross: lerp(a.cross, b.cross, t), gap: m(a.gap, b.gap) }
}

let seed = 1
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2

function obs(h: Placed, keys: Key[], noise: number): HandObs {
  // Which two key shapes is this pose between? Compare against each key's joint angles.
  const d = (id: string) => Math.hypot(...h.pose.fingers.flatMap((f, i) => f.map((v, k) => v - SHAPES[id].pose.fingers[i][k])), ...h.pose.thumb.map((v, k) => v - SHAPES[id].pose.thumb[k]))
  const ids = [...new Set(keys.map((k) => k.shape))].sort((a, b) => d(a) - d(b))
  const [a, b] = [ids[0], ids[1] ?? ids[0]]
  const t = a === b ? 0 : clamp(d(a) / (d(a) + d(b) || 1))
  const f = mixF(idealFeatures(a), idealFeatures(b), t)
  const jitter = (v: number, s: number) => v + rnd() * s * noise
  const shift: V3 = [rnd() * 0.012 * noise, rnd() * 0.012 * noise, rnd() * 0.05 * noise]
  const points = landmarks(h).map((p): V3 => [p[0] + shift[0], p[1] + shift[1], p[2] + shift[2]])
  return {
    features: { ...f, mcp: f.mcp.map((v) => jitter(v, 14)), pip: f.pip.map((v) => jitter(v, 14)), tip: f.tip.map((v) => jitter(v, 0.09)) as V3 },
    frame: handFrame(points), palm: partOf(points, 'palm'), points, hand: points,
  }
}

/** Film the 3D signer making a sign, as the tracker would see it. */
export function film(sign: Sign, { fps = 24, noise = 0, leftHanded = false } = {}): Obs[] {
  const tl = timeline([sign])
  const out: Obs[] = []
  const mirrorKeys = sign.other === 'mirror' ? sign.keys : (sign.other ?? [])
  for (let t = 0.3; t < tl.duration - 0.2; t += 1 / fps) {
    const m = tl.at(t)
    const main = m.main && obs(m.main, sign.keys, noise)
    const other = m.other && sign.other ? obs(m.other, mirrorKeys, noise) : undefined
    out.push({ t, ...(leftHanded ? { left: main, right: other } : { right: main, left: other }) })
  }
  return out
}
