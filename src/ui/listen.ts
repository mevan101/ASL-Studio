/**
 * Speech to text, by the browser itself. Many browsers send the sound to their maker for
 * this (Chrome to Google, Safari to Apple), so the page says so before the first time.
 * Where the browser can do it on the device, we ask for that.
 */
interface Recognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  processLocally?: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}
type Maker = (new () => Recognition) & { available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string> }
const maker = (): Maker | undefined => {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}
export const canListen = () => !!maker()

export type Trouble = 'blocked' | 'nothing' | 'failed'
/** Listens to one sentence. Returns a function that stops it without an answer. */
export function listen(on: { words: (text: string) => void; done: (text: string) => void; trouble: (t: Trouble) => void }): () => void {
  const M = maker()
  if (!M) {
    on.trouble('failed')
    return () => {}
  }
  let over = false
  let r: Recognition | undefined
  const end = (f: () => void) => {
    if (over) return
    over = true
    f()
  }
  void (async () => {
    const local = await M.available?.({ langs: ['en-US'], processLocally: true }).catch(() => '') === 'available'
    if (over) return
    r = new M()
    r.lang = 'en-US'
    r.interimResults = true
    r.continuous = false
    if (local) r.processLocally = true
    let text = ''
    r.onresult = (e) => {
      const all = Array.from(e.results)
      text = all.map((x) => x[0].transcript).join(' ').trim()
      if (over) return
      on.words(text)
      if (all.length && all.every((x) => x.isFinal) && text) end(() => on.done(text))
    }
    r.onerror = ({ error }) => end(() => on.trouble(error === 'not-allowed' || error === 'audio-capture' ? 'blocked' : error === 'no-speech' || error === 'aborted' ? 'nothing' : 'failed'))
    r.onend = () => end(() => (text ? on.done(text) : on.trouble('nothing')))
    try {
      r.start()
    } catch {
      end(() => on.trouble('failed'))
    }
  })()
  return () => {
    over = true
    r?.abort()
  }
}
