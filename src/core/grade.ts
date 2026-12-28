import { type HandFeatures, handFrame } from './features'
import type { HandObs, Obs } from './observe'
import { partOf } from './observe'
import { LETTERS, LetterEye } from './letters'
import { scoreShape, SHAPES } from './shapes'
import { type Key, landmarks, type Loc, type Pair, type Part, type Place, placeKeys, type Sign } from './sign'
import { add, angle, clamp, dot, type Frame, len, norm, sub, type V3 } from './vec'

/** The five things that make a sign that sign. */
export type Param = 'shape' | 'palm' | 'place' | 'move' | 'face'
export const PARAM_NAME: Record<Param, string> = {
  shape: 'Handshape', palm: 'Palm', place: 'Location', move: 'Movement', face: 'Face',
}
export interface Verdict {
  pass: boolean
  /** 0..1 per parameter. A parameter that does not apply is absent. */
  scores: Partial<Record<Param, number>>
  overall: number
  /** What to fix first. */
  worst?: Param
  hint: string
  /** How many of the sign's key poses have been reached, in order. */
  reached: number
  steps: number
}

export const PASS = 0.5
/**
 * How far off still counts, at ease 1. Set on recordings of fluent signers from PopSign,
 * then checked on signers that were kept back. See docs/RECOGNITION.md before changing one.
 */
const TOLERANCE = {
  /** Degrees the palm and the fingers may turn away from the target. */
  palm: 80, dir: 78,
  /** The weakest part must reach `part`, and all parts together `overall`. */
  part: 0.33, overall: 0.7,
  /** With two hands one often hides the other's fingers. Set on WLASL, checked on clips kept back. */
  overallBoth: 0.67,
  /** A hand that vanished this many seconds ago, this close to the other one, is behind it. */
  behind: 2, covers: 0.2,
  /** Faster than this, in metres a second, a hand is passing by and not posing. */
  rush: 0.35,
}
const WINDOW = 3
/** Seconds around a key pose in which its handshape may be read. */
const NEARBY = 0.16

interface Target {
  key: Key
  frame: Frame
  points: V3[]
  part: V3
}
interface Step {
  main: Target
  other?: Target
}
export interface Goal {
  sign: Sign
  steps: Step[]
  twoHanded: boolean
  /** Expected displacement of the main palm between steps. */
  moves: { from: number; to: number; by: V3 }[]
  circle?: 'front' | 'side' | 'floor'
}

const target = (key: Key, p: Pair['main']): Target => {
  const points = landmarks(p)
  return { key, frame: handFrame(points), points, part: partOf(points, key.part) }
}

export function goalFor(sign: Sign): Goal {
  const placed = placeKeys(sign)
  const at = <T,>(l: T[], i: number) => l[Math.min(i, l.length - 1)]
  const steps = placed.map((p, i): Step => ({
    main: target(at(sign.keys, i), p.main),
    other: p.other && target(
      sign.other === 'mirror'
        ? at(sign.keys, sign.motion?.alternate ? (i + 1) % sign.keys.length : i)
        : at(sign.other as Key[], i),
      p.other,
    ),
  }))
  const palms = steps.map((s) => partOf(s.main.points, 'palm'))
  // Bounces in one direction (GRANDMOTHER) are one movement to a camera that is poor at depth.
  const moves: Goal['moves'] = []
  palms.slice(1).forEach((p, i) => {
    const by = sub(p, palms[i])
    const last = moves[moves.length - 1]
    if (last && len(by) > 0.02 && len(last.by) > 0.02 && angle(last.by, by) < 40) Object.assign(last, { to: i + 1, by: add(last.by, by) })
    else moves.push({ from: i, to: i + 1, by })
  })
  return {
    sign,
    steps,
    twoHanded: !!sign.other,
    moves,
    circle: sign.motion?.circle?.plane,
  }
}

// ---- how close is close enough (metres) ----
const REACH: Record<Place, number> = {
  crown: 0.16, forehead: 0.12, temple: 0.11, eye: 0.13, ear: 0.12, nose: 0.1, cheek: 0.1, mouth: 0.11, chin: 0.11, neck: 0.14,
  shoulder: 0.24, chest: 0.22, sideChest: 0.24, farChest: 0.24, belly: 0.29,
  front: 0.41, center: 0.38, low: 0.41, beside: 0.41,
}
const NAMES: Record<Place, string> = {
  crown: 'the top of your head', forehead: 'your forehead', temple: 'your temple', eye: 'your eye', ear: 'your ear', nose: 'your nose',
  cheek: 'your cheek', mouth: 'your mouth', chin: 'your chin', neck: 'your neck', shoulder: 'your shoulder', chest: 'your chest',
  sideChest: 'your chest', farChest: 'your heart', belly: 'your belly', front: 'the space in front of you', center: 'the space in front of you',
  low: 'waist height', beside: 'the space beside your head',
}
export const PARTS: Record<Part, string> = {
  palm: 'palm', back: 'back of your hand', wrist: 'wrist', heel: 'heel of your hand', side: 'index side', edge: 'pinky side',
  knuckles: 'knuckles', tips: 'fingertips', index: 'index fingertip', middle: 'middle fingertip', pinky: 'pinky tip', thumb: 'thumb tip',
}
export const placeName = (l: Loc) => (l.startsWith('other:') ? 'your other hand' : NAMES[l as Place])

const soft = (miss: number) => Math.exp(-0.69 * miss * miss) // 1 at a hit, 0.5 at the edge of tolerance

function poseScore(o: HandObs, t: Target) {
  const palm = angle(o.frame.z, t.frame.z)
  const dir = angle(o.frame.y, t.frame.y)
  return soft(Math.max(palm / TOLERANCE.palm, dir / TOLERANCE.dir) * 0.75 + Math.min(palm / TOLERANCE.palm, dir / TOLERANCE.dir) * 0.25)
}
const mirror = (p: V3): V3 => [-p[0], p[1], p[2]]

function placeScore(o: HandObs, t: Target, other?: HandObs, otherT?: Target): { score: number; off: V3 } {
  const { loc, part } = t.key
  const at = partOf(o.points, part)
  if (loc.startsWith('other:')) {
    // Signing one-handed: the other hand is imagined, so be generous about where it is.
    if (!otherT) {
      const off: V3 = [t.part[0] - at[0], t.part[1] - at[1], 0]
      return { score: soft(len(off) / 0.3), off }
    }
    if (!other) return { score: 0, off: [0, 0, 0] }
    // Compare where the hands are relative to each other, seen from the front.
    const p = loc.slice(6) as Part
    const want = sub(t.part, mirror(partOf(otherT.points, p)))
    const have = sub(at, mirror(partOf(other.points, p)))
    const off: V3 = [want[0] - have[0], want[1] - have[1], 0]
    return { score: soft(len(off) / 0.14), off }
  }
  const off: V3 = [t.part[0] - at[0], t.part[1] - at[1], 0]
  return { score: soft(len(off) / REACH[loc as Place]), off }
}

/** Letters that differ only in where the hand points. */
const TURNED = ['GQ', 'HU', 'KP']
/** Letters that take "an". */
export const AN = 'AEFHILMNORSX'

/** Shapes the camera mixes up. A learner's shape must fit its target about as well as these. */
const LOOKALIKES = [
  ['A', 'S', 'T', 'N', 'M', 'E', 'thumb'],
  ['X', 'T', '1', 'S', 'D', 'G'],
  ['U', 'V', 'R', 'K', '3'],
  ['C', 'O', 'F', 'E', 'D', '8', 'flat'],
  ['B', '4', '5', 'W', '7', '8', 'F', 'flat'],
  ['I', 'Y', 'S', 'ILY'],
  ['L', 'G', '1', '3'],
]
const rivals = (shape: string) => [...new Set(LOOKALIKES.filter((l) => l.includes(shape)).flat())].filter((x) => x !== shape)

const blendFeatures = (a: HandFeatures, b: HandFeatures, k: number): HandFeatures => {
  const m = <T extends number[]>(x: T, y: T) => x.map((v, i) => v + (y[i] - v) * k) as T
  return {
    mcp: m(a.mcp, b.mcp), pip: m(a.pip, b.pip), lean: m(a.lean, b.lean), tip: m(a.tip, b.tip), ip: m(a.ip, b.ip),
    touch: m(a.touch, b.touch), mid: m(a.mid, b.mid), cross: a.cross + (b.cross - a.cross) * k, gap: m(a.gap, b.gap),
  }
}

interface Cell {
  q: number
  shape: number
  palm: number
  place: number
}

/** How far apart the two hands look, seen from the front. */
const apart = (a: HandObs, b: HandObs) => Math.hypot(a.palm[0] + b.palm[0], a.palm[1] - b.palm[1])

function look(step: Step, main?: HandObs, other?: HandObs, k = 1): Cell {
  if (!main) return { q: 0, shape: 0, palm: 0, place: 0 }
  let shape = scoreShape(main.features, SHAPES[step.main.key.shape]).score
  let palm = poseScore(main, step.main)
  let place = placeScore(main, step.main, other, step.other).score
  if (step.other) {
    if (!other) return { q: 0.02, shape: shape * 0.5, palm: palm * 0.5, place: 0 }
    // The supporting hand is judged more kindly: it is often half hidden.
    const kind = (v: number) => 0.45 + 0.55 * v
    shape *= kind(scoreShape(other.features, SHAPES[step.other.key.shape]).score)
    palm *= kind(poseScore(other, step.other))
    if (!step.main.key.loc.startsWith('other:')) place *= kind(placeScore(other, step.other).score)
  }
  // The scores are bell curves, so a power widens them: k = 1 / ease².
  // Handshape loosens least: it is what tells most signs apart.
  shape **= Math.sqrt(k) * 0.8
  palm **= k
  place **= k
  return { q: Math.cbrt(shape * palm * place), shape, palm, place }
}

/** Pick the hand the learner is signing with. One-handed signs may be made with either. */
function handsOf(o: Obs, leftHanded: boolean, two: boolean): [HandObs?, HandObs?] {
  const [main, other] = leftHanded ? [o.left, o.right] : [o.right, o.left]
  if (!two && !main && other) return [other, undefined]
  return [main, other]
}

const say = (v: V3, leftHanded: boolean): string => {
  const [x, y] = v
  if (Math.abs(y) > Math.abs(x)) return y > 0 ? 'higher' : 'lower'
  const toContra = x > 0
  return toContra !== leftHanded ? 'to your left' : 'to your right'
}
const facing = (z: V3, leftHanded: boolean): string => {
  const a = z.map(Math.abs)
  if (a[1] >= a[0] && a[1] >= a[2]) return z[1] > 0 ? 'up' : 'down'
  if (a[2] >= a[0]) return z[2] > 0 ? 'away from you' : 'towards you'
  return z[0] > 0 !== leftHanded ? 'to your left' : 'to your right'
}

/** How well a verdict fits, counting its weakest part most. */
const fit = ({ scores: { shape = 0, palm = 0, place = 0, move = 1 }, overall }: Verdict) => 0.5 * overall + 0.5 * Math.min(shape, palm, place, move)

/**
 * Watches a stream of observations and judges it against one sign.
 *
 * A sign is a short list of key poses. We look for the best in-order match of those
 * poses in the last few seconds, then score each parameter on the matched frames and
 * the movement on the path between them.
 */
export class Coach {
  readonly goal: Goal
  private frames: { o: Obs; main?: HandObs; other?: HandObs; cells: Cell[] }[] = []
  private held = 0
  /** Smoothed handshape, for signs that are nothing but a handshape. */
  private calm?: HandFeatures
  private best: Verdict | undefined

  /** The letter to spell, if it is one that stands still. */
  private readonly letter?: string
  private readonly eye = new LetterEye()
  private odds?: number[]

  private readonly k: number
  private readonly rivals: Coach[]
  private pending?: { v: Verdict; t: number }

  /**
   * @param ease how much further off still counts: 1 is standard, 1.1 suits small or stiff hands
   * @param oneHand the learner has only one hand free, so judge that one alone
   * @param rivals signs this one must beat, because only one part tells them apart
   */
  constructor(sign: Sign, private leftHanded = false, ease = 1, oneHand = false, rivals: Sign[] = []) {
    this.rivals = rivals.map((r) => new Coach(r, leftHanded, ease, oneHand))
    this.k = 1 / (ease * ease)
    const goal = goalFor(sign)
    if (sign.topic === 'letters' && LETTERS.includes(sign.gloss)) this.letter = sign.gloss
    this.goal = oneHand ? { ...goal, twoHanded: false, steps: goal.steps.map(({ main }) => ({ main })) } : goal
  }

  reset() {
    this.frames = []
    this.held = 0
    this.calm = undefined
    this.best = undefined
    this.pending = undefined
    this.rivals.forEach((r) => r.reset())
  }
  /** The best attempt so far, for logging what was hard. */
  get bestVerdict() {
    return this.best
  }

  push(o: Obs): Verdict {
    const { steps, twoHanded } = this.goal
    const [main, other] = handsOf(o, this.leftHanded, twoHanded)
    // One picture can catch a finger badly, so read the fingers together with the picture before.
    const before = this.frames[this.frames.length - 1]
    const steady = main && before?.main && o.t - before.o.t < 0.2 ? { ...main, features: blendFeatures(before.main.features, main.features, 0.5) } : main
    // In MEET or MORE one hand often hides the other. Judge the one we see, as long as both were there.
    const lost = twoHanded && main && !other ? this.frames.findLast((f) => f.main && f.other && o.t - f.o.t < TOLERANCE.behind) : undefined
    const hidden = !!lost && apart(lost.main!, lost.other!) < TOLERANCE.covers
    const cells = steps.map((s) => look(hidden ? { main: s.main } : s, steady, other, this.k))
    if (hidden) for (const c of cells) c.q *= 0.8
    if (this.letter) this.read(main, o.t, cells[0])
    else if (main && this.isStill) {
      this.calm = this.calm ? blendFeatures(this.calm, main.features, 0.3) : main.features
      const id = steps[0].main.key.shape
      const mine = scoreShape(this.calm, SHAPES[id]).score
      const rival = Math.max(0, ...rivals(id).map((x) => scoreShape(this.calm!, SHAPES[x]).score))
      cells[0].shape = mine ** Math.sqrt(this.k) * clamp(1 - Math.max(0, rival - mine - 0.03) * 2.2)
      cells[0].q = Math.cbrt(cells[0].shape * cells[0].palm * cells[0].place)
    } else if (main) {
      // Key poses are where a sign pauses or turns. A hand rushing past does not count.
      const back = this.frames.findLast((f) => o.t - f.o.t >= 0.08)
      const speed = back?.main ? Math.hypot(main.palm[0] - back.main.palm[0], main.palm[1] - back.main.palm[1]) / (o.t - back.o.t) : 0
      const rush = soft(Math.max(0, speed - TOLERANCE.rush) / TOLERANCE.rush)
      for (const c of cells) c.q *= rush
    }
    this.frames.push({ o, main, other, cells })
    while (this.frames.length && o.t - this.frames[0].o.t > WINDOW) this.frames.shift()
    const v = this.judge()
    if (this.rivals.length) this.compare(v, o)
    if (!this.best || v.overall > this.best.overall) this.best = v
    return v
  }

  /** Letters are read by the network. It knows how a hand is turned, and a letter is a letter wherever it is held. */
  private read(main: HandObs | undefined, t: number, c: Cell) {
    this.odds = this.eye.push(main?.hand, t)
    if (!main || !this.odds) return
    const mine = this.odds[LETTERS.indexOf(this.letter!)]
    // G, H, P and Q point past the camera, where the tracker guesses at the fingers: be kinder there.
    c.shape = c.palm = c.q = (mine ** ('GHPQ'.includes(this.letter!) ? 0.25 : 0.35)) ** this.k
    c.place = 1
  }

  /** A hand on its way to FATHER passes MOTHER. Wait a moment and see which of them it was. */
  private compare(v: Verdict, o: Obs) {
    const rival = Math.max(...this.rivals.map((r) => fit(r.push(o))))
    if (v.pass && (!this.pending || fit(v) > fit(this.pending.v))) this.pending = { v: { ...v }, t: this.pending?.t ?? o.t }
    v.pass = false
    if (!this.pending) return
    // By a clear margin: TODAY is NOW twice, so for a moment both fit alike.
    if (rival > fit(this.pending.v) + 0.03) this.pending = undefined
    else if (o.t - this.pending.t >= 0.4) Object.assign(v, this.pending.v)
  }

  private get isStill() {
    return this.goal.steps.length === 1 && !this.goal.circle
  }

  private judge(): Verdict {
    const { steps, twoHanded } = this.goal
    const F = this.frames
    const now = F[F.length - 1]
    const n = steps.length
    const none = (hint: string): Verdict => ({ pass: false, scores: {}, overall: 0, hint, reached: 0, steps: n })
    if (!now.main) {
      return none(twoHanded && now.other ? 'This sign needs both hands' : 'Raise your hands so the camera can see them')
    }

    // Best in-order match of steps to frames (dynamic programming, small gap between steps).
    const GAP = 0.07
    const score: number[][] = []
    const from: number[][] = []
    for (let j = 0; j < n; j++) {
      score.push([])
      from.push([])
      let bestI = -1
      let k = 0
      for (let i = 0; i < F.length; i++) {
        if (j === 0) {
          score[0][i] = F[i].cells[0].q
          from[0][i] = -1
          continue
        }
        while (k < i && F[i].o.t - F[k].o.t >= GAP) {
          if (bestI < 0 || score[j - 1][k] > score[j - 1][bestI]) bestI = k
          k++
        }
        score[j][i] = bestI < 0 ? 0 : score[j - 1][bestI] + F[i].cells[j].q
        from[j][i] = bestI
      }
    }
    let end = F.length - 1
    for (let i = 0; i < F.length; i++) if (score[n - 1][i] > score[n - 1][end]) end = i
    const match: number[] = []
    for (let j = n - 1, i = end; j >= 0 && i >= 0; i = from[j][i], j--) match.unshift(i)
    if (match.length < n) match.unshift(...Array(n - match.length).fill(0))

    const cells = match.map((i, j) => {
      const c = F[i].cells[j]
      if (this.isStill) return c
      // The clearest look at the fingers is often a moment before or after the hand is in place.
      const close = F.filter((f) => Math.abs(f.o.t - F[i].o.t) < NEARBY && f.cells[j].palm > 0.4 && f.cells[j].place > 0.4)
      return { ...c, shape: Math.max(c.shape, ...close.map((f) => f.cells[j].shape)) }
    })
    // Poses that were only brushed past have a low q; make every score feel that.
    const brushed = Math.min(...cells.map((c) => clamp(c.q / Math.max(0.05, Math.cbrt(c.shape * c.palm * c.place)))))
    const low = (f: (c: Cell) => number) => {
      const v = cells.map(f)
      return 0.6 * Math.min(...v) + (0.4 * v.reduce((a, b) => a + b, 0)) / v.length
    }
    const scores: Verdict['scores'] = { shape: low((c) => c.shape), palm: low((c) => c.palm), place: low((c) => c.place) }
    const move = this.moveScore(match)
    if (move !== undefined) scores.move = move

    let reached = 0
    while (reached < n && cells[reached].q > PASS) reached++

    const gates = (['shape', 'palm', 'place', 'move'] as const).filter((p) => scores[p] !== undefined)
    const worst = gates.reduce((a, b) => (scores[b]! < scores[a]! ? b : a))
    const overall = gates.reduce((s, p) => s + scores[p]!, 0) / gates.length
    let ok = scores[worst]! >= TOLERANCE.part && overall >= (twoHanded ? TOLERANCE.overallBoth : TOLERANCE.overall) && brushed > 0.6

    if (this.isStill) {
      // A still sign has to be held for a moment, not just passed through.
      // In spelling and counting the handshape is all there is, so it has to be right.
      const spelled = this.goal.sign.topic === 'letters' || this.goal.sign.topic === 'numbers'
      const steady = now.cells[0].q > 0.55 && ok && (!spelled || now.cells[0].shape >= PASS)
      const prev = F[F.length - 2]
      this.held = steady && prev ? this.held + (now.o.t - prev.o.t) : 0
      ok = this.held >= 0.45
      const c = now.cells[0]
      Object.assign(scores, { shape: c.shape, palm: c.palm, place: c.place })
    }
    // Get the hand right first; movement only makes sense after that.
    const pose = gates.filter((p) => p !== 'move')
    const weakest = pose.reduce((a, b) => (scores[b]! < scores[a]! ? b : a))
    const fix = scores.move !== undefined && scores[weakest]! >= PASS && scores.move < scores[weakest]! ? 'move' : weakest
    return { pass: ok, scores, overall, worst: scores[fix]! < 0.72 ? fix : undefined, hint: this.hint(fix, match, scores[fix]!), reached, steps: n }
  }

  private moveScore(match: number[]): number | undefined {
    const F = this.frames
    if (this.goal.circle) {
      const now = F[F.length - 1].o.t
      const pts = F.filter((f) => f.main && now - f.o.t < 2.2).map((f) => f.main!.palm)
      if (pts.length < 6) return 0
      const span = (i: 0 | 1) => Math.max(...pts.map((p) => p[i])) - Math.min(...pts.map((p) => p[i]))
      let path = 0
      for (let i = 1; i < pts.length; i++) path += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
      const r = this.goal.sign.motion!.circle!.r
      // Going round means covering ground without drifting away.
      const travel = clamp(path / (r * 4.5))
      const extent = this.goal.circle === 'front' ? Math.min(span(0), span(1)) : Math.max(span(0), span(1))
      // Seen from the front, a circle has to go round. Passing by and coming back does not.
      const round = this.goal.circle === 'front' ? clamp((2.4 * swept(pts)) / (Math.PI * Math.max(r * r * 1.6, (Math.max(span(0), span(1)) / 2) ** 2))) : 1
      return Math.min(round, Math.min(travel, clamp(extent / (r * 0.9))) ** this.k)
    }
    const parts: number[] = []
    this.goal.moves.forEach(({ by: want, from, to }) => {
      const l = len(want)
      if (Math.hypot(want[0], want[1], want[2] * 0.6) < 0.05) return
      // Depth from one camera is a guess, so trust it less, but keep it when it is all there is.
      const flat = Math.hypot(want[0], want[1]) / l
      const trust = flat > 0.55 ? 0.25 : 0.8
      const w: V3 = [want[0], want[1], want[2] * trust]
      const unit = norm(w)
      const far = len(w)
      // The best-looking frames are rarely the two ends of a movement, so look at every
      // pair of frames that are close to the start pose and the end pose.
      const near = (j: number) => {
        const bar = F[match[j]].cells[j].q * 0.6
        return F.filter((f) => f.main && f.cells[j].q >= bar)
      }
      const ends = near(to)
      let best = 0
      for (const p of near(from)) {
        for (const q of ends) {
          if (q.o.t - p.o.t < 0.07) continue
          const m = sub(q.main!.palm, p.main!.palm)
          const h: V3 = [m[0], m[1], m[2] * trust]
          const along = dot(h, unit) / far / (flat > 0.55 ? 0.55 : 0.45)
          if (along <= best) continue
          best = Math.max(best, clamp(along) * soft(Math.max(0, angle(h, w) - 25) / 45))
        }
      }
      parts.push(best)
    })
    return parts.length ? Math.min(...parts) ** this.k : undefined
  }

  private hint(p: 'shape' | 'palm' | 'place' | 'move', match: number[], s: number): string {
    if (s >= 0.72) return this.goal.steps.length === 1 && !this.goal.circle ? 'Hold it there' : 'Looking good, keep going'
    const F = this.frames
    const now = F[F.length - 1]
    // Talk about the step that is weakest right now.
    const key = p === 'move' ? 'q' : p
    let j = 0
    match.forEach((i, k) => {
      if (F[i].cells[k][key] < F[match[j]].cells[j][key]) j = k
    })
    const step = this.goal.steps[j]
    const f = F[match[j]].main ? F[match[j]] : now
    if (this.letter && this.odds) {
      const best = LETTERS[this.odds.indexOf(Math.max(...this.odds))]
      const { score, hint } = scoreShape(f.main!.features, SHAPES[step.main.key.shape])
      // H is a U on its side. For those the fingers are right and the direction is not.
      const turned = TURNED.some((pair) => pair.includes(best) && pair.includes(this.letter!))
      if (!turned) return score < PASS || best === this.letter ? hint : `I see ${AN.includes(best) ? 'an' : 'a'} ${best}`
      return `Point your hand ${facing(step.main.frame.y, this.leftHanded)}`
    }
    if (p === 'shape') return scoreShape(f.main!.features, SHAPES[step.main.key.shape]).hint
    if (p === 'palm') {
      const bad = angle(f.main!.frame.z, step.main.frame.z) >= angle(f.main!.frame.y, step.main.frame.y) * 0.9
      return bad ? `Turn your palm to face ${facing(step.main.frame.z, this.leftHanded)}` : `Point your hand ${facing(step.main.frame.y, this.leftHanded)}`
    }
    if (p === 'place') {
      if (step.other && !f.other) return 'Bring your other hand in too'
      const { off } = placeScore(f.main!, step.main, f.other, step.other)
      const { loc, part } = step.main.key
      return len(off) > 0.16 && !loc.startsWith('other:')
        ? `Bring your ${PARTS[part]} to ${placeName(loc)}`
        : `Move your hand a little ${say(off, this.leftHanded)}`
    }
    if (this.goal.circle) return 'Keep the circle going, a bit bigger'
    const big = this.goal.moves.reduce((a, b) => (len(b.by) > len(a) ? b.by : a), [0, 0, 0] as V3)
    const a = big.map(Math.abs)
    return a[2] > a[0] && a[2] > a[1]
      ? `Now move your hand ${big[2] > 0 ? 'forward' : 'back towards you'}`
      : `Now move your hand ${say(big, this.leftHanded).replace('higher', 'up').replace('lower', 'down')}`
  }
}

/** Area swept around the middle of a path. Large for a circle, next to nothing for back-and-forth. */
export function swept(pts: V3[]): number {
  const [x, y] = [0, 1].map((i) => pts.reduce((s, p) => s + p[i], 0) / pts.length)
  let area = 0
  for (let i = 1; i < pts.length; i++) area += ((pts[i - 1][0] - x) * (pts[i][1] - y) - (pts[i][0] - x) * (pts[i - 1][1] - y)) / 2
  return Math.abs(area)
}
