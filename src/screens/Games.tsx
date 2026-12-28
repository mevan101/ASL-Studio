import { Check, X } from '@phosphor-icons/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Coach } from '../core/grade'
import type { Exercise } from '../data/exercises'
import { ASKS, buildReview, distractors, rng, shuffle } from '../data/exercises'
import { scoreShape, SHAPES } from '../core/shapes'
import { K, timeline, type Sign } from '../core/sign'
import { KIDS } from '../data/paths'
import { SIGN_LIST, SIGNS, said, word } from '../data/signs'
import { coachFor } from '../state/coach'
import { addXp, dayKey, dueSigns, get, mode as ageMode, set, useProfile } from '../state/store'
import { buzz, Button } from '../ui/bits'
import { CameraPane, type Ghost } from '../ui/CameraPane'
import { go } from '../ui/route'
import { Me } from '../ui/Me'
import { Picture } from '../ui/Picture'
import { SignerView } from '../ui/SignerView'
import { SoundButton } from '../ui/SoundButton'
import { say as speak, tone } from '../ui/sound'
import type { Frame } from '../vision/tracker'
import { Player } from './Lesson'
import { Beat, Match, Spot, StoryPlayer } from './MoreGames'
import { Charades, Odd, Quests, QuickAnswer } from './PlayGames'
import { CALM, GAMES } from './Practice'
import { STORIES } from '../data/stories'

export function Game({ id }: { id: string }) {
  const [round, setRound] = useState(0)
  useEffect(() => {
    const name = GAMES.find((g) => g.id === id)?.name ?? STORIES.find((s) => `story-${s.id}` === id)?.title ?? (SIGNS[id] ? word(SIGNS[id]) : 'Practice')
    document.title = `${name} · ASL Studio`
  }, [id])
  const again = () => setRound(round + 1)
  switch (id) {
    case 'rush': return <Rush key={round} again={again} />
    case 'catch': return <Catch key={round} again={again} />
    case 'copycat': return <Copycat key={round} again={again} />
    case 'reader': return <Reader key={round} again={again} />
    case 'brows': return <Brows key={round} />
    case 'parade': return <Parade key={round} again={again} />
    case 'match': return <Match key={round} again={again} />
    case 'beat': return <Beat key={round} again={again} />
    case 'spot': return <Spot key={round} again={again} />
    case 'quest': return <Quests key={round} again={again} />
    case 'answer': return <QuickAnswer key={round} again={again} />
    case 'odd': return <Odd key={round} again={again} />
    case 'charades': return <Charades key={round} again={again} />
    case 'story': return <StoryPlayer />
    case 'daily': return <Daily />
    case 'warmup': return <Warmup key={round} />
    case 'review': return <Review />
    default: return id.startsWith('story-') ? <StoryPlayer id={id.slice(6)} /> : SIGNS[id] ? <Single id={id} /> : <main><h1 className="loading">That game does not exist. <a href="#/practice">See all games</a></h1></main>
  }
}

// ---- lessons made on the spot ----
function Review() {
  const [ex] = useState(() => buildReview(dueSigns(get()).slice(0, 12), Date.now() % 1e9, get().age === 'kids'))
  if (!ex.length) return <main className="loading"><h1>Nothing to review right now</h1><p><a className="btn btn-soft" href="#/practice">Play a game instead</a></p></main>
  return <Player exercises={ex} title="Review" paper="marigold" cast={2} home="practice" />
}
function Single({ id }: { id: string }) {
  const [ex] = useState((): Exercise[] => [{ kind: 'watch', sign: id }, { kind: 'sign', sign: id, recall: true }])
  return <Player exercises={ex} title={word(SIGNS[id])} paper="turquoise" cast={1} home={`dictionary/${id}`} />
}
function Brows() {
  const [ex] = useState((): Exercise[] => shuffle(ASKS, rng(Date.now() % 1e9)).filter(([, , s]) => s !== 'when').slice(0, 8).map(([en, want, s]) => ({ kind: 'face', en, want, signs: s.split(' ') })))
  return <Player exercises={ex} title="Question Face" paper="leaf" cast={0} home="practice" />
}

// ---- shared game frame ----
function useClock(seconds: number, running: boolean, onEnd: () => void) {
  const [left, setLeft] = useState(seconds)
  const end = useRef(onEnd)
  useEffect(() => {
    end.current = onEnd
  })
  useEffect(() => {
    if (!running) return
    const until = performance.now() + left * 1000
    const t = setInterval(() => {
      const s = Math.max(0, (until - performance.now()) / 1000)
      setLeft(s)
      if (s === 0) {
        clearInterval(t)
        end.current()
      }
    }, 100)
    return () => clearInterval(t)
    // Only restarts when the clock is paused or resumed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])
  return left
}
/** Against the clock, or ten goes at your own pace, depending on the age mode. */
export function useRound(seconds: number, running: boolean, goes: number) {
  const { clock } = ageMode()
  const [out, setOut] = useState(false)
  const left = useClock(seconds, clock && running && !out, () => setOut(true))
  return clock ? { left, total: seconds, over: out, calm: false } : { left: 10 - goes, total: 10, over: goes >= 10, calm: true }
}
export function GameFrame({ id, score, left, total = 60, calm, over, again, children }: {
  /** Counting goes, not seconds. */
  calm?: boolean
  id: string
  score: number
  left?: number
  total?: number
  over: boolean
  again: () => void
  children: React.ReactNode
}) {
  const g = GAMES.find((x) => x.id === id)!
  const [was] = useState(() => get().best[id] ?? 0)
  const unit = score === 1 ? g.unit.replace(/s$/, '') : g.unit
  useEffect(() => {
    if (!over || !score) return
    tone('win')
    addXp(score * 2)
    if (score > was) set((p) => ({ best: { ...p.best, [id]: score } }))
    // Runs once, when the game ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over])
  return (
    <div className={`player paper-${g.paper}`}>
      <header className="player-top">
        <a className="icon-btn" href="#/practice" aria-label="Leave this game"><X size={24} weight="bold" /></a>
        {left !== undefined && calm && <div className="progress" role="progressbar" aria-label="Goes" aria-valuemin={0} aria-valuemax={total} aria-valuenow={total - left}><span style={{ transform: `scaleX(${1 - left / total})` }} /></div>}
        {left !== undefined && !calm && <div className="progress" role="timer" aria-label={`${Math.ceil(left)} seconds left`}><span style={{ transform: `scaleX(${left / total})` }} /></div>}
        {left === undefined && <div className="progress-gap" />}
        <p className="score"><b>{score}</b> {unit}</p>
        <SoundButton />
      </header>
      <main className="player-main">
        {over ? (
          <div className="over">
            <SignerView signs={score > was ? ['excited'] : ['good']} who={g.who} label="The signer cheering you on" />
            <h1>{score ? `${score} ${unit}` : 'That was the warm-up'}</h1>
            <p className="lede">{score > was ? (was ? `A new best. It was ${was}.` : 'That is your first score to beat.') : was ? `Your best is ${was}.` : 'Go again, it gets easier quickly.'}</p>
            <div className="row"><Button onClick={again}>Play again</Button><Button kind="soft" onClick={() => go('practice')}>Other games</Button></div>
          </div>
        ) : children}
      </main>
    </div>
  )
}
export function Ready({ id, onStart, children }: { id: string; onStart: () => void; children?: React.ReactNode }) {
  const g = GAMES.find((x) => x.id === id)!
  return (
    <div className="over">
      <SignerView signs={g.signs} who={g.who} label="The signer, waiting for you" />
      <h1>{g.name}</h1>
      <p className="lede">{ageMode().clock ? g.how : (CALM[id] ?? g.how)}</p>
      <div className="row">{children ?? <Button className="btn-big" onClick={onStart}>Start game</Button>}</div>
    </div>
  )
}

// ---- Spelling Rush ----
const WORDS = ['ivy', 'leo', 'lucky', 'lily', 'cool', 'low', 'love', 'cab', 'rocky', 'viv', 'yes', 'luis', 'coco', 'kiwi', 'olive', 'wow', 'boss', 'silo', 'bill', 'sky', 'ollie', 'lola', 'clay', 'ruby', 'wavy', 'soul']
function Rush({ again }: { again: () => void }) {
  const { camera: cam, leftHanded } = useProfile()
  const [on, setOn] = useState(false)
  const [live, setLive] = useState(false)
  const [score, setScore] = useState(0)
  const [words] = useState(() => shuffle(WORDS, rng(Date.now() % 1e9)))
  const [w, setW] = useState(0)
  const [l, setL] = useState(0)
  const coach = useRef<Coach>(null)
  const target = words[w % words.length]
  const { over, ...clock } = useRound(60, on && live, w)
  useEffect(() => {
    coach.current = coachFor(`letter_${target[l]}`)
  }, [target, l, leftHanded])
  const step = () => {
    if (l + 1 < target.length) return setL(l + 1)
    setL(0)
    setW(w + 1)
    setScore(score + 1)
    buzz([20, 40, 40])
    tone('good')
    speak(target)
  }
  const onFrame = (f: Frame) => {
    if (!live) setLive(true)
    if (over) return
    const c = coach.current
    if (c?.push(f.obs).pass) {
      coach.current = null
      buzz(20)
      step()
    }
  }
  const ghost = (): Ghost | undefined => coach.current ? { main: coach.current.goal.steps[0].main.points } : undefined
  return (
    <GameFrame id="rush" score={score} {...clock} over={over} again={again}>
      {!on ? (
        <Ready id="rush" onStart={() => setOn(true)}>
          <Button className="btn-big" onClick={() => (set({ camera: 'on' }), setOn(true))}>{cam === 'on' ? 'Start game' : 'Turn on camera'}</Button>
          {cam !== 'on' && <Button kind="soft" className="btn-big" onClick={() => go('play/reader')}>Play Quick Reader</Button>}
        </Ready>
      ) : (
        <div className="rush">
          <ol className="letters" aria-label={`Spell ${target}`}>
            {[...target].map((c, i) => <li key={`${w}-${i}`} data-done={i < l || undefined} aria-current={i === l ? 'step' : undefined}>{c}</li>)}
          </ol>
          <CameraPane onFrame={onFrame} ghost={ghost} onSkipCamera={() => go('play/reader')} />
          <div className="rush-side">
            <SignerView signs={[`letter_${target[l]}`]} who={1} play="still" framing="hand" label={`Handshape for ${target[l].toUpperCase()}`} />
            <Button kind="soft" onClick={step}>Skip letter</Button>
          </div>
        </div>
      )}
    </GameFrame>
  )
}

// ---- Quick Reader ----
const NAMES = ['sam', 'mia', 'leo', 'zoe', 'max', 'ivy', 'ben', 'ana', 'kai', 'amy', 'jack', 'lily', 'omar', 'ruby', 'noah', 'emma', 'luis', 'nina', 'alex', 'priya', 'jonah', 'chloe', 'diego', 'fatima']
function Reader({ again }: { again: () => void }) {
  const [on, setOn] = useState(false)
  const [score, setScore] = useState(0)
  const [n, setN] = useState(0)
  const [take, setTake] = useState(0)
  const [text, setText] = useState('')
  const [say, setSay] = useState<{ right: boolean; word: string }>()
  const [names] = useState(() => {
    const r = rng(Date.now() % 1e9)
    return [...shuffle(NAMES.filter((x) => x.length < 4), r), ...shuffle(NAMES.filter((x) => x.length > 3), r)]
  })
  const name = names[n % names.length]
  const { over, ...clock } = useRound(75, on, n)
  const answer = () => {
    const right = text.trim().toLowerCase() === name
    setSay({ right, word: name.toUpperCase() })
    if (right) setScore(score + 1)
    buzz(right ? 20 : [20, 50, 20])
    setText('')
    setN(n + 1)
  }
  const signs = useMemo(() => [...name].map((c) => `letter_${c}`), [name])
  return (
    <GameFrame id="reader" score={score} {...clock} over={over} again={again}>
      {!on ? <Ready id="reader" onStart={() => setOn(true)} /> : (
        <div className="split split-quiz">
          <div className="viewer" data-me><Me /><SignerView signs={signs} play="once" take={take} speed={0.8 + (clock.calm ? 0 : score * 0.1)} who={4} label="The signer, spelling a name" /></div>
          <form className="split-text" onSubmit={(e) => (e.preventDefault(), text.trim() && answer())}>
            <h1>Who is it?</h1>
            <label className="field">
              <span>Type the name</span>
              <input value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={12} autoFocus />
            </label>
            <div className="row">
              <Button type="submit" disabled={!text.trim()}>Check name</Button>
              <Button kind="soft" onClick={() => setTake(take + 1)}>Spell it again</Button>
              <Button kind="plain" onClick={answer}>Skip</Button>
            </div>
            <Said say={say && { right: say.right, text: say.right ? `Yes, ${say.word}` : `That was ${say.word}` }} />
          </form>
        </div>
      )}
    </GameFrame>
  )
}
const Said = ({ say }: { say?: { right: boolean; text: string } }) => (
  <p className="said" role="status" data-state={say ? (say.right ? 'right' : 'wrong') : undefined}>
    {say && (say.right ? <Check size={20} weight="bold" aria-hidden /> : <X size={20} weight="bold" aria-hidden />)}
    {say?.text}
  </p>
)

// ---- Catch the Sign ----
function Catch({ again }: { again: () => void }) {
  const [on, setOn] = useState(false)
  const [score, setScore] = useState(0)
  const [n, setN] = useState(0)
  const [say, setSay] = useState<{ right: boolean; text: string }>()
  const [deck] = useState(() => {
    const r = rng(Date.now() % 1e9)
    // Signs you have met first, then everything else.
    const known = Object.keys(get().memory).filter((s) => SIGNS[s] && !['letters', 'numbers'].includes(SIGNS[s].topic))
    const all = get().age === 'kids' ? KIDS.flatMap((u) => u.lessons.flatMap((l) => l.signs)) : SIGN_LIST.map((s) => s.id)
    const rest = all.filter((s) => !known.includes(s) && !['letters', 'numbers'].includes(SIGNS[s].topic))
    const start = known.length >= 8 ? shuffle(known, r) : shuffle([...known, ...rest.slice(0, 24)], r)
    return [...start, ...shuffle(rest.filter((x) => !start.includes(x)), r)].map((id) => ({ id, options: shuffle([id, ...distractors(id, 2, r)], r) }))
  })
  const { id, options } = deck[n % deck.length]
  const { over, ...clock } = useRound(60, on, n)
  const pick = useCallback((o: string) => {
    const right = o === id
    setSay({ right, text: right ? `Caught ${said(SIGNS[id])}` : `That was ${said(SIGNS[id])}` })
    if (right) setScore((s) => s + 1)
    buzz(right ? 20 : [20, 50, 20])
    tone(right ? 'good' : 'miss')
    speak(said(SIGNS[id]))
    setN((x) => x + 1)
  }, [id])
  useEffect(() => {
    if (!on || over) return
    const key = (e: KeyboardEvent) => {
      const o = options[Number(e.key) - 1]
      // A held key repeats, and each answer brings a new sign: one press is one answer.
      if (o && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) pick(o)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [on, over, options, pick])
  return (
    <GameFrame id="catch" score={score} {...clock} over={over} again={again}>
      {!on ? <Ready id="catch" onStart={() => setOn(true)} /> : (
        <div className="split split-quiz">
          <div className="viewer" data-me><Me /><SignerView signs={[id]} who={n} speed={1 + (clock.calm ? 0 : score * 0.07)} /></div>
          <div className="split-text">
            <h1>Which sign is it?</h1>
            <div className="options" role="group" aria-label="Meanings">
              {options.map((o, i) => <button type="button" key={`${n}-${o}`} onClick={() => pick(o)}><kbd aria-hidden>{i + 1}</kbd><span>{word(SIGNS[o])}</span></button>)}
            </div>
            <Said say={say} />
          </div>
        </div>
      )}
    </GameFrame>
  )
}

// ---- Copycat ----
const POOL = ['hello', 'thank_you', 'father', 'mother', 'like', 'eat', 'yes', 'home', 'goodbye', 'water', 'think', 'me']
function Copycat({ again }: { again: () => void }) {
  const { camera: cam, leftHanded } = useProfile()
  const [mode, setMode] = useState<'camera' | 'tap'>()
  const [set4] = useState(() => shuffle(POOL, rng(Date.now() % 1e9)).slice(0, 4))
  const [line, setLine] = useState<string[]>([])
  const [phase, setPhase] = useState<'watch' | 'repeat' | 'over'>('watch')
  const [at, setAt] = useState(0)
  const [now, setNow] = useState(-1)
  const coach = useRef<Coach>(null)
  const score = Math.max(0, line.length - 1)
  const grow = useCallback((l: string[]) => {
    const pool = set4.filter((s) => s !== l[l.length - 1])
    setLine([...l, pool[Math.floor(Math.random() * pool.length)]])
    setPhase('watch')
    setAt(0)
  }, [set4])
  const start = (m: 'camera' | 'tap') => {
    if (m === 'camera') set({ camera: 'on' })
    setMode(m)
    grow([])
  }
  useEffect(() => {
    if (phase === 'repeat' && mode === 'camera') coach.current = coachFor(line[at])
  }, [phase, mode, line, at, leftHanded])
  const hit = () => {
    buzz(20)
    tone('tick')
    if (at + 1 < line.length) setAt(at + 1)
    else grow(line)
  }
  return (
    <GameFrame id="copycat" score={score} over={phase === 'over'} again={again}>
      {!mode ? (
        <Ready id="copycat" onStart={() => {}}>
          <Button className="btn-big" onClick={() => start('camera')}>{cam === 'on' ? 'Sign it back' : 'Turn on camera'}</Button>
          <Button kind="soft" className="btn-big" onClick={() => start('tap')}>Tap it back</Button>
        </Ready>
      ) : (
        <div className="copycat">
          <h1>{phase === 'watch' ? 'Watch' : 'Your turn'}</h1>
          <ol className="beads" aria-label={`${at} of ${line.length} repeated`}>
            {line.map((_, i) => <li key={i} data-done={(phase === 'repeat' && i < at) || undefined} data-now={(phase === 'watch' ? i === now : i === at) || undefined} />)}
          </ol>
          <div className={mode === 'camera' ? 'check-stage' : 'copycat-tap'}>
            <div className="check-signer">
              {phase === 'watch'
                ? <SignerView key={line.length} signs={line} play="once" speed={1.15} who={2} onSign={setNow} onEnd={() => setPhase('repeat')} />
                : <SignerView who={2} label="The signer, waiting for you" />}
            </div>
            {mode === 'camera' ? (
              <CameraPane
                onSkipCamera={() => setMode('tap')}
                onFrame={(f) => {
                  if (phase === 'repeat' && coach.current?.push(f.obs).pass) {
                    coach.current = null
                    hit()
                  }
                }}
              />
            ) : (
              <div className="options" role="group" aria-label="Signs">
                {set4.map((s) => (
                  <button type="button" key={s} disabled={phase === 'watch'} onClick={() => (s === line[at] ? hit() : setPhase('over'))}>
                    <span>{word(SIGNS[s])}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {mode === 'camera' && phase === 'repeat' && (
            <div className="row">
              <p className="hint">Sign number {at + 1}. {set4.map((s) => word(SIGNS[s])).join(', ')} are in the mix.</p>
              <Button kind="soft" onClick={() => setPhase('over')}>I forgot it</Button>
            </div>
          )}
        </div>
      )}
    </GameFrame>
  )
}

// ---- Animal Parade ----
const ZOO = ['cat', 'dog', 'fish', 'cow', 'horse', 'duck', 'elephant', 'bear', 'monkey', 'mouse', 'rabbit', 'turtle', 'bird', 'butterfly', 'pig']
/** Sign an animal and it joins the line. Nothing to lose and nothing to hurry for. */
function Parade({ again }: { again: () => void }) {
  const { camera: cam, leftHanded } = useProfile()
  const [mode, setMode] = useState<'camera' | 'tap'>()
  const [line, setLine] = useState<string[]>([])
  const [r] = useState(() => rng(Date.now() % 1e9))
  const [zoo] = useState(() => shuffle(ZOO, r).slice(0, 8))
  const [pairs] = useState(() => zoo.map((z) => shuffle([z, shuffle(ZOO.filter((x) => x !== z), r)[0]], r)))
  const [nope, setNope] = useState(false)
  const coach = useRef<Coach>(null)
  const id = zoo[Math.min(line.length, zoo.length - 1)]
  const over = line.length >= zoo.length
  useEffect(() => {
    coach.current = coachFor(id)
  }, [id, leftHanded])
  const join = () => {
    buzz([20, 40, 20])
    tone('good')
    speak(said(SIGNS[id]))
    setNope(false)
    setLine((l) => (l.length < zoo.length ? [...l, zoo[l.length]] : l))
  }
  return (
    <GameFrame id="parade" score={line.length} over={over} again={again}>
      {/* Nothing left to ask once everybody has joined. */}
      {over ? null : !mode ? (
        <Ready id="parade" onStart={() => {}}>
          <Button className="btn-big" onClick={() => (set({ camera: 'on' }), setMode('camera'))}>{cam === 'on' ? 'Sign the animals' : 'Turn on camera'}</Button>
          <Button kind="soft" className="btn-big" onClick={() => setMode('tap')}>Tap the animals</Button>
        </Ready>
      ) : (
        <div className="parade">
          <h1>{mode === 'camera' ? `Can you sign ${said(SIGNS[id])}?` : 'Which animal is it?'}</h1>
          <div className={mode === 'camera' ? 'check-stage' : 'copycat-tap'}>
            <div className="check-signer"><SignerView signs={[id]} who={line.length} /></div>
            {mode === 'camera' ? (
              <CameraPane
                onSkipCamera={() => setMode('tap')}
                onFrame={(f) => {
                  if (coach.current?.push(f.obs).pass) {
                    coach.current = null
                    join()
                  }
                }}
              />
            ) : (
              <div className="zoo-pick" role="group" aria-label="Animals">
                {pairs[line.length].map((a) => (
                  <button type="button" key={a} onClick={() => (a === id ? join() : setNope(true))}><Picture sign={a} size={96} /><span>{word(SIGNS[a])}</span></button>
                ))}
                <p role="status">{nope && 'Not that one. Look again!'}</p>
              </div>
            )}
          </div>
          {mode === 'camera' && <Button kind="soft" onClick={join}>Let it join anyway</Button>}
          <ol className="line" aria-label="The parade">{line.map((a) => <li key={a}><Picture sign={a} size={52} /><span className="sr">{said(SIGNS[a])}</span></li>)}</ol>
        </div>
      )}
    </GameFrame>
  )
}

// ---- Daily Five ----
/** The same five signs for everyone on the same date. */
export function dailySigns(day: string): string[] {
  const seed = [...day].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 7)
  return shuffle(SIGN_LIST.filter((s) => !['letters', 'numbers', 'space'].includes(s.topic)).map((s) => s.id), rng(seed)).slice(0, 5)
}
function Daily() {
  const [day] = useState(() => dayKey())
  const [ex] = useState((): Exercise[] => dailySigns(day).map((sign) => ({ kind: 'sign', sign, recall: true })))
  return (
    <Player
      exercises={ex} title="Daily Five" paper="marigold" cast={1} home="practice"
      onFinish={({ first }) => {
        const n = first.filter(Boolean).length
        set((p) => ({ best: { ...p.best, daily: Math.max(n, p.best.daily ?? 0) } }))
        return { share: `ASL Studio Daily Five, ${day}\n${first.map((x) => (x ? '\u25cf' : '\u25cb')).join(' ')}  ${n} of 5 from memory\n${location.origin}${location.pathname}#/play/daily` }
      }}
    />
  )
}

// ---- Hand warm-up ----
const MOVES: [shape: string, say: string][] = [
  ['5', 'Open your hand wide'], ['S', 'Close it into a soft fist'], ['flat', 'Straighten, fingers together'], ['F', 'Thumb meets index finger'],
  ['8', 'Thumb meets middle finger'], ['7', 'Thumb meets ring finger'], ['W', 'Thumb meets pinky'], ['5', 'And open wide again'],
]
function Warmup() {
  const [at, setAt] = useState(-1)
  const held = useRef({ since: 0, done: false })
  const move = MOVES[Math.min(Math.max(at, 0), MOVES.length - 1)]
  const next = () => {
    held.current = { since: 0, done: false }
    setAt((i) => i + 1)
  }
  const tl = useMemo(() => timeline([{ id: 'w', gloss: '', en: [''], topic: '', how: '', keys: [K(move[0], 'front', 'palm', 'out', 'up')] } as Sign], { bare: true }), [move])
  const over = at >= MOVES.length
  useEffect(() => {
    if (over) addXp(5)
  }, [over])
  return (
    <div className="player paper-sky">
      <header className="player-top">
        <a className="icon-btn" href="#/practice" aria-label="Leave the warm-up"><X size={24} weight="bold" /></a>
        <div className="progress" role="progressbar" aria-label="Warm-up" aria-valuemin={0} aria-valuemax={MOVES.length} aria-valuenow={Math.max(0, at)}><span style={{ transform: `scaleX(${Math.max(0, Math.min(at, MOVES.length)) / MOVES.length})` }} /></div>
      </header>
      <main className="player-main">
        {at < 0 ? (
          <Ready id="warmup" onStart={next} />
        ) : over ? (
          <div className="over">
            <SignerView signs={['good']} who={2} label="The signer cheering you on" />
            <h1>Hands are ready</h1>
            <p className="lede">Do it again with your other hand if you like.</p>
            <div className="row"><Button onClick={() => (held.current = { since: 0, done: false }, setAt(0))}>Other hand</Button><Button kind="soft" onClick={() => go('')}>Go to lessons</Button></div>
          </div>
        ) : (
          <div className="check">
            <h1>{move[1]}</h1>
            <div className="check-stage">
              <div className="check-signer"><SignerView timeline={tl} framing="near" who={2} label={SHAPES[move[0]].how} /></div>
              <CameraPane
                onSkipCamera={() => set({ camera: 'off' })}
                onFrame={(f) => {
                  const h = [f.obs.left, f.obs.right].filter((x) => !!x)
                  const ok = h.some((x) => scoreShape(x.features, SHAPES[move[0]]).score > 0.4)
                  const s = held.current
                  if (!ok) s.since = 0
                  else if (!s.since) s.since = f.obs.t
                  else if (!s.done && f.obs.t - s.since > 1) {
                    s.done = true
                    buzz(20)
                    next()
                  }
                }}
              />
            </div>
            <div className="check-foot">
              <p className="hint">Hold each shape for a second. Stop if anything hurts.</p>
              <Button kind="soft" onClick={next}>Next shape</Button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
