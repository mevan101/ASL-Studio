import { type Path, pathBetween, turned } from './path'
import { type HandPose, solveHand } from './skeleton'
import { SHAPES } from './shapes'
import { add, clamp, dist, type Frame, frameFrom, lerp, mul, norm, sub, toWorld, type V3 } from './vec'

/**
 * Signer space, in metres, origin between the shoulders:
 *   +x "contra" = across the body, away from the signing hand
 *   +y up, +z out towards the person you are signing to.
 * Signs are written for the dominant hand. The other hand is written in its own
 * mirrored space, so "contra" always means "towards the other side".
 */
const PLACES = {
  crown: [0, 0.4, 0.04],
  forehead: [0, 0.345, 0.118],
  temple: [-0.072, 0.325, 0.085],
  eye: [-0.036, 0.292, 0.115],
  ear: [-0.094, 0.272, 0.02],
  nose: [0, 0.258, 0.142],
  cheek: [-0.058, 0.232, 0.105],
  mouth: [0, 0.212, 0.124],
  chin: [0, 0.166, 0.118],
  neck: [0, 0.1, 0.075],
  shoulder: [-0.15, 0.01, 0.06],
  chest: [0, -0.07, 0.125],
  sideChest: [-0.08, -0.06, 0.12],
  farChest: [0.09, -0.05, 0.12],
  belly: [0, -0.25, 0.13],
  front: [-0.13, -0.06, 0.32],
  center: [0, -0.1, 0.3],
  low: [-0.1, -0.2, 0.3],
  beside: [-0.25, 0.08, 0.2],
} satisfies Record<string, V3>
export type Place = keyof typeof PLACES
export const placeAt = (p: Place): V3 => PLACES[p]

/** The part of the hand that is placed on (or near) the location. */
export type Part =
  | 'palm' | 'back' | 'wrist' | 'heel' | 'side' | 'edge' | 'knuckles'
  | 'tips' | 'index' | 'middle' | 'pinky' | 'thumb'
/** Either a place on the body or a part of the other hand. */
export type Loc = Place | `other:${Part}`

export interface Key {
  shape: string
  loc: Loc
  part: Part
  /** Which way the palm faces and which way the palm's long axis points, e.g. "up", "contra+out". */
  palm: string
  dir: string
  /** Offset from the location. */
  o: V3
}
export const K = (shape: string, loc: Loc, part: Part, palm: string, dir: string, o: V3 = [0, 0, 0]): Key => ({
  shape, loc, part, palm, dir, o,
})

export interface Face {
  /** -1 furrowed … +1 raised */
  brow?: number
  /** -1 sad … +1 smile */
  mouth?: number
  /** 0 closed … 1 open */
  open?: number
  /** 0 open … 1 shut */
  eyes?: number
  /** Head shaking "no" or nodding "yes". */
  head?: 'shake' | 'nod'
  /** Head tilted forward (+) or back (-), degrees. */
  tilt?: number
}

export interface Motion {
  /** Extra passes through the keys. */
  repeat?: number
  /** Bow the path between keys by this much. */
  arc?: V3
  /** Circle around the first key: plane, radius, turns. */
  circle?: { plane: 'front' | 'side' | 'floor'; r: number; turns: number; reverse?: boolean }
  /** Fingers flutter. */
  wiggle?: boolean
  /** Seconds per movement between keys. */
  beat?: number
  /** The two hands take turns. */
  alternate?: boolean
}

export type Level = 'beginner' | 'intermediate' | 'advanced'
export interface Sign {
  id: string
  /** ASL gloss, by convention in capitals. */
  gloss: string
  /** English meanings; the first one is the label. */
  en: string[]
  keys: Key[]
  /** The other hand. "mirror" copies the dominant hand. */
  other?: Key[] | 'mirror'
  motion?: Motion
  face?: Face
  how: string
  /** A memory hook. */
  hook?: string
  topic: string
}

const WORDS: Record<string, V3> = {
  up: [0, 1, 0], down: [0, -1, 0], out: [0, 0, 1], in: [0, 0, -1], contra: [1, 0, 0], ipsi: [-1, 0, 0],
}
export const direction = (words: string): V3 =>
  norm(words.split('+').reduce<V3>((v, w) => {
    const [name, k] = w.split('*')
    if (!WORDS[name]) throw new Error(`Unknown direction "${w}"`)
    return add(v, mul(WORDS[name], k ? Number(k) : 1))
  }, [0, 0, 0]))

const flip = (v: V3): V3 => [-v[0], v[1], v[2]]

export function partOffset(part: Part, pose: HandPose): V3 {
  const p = solveHand(pose)
  const tip = (i: number) => add(p.points[i], mul(p.bones.find((b) => b.joint === i - 1)!.frame.y, 0.009))
  switch (part) {
    case 'palm': return [0, 0.055, 0.016]
    case 'back': return [0, 0.055, -0.02]
    case 'wrist': return [0, -0.015, 0.012]
    case 'heel': return [0, 0.012, 0.02]
    case 'side': return [0.042, 0.085, 0.008]
    case 'edge': return [-0.05, 0.06, 0.01]
    case 'knuckles': return [0, 0.095, -0.012]
    case 'thumb': return tip(4)
    case 'index': return tip(8)
    case 'middle': return tip(12)
    case 'pinky': return tip(20)
    case 'tips': return mul(add(add(tip(8), tip(12)), tip(16)), 1 / 3)
  }
}

/** One hand, placed in signer space. For the other hand `mirrored` is true and frame/wrist are in its own mirrored space. */
export interface Placed {
  pose: HandPose
  wrist: V3
  frame: Frame
}
const partAt = (h: Placed, part: Part): V3 => add(h.wrist, toWorld(h.frame, partOffset(part, h.pose)))

function place(key: Key, other: Placed | undefined): Placed {
  const shape = SHAPES[key.shape]
  if (!shape) throw new Error(`Unknown handshape "${key.shape}"`)
  const pose = shape.pose
  const frame = frameFrom(direction(key.dir), direction(key.palm))
  let at: V3
  if (key.loc.startsWith('other:')) {
    if (!other) throw new Error('Key refers to the other hand, but there is none')
    // Read the other hand in this hand's space.
    at = flip(partAt(other, key.loc.slice(6) as Part))
  } else at = PLACES[key.loc as Place]
  const target = add(at, key.o)
  return { pose, frame, wrist: sub(target, toWorld(frame, partOffset(key.part, pose))) }
}

export interface Pair {
  main: Placed
  other?: Placed
}

/** Resolve every key of a sign to placed hands. */
export function placeKeys(s: Sign): Pair[] {
  const n = Math.max(s.keys.length, Array.isArray(s.other) ? s.other.length : 1)
  const at = (list: Key[], i: number) => list[Math.min(i, list.length - 1)]
  return Array.from({ length: n }, (_, i) => {
    if (s.other === 'mirror') {
      const j = s.motion?.alternate ? (i + 1) % s.keys.length : i
      return { main: place(at(s.keys, i), undefined), other: place(at(s.keys, j), undefined) }
    }
    const other = s.other ? place(at(s.other, i), undefined) : undefined
    return { main: place(at(s.keys, i), other), other }
  })
}

// ---- time ----
interface Beat extends Pair {
  t: number
  /** Time spent resting on this key before moving on. */
  dwell: number
}
export interface Moment {
  main?: Placed
  other?: Placed
  face: Face
  /** How strongly the head shakes or nods, 0..1. */
  shake?: number
  nod?: number
  /** Signers tend to blink where a sentence ends, 0..1. */
  blink?: number
  /** 0 hands at rest … 1 signing */
  active: number
}
export interface Timeline {
  duration: number
  at: (t: number) => Moment
  /** When each sign of a sentence starts and ends. */
  marks: { id: string; from: number; to: number }[]
}

const REST_FRAME = frameFrom(direction('down*3+out+contra*0.6'), direction('contra+in*0.5'))
export const rest = (): Placed => ({ pose: SHAPES.flat.pose, wrist: [-0.21, -0.5, 0.06], frame: REST_FRAME })

const smooth = (t: number) => t * t * t * (t * (6 * t - 15) + 10)

function circleOffset(c: NonNullable<Motion['circle']>, turn: number): V3 {
  const a = 2 * Math.PI * turn * (c.reverse ? -1 : 1)
  const u = (Math.cos(a) - 1) * c.r
  const v = Math.sin(a) * c.r
  return c.plane === 'front' ? [v, u + c.r, 0] : c.plane === 'side' ? [0, u + c.r, v] : [u + c.r, 0, v]
}

/** Lay out one sign in time. Returns beats relative to `t0`. */
function beatsFor(s: Sign, t0: number): Beat[] {
  const placed = placeKeys(s)
  const m = s.motion ?? {}
  const beat = m.beat ?? 0.42
  const passes = 1 + (m.repeat ?? 0)
  const out: Beat[] = []
  let t = t0
  if (m.circle) {
    const steps = Math.round(m.circle.turns * 12)
    for (let i = 0; i <= steps; i++) {
      const p = placed[0]
      const o = circleOffset(m.circle, i / 12)
      const o2 = circleOffset(m.circle, i / 12 + (m.alternate ? 0.5 : 0))
      const both = s.other === 'mirror'
      out.push({
        t, dwell: 0,
        main: { ...p.main, wrist: add(p.main.wrist, o) },
        other: p.other && { ...p.other, wrist: both ? add(p.other.wrist, o2) : p.other.wrist },
      })
      t += beat / 6
    }
    return out
  }
  for (let r = 0; r < passes; r++) {
    placed.forEach((p, i) => {
      const last = r === passes - 1 && i === placed.length - 1
      const dwell = last ? 0.35 : placed.length === 1 ? 0.7 : passes > 1 ? 0.03 : 0.12
      out.push({ ...p, t, dwell })
      t += dwell + (last ? 0 : beat)
    })
  }
  return out
}

export interface PlayOptions {
  /** Facial grammar laid over a run of signs, by index. */
  faces?: { from: number; to: number; face: Face }[]
  /** Skip the hands coming up and going down again. */
  bare?: boolean
}

/** Seconds for the hands to come up, and to go down again. */
const RISE = 0.62
const FALL = 0.7
/** Seconds between two signs: longer when the hands have further to go or to turn. */
function gapBetween(a: Beat, b: Beat) {
  const far = (x?: Placed, y?: Placed) => (x && y ? dist(x.wrist, y.wrist) * 0.5 + turned(x.frame, y.frame) / 900 : 0)
  return clamp(0.22 + Math.max(far(a.main, b.main), far(a.other, b.other)), 0.3, 0.6)
}
const NO_FACE = { brow: 0, mouth: 0.4, open: 0, eyes: 0, tilt: 0 }

export function timeline(signs: Sign[], opts: PlayOptions = {}): Timeline {
  const beats: (Beat & { sign: number })[] = []
  const marks: Timeline['marks'] = []
  let t = opts.bare ? 0 : RISE
  let slide = 0
  signs.forEach((s, i) => {
    // A double letter slides outward, or nobody could see that there are two.
    slide = s.topic === 'letters' && signs[i - 1]?.id === s.id ? slide + 1 : 0
    const last = beats[beats.length - 1]
    if (last) t = last.t + last.dwell + gapBetween(last, beatsFor(s, 0)[0])
    const b = beatsFor(s, t).map((x) => (slide ? { ...x, main: { ...x.main, wrist: add(x.main.wrist, [-0.05 * slide, 0, 0]) } } : x))
    beats.push(...b.map((x) => ({ ...x, sign: i })))
    const end = b[b.length - 1]
    marks.push({ id: s.id, from: b[0].t, to: end.t + end.dwell })
  })
  const lastSign = marks[marks.length - 1].to
  const duration = opts.bare ? lastSign : lastSign + FALL

  const faces = signs.map((s, i) => ({ ...NO_FACE, ...s.face, ...opts.faces?.find((f) => i >= f.from && i <= f.to)?.face }))
  /** The face changes while the hands travel, not from one picture to the next. */
  const faceAt = (now: number) => {
    let i = marks.findIndex((m) => now <= m.to)
    if (i < 0) i = marks.length - 1
    const b = faces[i]
    const a = faces[i - 1] ?? b
    const k = i ? smooth(clamp((now - marks[i - 1].to) / Math.max(0.01, marks[i].from - marks[i - 1].to))) : 1
    const mid = (key: keyof typeof NO_FACE) => lerp(a[key], b[key], k)
    const head = (what: Face['head']) => lerp(a.head === what ? 1 : 0, b.head === what ? 1 : 0, k)
    return { face: { brow: mid('brow'), mouth: mid('mouth'), open: mid('open'), eyes: mid('eyes'), tilt: mid('tilt') }, shake: head('shake'), nod: head('nod') }
  }

  const plans = new Map<string, Path>()
  const plan = (key: string, a: Placed, b: Placed, arc?: V3) => {
    if (!plans.has(key)) plans.set(key, pathBetween(a, b, arc))
    return plans.get(key)!
  }
  /** Fingers start and stop fluttering gently. */
  const flutterAt = (h: Placed, i: number, time: number) =>
    signs[i].motion?.wiggle ? flutter(h, time, smooth(clamp((time - marks[i].from) / 0.16)) * smooth(clamp((marks[i].to - time) / 0.16))) : h
  /** Between signs the hand has its new shape before it gets there. */
  const early = (k: number) => smooth(clamp(k * 1.3))

  const hand = (which: 'main' | 'other', time: number): Placed | undefined => {
    const first = beats[0][which]
    if (time <= beats[0].t) {
      if (opts.bare || !first) return first
      const k = clamp(time / beats[0].t)
      return plan(`${which} up`, rest(), first).at(smooth(k), early(k))
    }
    for (let i = 0; i < beats.length; i++) {
      const a = beats[i]
      const b = beats[i + 1]
      const leave = a.t + a.dwell
      if (time <= leave || (!b && opts.bare)) return a[which] && flutterAt(a[which], a.sign, time)
      if (!b) return a[which] && plan(`${which} down`, a[which], rest()).at(smooth(clamp((time - leave) / FALL)))
      if (time < b.t) {
        if (!a[which] && !b[which]) return undefined
        const k = (time - leave) / (b.t - leave)
        const within = a.sign === b.sign
        const m = within ? signs[a.sign].motion : undefined
        const from = a[which] ?? rest()
        const to = b[which] ?? rest()
        // A circle is many short steps: keep its speed even.
        if (m?.circle) return flutterAt(plan(`${which} ${i}`, from, to).at(k), a.sign, time)
        const mid = plan(`${which} ${i}`, from, to, m?.arc).at(smooth(k), within ? smooth(k) : early(k))
        return within ? flutterAt(mid, a.sign, time) : mid
      }
    }
    return undefined
  }

  return {
    duration,
    marks,
    at(time) {
      const now = clamp(time, 0, duration)
      const active = opts.bare ? 1 : clamp(now / 0.4) * clamp((duration - now) / 0.4)
      const { face, shake, nod } = faceAt(now)
      const blink = opts.bare ? 0 : Math.sin(Math.PI * clamp((now - lastSign - 0.06) / 0.17))
      return {
        main: hand('main', now),
        other: hand('other', now),
        active, shake, nod, blink,
        face: { ...face, brow: face.brow * active, mouth: lerp(0.4, face.mouth, active) },
      }
    },
  }
}

function flutter(h: Placed, time: number, how: number): Placed {
  const fingers = h.pose.fingers.map((f, i) => {
    const w = Math.sin(time * 15 + i * 1.5) * 14
    return [f[0] + (10 + w) * how, f[1] + (6 + w * 0.5) * how, f[2], f[3]]
  }) as HandPose['fingers']
  return { ...h, pose: { ...h.pose, fingers } }
}

/** The 21 landmarks of a placed hand, in signer space (or its mirrored space for the other hand). */
export const landmarks = (h: Placed): V3[] => solveHand(h.pose).points.map((p) => add(h.wrist, toWorld(h.frame, p)))
