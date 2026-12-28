type P = { x: number; y: number }

/** Slower than this, in pictures per second, is a shaky reading and not a moving hand. */
const STILL = 0.08
/** Look ahead at most this long, in seconds. */
const AHEAD = 0.05
const alpha = (cutoff: number, dt: number) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt))

/**
 * Steadies the hand drawn on the learner's picture: firm when the hand is still, quick when
 * it moves (a "one euro" filter), and drawn slightly ahead to make up for the time tracking
 * takes. Only for drawing. The coach always gets the points as they were seen.
 */
export class Steady {
  private p: P[] = []
  private v: P[] = []
  private t = 0
  /** How far the hand went between the last two pictures, per second. */
  private pace = 0

  /** @param t when the picture was taken, seconds */
  push(points: P[], t: number) {
    const dt = t - this.t
    this.t = t
    if (this.p.length === points.length && dt > 0) this.pace = points.reduce((s, q, i) => s + Math.hypot(q.x - this.p[i].x, q.y - this.p[i].y), 0) / points.length / dt
    const jumped = this.p.length && Math.hypot(points[9].x - this.p[9].x, points[9].y - this.p[9].y) > 0.25
    if (!this.p.length || dt <= 0 || dt > 0.4 || jumped) {
      this.p = points.map(({ x, y }) => ({ x, y }))
      this.v = points.map(() => ({ x: 0, y: 0 }))
      return
    }
    const slow = alpha(2.5, dt)
    points.forEach((q, i) => {
      const [p, v] = [this.p[i], this.v[i]]
      v.x += ((q.x - p.x) / dt - v.x) * slow
      v.y += ((q.y - p.y) / dt - v.y) * slow
      const a = alpha(2.5 + 16 * Math.max(0, Math.hypot(v.x, v.y) - STILL), dt)
      p.x += (q.x - p.x) * a
      p.y += (q.y - p.y) * a
    })
  }
  /**
   * How well the drawing can be trusted, 1 to 0. On a slow device a quick hand has moved on
   * by the time it is found, and a drawing beside the hand is worse than none.
   */
  trust(now: number) {
    const behind = Math.max(0, this.pace - STILL) * Math.max(0, now - this.t - AHEAD)
    return Math.max(0, Math.min(1, 1.5 - behind / 0.045))
  }
  /** Where the hand is about to be, `now` in seconds. */
  at(now: number): P[] {
    const s = Math.max(0, Math.min(AHEAD, now - this.t))
    return this.p.map((p, i) => {
      const v = this.v[i]
      const k = s * Math.min(1, Math.hypot(v.x, v.y) / (STILL * 3))
      return { x: p.x + v.x * k, y: p.y + v.y * k }
    })
  }
}
