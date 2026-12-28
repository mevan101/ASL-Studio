import { ArrowRight, Check, Copy, HandWaving, X } from '@phosphor-icons/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Paper, Unit } from '../data/course'
import type { Exercise } from '../data/exercises'
import { ENGLISH_IDIOM, IDIOM } from '../data/idioms'
import { said, SIGNS } from '../data/signs'
import { applause } from '../signer/applause'
import { addXp, mode, remember } from '../state/store'
import { buzz, Button, Stars } from '../ui/bits'
import { go } from '../ui/route'
import { Confetti } from '../ui/Confetti'
import { NoCam } from '../ui/Me'
import { Cast, SignerView } from '../ui/SignerView'
import { Sticker } from '../ui/Stickers'
import { SoundButton } from '../ui/SoundButton'
import { hush, say, tone } from '../ui/sound'
import { ExerciseView, type Result } from './Exercises'

const signOf = (e: Exercise) => ('sign' in e ? e.sign : undefined)
/** The English for what was just signed. Only spoken once the question has been answered. */
const spoken = (e: Exercise): string | undefined =>
  'sentence' in e ? e.sentence.en : 'word' in e ? e.word : e.kind === 'idiom' ? IDIOM[e.id].en : e.kind === 'english' ? ENGLISH_IDIOM[e.id].means
  : e.kind === 'face' ? e.en : e.kind === 'watch' || e.kind === 'pick' ? undefined : signOf(e) && said(SIGNS[signOf(e)!])

export interface Summary {
  /** Right at the first try, per exercise that asked something. */
  first: boolean[]
  stars: 1 | 2 | 3
  xp: number
}

interface End {
  next?: { label: string; path: string }
  /** Text the learner can copy to show friends. */
  share?: string
  /** The unit this lesson completed. */
  sticker?: Unit
}
const opened = Date.now()
let rested = opened

/** Runs a list of exercises; missed ones come back at the end. */
export function Player({ exercises, title, paper, cast, home = '', onFinish }: {
  exercises: Exercise[]
  title: string
  paper: Paper
  cast: number
  /** Where the close button goes. */
  home?: string
  onFinish?: (s: Summary) => End | void
}) {
  const [queue, setQueue] = useState(exercises)
  const [at, setAt] = useState(0)
  const [result, setResult] = useState<Result>()
  const [noCam, setNoCam] = useState(false)
  const [end, setEnd] = useState<Summary & End>()
  const tally = useRef({ xp: 0, missed: 0, first: [] as boolean[], again: new Set<Exercise>() })
  /** Right answers in a row, at the first try. */
  const [run, setRun] = useState(0)
  const main = useRef<HTMLElement>(null)
  const ex = queue[at]
  const passive = ex && (ex.kind === 'note' || ex.kind === 'watch')

  const settle = useCallback((r: Result) => {
    setResult((old) => {
      if (old) return old
      return r
    })
  }, [])

  // Book the result exactly once per exercise.
  const booked = useRef(-1)
  useEffect(() => {
    if (!result || booked.current === at) return
    booked.current = at
    const t = tally.current
    const id = signOf(ex)
    if (result.right) t.xp += 2
    if (result.right !== null) setRun((n) => (result.right && !t.again.has(ex) ? n + 1 : 0))
    if (result.right !== null) tone(result.right ? 'good' : 'miss')
    const text = spoken(ex)
    if (text) say(text)
    if (result.right !== null && !t.again.has(ex)) t.first.push(result.right)
    else if (result.right === null) t.first.push(false)
    if (id && result.right !== null) remember(id, result.right)
    // Signed it alone already: no need to be tested on the same thing next.
    if (ex.kind === 'watch' && result.right) {
      setQueue((q) => q.filter((x, i) => !(i === at + 1 && x.kind === 'sign' && x.sign === ex.sign && !x.recall)))
    }
    if (result.right === false) {
      t.missed++
      buzz([20, 60, 20])
      if (!t.again.has(ex)) {
        // One more chance now; after that it is a job for spaced review.
        const copy = { ...ex }
        t.again.add(copy)
        setQueue((q) => [...q, copy])
      }
    }
  }, [result, at, ex])

  const next = useCallback(() => {
    if (at + 1 < queue.length) {
      setAt(at + 1)
      setResult(undefined)
      return
    }
    const t = tally.current
    const s: Summary = { stars: t.missed === 0 ? 3 : t.missed < 3 ? 2 : 1, xp: t.xp + 10, first: t.first }
    addXp(s.xp)
    tone('win')
    setEnd({ ...s, ...(onFinish?.(s) ?? {}) })
  }, [at, queue.length, onFinish])

  useEffect(() => hush, [])
  useEffect(() => {
    main.current?.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [at, end])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      // Holding a key a little too long must not skip the next steps.
      if (e.repeat) return
      if (e.key === 'Escape') go(home)
      if (e.key === 'Enter' && (result || passive) && !end && !el.closest('button, a, select')) {
        e.preventDefault()
        next()
      }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [result, passive, next, end, home])

  return (
    <Cast value={cast}>
      <div className={`player paper-${paper}`}>
        <header className="player-top">
          <a className="icon-btn" href={`#/${home}`} aria-label="Leave this lesson"><X size={24} weight="bold" /></a>
          <div className="progress" role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={end ? queue.length : at}>
            <span style={{ transform: `scaleX(${end ? 1 : (at + (result ? 1 : 0)) / queue.length})` }} />
          </div>
          <SoundButton />
        </header>
        <main ref={main} tabIndex={-1} className="player-main">
          {end ? (
            <Applause title={title} exercises={exercises} end={end} home={home} />
          ) : (
            <div className="player-ex" key={at}>
              <NoCam value={noCam}><ExerciseView ex={ex} result={result} settle={settle} noCam={noCam} onNoCam={() => setNoCam(true)} next={next} /></NoCam>
            </div>
          )}
        </main>
        {!end && result && (
          <footer className="dock" data-state={result.right === null ? 'skip' : result.right ? 'right' : 'wrong'}>
            <div className="dock-in">
              <div role="status" className="dock-say">
                    <span className="dock-icon" aria-hidden>
                      {result.right ? <HandWaving size={30} weight="fill" /> : result.right === null ? <ArrowRight size={28} weight="bold" /> : <X size={28} weight="bold" />}
                    </span>
                    <div>
                      <strong>{result.title}{result.right && run >= 3 && <span className="run" key={run}>{run} in a row</span>}</strong>
                      {result.detail && <p>{result.detail}</p>}
                    </div>
              </div>
              <Button onClick={next}>Continue</Button>
            </div>
          </footer>
        )}
      </div>
    </Cast>
  )
}

/** The whole cast gives you Deaf applause. */
function Applause({ title, exercises, end, home }: {
  title: string
  exercises: Exercise[]
  end: Summary & End
  home: string
}) {
  const claps = useMemo(() => mode().cast.map((_, i) => applause(i * 0.37)), [])
  const [copied, setCopied] = useState(false)
  const [rest] = useState(() => {
    const m = mode().rest
    if (!m || Date.now() - rested < m * 60_000) return 0
    rested = Date.now()
    return m
  })
  const signs = [...new Set(exercises.map(signOf).filter((s): s is string => !!s))]
  return (
    <div className="applause">
      <Confetti />
      <div className="applause-text">
        <h1>{title}: done!</h1>
        <p className="lede">This is applause in ASL: hands up, and twist. Wave back.</p>
        <p className="applause-score"><Stars n={end.stars} /> <span>{end.xp} XP</span></p>
        {signs.length > 0 && (
          <p className="applause-signs">
            <Check size={18} weight="bold" aria-hidden /> You practised {signs.slice(0, 8).map((s) => said(SIGNS[s])).join(', ')}{signs.length > 8 && ' and more'}.
          </p>
        )}
        {end.sticker && (
          <a className={`sticker-new paper-${end.sticker.paper}`} href="#/you">
            <Sticker unit={end.sticker} />
            <span><b>New sticker: {end.sticker.title}</b>You finished every lesson in it. See your collection.</span>
          </a>
        )}
        {rest > 0 && <p className="hook">You have been signing for a while. Shake out your hands, get a drink and come back later.</p>}
        <div className="row">
          {end.share && (
            <Button icon={Copy} onClick={() => navigator.clipboard?.writeText(end.share!).then(() => setCopied(true), () => {})}>{copied ? 'Copied' : 'Copy my result'}</Button>
          )}
          {end.next && <Button onClick={() => go(end.next!.path)}>{end.next.label}</Button>}
          <Button kind={end.next || end.share ? 'soft' : 'main'} onClick={() => go(home)}>{home ? 'Go back' : 'Back to lessons'}</Button>
        </div>
      </div>
      <div className="applause-cast" aria-hidden>
        {claps.map((t, i) => <SignerView key={i} timeline={t} who={i} fixed yaw={(2 - i) * 7} />)}
      </div>
    </div>
  )
}
