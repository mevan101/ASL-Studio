import { voiceDir, voiceFile } from '../core/voice'
import { get, type Profile, set } from '../state/store'

/**
 * Optional sound. ASL needs none, so it starts switched off, nothing in the app depends on
 * it, and it never says an answer before the learner has given one. The words are recordings
 * served with the app (see scripts/voice.py), one voice for each age mode, and nothing is
 * sent anywhere. The short tones are made on the device.
 */
export type Sound = Profile['sound']

let audio: AudioContext | undefined
/** Browsers keep this silent until the first tap, so every use tries to wake it. */
function context() {
  audio ??= new AudioContext()
  if (audio.state !== 'running') void audio.resume().catch(() => {})
  return audio
}
// Somebody who left sound on last time: Safari only wakes audio from inside a tap.
if (typeof window !== 'undefined') {
  addEventListener('pointerup', () => {
    if (get().sound !== 'off') try { context() } catch { /* no audio on this device */ }
  })
}

// ---- voice ----
const clips = new Map<string, Promise<AudioBuffer>>()
function clip(text: string) {
  const { voice, age } = get()
  const file = voiceDir(voice === 'match' ? age : voice) + voiceFile(text)
  let c = clips.get(file)
  if (!c) {
    c = fetch(`./voice/${file}`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`No recording of "${text}"`))))
      .then((b) => context().decodeAudioData(b))
    // Offline for a moment is no reason to stay silent for good.
    c.catch(() => clips.delete(file))
    clips.set(file, c)
  }
  return c
}
let playing: AudioBufferSourceNode | undefined
/** Counts requests, so a slow download never talks over something newer. */
let turn = 0
export const hush = () => {
  turn++
  playing?.stop()
  playing = undefined
}
async function utter(text: string, more: string[] = []) {
  hush()
  const mine = turn
  try {
    const ctx = context()
    const buffer = await clip(text)
    if (mine !== turn) return
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.connect(ctx.destination)
    src.onended = () => {
      if (playing !== src) return
      playing = undefined
      if (more.length) void utter(more[0], more.slice(1))
    }
    src.start()
    playing = src
  } catch {
    /* no audio, or no connection: the words are on the screen as well */
  }
}
/** Say it if the learner has switched sound on. */
export const say = (text: string) => {
  if (get().sound !== 'off') void utter(text)
}
/** Several recordings, one after the other. */
export const sayAll = (lines: string[]) => {
  if (get().sound !== 'off' && lines.length) void utter(lines[0], lines.slice(1))
}
/** The learner pressed a button that says "say it out loud". */
export const sayNow = (text: string) => void utter(text)
let coached = 0
/** The coach's hint, spoken, so you can keep your eyes on your hands. Never more than one every four seconds. */
export const sayHint = (text: string) => {
  const p = get()
  if (p.sound === 'off' || !p.hints || !text || playing || Date.now() - coached < 4000) return
  coached = Date.now()
  void utter(text)
}

// ---- tones ----
const NOTES = {
  tick: [[660, 0, 0.05]],
  go: [[990, 0, 0.12]],
  good: [[660, 0, 0.1], [880, 0.09, 0.18]],
  miss: [[260, 0, 0.16]],
  win: [[523, 0, 0.12], [659, 0.11, 0.12], [784, 0.22, 0.12], [1047, 0.33, 0.35]],
} satisfies Record<string, [hz: number, at: number, long: number][]>
export function tone(name: keyof typeof NOTES) {
  if (get().sound !== 'all') return
  try {
    const audio = context()
    for (const [hz, at, long] of NOTES[name]) {
      const t = audio.currentTime + at
      const o = audio.createOscillator()
      const g = audio.createGain()
      o.type = 'triangle'
      o.frequency.value = hz
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.16, t + 0.01)
      g.gain.exponentialRampToValueAtTime(0.001, t + long)
      o.connect(g).connect(audio.destination)
      o.start(t)
      o.stop(t + long + 0.02)
    }
  } catch {
    /* no audio on this device */
  }
}

/** Browsers only allow sound after a tap, so switching it on also makes the first one. */
export function setSound(sound: Sound) {
  set({ sound })
  if (sound === 'off') return hush()
  tone('good')
  say('Sound is on')
}
