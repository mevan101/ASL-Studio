/** A part of the picture, in 0..1 of its width and height. */
export interface Zone {
  x: number
  y: number
  w: number
  h: number
}
export const WHOLE: Zone = { x: 0, y: 0, w: 1, h: 1 }

/** The face, in 0..1 of the whole picture. */
export interface Spot {
  x: number
  y: number
  /** Height of the face as a share of the picture's height. */
  size: number
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** A square part of the picture, `side` picture heights large, moved so that it stays inside. */
export function square(cx: number, cy: number, side: number, aspect: number): Zone {
  const h = Math.min(1, side)
  const w = Math.min(1, side / aspect)
  return { x: clamp(cx - w / 2, 0, 1 - w), y: clamp(cy - h / 2, 0, 1 - h), w, h }
}

/** The part looked at is this many faces high. */
const ROOM = 3
/** Looks without a face before searching elsewhere. A hand in front of the mouth hides it for a moment. */
const PATIENCE = 4

/**
 * Decides where to look for the face. The model shrinks what it gets to 128 pixels, so a
 * learner who sits back, or a wide camera, leaves a face too small to find: at 17% of the
 * picture's height it was found one time in four. Looking at a part of the picture finds it.
 */
export class FaceFinder {
  private zone: Zone = WHOLE
  private found = false
  private missed = 0
  private turn = 0

  /** Where to look next. */
  get next() {
    return this.zone
  }

  /** @param spot the face in the last look, in the whole picture */
  saw(spot: Spot | undefined, aspect: number) {
    if (spot) {
      this.found = true
      this.missed = this.turn = 0
      const { x, y, w, h } = this.zone
      const side = Math.max(h, (w * aspect))
      const share = spot.size / side
      const drift = Math.max(Math.abs(spot.x - x - w / 2) * aspect, Math.abs(spot.y - y - h / 2)) / side
      // Moving the zone costs a look, so only move when the face no longer sits well in it.
      const edge = w < 1 && drift > 0.24
      const whole = w === 1 && h === 1
      if (edge || share > 0.52 && !whole || share < 0.22) this.zone = spot.size * ROOM >= 0.95 ? WHOLE : square(spot.x, spot.y, Math.max(0.24, spot.size * ROOM), aspect)
      return
    }
    if (this.found && ++this.missed < PATIENCE) return
    this.found = false
    const places = [WHOLE, square(0.5, 0.42, 0.67, aspect), square(0.5, 0.3, 0.45, aspect), square(0.5, 0.55, 0.45, aspect), square(0.25, 0.42, 0.5, aspect), square(0.75, 0.42, 0.5, aspect)]
    this.zone = places[++this.turn % places.length]
  }
}
