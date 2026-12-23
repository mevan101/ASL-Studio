import { Check, X } from '@phosphor-icons/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Coach } from '../core/grade'
import type { Exercise } from '../data/exercises'
import { buildReview, distractors, rng, shuffle } from '../data/exercises'
import { SIGN_LIST, SIGNS, said, word } from '../data/signs'
import { addXp, dueSigns, get, set, useProfile } from '../state/store'
import { buzz, Button } from '../ui/bits'
import { CameraPane, type Ghost } from '../ui/CameraPane'
import { go } from '../ui/route'
import { SignerView } from '../ui/SignerView'
import type { Frame } from '../vision/tracker'
import { Player } from './Lesson'
import { GAMES } from './Practice'

export function Game({ id }: { id: string }) {
  const [round, setRound] = useState(0)
  const again = () => setRound(round + 1)
  switch (id) {
    case 'rush': return <Rush key={round} again={again} />
    case 'catch': return <Catch key={round} again={again} />
    case 'copycat': return <Copycat key={round} again={again} />
    case 'reader': return <Reader key={round} again={again} />
    case 'brows': return <Brows key={round} />
    case 'review': return <Review />
    default: return SIGNS[id] ? <Single id={id} /> : <p className="loading">That game does not exist. <a href="#/practice">See all games</a></p>
  }
}

// ---- lessons made on the spot ----
function Review() {
  const [ex] = useState(() => buildReview(dueSigns(get()).slice(0, 12), Date.now() % 1e9))
  if (!ex.length) return <p className="loading">Nothing to review right now. <a href="#/practice">Play a game instead</a></p>
  return <Player exercises={ex} title="Review" paper="marigold" cast={2} home="practice" />
}
function Single({ id }: { id: string }) {
  const [ex] = useState((): Exercise[] => [{ kind: 'sign', sign: id, recall: false }, { kind: 'sign', sign: id, recall: true }])
  return <Player exercises={ex} title={word(SIGNS[id])} paper="turquoise" cast={1} home={`dictionary/${id}`} />
}
const ASKS: [string, 'up' | 'down', string][] = [
  ['Are you tired?', 'up', 'you tired'], ['Who is your teacher?', 'down', 'your teach person who'], ['Do you want water?', 'up', 'you want water'],
  ['Why are you sad?', 'down', 'you sad why'], ['Is your family Deaf?', 'up', 'your family deaf'], ['Where is the bathroom?', 'down', 'bathroom where'],
  ['Do you like school?', 'up', 'school you like'], ['When is the party?', 'down', 'when'], ['Can you help me?', 'up', 'can help_me'],
  ['Which one do you want?', 'down', 'you want which'], ['Are you cold?', 'up', 'you cold'], ['What is your name?', 'down', 'your name what'],
]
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
function Frame({ id, score, left, total = 60, over, again, children }: {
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
    addXp(score * 2)
    if (score > was) set((p) => ({ best: { ...p.best, [id]: score } }))
    // Runs once, when the game ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over])
  return (
    <div className={`player paper-${g.paper}`}>
      <header className="player-top">
        <a className="icon-btn" href="#/practice" aria-label="Leave this game"><X size={24} weight="bold" /></a>
        {left !== undefined && <div className="progress" role="timer" aria-label={`${Math.ceil(left)} seconds left`}><span style={{ transform: `scaleX(${left / total})` }} /></div>}
        {left === undefined && <div className="progress-gap" />}
        <p className="score"><b>{score}</b> {unit}</p>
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
function Ready({ id, onStart, children }: { id: string; onStart: () => void; children?: React.ReactNode }) {
  const g = GAMES.find((x) => x.id === id)!
  return (
    <div className="over">
      <SignerView signs={g.signs} who={g.who} label="The signer, waiting for you" />
      <h1>{g.name}</h1>
      <p className="lede">{g.how}</p>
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
  const [over, setOver] = useState(false)
  const [score, setScore] = useState(0)
  const [words] = useState(() => shuffle(WORDS, rng(Date.now() % 1e9)))
  const [w, setW] = useState(0)
  const [l, setL] = useState(0)
  const coach = useRef<Coach>(null)
  const target = words[w % words.length]
  const left = useClock(60, on && live && !over, () => setOver(true))
  useEffect(() => {
    coach.current = new Coach(SIGNS[`letter_${target[l]}`], leftHanded)
  }, [target, l, leftHanded])
  const step = () => {
    if (l + 1 < target.length) return setL(l + 1)
    setL(0)
    setW(w + 1)
    setScore(score + 1)
    buzz([20, 40, 40])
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
    <Frame id="rush" score={score} left={left} over={over} again={again}>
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
    </Frame>
  )
}

// ---- Quick Reader ----
const NAMES = ['sam', 'mia', 'leo', 'zoe', 'max', 'ivy', 'ben', 'ana', 'kai', 'amy', 'jack', 'lily', 'omar', 'ruby', 'noah', 'emma', 'luis', 'nina', 'alex', 'priya', 'jonah', 'chloe', 'diego', 'fatima']
function Reader({ again }: { again: () => void }) {
  const [on, setOn] = useState(false)
  const [over, setOver] = useState(false)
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
  const left = useClock(75, on && !over, () => setOver(true))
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
    <Frame id="reader" score={score} left={left} total={75} over={over} again={again}>
      {!on ? <Ready id="reader" onStart={() => setOn(true)} /> : (
        <div className="split split-quiz">
          <div className="viewer"><SignerView signs={signs} play="once" take={take} speed={0.8 + score * 0.1} who={4} label="The signer, spelling a name" /></div>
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
    </Frame>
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
  const [over, setOver] = useState(false)
  const [score, setScore] = useState(0)
  const [n, setN] = useState(0)
  const [say, setSay] = useState<{ right: boolean; text: string }>()
  const [deck] = useState(() => {
    const r = rng(Date.now() % 1e9)
    // Signs you have met first, then everything else.
    const known = Object.keys(get().memory).filter((s) => SIGNS[s] && !['letters', 'numbers'].includes(SIGNS[s].topic))
    const rest = SIGN_LIST.filter((s) => !known.includes(s.id) && !['letters', 'numbers'].includes(s.topic)).map((s) => s.id)
    const start = known.length >= 8 ? shuffle(known, r) : shuffle([...known, ...rest.slice(0, 24)], r)
    return [...start, ...shuffle(rest.filter((x) => !start.includes(x)), r)].map((id) => ({ id, options: shuffle([id, ...distractors(id, 2, r)], r) }))
  })
  const { id, options } = deck[n % deck.length]
  const left = useClock(60, on && !over, () => setOver(true))
  const pick = useCallback((o: string) => {
    const right = o === id
    setSay({ right, text: right ? `Caught ${said(SIGNS[id])}` : `That was ${said(SIGNS[id])}` })
    if (right) setScore((s) => s + 1)
    buzz(right ? 20 : [20, 50, 20])
    setN((x) => x + 1)
  }, [id])
  useEffect(() => {
    if (!on || over) return
    const key = (e: KeyboardEvent) => {
      const o = options[Number(e.key) - 1]
      if (o) pick(o)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [on, over, options, pick])
  return (
    <Frame id="catch" score={score} left={left} over={over} again={again}>
      {!on ? <Ready id="catch" onStart={() => setOn(true)} /> : (
        <div className="split split-quiz">
          <div className="viewer"><SignerView signs={[id]} who={n} speed={1 + score * 0.07} /></div>
          <div className="split-text">
            <h1>Which sign is it?</h1>
            <div className="options" role="group" aria-label="Meanings">
              {options.map((o, i) => <button type="button" key={`${n}-${o}`} onClick={() => pick(o)}><kbd aria-hidden>{i + 1}</kbd><span>{word(SIGNS[o])}</span></button>)}
            </div>
            <Said say={say} />
          </div>
        </div>
      )}
    </Frame>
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
    if (phase === 'repeat' && mode === 'camera') coach.current = new Coach(SIGNS[line[at]], leftHanded)
  }, [phase, mode, line, at, leftHanded])
  const hit = () => {
    buzz(20)
    if (at + 1 < line.length) setAt(at + 1)
    else grow(line)
  }
  return (
    <Frame id="copycat" score={score} over={phase === 'over'} again={again}>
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
    </Frame>
  )
}
