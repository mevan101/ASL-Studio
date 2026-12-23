import { ArrowRight, Check, HandWaving, X } from '@phosphor-icons/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Paper } from '../data/course'
import type { Exercise } from '../data/exercises'
import { said, SIGNS } from '../data/signs'
import { applause } from '../signer/applause'
import { addXp, CAST, remember } from '../state/store'
import { buzz, Button, Stars } from '../ui/bits'
import { go } from '../ui/route'
import { Cast, SignerView } from '../ui/SignerView'
import { ExerciseView, type Result } from './Exercises'

const signOf = (e: Exercise) => ('sign' in e ? e.sign : undefined)

export interface Summary {
  stars: 1 | 2 | 3
  xp: number
}

/** Runs a list of exercises; missed ones come back at the end. */
export function Player({ exercises, title, paper, cast, home = '', onFinish }: {
  exercises: Exercise[]
  title: string
  paper: Paper
  cast: number
  /** Where the close button goes. */
  home?: string
  onFinish?: (s: Summary) => { next?: { label: string; path: string } } | void
}) {
  const [queue, setQueue] = useState(exercises)
  const [at, setAt] = useState(0)
  const [result, setResult] = useState<Result>()
  const [noCam, setNoCam] = useState(false)
  const [end, setEnd] = useState<Summary & { next?: { label: string; path: string } }>()
  const tally = useRef({ xp: 0, missed: 0, again: new Set<Exercise>() })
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
    if (id && result.right !== null) remember(id, result.right)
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
    const s: Summary = { stars: t.missed === 0 ? 3 : t.missed < 3 ? 2 : 1, xp: t.xp + 10 }
    addXp(s.xp)
    setEnd({ ...s, ...(onFinish?.(s) ?? {}) })
  }, [at, queue.length, onFinish])

  useEffect(() => {
    main.current?.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [at, end])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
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
        </header>
        <main ref={main} tabIndex={-1} className="player-main">
          {end ? (
            <Applause title={title} exercises={exercises} end={end} home={home} />
          ) : (
            <div className="player-ex" key={at}>
              <ExerciseView ex={ex} result={result} settle={settle} noCam={noCam} onNoCam={() => setNoCam(true)} next={next} />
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
                      <strong>{result.title}</strong>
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
  end: Summary & { next?: { label: string; path: string } }
  home: string
}) {
  const claps = useMemo(() => CAST.map((_, i) => applause(i * 0.37)), [])
  const signs = [...new Set(exercises.map(signOf).filter((s): s is string => !!s))]
  return (
    <div className="applause">
      <div className="applause-text">
        <h1>{title}: done!</h1>
        <p className="lede">This is applause in ASL: hands up, and twist. Wave back.</p>
        <p className="applause-score"><Stars n={end.stars} /> <span>{end.xp} XP</span></p>
        {signs.length > 0 && (
          <p className="applause-signs">
            <Check size={18} weight="bold" aria-hidden /> You practised {signs.slice(0, 8).map((s) => said(SIGNS[s])).join(', ')}{signs.length > 8 && ' and more'}.
          </p>
        )}
        <div className="row">
          {end.next && <Button onClick={() => go(end.next!.path)}>{end.next.label}</Button>}
          <Button kind={end.next ? 'soft' : 'main'} onClick={() => go(home)}>{home ? 'Go back' : 'Back to lessons'}</Button>
        </div>
      </div>
      <div className="applause-cast" aria-hidden>
        {claps.map((t, i) => <SignerView key={i} timeline={t} who={i} fixed yaw={(2 - i) * 7} />)}
      </div>
    </div>
  )
}
