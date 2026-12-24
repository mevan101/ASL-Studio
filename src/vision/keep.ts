import type { HandSeen } from './detect'

const centre = (h: HandSeen) => ({ x: (h.image[0].x + h.image[5].x + h.image[17].x) / 3, y: (h.image[0].y + h.image[5].y + h.image[17].y) / 3 })
const apart = (a: HandSeen, b: HandSeen, aspect: number) => {
  const [p, q] = [centre(a), centre(b)]
  return Math.hypot((p.x - q.x) * aspect, p.y - q.y)
}
const palm = (h: HandSeen, aspect: number) => Math.hypot((h.image[0].x - h.image[9].x) * aspect, h.image[0].y - h.image[9].y)

/** The model sometimes finds one hand twice. Keep the reading it is surer of. */
export function single(hands: HandSeen[], aspect: number): HandSeen[] {
  if (hands.length < 2) return hands
  const [a, b] = hands
  const tips = [4, 8, 12, 16, 20]
  const same = tips.reduce((s, i) => s + Math.hypot((a.image[i].x - b.image[i].x) * aspect, a.image[i].y - b.image[i].y), 0) / tips.length
  const size = Math.max(palm(a, aspect), palm(b, aspect))
  return apart(a, b, aspect) < size * 0.25 && same < size * 0.35 ? [a.score >= b.score ? a : b] : hands
}

/** Milliseconds a covered hand is assumed to still be where it was. */
const HOLD = 400
/** Two hands must have been seen together this many times in a row before one is held. */
const SURE = 4

export interface Sided {
  h: HandSeen
  right: boolean
}

/**
 * When two hands touch or cross, the model often loses one of them for a moment. A hand that
 * vanishes right beside the other one has not left: keep it where it was for a short while.
 */
export class Keep {
  private last: Sided[] = []
  private t = 0
  private together = 0

  push(hands: Sided[], t: number, aspect: number): Sided[] {
    if (hands.length === 2) {
      this.last = hands
      this.t = t
      this.together++
      return hands
    }
    const sure = this.together >= SURE
    if (hands.length === 1 && this.last.length === 2 && sure && t - this.t < HOLD) {
      const [now] = hands
      const gone = this.last.find((x) => x.right !== now.right)!
      const partner = this.last.find((x) => x !== gone)!
      const size = palm(gone.h, aspect)
      // Closer than this and it was the same hand, seen twice.
      const real = apart(gone.h, partner.h, aspect) > size * 0.5
      if (real && apart(gone.h, now.h, aspect) < size * 2.2) return [now, gone]
    }
    this.last = []
    this.together = 0
    return hands
  }
}
