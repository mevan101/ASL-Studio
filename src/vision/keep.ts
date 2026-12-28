import type { HandSeen } from './detect'

const centre = (h: HandSeen) => ({ x: (h.image[0].x + h.image[5].x + h.image[17].x) / 3, y: (h.image[0].y + h.image[5].y + h.image[17].y) / 3 })
const apart = (a: HandSeen, b: HandSeen, aspect: number) => {
  const [p, q] = [centre(a), centre(b)]
  return Math.hypot((p.x - q.x) * aspect, p.y - q.y)
}
const palm = (h: HandSeen, aspect: number) => Math.hypot((h.image[0].x - h.image[9].x) * aspect, h.image[0].y - h.image[9].y)

const TIPS = [4, 8, 12, 16, 20]
function same(a: HandSeen, b: HandSeen, aspect: number) {
  const tips = TIPS.reduce((s, i) => s + Math.hypot((a.image[i].x - b.image[i].x) * aspect, a.image[i].y - b.image[i].y), 0) / TIPS.length
  const size = Math.max(palm(a, aspect), palm(b, aspect))
  return apart(a, b, aspect) < size * 0.25 && tips < size * 0.35
}

/**
 * The learner's own hands, two at most. The model looks for spare ones, because then it finds
 * a lost hand again at once. So one hand may come twice, and other people's hands may come too:
 * keep the reading it is surer of, then the hands that were there before, then the nearest.
 */
export function mine(hands: HandSeen[], aspect: number, before: HandSeen[] = []): HandSeen[] {
  const once = [...hands].sort((a, b) => b.score - a.score).filter((h, i, all) => !all.slice(0, i).some((o) => same(o, h, aspect)))
  if (once.length > 2) {
    const large = Math.max(...once.map((h) => palm(h, aspect)))
    const worth = (h: HandSeen) => palm(h, aspect) / large + (before.some((o) => apart(o, h, aspect) < palm(h, aspect) * 1.2) ? 0.6 : 0)
    once.sort((a, b) => worth(b) - worth(a)).length = 2
  }
  return hands.filter((h) => once.includes(h))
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
