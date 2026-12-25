import { type Memory, type Profile, SETTINGS } from './store'

const both = <T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T, y: T) => T) => {
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) out[k] = Object.hasOwn(out, k) ? pick(out[k], v) : v
  return out
}
const most = (a: Record<string, number>, b: Record<string, number>) => both(a, b, Math.max)
const sum = (d: Record<string, number>) => Object.values(d).reduce((a, b) => a + b, 0)
/** The device that saw a sign more often knows more about it. */
const wiser = (a: Memory, b: Memory) => (b.seen > a.seen || (b.seen === a.seen && b.due > a.due) ? b : a)

/**
 * Two devices of one person, made into one. Nobody loses a finished lesson, whichever was
 * used last, and doing it twice changes nothing. `mine` is this device: its camera, sound
 * and name stay as they are. Erasing on one device erases on the other.
 */
export function merge(mine: Profile, theirs: Profile): Profile {
  const here = { name: mine.name, camera: mine.camera, mirror: mine.mirror, sound: mine.sound, hints: mine.hints, voice: mine.voice }
  if (theirs.wiped > mine.wiped) return { ...theirs, ...here }
  if (mine.wiped > theirs.wiped) return mine
  const newer = theirs.settled > mine.settled ? theirs : mine
  const settings = Object.fromEntries(SETTINGS.map((k) => [k, newer[k]]))
  const days = most(mine.days, theirs.days)
  return {
    ...mine, ...settings, settled: newer.settled, days,
    started: mine.started || theirs.started,
    // Every point belongs to a day, so days from both devices add up.
    xp: Math.max(mine.xp, theirs.xp, sum(days)),
    lessons: both(mine.lessons, theirs.lessons, (a, b) => ({ stars: Math.max(a.stars, b.stars) as 1 | 2 | 3, at: Math.max(a.at, b.at) })),
    memory: both(mine.memory, theirs.memory, wiser),
    parts: both(mine.parts as Record<string, { ok: number; fix: number }>, theirs.parts as Record<string, { ok: number; fix: number }>, (a, b) => (b.ok + b.fix > a.ok + a.fix ? b : a)),
    best: most(mine.best, theirs.best),
  }
}

/** What goes to the account: progress and settings. The learner's name and their device's choices stay here. */
export function packed(p: Profile): string {
  const { name: _n, camera: _c, mirror: _m, sound: _s, hints: _h, voice: _v, ...rest } = p
  return JSON.stringify(rest, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v))
}
