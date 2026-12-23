import { SHAPES } from '../core/shapes'
import { direction, type Placed, type Timeline } from '../core/sign'
import { frameFrom } from '../core/vec'

/** Deaf applause: both hands up, twisting. */
export function applause(offset = 0): Timeline {
  const hand = (t: number, side: number): Placed => {
    const twist = Math.sin((t + offset) * 11 + side) * 0.85
    const lift = Math.sin((t + offset) * 2.6) * 0.016
    return {
      pose: SHAPES['5'].pose,
      wrist: [-0.235, 0.2 + lift, 0.1],
      frame: frameFrom(direction('up*4+contra*-0.7'), [Math.sin(twist), 0, Math.cos(twist)]),
    }
  }
  return {
    duration: 1000, marks: [],
    at: (t) => ({ main: hand(t, 0), other: hand(t, 0.5), face: { mouth: 1, brow: 0.35 }, active: 1 }),
  }
}
