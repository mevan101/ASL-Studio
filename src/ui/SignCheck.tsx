import { ArrowsClockwise, Check, Eye, EyeSlash, VideoCamera } from '@phosphor-icons/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Coach, type Param, PARAM_NAME, type Verdict } from '../core/grade'
import type { Sentence } from '../data/course'
import { said, SIGNS } from '../data/signs'
import { coachFor } from '../state/coach'
import { logParts, set, useMode, useProfile } from '../state/store'
import { Clip } from '../vision/clip'
import type { Frame } from '../vision/tracker'
import { buzz, Button, PART_ICON } from './bits'
import { CameraPane } from './CameraPane'
import { Replay } from './Me'
import { SignerView } from './SignerView'
import { sayHint, tone } from './sound'

const PARTS: Param[] = ['shape', 'palm', 'place', 'move', 'face']

/** Live state of each part of the sign: icon, name, how close. */
export function PartChips({ verdict, sign, done }: { verdict?: Verdict; sign: string; done?: boolean }) {
  const s = SIGNS[sign]
  const uses = useMemo(() => {
    const c = new Coach(s)
    const still = s.keys.length === 1 && !s.motion?.circle
    return PARTS.filter((p) => (p === 'move' ? !still : p === 'face' ? !!c.goal.wantsFace : true))
  }, [s])
  return (
    <ul className="parts">
      {uses.map((p) => {
        const v = done ? 1 : (verdict?.scores[p] ?? 0)
        const I = PART_ICON[p]
        const ok = v >= 0.72
        return (
          <li key={p} data-ok={ok || undefined} data-fix={(!done && verdict?.worst === p) || undefined}>
            <span className="parts-fill" style={{ transform: `scaleX(${v})` }} />
            {ok ? <Check size={18} weight="bold" aria-hidden /> : <I size={18} weight="bold" aria-hidden />}
            {PARAM_NAME[p]}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Sign one or more signs to the camera, in order. `recall` hides the signer until asked.
 */
export function SignCheck({ signs, faces, recall, title, noCam, onNoCam, onDone }: {
  signs: string[]
  faces?: Sentence['faces']
  recall?: boolean
  title: string
  noCam: boolean
  onNoCam: () => void
  onDone: (how: 'coach' | 'self' | 'skip', best?: Verdict) => void
}) {
  const { leftHanded, oneHand, camera } = useProfile()
  const [at, setAt] = useState(0)
  const [verdict, setVerdict] = useState<Verdict>()
  const [hint, setHint] = useState('')
  const [shown, setShown] = useState(!recall)
  const [done, setDone] = useState(false)
  const [slow, setSlow] = useState(false)
  const [take, setTake] = useState(0)
  const [face, setFace] = useState(true)
  const { ease, patience } = useMode()
  const [clip] = useState(() => new Clip())
  /** After an attempt, the camera pane plays it back. */
  const [replay, setReplay] = useState(false)
  const [covered, setCovered] = useState(false)
  const coach = useRef<Coach>(null)
  const last = useRef({ draw: 0, hint: 0, seen: 0, finished: false, reached: 0 })
  const off = noCam || camera === 'off'

  useEffect(() => {
    coach.current = coachFor(signs[at])
    last.current.reached = 0
  }, [signs, at, leftHanded, oneHand, ease])
  useEffect(() => () => clip.clear(), [clip])

  // After a while, stop insisting: cameras are not always right.
  useEffect(() => {
    if (off || camera !== 'on') return
    const t = setTimeout(() => setSlow(true), patience * 1000)
    return () => clearTimeout(t)
  }, [off, camera, at, patience])

  const onFrame = useCallback((f: Frame) => {
    const c = coach.current
    const l = last.current
    if (!l.finished) clip.add(f.obs.t)
    if (!c || l.finished) return
    const v = c.push(f.obs)
    l.reached = Math.min(v.reached, v.steps - 1)
    if (v.pass) {
      logParts(v.scores)
      buzz(30)
      setVerdict(undefined)
      setSlow(false)
      if (at + 1 < signs.length) {
        tone('tick')
        setAt(at + 1)
        setHint('')
      } else {
        l.finished = true
        setDone(true)
        setShown(true)
        setReplay(true)
        onDone('coach', v)
      }
      coach.current = null
      return
    }
    // The tracker drops a frame now and then. Only react when the hands are really gone.
    if (f.hands.length) l.seen = f.obs.t
    else if (f.obs.t - l.seen < 0.8) return
    if (f.obs.t - l.draw > 0.12) {
      l.draw = f.obs.t
      setVerdict(v)
      setFace(f.faceSeen)
    }
    if (f.obs.t - l.hint > 0.9) {
      l.hint = f.obs.t
      setHint(v.hint)
      sayHint(v.hint)
    }
  }, [at, signs, onDone, clip])

  const ghost = useCallback(() => {
    if (recall) return undefined
    const g = coach.current?.goal
    const s = g?.steps[Math.min(last.current.reached, g.steps.length - 1)]
    return s && { main: s.main.points, other: s.other?.points }
  }, [recall])

  const skip = (how: 'self' | 'skip') => {
    last.current.finished = true
    setDone(true)
    setShown(true)
    setReplay(clip.length > 1)
    if (how === 'skip' && coach.current?.bestVerdict) logParts(coach.current.bestVerdict.scores)
    onDone(how, coach.current?.bestVerdict)
  }
  const id = signs[Math.min(at, signs.length - 1)]

  if (off) {
    return (
      <div className="split">
        <div className="split-text">
          <h1>{title}</h1>
          {signs.length > 1 && <ol className="gloss" aria-label="Signs in order">{signs.map((s, i) => <li key={i}>{SIGNS[s].gloss}</li>)}</ol>}
          <p className="lede">{signs.length > 1 ? 'Sign along until it flows without stopping.' : recall && !shown ? 'Sign it first, then look.' : SIGNS[id].how}</p>
          {!done && (
            <div className="row">
              <Button icon={Check} onClick={() => skip('self')}>I signed it</Button>
              <Button kind="plain" onClick={() => skip('skip')}>Still learning it</Button>
            </div>
          )}
        </div>
        <div className="viewer">
          {shown ? <SignerView signs={signs} faces={faces} take={take} turnable /> : <SignerView label="The signer, waiting for you" />}
          <div className="viewer-bar">
            {shown
              ? <Button kind="soft" icon={ArrowsClockwise} onClick={() => setTake(take + 1)}>Play again</Button>
              : <Button kind="soft" icon={Eye} onClick={() => setShown(true)}>Show me</Button>}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="check" data-left={leftHanded || undefined}>
      <h1>{title}</h1>
      {signs.length > 1 && (
        <ol className="gloss" aria-label="Signs in order">
          {signs.map((s, i) => (
            <li key={i} aria-current={i === at && !done ? 'step' : undefined} data-done={i < at || done || undefined}>
              {(i < at || done) && <Check size={16} weight="bold" aria-hidden />}
              {SIGNS[s].gloss}
            </li>
          ))}
        </ol>
      )}
      <div className="check-stage">
        <div className="check-signer">
          {shown ? (
            <>
              <SignerView signs={[id]} take={take} turnable />
              <Button kind="soft" icon={ArrowsClockwise} onClick={() => setTake(take + 1)}>Play again</Button>
            </>
          ) : (
            <div className="check-hidden">
              <p>Sign it from memory.</p>
              <Button kind="soft" icon={Eye} onClick={() => setShown(true)}>Show me</Button>
            </div>
          )}
        </div>
        <CameraPane onFrame={onFrame} ghost={ghost} good={done} onSkipCamera={onNoCam}>
          {covered && !done && <div className="cam-cover"><p>Your picture is hidden. Go by feel. I can still see you.</p></div>}
          {done && replay && <Replay clip={clip} />}
          <div className="cam-tools">
            {done
              ? clip.length > 1 && <Button kind="soft" icon={replay ? VideoCamera : ArrowsClockwise} onClick={() => setReplay(!replay)}>{replay ? 'Back to live' : 'Watch my replay'}</Button>
              : recall && <Button kind="soft" icon={covered ? Eye : EyeSlash} onClick={() => setCovered(!covered)}>{covered ? 'Show my picture' : 'Hide my picture'}</Button>}
          </div>
          {!face && !done && <p className="cam-tip">I can't see your face. Sit back a little so your head and hands both fit.</p>}
        </CameraPane>
      </div>
      {camera === 'on' && !done && (
          <div className="check-foot">
            <p className="hint" aria-live="polite">{hint || (recall ? `Sign ${said(SIGNS[id])} when you're ready` : 'Fit your hands into the white outline')}</p>
            <PartChips verdict={verdict} sign={id} done={done} />
            <div className="row">
              {slow && <Button kind="soft" onClick={() => skip('self')}>I got it, move on</Button>}
              {SIGNS[id].other && <Button kind="soft" onClick={() => set({ oneHand: !oneHand })}>{oneHand ? 'Use both hands' : 'Sign with one hand'}</Button>}
              <Button kind="plain" onClick={() => skip('skip')}>Skip</Button>
              <Button kind="plain" onClick={onNoCam}>Can't use the camera now</Button>
            </div>
          </div>
      )}
    </div>
  )
}
