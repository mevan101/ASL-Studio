import { useSyncExternalStore } from 'react'
import { get, mode, type Profile, set } from '../state/store'

/**
 * Optional sound. ASL needs none, so it starts switched off, nothing in the app depends on
 * it, and it never says an answer before the learner has given one. Everything is made on
 * the device: the browser's own voices, and a few short tones.
 */
export type Sound = Profile['sound']

// ---- voices ----
const synth = typeof speechSynthesis === 'undefined' ? undefined : speechSynthesis
let voices: SpeechSynthesisVoice[] = []
const subs = new Set<() => void>()
/** Voices arrive late in most browsers, and some systems have none. */
function load() {
  voices = synth?.getVoices().filter((v) => /^en\b/i.test(v.lang.replace('_', '-'))) ?? []
  subs.forEach((f) => f())
}
load()
synth?.addEventListener?.('voiceschanged', load)
export const useVoices = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => voices, () => voices)

/** Voices that work offline first: they also keep the text on this device. */
const best = () =>
  [...voices].sort((a, b) => rank(b) - rank(a))[0]
const rank = (v: SpeechSynthesisVoice) => (v.localService ? 4 : 0) + (/^en[-_]US/i.test(v.lang) ? 2 : 0) + (v.default ? 1 : 0)

/** Only voices that run on this device; a remote one would send the words to a server. */
export const canSpeak = () => !!synth && !!best()?.localService

function utter(text: string) {
  const voice = best()
  if (!synth || !voice?.localService) return
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.voice = voice
  u.lang = voice.lang
  u.rate = mode().speed < 1 ? 0.8 : 0.95
  synth.speak(u)
}
/** Say it if the learner has switched sound on. */
export const say = (text: string) => {
  if (get().sound !== 'off') utter(text.replace(/\s*\(.*?\)/g, ''))
}
/** The learner pressed a button that says "say it out loud". */
export const sayNow = utter
let coached = 0
/** The coach's hint, spoken, so you can keep your eyes on your hands. Never more than one every four seconds. */
export const sayHint = (text: string) => {
  const p = get()
  if (p.sound === 'off' || !p.hints || !text || Date.now() - coached < 4000 || synth?.speaking) return
  coached = Date.now()
  utter(text)
}
export const hush = () => synth?.cancel()

// ---- tones ----
let audio: AudioContext | undefined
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
    audio ??= new AudioContext()
    void audio.resume()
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
