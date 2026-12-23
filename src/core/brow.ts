import { clamp } from './vec'

const FIRST = 12

/**
 * Turns the tracker's raw eyebrow signal into -1 furrowed … 1 raised, relative to this
 * face at rest. The first second sets the resting level (the median, so a blink or a
 * smile does not skew it). After that it follows slowly, and only while the face is near
 * rest: holding your brows up must never become the new normal.
 */
export class BrowLevel {
  private first: number[] = []
  private rest = 0

  push(raw: number): number {
    if (this.first.length < FIRST) {
      this.first.push(raw)
      this.rest = [...this.first].sort((a, b) => a - b)[this.first.length >> 1]
      return 0
    }
    const off = raw - this.rest
    if (Math.abs(off) < 0.12) this.rest += off / 90
    return clamp(off * 1.8, -1, 1)
  }
}
