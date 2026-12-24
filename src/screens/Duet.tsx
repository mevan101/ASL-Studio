import { ArrowsClockwise, Check, Hand } from '@phosphor-icons/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SIGNS, said, word } from '../data/signs'
import { coachFor } from '../state/coach'
import { useMode, useProfile } from '../state/store'
import { buzz, Button, Choice } from '../ui/bits'
import { CameraPane } from '../ui/CameraPane'
import { Me, useSeesMe } from '../ui/Me'
import { SignerView } from '../ui/SignerView'
import { say, sayHint, tone } from '../ui/sound'
import type { Frame } from '../vision/tracker'
import { type ExerciseProps, PartsList } from './Exercises'

/** Shown this often before the learner joins in. */
const SHOWS = 2
/** Matches side by side with the signer; then once more alone. */
const TOGETHER = 2
/** Without a camera nobody can count matches, so count the signer's. */
const LOOPS = 3
type Phase = 'watch' | 'count' | 'with' | 'alone'
const STEPS: { id: Phase; label: string }[] = [{ id: 'watch', label: 'Watch' }, { id: 'with', label: 'Together' }, { id: 'alone', label: 'On your own' }]

/**
 * Meet a sign: the signer shows it twice and says what it is, you sign it together, then you
 * try alone. Ask to see it again whenever you like. Taking turns between watching and doing
 * teaches movements better than either one by itself (docs/LEARNING.md).
 */
export function Duet({ ex, settle, result }: ExerciseProps<'watch'>) {
  const s = SIGNS[ex.sign]
  const seen = useSeesMe()
  const { leftHanded, oneHand } = useProfile()
  const { ease, patience } = useMode()
  const coach = useMemo(() => coachFor(s.id), [s, leftHanded, oneHand, ease])
  const [phase, setPhase] = useState<Phase>('watch')
  const [show, setShow] = useState({ at: 1, of: SHOWS, then: 'with' as Phase })
  const [loops, setLoops] = useState(1)
  const [count, setCount] = useState(3)
  const [hits, setHits] = useState(0)
  const [hint, setHint] = useState('')
  const [slow, setSlow] = useState(1)
  const [saying, setSaying] = useState(false)
  const [stuck, setStuck] = useState(false)
  const last = useRef({ hint: 0, from: 0, over: false })
  const start = useCallback((p: Phase) => {
    coach.reset()
    last.current.from = 0
    setHint('')
    setLoops(1)
    setStuck(false)
    setPhase(p)
  }, [coach])

  // Three, two, one.
  useEffect(() => {
    if (phase !== 'count') return
    tone(count ? 'tick' : 'go')
    const t = setTimeout(() => (count > 1 ? setCount(count - 1) : start(show.then)), 750)
    return () => clearTimeout(t)
  }, [phase, count, show.then, start])
  useEffect(() => {
    if (phase !== 'with' && phase !== 'alone') return
    const t = setTimeout(() => setStuck(true), patience * 1000)
    return () => clearTimeout(t)
  }, [phase, hits, patience])

  const again = () => {
    setShow({ at: 1, of: 1, then: phase === 'alone' ? 'alone' : 'with' })
    start('watch')
  }
  /** The signer reached the end of the sign. */
  const onEnd = () => {
    if (result) return
    if (phase === 'watch') {
      if (show.at < show.of) return setShow({ ...show, at: show.at + 1 })
      setCount(3)
      setPhase('count')
    } else if (phase === 'with' && !seen) {
      if (loops < LOOPS) setLoops(loops + 1)
      else start('alone')
    }
  }
  const finish = (title: string, detail?: string) => {
    last.current.over = true
    settle({ right: true, title, detail: detail ?? s.hook })
  }
  const onFrame = (f: Frame) => {
    const l = last.current
    if (l.over || (phase !== 'with' && phase !== 'alone')) return
    if (!l.from) l.from = f.obs.t
    // A breath between tries, so one sign is not counted twice.
    if (f.obs.t - l.from < 0.8) return
    const v = coach.push(f.obs)
    if (v.pass) {
      coach.reset()
      l.from = f.obs.t
      l.hint = f.obs.t
      buzz(25)
      const n = hits + 1
      setHits(n)
      if (n > TOGETHER || phase === 'alone') return finish(`That's ${said(s)}`)
      tone('good')
      setHint(n < TOGETHER ? 'Yes! And again' : '')
      if (n === TOGETHER) start('alone')
    } else if (f.hands.length && f.obs.t - l.hint > 1.3) {
      l.hint = f.obs.t
      setHint(v.hint)
      sayHint(v.hint)
    }
  }
  const showing = !!result || phase === 'watch' || phase === 'with'
  const line = {
    watch: show.of > 1 ? `Just watch. ${show.at} of ${show.of}` : 'Watch once more',
    count: 'Get your hands ready',
    with: hint || (seen ? 'Sign it with me' : `Sign it with me. ${loops} of ${LOOPS}`),
    alone: hint || 'Now you, without me',
  }[phase]
  const step = STEPS.findIndex((x) => x.id === (phase === 'count' ? show.then : phase))

  return (
    <div className="check along duet">
      <div className="along-text">
        <ol className="steps" aria-label="Steps">
          {STEPS.map((x, i) => (
            <li key={x.id} aria-current={i === step && !result ? 'step' : undefined} data-done={i < step || !!result || undefined}>
              {(i < step || result) && <Check size={16} weight="bold" aria-hidden />}{x.label}
            </li>
          ))}
        </ol>
        <h1>{word(s)}</h1>
        <p className="lede">{s.how}</p>
      </div>
      <div className="check-stage">
        <div className="check-signer">
          <SignerView
            signs={showing ? [ex.sign] : undefined} speed={slow} turnable onEnd={onEnd}
            label={showing ? `The signer, signing ${said(s)}` : 'The signer, waiting for you'}
            onSign={(i) => {
              setSaying(i === 0)
              if (i === 0 && phase === 'watch' && !result) say(said(s))
            }}
          />
          <p className="speech" data-on={(saying && showing) || undefined} aria-hidden>{word(s)}</p>
          {phase === 'count' && !result && <p className="count" key={count} aria-hidden>{count}</p>}
          <div className="duet-tools">
            <Button kind="soft" icon={ArrowsClockwise} onClick={again} disabled={phase === 'watch' || phase === 'count' || !!result}>Show me again</Button>
            <Choice label="Speed" value={slow} onChange={setSlow} options={[{ value: 1, label: 'Normal' }, { value: 0.5, label: 'Slow' }]} />
          </div>
        </div>
        {seen ? (
          <CameraPane
            good={!!result} onFrame={onFrame}
            ghost={() => {
              const step = coach.goal.steps[0]
              return phase !== 'with' || hits ? undefined : { main: step.main.points, other: step.other?.points }
            }}
          />
        ) : (
          <div className="duet-notes">
            {s.hook && <p className="hook">{s.hook}</p>}
            <PartsList sign={ex.sign} />
            <Me />
          </div>
        )}
      </div>
      {!result && (
        <div className="check-foot along-foot">
          <p className="hint duet-line" role="status">{line}</p>
          {seen && <ol className="beads" aria-label={`${hits} of ${TOGETHER + 1} done`}>{Array.from({ length: TOGETHER + 1 }, (_, i) => <li key={i} data-done={i < hits || undefined} />)}</ol>}
          {phase === 'watch' && <Button icon={Hand} onClick={() => start('with')}>Sign together</Button>}
          {phase === 'with' && <Button onClick={() => start('alone')}>Try it alone</Button>}
          {phase === 'alone' && (!seen || stuck) && <Button icon={Check} onClick={() => finish('Good practice', 'You decide when it feels right. It will come back in review.')}>I signed it</Button>}
          {phase === 'alone' && <Button kind="soft" onClick={() => start('with')}>Together again</Button>}
        </div>
      )}
    </div>
  )
}
