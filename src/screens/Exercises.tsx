import { ArrowsClockwise, ArrowUUpLeft, Check, Eye, X } from '@phosphor-icons/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type Param, PARAM_NAME } from '../core/grade'
import type { Exercise } from '../data/exercises'
import { describe } from '../data/describe'
import { ASK, SENTENCES } from '../data/course'
import { SIGNS, said, word } from '../data/signs'
import { coachFor } from '../state/coach'
import { set as setProfile, useMode, useProfile } from '../state/store'
import { buzz, Button, Choice, PART_ICON } from '../ui/bits'
import { CameraPane } from '../ui/CameraPane'
import { Me, useSeesMe } from '../ui/Me'
import { hasPicture, Picture } from '../ui/Picture'
import { SignCheck } from '../ui/SignCheck'
import { SignerView } from '../ui/SignerView'

export interface Result {
  /** null: skipped, neither right nor wrong. */
  right: boolean | null
  title: string
  detail?: string
}
export interface ExerciseProps<K extends Exercise['kind']> {
  ex: Extract<Exercise, { kind: K }>
  result?: Result
  settle: (r: Result) => void
  noCam: boolean
  onNoCam: () => void
  /** Move on; only for exercises that ask nothing. */
  next: () => void
}
const VIEWS = [{ value: 14, label: 'Front' }, { value: 72, label: 'Side' }, { value: 180, label: 'Behind' }]
const SPEEDS = [{ value: 1, label: 'Normal' }, { value: 0.45, label: 'Slow' }]

/** The signer with speed and viewpoint controls. */
export function Viewer({ signs, faces, onSign, me, take: outer = 0 }: { signs: string[]; /** Put the learner's own picture next to the signer. */ me?: boolean; faces?: Parameters<typeof SignerView>[0]['faces']; onSign?: (i: number) => void; take?: number }) {
  const { age } = useProfile()
  const [yaw, setYaw] = useState(14)
  const [speed, setSpeed] = useState(1)
  return (
    <div className="viewer" data-me={me || undefined}>
      {me && <Me />}
      <SignerView signs={signs} faces={faces} yaw={yaw} speed={speed} take={outer} turnable onSign={onSign} />
      <div className="viewer-bar">
        <Choice label="Speed" value={speed} options={SPEEDS} onChange={setSpeed} />
        {age !== 'kids' && <Choice label="View from" value={yaw} options={VIEWS} onChange={setYaw} />}
      </div>
    </div>
  )
}

export function PartsList({ sign }: { sign: string }) {
  const d = describe(SIGNS[sign])
  return (
    <dl className="facts">
      {(Object.keys(d) as (keyof typeof d)[]).map((p) => {
        const I = PART_ICON[p]
        return (
          <div key={p}>
            <dt><I size={20} weight="bold" aria-hidden />{PARAM_NAME[p]}</dt>
            <dd>{d[p]}</dd>
          </div>
        )
      })}
    </dl>
  )
}

function Note({ ex, next }: ExerciseProps<'note'>) {
  const [i, setI] = useState(-1)
  const { title, body, show, faces } = ex.note
  return (
    <div className="split">
      <div className="split-text">
        <h1>{title}</h1>
        <p className="lede">{body}</p>
        {show && (
          <ol className="gloss" aria-hidden>
            {show.map((s, k) => <li key={k} data-now={k === i || undefined}>{SIGNS[s].gloss}</li>)}
          </ol>
        )}
        <Button className="go" onClick={next}>Got it</Button>
      </div>
      {show && <Viewer signs={show} faces={faces} onSign={setI} />}
    </div>
  )
}

function Watch(p: ExerciseProps<'watch'>) {
  return useSeesMe() ? <SignAlong {...p} /> : <JustWatch {...p} />
}
const REPS = 3
/** Signer and learner side by side. Nothing is marked wrong; matching reps fill the beads. */
function SignAlong({ ex, next, settle, result }: ExerciseProps<'watch'>) {
  const s = SIGNS[ex.sign]
  const { leftHanded, oneHand } = useProfile()
  const { ease } = useMode()
  const coach = useMemo(() => coachFor(s.id), [s, leftHanded, oneHand, ease])
  const [n, setN] = useState(0)
  const [hint, setHint] = useState('')
  const last = useRef({ hint: 0, hit: 0, n: 0 })
  return (
    <div className="check along">
      <div className="along-text">
        <h1>{word(s)}</h1>
        <p className="lede">{s.how}</p>
      </div>
      <div className="check-stage">
        <div className="check-signer"><Viewer signs={[ex.sign]} /></div>
        <CameraPane
          good={!!result}
          ghost={() => {
            const step = coach.goal.steps[0]
            return n ? undefined : { main: step.main.points, other: step.other?.points }
          }}
          onFrame={(f) => {
            const l = last.current
            if (l.n >= REPS || f.obs.t - l.hit < 0.7) return
            const v = coach.push(f.obs)
            if (v.pass) {
              coach.reset()
              Object.assign(l, { hit: f.obs.t, hint: f.obs.t, n: l.n + 1 })
              setN(l.n)
              setHint(l.n < REPS ? 'Yes! And again' : '')
              buzz(25)
              if (l.n >= REPS) settle({ right: true, title: `That's ${said(s)}, ${REPS} times`, detail: s.hook })
            } else if (f.hands.length && f.obs.t - l.hint > 1.3) {
              l.hint = f.obs.t
              setHint(v.hint)
            }
          }}
        />
      </div>
      {!result && (
        <div className="check-foot along-foot">
          <p className="hint" aria-live="polite">{hint || 'Sign along with the signer'}</p>
          <ol className="beads" aria-label={`Matched ${n} of ${REPS} times`}>{Array.from({ length: REPS }, (_, i) => <li key={i} data-done={i < n || undefined} />)}</ol>
          <Button onClick={next}>Now you try</Button>
          <Button kind="plain" onClick={() => setProfile({ mirror: 'hidden' })}>Just watch</Button>
        </div>
      )}
    </div>
  )
}
function JustWatch({ ex, next }: ExerciseProps<'watch'>) {
  const s = SIGNS[ex.sign]
  return (
    <div className="split">
      <div className="split-text">
        <h1>{word(s)}</h1>
        <p className="lede">{s.how}</p>
        {s.hook && <p className="hook">{s.hook}</p>}
        <PartsList sign={ex.sign} />
        <Button className="go" onClick={next}>Now you try</Button>
      </div>
      <Viewer signs={[ex.sign]} me />
    </div>
  )
}

/** Big answer buttons. Number keys work too. */
function Options({ list, answer, picked, onPick, label, pictures }: {
  list: { id: string; label: string }[]
  answer: string
  picked?: string
  onPick: (id: string) => void
  label: string
  /** Show what each sign means instead of making the learner read. */
  pictures?: boolean
}) {
  useEffect(() => {
    if (picked) return
    const key = (e: KeyboardEvent) => {
      const o = list[Number(e.key) - 1]
      if (o && !e.metaKey && !e.ctrlKey && !e.altKey) onPick(o.id)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  return (
    <div className="options" data-pictures={pictures || undefined} role="group" aria-label={label}>
      {list.map((o, i) => {
        const state = picked ? (o.id === answer ? 'right' : o.id === picked ? 'wrong' : 'rest') : undefined
        return (
          <button type="button" key={o.id} disabled={!!picked} data-state={state} onClick={() => onPick(o.id)}>
            {pictures ? <Picture sign={o.id} /> : <kbd aria-hidden>{i + 1}</kbd>}
            <span>{o.label}</span>
            {state === 'right' && <Check size={22} weight="bold" aria-label="Right answer" />}
            {state === 'wrong' && <X size={22} weight="bold" aria-label="Your answer" />}
          </button>
        )
      })}
    </div>
  )
}

const same = (a: string, b: string) => {
  const [x, y] = [SIGNS[a], SIGNS[b]]
  return `That one is ${said(y)}. ${word(x)}: ${x.how}`
}

function Meaning({ ex, settle }: ExerciseProps<'meaning'>) {
  const { age } = useProfile()
  const [picked, setPicked] = useState<string>()
  const pick = (id: string) => {
    setPicked(id)
    const right = id === ex.sign
    settle({ right, title: right ? `Yes, ${said(SIGNS[ex.sign])}` : `This is ${said(SIGNS[ex.sign])}`, detail: right ? SIGNS[ex.sign].hook : SIGNS[ex.sign].how })
  }
  return (
    <div className="split split-quiz">
      <Viewer signs={[ex.sign]} me />
      <div className="split-text">
        <h1>What does this mean?</h1>
        <Options label="Meanings" list={ex.options.map((o) => ({ id: o, label: word(SIGNS[o]) }))} answer={ex.sign} picked={picked} onPick={pick} pictures={age === 'kids' && ex.options.every(hasPicture)} />
      </div>
    </div>
  )
}

function Pick({ ex, settle }: ExerciseProps<'pick'>) {
  const [picked, setPicked] = useState<string>()
  const pick = useCallback((id: string) => {
    setPicked(id)
    const right = id === ex.sign
    settle({ right, title: right ? "That's the one" : 'Not that one', detail: right ? SIGNS[ex.sign].how : same(ex.sign, id) })
  }, [ex, settle])
  useEffect(() => {
    if (picked) return
    const key = (e: KeyboardEvent) => {
      const o = ex.options[Number(e.key) - 1]
      if (o && !e.metaKey && !e.ctrlKey && !e.altKey) pick(o)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [picked, ex, pick])
  return (
    <div className="pick">
      <h1>Which one is {quote(said(SIGNS[ex.sign]))}?</h1>
      <div className="pick-row" data-n={ex.options.length}>
        {ex.options.map((o, i) => (
          <button
            type="button" key={o} className="pick-card" disabled={!!picked} onClick={() => pick(o)}
            data-state={picked ? (o === ex.sign ? 'right' : o === picked ? 'wrong' : 'rest') : undefined}
            aria-label={`Signer ${i + 1}${picked ? `, ${word(SIGNS[o])}` : ''}`}
          >
            <SignerView signs={[o]} who={i + 1} />
            <span className="pick-label"><kbd aria-hidden>{i + 1}</kbd>{picked && word(SIGNS[o])}</span>
          </button>
        ))}
        <Me className="pick-me" />
      </div>
    </div>
  )
}
const quote = (s: string) => `“${s}”`

function Change({ ex, settle }: ExerciseProps<'change'>) {
  const [picked, setPicked] = useState<string>()
  const [a, b] = [SIGNS[ex.a], SIGNS[ex.b]]
  const why = {
    shape: `${word(a)} uses the ${describe(a).shape}, ${said(b)} the ${describe(b).shape}.`,
    palm: `Same handshape, turned. ${word(b)}: ${b.how}`,
    place: `${word(a)} is at ${describe(a).place.toLowerCase()}, ${said(b)} at ${describe(b).place.toLowerCase()}.`,
    move: 'The movement runs the other way, and that changes who does what.',
  }[ex.answer]
  return (
    <div className="pick">
      <h1>One part changes. Which?</h1>
      <div className="pick-row pick-two">
        {[a, b].map((s, i) => (
          <figure key={s.id} className="pick-card">
            <SignerView signs={[s.id]} who={i ? 2 : 0} />
            <figcaption className="pick-label">{word(s)}</figcaption>
          </figure>
        ))}
        <Me className="pick-me" />
      </div>
      <Options
        label="Parts of a sign" answer={ex.answer} picked={picked}
        list={(['shape', 'palm', 'place', 'move'] as Param[]).map((p) => ({ id: p, label: PARAM_NAME[p] }))}
        onPick={(p) => {
          setPicked(p)
          settle({ right: p === ex.answer, title: p === ex.answer ? 'Sharp eyes' : `It was the ${PARAM_NAME[ex.answer].toLowerCase()}`, detail: why })
        }}
      />
    </div>
  )
}

function Read({ ex, settle, result }: ExerciseProps<'read'>) {
  const [text, setText] = useState('')
  const [take, setTake] = useState(0)
  const [speed, setSpeed] = useState(0.8)
  const signs = [...ex.word].map((c) => `letter_${c}`)
  const check = () => {
    const right = text.trim().toLowerCase() === ex.word
    settle({ right, title: right ? `Yes, ${ex.word.toUpperCase()}` : `It spelled ${ex.word.toUpperCase()}`, detail: right ? undefined : 'Look for the overall shape of the word, not every single letter.' })
  }
  return (
    <div className="split split-quiz">
      <div className="viewer" data-me>
        <Me />
        <SignerView signs={signs} play="once" take={take} speed={speed} label="The signer, spelling a word" />
        <div className="viewer-bar">
          <Button kind="soft" icon={ArrowsClockwise} onClick={() => setTake(take + 1)}>Spell it again</Button>
          <Choice label="Speed" value={speed} options={[{ value: 0.8, label: 'Normal' }, { value: 0.4, label: 'Slow' }]} onChange={setSpeed} />
        </div>
      </div>
      <form className="split-text" onSubmit={(e) => (e.preventDefault(), !result && text.trim() && check())}>
        <h1>What are they spelling?</h1>
        <label className="field">
          <span>Type the {ex.word.length} letters</span>
          <input value={text} onChange={(e) => setText(e.target.value)} readOnly={!!result} maxLength={12} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus />
        </label>
        {!result && <Button type="submit" disabled={!text.trim()}>Check answer</Button>}
      </form>
    </div>
  )
}

function Sentence({ ex, settle }: ExerciseProps<'sentence'>) {
  const [picked, setPicked] = useState<string>()
  const s = ex.sentence
  const [i, setI] = useState(-1)
  return (
    <div className="split split-quiz">
      <div className="stack">
        <Viewer signs={s.signs} faces={s.faces} onSign={setI} me />
        {picked && <Gloss s={s} now={i} />}
      </div>
      <div className="split-text">
        <h1>What are they saying?</h1>
        <Options
          label="Translations" answer={s.en} picked={picked} list={ex.options.map((o) => ({ id: o, label: o }))}
          onPick={(o) => {
            setPicked(o)
            settle({ right: o === s.en, title: o === s.en ? 'Exactly' : s.en, detail: s.faces ? s.faces.map((f) => f.label).join('. ') + '.' : undefined })
          }}
        />
      </div>
    </div>
  )
}
function Gloss({ s, now }: { s: (typeof SENTENCES)[string]; now: number }) {
  return (
    <ol className="gloss" aria-label="Signs in order">
      {s.signs.map((x, k) => <li key={k} data-now={k === now || undefined}>{SIGNS[x].gloss}</li>)}
    </ol>
  )
}

function Order({ ex, settle, result }: ExerciseProps<'order'>) {
  const s = ex.sentence
  const [line, setLine] = useState<number[]>([])
  const check = () => {
    const right = line.map((i) => ex.tiles[i]).join(' ') === s.signs.join(' ')
    settle({ right, title: right ? 'Perfect order' : s.signs.map((x) => SIGNS[x].gloss).join(' '), detail: right ? s.faces?.map((f) => f.label).join('. ') : orderTip(s) })
  }
  return (
    <div className="order">
      <h1>Put it in ASL order</h1>
      <p className="lede">{s.en}</p>
      <ol className="order-line" aria-label="Your sentence" data-state={result ? (result.right ? 'right' : 'wrong') : undefined}>
        {line.map((i, at) => (
          <li key={i}>
            <button type="button" className="tile" disabled={!!result} onClick={() => setLine(line.filter((x) => x !== i))} aria-label={`Remove ${SIGNS[ex.tiles[i]].gloss}, sign ${at + 1}`}>
              {SIGNS[ex.tiles[i]].gloss}
            </button>
          </li>
        ))}
        {!line.length && <li className="order-empty">Pick the first sign</li>}
      </ol>
      {!result && <div className="order-tiles" role="group" aria-label="Signs to use">
        {ex.tiles.map((t, i) => (
          <button type="button" key={i} className="tile" disabled={line.includes(i) || !!result} onClick={() => setLine([...line, i])}>
            {SIGNS[t].gloss}
          </button>
        ))}
      </div>}
      {result ? (
        <div className="order-play"><Viewer signs={s.signs} faces={s.faces} me /></div>
      ) : (
        <div className="row">
          <Button onClick={check} disabled={line.length < 2}>Check order</Button>
          <Button kind="plain" icon={ArrowUUpLeft} onClick={() => setLine([])} disabled={!line.length}>Start over</Button>
        </div>
      )}
    </div>
  )
}
const orderTip = (s: (typeof SENTENCES)[string]) => {
  const last = s.signs[s.signs.length - 1]
  if (['who', 'what', 'where', 'when', 'why', 'how', 'which'].includes(last)) return 'The question sign goes last.'
  if (['tomorrow', 'yesterday', 'morning', 'today', 'finish'].includes(s.signs[0])) return 'Say when first, then what happens.'
  if (s.faces?.[0]?.to === 0) return 'Name the topic first, then say something about it.'
  return 'Watch the signer once more to feel the rhythm of it.'
}

function SignIt({ ex, settle, noCam, onNoCam }: ExerciseProps<'sign'>) {
  const s = SIGNS[ex.sign]
  const [list] = useState([ex.sign])
  const done = useCallback((how: 'coach' | 'self' | 'skip', v?: { scores: Partial<Record<Param, number>> }) => {
    const best = v && (Object.entries(v.scores) as [Param, number][]).filter(([p]) => p !== 'face').sort((a, b) => b[1] - a[1])[0]
    settle(
      how === 'coach' ? { right: true, title: `That's ${said(s)}`, detail: best && PRAISE[best[0]] }
      : how === 'self' ? { right: true, title: 'Good practice', detail: 'Compare yourself with the signer once more before you move on.' }
      : { right: null, title: "We'll come back to it", detail: s.how },
    )
  }, [s, settle])
  return <SignCheck title={ex.recall ? `Sign ${quote(said(s))} from memory` : `Now you sign ${quote(said(s))}`} signs={list} recall={ex.recall} noCam={noCam} onNoCam={onNoCam} onDone={done} />
}
const PRAISE: Record<Param, string> = {
  shape: 'Your handshape was very clear.', palm: 'Your palm was just right.', place: 'You found exactly the right spot.',
  move: 'Lovely clean movement.', face: 'Great use of your face.',
}

function Spell({ ex, settle, noCam, onNoCam }: ExerciseProps<'spell'>) {
  const [signs] = useState(() => [...ex.word].map((c) => `letter_${c}`))
  const done = useCallback((how: 'coach' | 'self' | 'skip') => settle(
    how === 'skip' ? { right: null, title: "We'll come back to it", detail: 'Fingerspelling takes everyone a while.' }
    : { right: true, title: `${ex.word.toUpperCase()}, spelled by you`, detail: 'Next time, try to keep your hand still between letters.' },
  ), [ex, settle])
  return <SignCheck title={`Spell ${ex.word.toUpperCase()}`} signs={signs} noCam={noCam} onNoCam={onNoCam} onDone={done} />
}

function Perform({ ex, settle, noCam, onNoCam }: ExerciseProps<'perform'>) {
  const s = ex.sentence
  const done = useCallback((how: 'coach' | 'self' | 'skip') => settle(
    how === 'skip' ? { right: null, title: "We'll come back to it" } : { right: true, title: 'You signed a whole sentence', detail: s.faces ? `Do it once more with your face: ${s.faces[0].label.toLowerCase()}.` : undefined },
  ), [s, settle])
  return <SignCheck title={s.en} signs={s.signs} faces={s.faces} noCam={noCam} onNoCam={onNoCam} onDone={done} />
}

const FURROW = { brow: -1, tilt: 8, mouth: -0.1 }
function FaceIt({ ex, settle, noCam, onNoCam, result }: ExerciseProps<'face'>) {
  const { camera } = useProfile()
  const off = noCam || camera === 'off'
  const [picked, setPicked] = useState<string>()
  const [level, setLevel] = useState(0)
  const [peek, setPeek] = useState(false)
  const held = useRef({ since: 0, done: false })
  const up = ex.want === 'up'
  const [faces] = useState(() => [{ from: 0, to: ex.signs.length - 1, face: up ? ASK : FURROW, label: '' }])
  const detail = up ? 'Brows up: a yes/no question.' : 'Brows down: who, what, where, when, why.'
  if (off || !(camera === 'on')) {
    return (
      <div className="split split-quiz">
        <div className="viewer">
          {result ? <SignerView signs={ex.signs} faces={faces} framing="bust" /> : camera === 'ask' && !noCam
            ? <CameraPane onFrame={() => {}} onSkipCamera={onNoCam} />
            : <SignerView framing="bust" label="The signer, waiting" />}
        </div>
        <div className="split-text">
          <h1>{ex.en}</h1>
          <p className="lede">Which face goes with it?</p>
          <Options
            label="Eyebrows" answer={ex.want} picked={picked} list={[{ id: 'up', label: 'Brows up' }, { id: 'down', label: 'Brows down' }]}
            onPick={(p) => {
              setPicked(p)
              settle({ right: p === ex.want, title: p === ex.want ? 'Yes, try it now' : `Brows ${ex.want}`, detail })
            }}
          />
        </div>
      </div>
    )
  }
  return (
    <div className="split split-quiz">
      <CameraPane
        good={!!result} onSkipCamera={onNoCam}
        onFrame={(f) => {
          const h = held.current
          if (h.done || !f.obs.face) return
          const v = f.obs.face.brow * (up ? 1 : -1)
          setLevel(Math.max(0, Math.min(1, v / 0.45)))
          if (v < 0.4) h.since = 0
          else if (!h.since) h.since = f.obs.t
          else if (f.obs.t - h.since > 0.5) {
            h.done = true
            settle({ right: true, title: 'That face asks the question', detail })
          }
        }}
      >
        <div className="brow-meter" aria-hidden><span style={{ transform: `scaleX(${result ? 1 : level})` }} /></div>
      </CameraPane>
      <div className="split-text">
        <h1>{ex.en}</h1>
        <p className="lede">Ask it with your eyebrows, and hold.</p>
        {peek || result ? <SignerView className="face-peek" signs={ex.signs} faces={faces} framing="face" /> : <Button kind="soft" icon={Eye} onClick={() => setPeek(true)}>Show me</Button>}
        {!result && <Button kind="plain" onClick={() => settle({ right: null, title: `Brows ${ex.want}`, detail })}>It can't read my face</Button>}
      </div>
    </div>
  )
}

const VIEW = {
  note: Note, watch: Watch, meaning: Meaning, pick: Pick, sign: SignIt, change: Change, read: Read, spell: Spell,
  sentence: Sentence, order: Order, perform: Perform, face: FaceIt,
}
export function ExerciseView(p: ExerciseProps<Exercise['kind']>) {
  const V = VIEW[p.ex.kind] as (p: ExerciseProps<Exercise['kind']>) => React.ReactNode
  return <V {...p} />
}
