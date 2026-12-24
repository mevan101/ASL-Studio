import type { Param } from '../core/grade'
import { CHANGES, type Know, type Lesson, type Note, type Sentence, SENTENCES } from './course'
import { ENGLISH_IDIOM, IDIOM } from './idioms'
import { SIGN_LIST, SIGNS } from './signs'
import type { Story } from './stories'

export type Exercise =
  | { kind: 'note'; note: Note }
  | { kind: 'watch'; sign: string }
  | { kind: 'meaning'; sign: string; options: string[] }
  | { kind: 'pick'; sign: string; options: string[] }
  /** Sign it to the camera. `recall` hides the demo until asked. */
  | { kind: 'sign'; sign: string; recall: boolean }
  | { kind: 'change'; a: string; b: string; answer: Exclude<Param, 'face'> }
  | { kind: 'read'; word: string }
  | { kind: 'spell'; word: string }
  | { kind: 'sentence'; sentence: Sentence; options: string[] }
  | { kind: 'order'; sentence: Sentence; tiles: string[] }
  /** Sign a whole sentence to the camera. */
  | { kind: 'perform'; sentence: Sentence }
  /** What does this ASL idiom mean? */
  | { kind: 'idiom'; id: string; options: string[] }
  /** Put an English idiom into ASL. */
  | { kind: 'english'; id: string; options: string[] }
  /** About Deaf life: what would you do? */
  | { kind: 'know'; know: Know; options: string[] }
  | { kind: 'story'; story: Story; seed: number }
  | { kind: 'face'; en: string; want: 'up' | 'down'; signs: string[] }

export type Rng = () => number
export const rng = (seed: number): Rng => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const shuffle = <T,>(list: T[], r: Rng): T[] => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Signs written out by convention; spelled words get hyphens. */
export const glossOf = (signs: string[]) =>
  signs.map((s, i) => (/^letter_/.test(s) && /^letter_/.test(signs[i - 1] ?? '') ? '-' : i ? ' ' : '') + SIGNS[s].gloss).join('')

/** Wrong answers worth thinking about: same topic first, and never a synonym. */
export function distractors(id: string, n: number, r: Rng, prefer: string[] = []): string[] {
  const s = SIGNS[id]
  const ok = (x: string) => x !== id && !SIGNS[x].en.some((e) => s.en.includes(e))
  const near = CHANGES.filter((c) => c[0] === id || c[1] === id).map((c) => (c[0] === id ? c[1] : c[0])).filter((x) => SIGNS[x].topic === s.topic)
  const same = SIGN_LIST.filter((x) => x.topic === s.topic).map((x) => x.id)
  const pool = [...near, ...shuffle(prefer, r).filter((x) => SIGNS[x].topic === s.topic), ...shuffle(same, r), ...shuffle(SIGN_LIST.filter((x) => !['letters', 'numbers'].includes(x.topic)).map((x) => x.id), r)]
  return [...new Set(pool.filter(ok))].slice(0, n)
}
export const meaning = (id: string, r: Rng, prefer?: string[], wrong = 3): Exercise => ({
  kind: 'meaning', sign: id, options: shuffle([id, ...distractors(id, wrong, r, prefer)], r),
})
export const pick = (id: string, r: Rng, prefer?: string[], wrong = 2): Exercise => ({
  kind: 'pick', sign: id, options: shuffle([id, ...distractors(id, wrong, r, prefer)], r),
})
export function order(s: Sentence, r: Rng): Exercise {
  const extra = distractors(s.signs[s.signs.length - 1], 1, r)
  let tiles = shuffle([...s.signs, ...extra], r)
  // Never hand over the answer.
  if (s.signs.every((x, i) => tiles[i] === x)) tiles = [...tiles.slice(1), tiles[0]]
  return { kind: 'order', sentence: s, tiles }
}
export const FACES: Extract<Exercise, { kind: 'face' }>[] = [
  { kind: 'face', en: 'Are you hot?', want: 'up', signs: ['you', 'hot'] },
  { kind: 'face', en: 'Where is home?', want: 'down', signs: ['home', 'where'] },
  { kind: 'face', en: 'Do you like milk?', want: 'up', signs: ['milk', 'you', 'like'] },
  { kind: 'face', en: 'Who is that?', want: 'down', signs: ['there', 'who'] },
]

/** Question Face, the game: does it want brows up or down? */
export const ASKS: [string, 'up' | 'down', string][] = [
  ['Are you tired?', 'up', 'you tired'], ['Who is your teacher?', 'down', 'your teach person who'], ['Do you want water?', 'up', 'you want water'],
  ['Why are you sad?', 'down', 'you sad why'], ['Is your family Deaf?', 'up', 'your family deaf'], ['Where is the bathroom?', 'down', 'bathroom where'],
  ['Do you like school?', 'up', 'school you like'], ['When is the party?', 'down', 'when'], ['Can you help me?', 'up', 'can help_me'],
  ['Which one do you want?', 'down', 'you want which'], ['Are you cold?', 'up', 'you cold'], ['What is your name?', 'down', 'your name what'],
]

/** Three signs, one thing at a time, nothing to read but the word itself. */
function buildYoung(l: Lesson, r: Rng): Exercise[] {
  const out: Exercise[] = l.signs.flatMap((sign): Exercise[] => [{ kind: 'watch', sign }, { kind: 'sign', sign, recall: false }])
  shuffle(l.signs, r).forEach((id, i) => out.push(i % 2 ? pick(id, r, l.signs, 1) : meaning(id, r, l.signs, 2)))
  l.sentences?.forEach((id) => {
    const s = SENTENCES[id]
    // A story lesson has no new signs: watch what happens, then tell it yourself.
    if (!l.signs.length) out.push({ kind: 'sentence', sentence: s, options: shuffle([s.en, ...s.not], r) })
    out.push({ kind: 'perform', sentence: s })
  })
  const known = l.signs.length ? l.signs : (l.sentences ?? []).map((id) => SENTENCES[id].signs[0])
  out.push({ kind: 'sign', sign: shuffle(known, r)[0], recall: true })
  return out
}

export function buildLesson(l: Lesson, seed: number): Exercise[] {
  const r = rng(seed)
  if (l.young) return buildYoung(l, r)
  const out: Exercise[] = []
  if (l.note) out.push({ kind: 'note', note: l.note })

  // Teach in small groups, then test the group straight away.
  const groups: string[][] = []
  for (let i = 0; i < l.signs.length; i += 2) groups.push(l.signs.slice(i, i + 2))
  if (groups.length > 1 && groups[groups.length - 1].length === 1) groups[groups.length - 2].push(...groups.pop()!)
  let asked = 0
  groups.forEach((g) => {
    g.forEach((id) => {
      out.push({ kind: 'watch', sign: id })
      out.push({ kind: 'sign', sign: id, recall: false })
    })
    // Long lessons ask once per group, short ones twice, so none of them drags on.
    shuffle(g, r).slice(0, groups.length > 1 ? 1 : 2).forEach((id) => out.push((asked++ % 2 ? pick : meaning)(id, r, l.signs)))
  })
  l.know?.forEach((know) => out.push({ kind: 'know', know, options: shuffle([know.right, ...know.not], r) }))
  const change = shuffle(CHANGES.filter(([a, b]) => l.signs.includes(a) && (l.signs.includes(b) || l.signs.length < 4)), r)[0]
  if (change) out.push({ kind: 'change', a: change[0], b: change[1], answer: change[2] })
  if (l.faceDrill) out.push(...FACES)
  l.words?.forEach((word, i) => out.push(i % 2 ? { kind: 'spell', word } : { kind: 'read', word }))
  let puzzles = l.signs.length ? 1 : 3
  l.sentences?.forEach((id) => {
    const s = SENTENCES[id]
    out.push({ kind: 'sentence', sentence: s, options: shuffle([s.en, ...s.not], r) })
    if (s.signs.length > 2 && puzzles-- > 0) out.push(order(s, r))
  })
  // One sentence a lesson is signed from start to finish.
  const whole = l.sentences?.map((id) => SENTENCES[id]).filter((s) => s.signs.length > 1 && s.signs.length < 6)
  if (whole?.length) out.push({ kind: 'perform', sentence: whole[Math.floor(r() * whole.length)] })
  l.idioms?.forEach((id) => out.push({ kind: 'idiom', id, options: shuffle([IDIOM[id].en, ...IDIOM[id].not], r) }))
  l.english?.forEach((id) => {
    const e = ENGLISH_IDIOM[id]
    out.push({ kind: 'english', id, options: shuffle([glossOf(e.signs), ...e.not], r) })
  })
  // An idiom without new signs still ends with your own hands.
  const say = shuffle([...(l.idioms ?? []).map((id) => IDIOM[id]), ...(l.english ?? []).map((id) => ENGLISH_IDIOM[id])], r).slice(0, 2)
  if (!l.signs.length) say.forEach((x) => out.push({ kind: 'perform', sentence: { id: x.id, signs: x.signs, en: x.en, not: x.not, faces: x.faces } }))
  // End from memory.
  shuffle(l.signs, r).slice(0, l.signs.length > 4 ? 1 : 2).forEach((id) => out.push({ kind: 'sign', sign: id, recall: true }))
  return out
}

export function buildReview(ids: string[], seed: number, young = false): Exercise[] {
  const r = rng(seed)
  if (young) return ids.flatMap((id, i): Exercise[] => (i % 3 === 0 ? [meaning(id, r, [], 2)] : i % 3 === 1 ? [{ kind: 'sign', sign: id, recall: false }] : [pick(id, r, [], 1)]))
  return ids.flatMap((id, i): Exercise[] => (i % 3 === 0 ? [meaning(id, r)] : i % 3 === 1 ? [{ kind: 'sign', sign: id, recall: true }] : [pick(id, r)]))
}
