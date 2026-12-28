import type { Frame } from './tracker'

/** Average brightness 0..255 of the whole picture and of the learner's face. */
export interface Light {
  all: number
  face?: number
}

/** How much of the picture's height is needed below the chin, in metres, for signs on the chest. */
const CHEST = 0.24
const EDGE = 0.015

/** The one thing that would help the camera most right now, or nothing. */
export function framingTip(f: Pick<Frame, 'faceSeen' | 'body' | 'hands'>, light?: Light): string | undefined {
  if (light && light.all < 38) return 'It is too dark for me. Turn on a light in front of you.'
  if (light?.face !== undefined && light.face < 45 && light.all > light.face + 55) return 'The light is behind you, so I only see your outline. Turn towards it.'
  // Without a head we cannot tell how far away they are. The hands still work, so only speak up if those are missing too.
  if (!f.faceSeen) return f.hands.length ? undefined : "I can't see you. Get your head and hands in the picture."
  const face = 0.205 / f.body.metres
  if (face > 0.52) return 'You are very close. Move back so your hands fit too.'
  if (face < 0.12) return 'You are far away. Come closer, so I can see your fingers.'
  if (f.body.y + CHEST / f.body.metres > 1.02) return 'Tilt the camera down or sit back, so I can see your chest.'
  const palm = [0, 5, 9, 17]
  if (f.hands.some((h) => palm.some((i) => h.points[i].x < EDGE || h.points[i].x > 1 - EDGE || h.points[i].y < EDGE))) return 'Your hand is leaving the picture. Bring it closer to your body.'
  return undefined
}

/** Shows a tip only when the problem lasts, and leaves it up long enough to read. */
export class Advisor {
  private want: { tip?: string; since: number } = { since: 0 }
  private shown: { tip?: string; since: number } = { since: -9 }

  /** @param now seconds */
  push(tip: string | undefined, now: number): string | undefined {
    if (tip !== this.want.tip) this.want = { tip, since: now }
    const lasted = now - this.want.since
    if (tip !== this.shown.tip && lasted >= (tip ? 1.2 : 0.4) && (!this.shown.tip || now - this.shown.since >= 2)) this.shown = { tip, since: now }
    return this.shown.tip
  }
}

let small: HTMLCanvasElement | undefined
/** Reads the brightness off a thumbnail. Cheap, but once a second is plenty. */
export function lightOf(v: HTMLVideoElement, f: Frame): Light | undefined {
  const [w, h] = [32, 24]
  small ??= Object.assign(document.createElement('canvas'), { width: w, height: h })
  const c = small.getContext('2d', { willReadFrequently: true })
  if (!c || !v.videoWidth) return undefined
  c.drawImage(v, 0, 0, w, h)
  const { data } = c.getImageData(0, 0, w, h)
  const size = 0.205 / f.body.metres
  const [x0, x1] = [-0.3, 0.3].map((k) => ((f.body.x + k * size) / f.aspect) * w)
  const [y0, y1] = [f.body.y - size * 0.8, f.body.y - size * 0.15].map((y) => y * h)
  let [all, face, n] = [0, 0, 0]
  for (let i = 0; i < w * h; i++) {
    const l = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11
    all += l
    const [x, y] = [(i % w) + 0.5, Math.floor(i / w) + 0.5]
    if (f.faceSeen && x > x0 && x < x1 && y > y0 && y < y1) {
      face += l
      n++
    }
  }
  return { all: all / (w * h), face: n > 3 ? face / n : undefined }
}
