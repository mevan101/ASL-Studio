import { ArrowsClockwise, ArrowUp, Microphone, Stop } from '@phosphor-icons/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { answer, type Answer, DANGER, HOST, OPENING, sentences, toSigns, type Topic } from '../data/chat'
import type { Line } from '../data/course'
import { SIGNS, said } from '../data/signs'
import { addXp, castOf, get, set, useProfile } from '../state/store'
import { Button, Choice } from '../ui/bits'
import { canListen, listen, type Trouble } from '../ui/listen'
import { SignerView } from '../ui/SignerView'
import { hush, say, sayAll } from '../ui/sound'
import { SoundButton } from '../ui/SoundButton'

type How = 'answer' | 'repeat'
interface Said { who: 'you' | 'they'; line: Line }
const TROUBLE: Record<Trouble, string> = {
  blocked: 'The microphone is blocked. Allow it in your browser, or type instead.',
  nothing: "I didn't hear anything. Tap to talk when you're ready.",
  failed: 'Listening does not work in this browser right now. You can type instead.',
}
const IDEAS = ['How are you?', 'I like cats', 'How do you sign family?', 'I am hungry']

/** Say or type something. The signer answers in ASL, or signs your own words back to you. */
export function LiveTalk() {
  const { age, english, micOk } = useProfile()
  const kids = age === 'kids'
  const me = castOf(age)[HOST].name
  const [how, setHow] = useState<How>('answer')
  const [log, setLog] = useState<Said[]>([{ who: 'they', line: OPENING }])
  const [now, setNow] = useState<{ line: Line; whole: boolean }>({ line: OPENING, whole: true })
  const [take, setTake] = useState(0)
  const [slow, setSlow] = useState(false)
  const [at, setAt] = useState(-1)
  const [text, setText] = useState('')
  const [heard, setHeard] = useState('')
  const [note, setNote] = useState('')
  const [asking, setAsking] = useState(false)
  /** The microphone comes back after every answer until you stop it. */
  const [live, setLive] = useState(false)
  const [hearing, setHearing] = useState(false)
  const mind = useRef<{ asked?: Topic; used: string[] }>({ asked: OPENING.asked, used: [OPENING.en] })
  const stop = useRef<() => void>(undefined)
  const list = useRef<HTMLOListElement>(null)

  const show = useCallback((line: Line, whole: boolean, isSlow = false) => {
    setNow({ line, whole })
    setSlow(isSlow)
    setAt(-1)
    setTake((n) => n + 1)
    if (whole) sayAll(sentences(line.en))
  }, [])

  const tell = (words: string) => {
    const t = words.trim().slice(0, 200)
    setHeard('')
    setText('')
    if (!t) return
    setNote('')
    const mine = toSigns(t)
    if (DANGER.test(t.toLowerCase())) {
      setLive(false)
      setNote('I am only a drawing, but a real person can help you right now. In the US and Canada, call or text 988. Anywhere else, call your local emergency number.')
      return
    }
    addXp(1)
    if (how === 'repeat') {
      setLog((l) => [...l, { who: 'you', line: mine }])
      if (mine.signs.length) show(mine, false)
      return
    }
    const last = [...log].reverse().find((x) => x.who === 'they')!
    const a: Answer = answer(t, { ...mind.current, kids, me })
    if (a.again) {
      setLog((l) => [...l, { who: 'you', line: mine }])
      return show(last.line, true, true)
    }
    mind.current = { asked: a.asked, used: [...mind.current.used, t, ...sentences(a.en)] }
    setLog((l) => [...l, { who: 'you', line: mine }, { who: 'they', line: a }])
    show(a, true)
  }
  const heardIt = useRef(tell)
  useEffect(() => {
    heardIt.current = tell
  })

  const hear = useCallback(() => {
    stop.current?.()
    hush()
    setNote('')
    setHearing(true)
    const over = () => setHearing(false)
    stop.current = listen({
      words: setHeard,
      done: (t) => (over(), heardIt.current(t)),
      trouble: (t) => (over(), setLive(false), setHeard(''), setNote(TROUBLE[t])),
    })
  }, [])
  const quiet = () => {
    stop.current?.()
    setLive(false)
    setHearing(false)
    setHeard('')
  }
  useEffect(() => () => {
    stop.current?.()
    hush()
  }, [])
  useEffect(() => {
    list.current?.lastElementChild?.scrollIntoView({ block: 'nearest' })
  }, [log])

  const start = () => {
    if (!get().micOk) return setAsking(true)
    setLive(true)
    hear()
  }
  const onSign = (i: number) => {
    setAt(i)
    // Your own words were never recorded as a sentence, so they are spoken sign by sign.
    if (i >= 0 && !now.whole && now.line.signs[i]) say(said(SIGNS[now.line.signs[i]]))
  }
  const mic = !kids && canListen()

  return (
    <div className="page live">
      <div className="live-stage paper-turquoise">
        <SignerView signs={now.line.signs} faces={now.line.faces} take={take} speed={slow ? 0.55 : 0.9} play="once" who={HOST} fixed onSign={onSign} onEnd={() => live && !hearing && hear()} label={`The signer, signing: ${now.line.en}`} />
        <ol className="gloss" aria-label="Signs in order">
          {now.line.signs.map((s, i) => <li key={i} aria-current={i === at ? 'step' : undefined}>{SIGNS[s].gloss}</li>)}
        </ol>
        <div className="live-tools">
          <Button kind="soft" icon={ArrowsClockwise} onClick={() => show(now.line, now.whole, true)}>Again, slowly</Button>
          <SoundButton />
        </div>
      </div>
      <div className="live-side">
        <h1>Talk with {me}</h1>
        <Choice label={me} value={how} options={[{ value: 'answer', label: 'Answers me' }, { value: 'repeat', label: 'Signs my words' }]} onChange={setHow} />
        <ol className="talk-log live-log" ref={list} aria-label="Conversation" aria-live="polite">
          {log.map((x, i) => (
            <li key={i}>
              {x.who === 'you'
                ? <b><button type="button" onClick={() => show(x.line, false)} aria-label={`See "${x.line.en}" signed`}>{x.line.en}</button></b>
                : <span><button type="button" onClick={() => show(x.line, true)} aria-label={english ? `See "${x.line.en}" again` : 'See this again'}>{english ? x.line.en : x.line.signs.map((s) => SIGNS[s].gloss).join(' ')}</button></span>}
            </li>
          ))}
          {hearing && <li><b className="live-heard">{heard || 'Listening…'}</b></li>}
        </ol>
        {asking && !micOk ? (
          <div className="live-ask">
            <h2>Before you talk</h2>
            <p>Your browser turns your voice into words. Many browsers send the sound to their maker to do that, for example Chrome to Google and Safari to Apple. ASL Studio never gets or keeps it. Typing stays on your device.</p>
            <div className="row">
              <Button icon={Microphone} onClick={() => { set({ micOk: true }); setAsking(false); setLive(true); hear() }}>Use my voice</Button>
              <Button kind="plain" onClick={() => setAsking(false)}>I'd rather type</Button>
            </div>
          </div>
        ) : (
          <>
            {mic && (live || hearing
              ? <Button icon={Stop} onClick={quiet}>Stop listening</Button>
              : <Button icon={Microphone} onClick={start}>Tap to talk</Button>)}
            <form className="live-type" onSubmit={(e) => (e.preventDefault(), quiet(), tell(text))}>
              <label className="field"><span>{mic ? 'Or type' : 'Type something'}</span><input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} autoComplete="off" enterKeyHint="send" /></label>
              <button type="submit" className="icon-btn" aria-label="Send" disabled={!text.trim()}><ArrowUp size={24} weight="bold" /></button>
            </form>
          </>
        )}
        <p className="live-note" role="status">{note}</p>
        {log.length < 3 && <ul className="tags" aria-label="Ideas">{IDEAS.map((t) => <li key={t}><button type="button" onClick={() => tell(t)}>{t}</button></li>)}</ul>}
        <Choice label="Answers written in" value={english ? 'en' : 'asl'} options={[{ value: 'en', label: 'English' }, { value: 'asl', label: 'Sign names' }]} onChange={(v) => set({ english: v === 'en' })} />
        <p className="live-small">This is practice, not an interpreter. It knows {Object.keys(SIGNS).length} signs and spells the rest. Your own words are signed one by one, and real ASL has a grammar of its own.</p>
      </div>
    </div>
  )
}
