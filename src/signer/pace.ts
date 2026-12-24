/** Sharpness steps for a moving signer. A slow device takes a softer picture over a jerky one. */
const STEPS = [2, 1.5, 1.1, 0.8]

/**
 * Watches how evenly frames arrive and trades sharpness for smoothness when they come late.
 * If a softer picture does not help, the screen is simply slow (a phone saving power, say),
 * so it goes back to sharp and stays there.
 */
export class Pace {
  private steps: number[]
  private at = 0
  private avg = 16
  private since = 0
  private before = 0
  private fixed = false

  constructor(screen: number) {
    this.steps = [Math.min(2, screen), ...STEPS.filter((s) => s < screen)].filter((s, i, a) => a.indexOf(s) === i)
  }
  /** Canvas pixels for each CSS pixel. */
  get sharp() {
    return this.steps[this.at]
  }

  /** @param gap ms since the last frame  @param now ms */
  push(gap: number, now: number) {
    if (gap > 400) {
      // The tab was away, or something was loading.
      this.since = now
      return
    }
    this.avg += (gap - this.avg) * 0.06
    this.since ||= now
    if (this.fixed || now - this.since < 2000) return
    if (this.before && this.avg > this.before * 0.92) {
      this.at--
      this.fixed = true
    } else if (this.avg > 26 && this.at < this.steps.length - 1) {
      this.before = this.avg
      this.at++
    } else {
      this.before = 0
      return
    }
    this.since = now
  }
}
