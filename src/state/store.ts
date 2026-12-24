import { useSyncExternalStore } from 'react'
import type { Param } from '../core/grade'
import { type Age, MODES } from '../data/ages'

export interface Memory {
  /** Days until this sign is worth seeing again. */
  gap: number
  /** Epoch ms when it is due. */
  due: number
  seen: number
  missed: number
}
export interface Profile {
  v: 1
  started: boolean
  leftHanded: boolean
  /** Only one hand is free, for example because the other one holds the phone. */
  oneHand: boolean
  camera: 'on' | 'off' | 'ask'
  /** The learner's own picture beside quizzes. */
  mirror: 'small' | 'big' | 'hidden'
  /** Spoken words, or words and tones. Off unless the learner wants it. */
  sound: 'off' | 'words' | 'all'
  /** Read the coach's hints out loud. */
  hints: boolean
  speed: number
  /** For signing "my name is". Stays in this browser like everything else. */
  name: string
  age: Age
  /** Index into the cast, or everyone in turn. */
  signer: number | 'mix'
  goal: number
  xp: number
  /** XP per local day, "2026-01-31". */
  days: Record<string, number>
  lessons: Record<string, { stars: 1 | 2 | 3; at: number }>
  memory: Record<string, Memory>
  /** Which parts of signs the camera coach had to correct. */
  parts: Partial<Record<Param, { ok: number; fix: number }>>
  best: Record<string, number>
}

/** The people you learn with. */
export const castOf = (age: Age) => MODES[age].cast
export const mode = () => MODES[state.age]
export const useMode = () => MODES[useProfile().age]

const KEY = 'asl-studio'
const fresh = (): Profile => ({
  v: 1, started: false, age: 'adults', leftHanded: false, oneHand: false, camera: 'ask', mirror: 'small', sound: 'off', hints: false, speed: 1, name: '', signer: 'mix', goal: 30,
  xp: 0, days: {}, lessons: {}, memory: {}, parts: {}, best: {},
})

const tidy = (p: Profile): Profile => (MODES[p.age] ? p : { ...p, age: 'adults' })
function read(): Profile {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return raw?.v === 1 ? tidy({ ...fresh(), ...raw }) : fresh()
  } catch {
    return fresh()
  }
}
let state = read()
const subs = new Set<() => void>()
/** False when the browser will not let us save (private mode, storage full). */
export let canSave = true

export const get = () => state
export function set(change: Partial<Profile> | ((p: Profile) => Partial<Profile>)) {
  state = { ...state, ...(typeof change === 'function' ? change(state) : change) }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    canSave = true
  } catch {
    canSave = false
  }
  subs.forEach((f) => f())
}
if (typeof window !== 'undefined')
  addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    state = read()
    subs.forEach((f) => f())
  })
export const useProfile = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), get, get)

// ---- days ----
const DAY = 86_400_000
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const dayBefore = (n: number, from = new Date()) => {
  const d = new Date(from)
  d.setDate(d.getDate() - n)
  return dayKey(d)
}
/** Days in a row, counting today if you have practised and otherwise up to yesterday. */
export function streak(days: Record<string, number>, now = new Date()): number {
  let n = 0
  let i = days[dayKey(now)] ? 0 : 1
  while (days[dayBefore(i, now)]) {
    n++
    i++
  }
  return n
}
export function addXp(n: number) {
  set((p) => ({ xp: p.xp + n, days: { ...p.days, [dayKey()]: (p.days[dayKey()] ?? 0) + n } }))
}

// ---- spaced review ----
export function nextMemory(m: Memory | undefined, right: boolean, now = Date.now()): Memory {
  const old = m ?? { gap: 0, due: 0, seen: 0, missed: 0 }
  // Right: 1 day, then 3, 7, 16 … Wrong: back in ten minutes.
  const gap = right ? (old.gap < 0.5 ? 1 : Math.min(180, old.gap * 2.3)) : 0
  // Several right answers in one lesson are one memory, so only stretch the gap once it is due.
  const early = right && old.gap >= 1 && now < old.due
  return early
    ? { ...old, seen: old.seen + 1 }
    : { gap, due: now + (right ? gap * DAY : 10 * 60_000), seen: old.seen + 1, missed: old.missed + (right ? 0 : 1) }
}
export const remember = (id: string, right: boolean) =>
  set((p) => ({ memory: { ...p.memory, [id]: nextMemory(p.memory[id], right) } }))
export const dueSigns = (p: Profile, now = Date.now()) =>
  Object.entries(p.memory).filter(([, m]) => m.due <= now).sort((a, b) => a[1].due - b[1].due).map(([id]) => id)

export function logParts(scores: Partial<Record<Param, number>>) {
  set((p) => {
    const parts = { ...p.parts }
    for (const [k, v] of Object.entries(scores) as [Param, number][]) {
      const o = parts[k] ?? { ok: 0, fix: 0 }
      parts[k] = v >= 0.72 ? { ...o, ok: o.ok + 1 } : { ...o, fix: o.fix + 1 }
    }
    return { parts }
  })
}

export const exportProfile = () => JSON.stringify(state, null, 2)
export function importProfile(text: string): boolean {
  try {
    const p = JSON.parse(text)
    if (p?.v !== 1 || typeof p.xp !== 'number' || typeof p.lessons !== 'object') return false
    set(tidy({ ...fresh(), ...p }))
    return true
  } catch {
    return false
  }
}
export const resetProfile = () => set({ ...fresh() })
