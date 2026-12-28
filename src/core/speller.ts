import { type Hand } from './features'
import { LETTERS, LetterEye } from './letters'
import type { V3 } from './vec'

export interface Reading {
  /** What the hand shows now, once it is sure. */
  letter?: string
  /** 0..1: how long the letter has been held, 1 when it is written. */
  held: number
  /** Written just now. */
  wrote?: string
}
/** Seconds a letter is held before it counts, and before it counts a second time, for the L's in HELLO. */
const HOLD = 0.8
const TWICE = 2
/** Metres a second. A hand on its way somewhere is not a letter. */
const STILL = 0.3

/** Hold a letter, and it is written down. */
export class Speller {
  private eye = new LetterEye()
  private last?: { palm: V3; t: number }
  private speed = 0
  private letter?: string
  private since = 0
  private wrote = false

  push(hand: { hand: Hand; palm: V3 } | undefined, t: number): Reading {
    const odds = this.eye.push(hand?.hand, t)
    if (!hand || !odds) {
      this.last = this.letter = undefined
      this.wrote = false
      return { held: 0 }
    }
    const dt = this.last ? t - this.last.t : 0
    if (dt > 0) {
      const v = Math.hypot(hand.palm[0] - this.last!.palm[0], hand.palm[1] - this.last!.palm[1]) / dt
      this.speed += (v - this.speed) * (1 - Math.exp(-dt / 0.12))
    }
    this.last = { palm: hand.palm, t }
    const top = Math.max(...odds)
    // Harder to start than to keep, so it does not flicker between two letters.
    const now = LETTERS[odds.indexOf(top)]
    const letter = this.speed < STILL && top > (now === this.letter ? 0.4 : 0.6) ? now : undefined
    if (letter !== this.letter) {
      this.letter = letter
      this.since = t
      this.wrote = false
    }
    if (!letter) return { held: 0 }
    const time = t - this.since
    if (time >= (this.wrote ? TWICE : HOLD)) {
      this.since = t
      this.wrote = true
      return { letter, held: 1, wrote: letter }
    }
    return { letter, held: this.wrote ? 1 : time / HOLD }
  }
}
