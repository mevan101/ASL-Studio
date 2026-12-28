import { type Hand, handFeatures, handFrame } from './features'
import net from './letters.json'
import { dist, norm, sub } from './vec'

/**
 * Reads the 24 letters that stand still. A very small network, 5000 numbers, that looks at the
 * joints of the hand and never at the picture. It was trained on hands of many people, see
 * docs/RECOGNITION.md, because our own rules for fists and sideways hands only fitted a few.
 */
export const LETTERS = 'ABCDEFGHIKLMNOPQRSTUVWXY'

const layers = net.layers.map(({ s, w, b }) => ({
  w: Float32Array.from(atob(w), (c) => ((c.charCodeAt(0) << 24) >> 24) * s),
  b,
}))

/** What the network looks at: bends, where the thumb is, and which way the hand and index finger point. */
function inputs(h: Hand): number[] {
  const f = handFeatures(h)
  const { x, y, z } = handFrame(h)
  const size = dist(h[0], h[9])
  const at = (i: number) => {
    const p = sub(h[i], h[0])
    return [x, y, z].map((a) => (a[0] * p[0] + a[1] * p[1] + a[2] * p[2]) / size)
  }
  return [
    ...[0, 1, 2, 3].flatMap((i) => [f.mcp[i] / 60, f.pip[i] / 60, f.lean[i] / 20]),
    ...at(4), ...at(3), ...at(8), ...at(12),
    ...[8, 12, 16, 20, 5, 6, 7, 9, 10, 11, 13, 14, 17, 18].map((i) => dist(h[4], h[i]) / size),
    ...f.gap, f.cross,
    ...y, ...z, ...norm(sub(h[8], h[5])),
  ]
}

/** How likely each of LETTERS is, adding up to 1. @param h a hand in right-hand space, see features.ts */
export function readLetter(h: Hand): number[] {
  let v = inputs(h).map((x, i) => (x - net.mean[i]) * net.scale[i])
  layers.forEach(({ w, b }, n) => {
    const out = [...b]
    v.forEach((x, i) => out.forEach((_, j) => (out[j] += x * w[i * b.length + j])))
    v = n < layers.length - 1 ? out.map((x) => Math.max(0, x)) : out
  })
  const top = Math.max(...v)
  const e = v.map((x) => Math.exp(x - top))
  const sum = e.reduce((a, b) => a + b, 0)
  return e.map((x) => x / sum)
}

/** Steadies the reading over about a third of a second, however many pictures that is. */
export class LetterEye {
  private p?: number[]
  private t = 0

  push(h: Hand | undefined, t: number): number[] | undefined {
    if (!h) return (this.p = undefined)
    const now = readLetter(h)
    const k = 1 - Math.exp(-(t - this.t) / 0.15)
    this.p = this.p && t - this.t < 0.6 ? this.p.map((x, i) => x + (now[i] - x) * k) : now
    this.t = t
    return this.p
  }
}
