import { Check } from '@phosphor-icons/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { Coach } from '../core/grade'
import { distractors, type Exercise, rng, shuffle } from '../data/exercises'
import { KIDS } from '../data/paths'
import { said, SIGN_LIST, SIGNS, word } from '../data/signs'
import { STORIES, storiesFor } from '../data/stories'
import { coachFor } from '../state/coach'
import { get, mode as ageMode, set, useProfile } from '../state/store'
import { buzz, Button } from '../ui/bits'
import { CameraPane } from '../ui/CameraPane'
import { hasPicture, Picture } from '../ui/Picture'
import { SignerView } from '../ui/SignerView'
import { say, tone } from '../ui/sound'
import { GameFrame, Ready, useRound } from './Games'
import { Player } from './Lesson'

const spelled = (id: string) => ['letters', 'numbers', 'space'].includes(SIGNS[id].topic)
/** Signs the learner has met, topped up with easy ones. */
export function deckOf(n: number, r: () => number, ok: (id: string) => boolean = () => true) {
  const known = Object.keys(get().memory).filter((s) => SIGNS[s] && !spelled(s) && ok(s))
  const all = (get().age === 'kids' ? KIDS.flatMap((u) => u.lessons.flatMap((l) => l.signs)) : SIGN_LIST.map((s) => s.id)).filter((s) => !spelled(s) && ok(s) && !known.includes(s))
  return [...shuffle(known, r), ...shuffle(all, r)].slice(0, n)
}

// ---- Match up ----
/** Turn two cards: one signs, one says what it means. Only cards that are up cost any drawing. */
export function Match({ again }: { again: () => void }) {
  const kids = get().age === 'kids'
  const pairs = kids ? 4 : 6
  const [r] = useState(() => rng(Date.now() % 1e9))
  const [on, setOn] = useState(false)
  const [board, setBoard] = useState(0)
  const [ids] = useState(() => {
    // Every word on a board has to be different, and one sign apart from its neighbours.
    const all = deckOf(400, r, (s) => !kids || hasPicture(s))
    return all.filter((s, i) => all.findIndex((x) => word(SIGNS[x]) === word(SIGNS[s])) === i)
  })
  const deal = (b: number) => {
    const from = (b * pairs) % Math.max(pairs, ids.length - pairs)
    return shuffle(ids.slice(from, from + pairs).flatMap((id) => [{ id, side: 'sign' as const }, { id, side: 'word' as const }]), r)
  }
  const [cards, setCards] = useState(() => deal(0))
  const [up, setUp] = useState<number[]>([])
  const [found, setFound] = useState<string[]>([])
  const [score, setScore] = useState(0)
  const [note, setNote] = useState('')
  const { over: out, ...clock } = useRound(120, on, 0)
  const cleared = found.length === pairs
  const over = clock.calm ? cleared : out

  useEffect(() => {
    if (up.length < 2) return
    const [a, b] = up.map((i) => cards[i])
    const hit = a.id === b.id
    const t = setTimeout(() => {
      setUp([])
      if (!hit) return setNote('Not a pair. Remember where they are.')
      buzz(25)
      tone('good')
      say(said(SIGNS[a.id]))
      setNote(`${word(SIGNS[a.id])}, that's a pair`)
      setFound((f) => [...f, a.id])
      setScore((s) => s + 1)
    }, hit ? 1100 : 2000)
    return () => clearTimeout(t)
    // `cards` only changes when nothing is turned.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [up])
  useEffect(() => {
    if (!cleared || clock.calm) return
    const t = setTimeout(() => {
      setFound([])
      setNote('A new set')
      setCards(deal(board + 1))
      setBoard(board + 1)
    }, 900)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleared])
  const turn = (i: number) => {
    if (up.length === 2 || up.includes(i)) return
    tone('tick')
    setUp([...up, i])
  }
  return (
    <GameFrame id="match" score={score} {...(clock.calm ? { calm: true, left: pairs - found.length, total: pairs } : clock)} over={over} again={again}>
      {!on ? <Ready id="match" onStart={() => setOn(true)} /> : (
        <div className="match">
          <h1 className="hint">{kids ? 'Find the sign and its picture' : 'Find the sign and its meaning'}</h1>
          <ol className="cards" data-n={pairs}>
            {cards.map((c, i) => {
              const done = found.includes(c.id)
              const open = up.includes(i) || done
              return (
                <li key={`${board}-${i}`}>
                  <button type="button" disabled={done} data-up={open || undefined} data-done={done || undefined} onClick={() => turn(i)}
                    aria-label={open ? (c.side === 'word' ? word(SIGNS[c.id]) : done ? `Sign for ${said(SIGNS[c.id])}` : 'A sign') : `Card ${i + 1}, face down`}>
                    {open
                      ? done ? <span className="card-word"><Check size={24} weight="bold" aria-hidden />{word(SIGNS[c.id])}</span>
                        : c.side === 'sign' ? <SignerView signs={[c.id]} who={i} speed={1.15} label="" />
                        : <span className="card-word">{kids && <Picture sign={c.id} size={64} />}{word(SIGNS[c.id])}</span>
                      : <span className="card-back" aria-hidden>{i + 1}</span>}
                  </button>
                </li>
              )
            })}
          </ol>
          <p className="spot-note" role="status">{note}</p>
        </div>
      )}
    </GameFrame>
  )
}

// ---- Keep the Beat ----
const ROUNDS = 8
/** Four beats to answer. Visible first; the ticking is for those who want it. */
const BEATS = 4
/** Call and response: the signer signs, you answer inside the four beats. */
export function Beat({ again }: { again: () => void }) {
  const { camera: cam } = useProfile()
  const [r] = useState(() => rng(Date.now() % 1e9))
  const [deck] = useState(() => deckOf(ROUNDS, r))
  const [how, setHow] = useState<'camera' | 'feel'>()
  const [n, setN] = useState(0)
  const [beat, setBeat] = useState(0)
  const [hit, setHit] = useState(false)
  const [score, setScore] = useState(0)
  const [live, setLive] = useState(false)
  const coach = useRef<Coach>(null)
  const over = n >= ROUNDS
  const id = deck[Math.min(n, ROUNDS - 1)]
  /** 0 while the signer signs, then 1 to 4. */
  const yours = beat > 0
  const pulse = 950 / Math.min(1, ageMode().speed)
  const wait = how === 'camera' && !live
  useEffect(() => {
    if (!beat || over) return
    tone(beat === 1 ? 'go' : 'tick')
    const t = setTimeout(() => {
      if (beat < BEATS) return setBeat(beat + 1)
      if (how === 'feel') setScore((s) => s + 1)
      coach.current = null
      setHit(false)
      setBeat(0)
      setN((x) => x + 1)
    }, pulse)
    return () => clearTimeout(t)
  }, [beat, over, pulse, how])
  const start = () => {
    if (beat || over || wait) return
    coach.current = coachFor(id)
    setBeat(1)
  }
  const begin = (m: 'camera' | 'feel') => {
    if (m === 'camera') set({ camera: 'on' })
    setHow(m)
  }
  let body: ReactNode = (
    <Ready id="beat" onStart={() => {}}>
      <Button className="btn-big" onClick={() => begin('camera')}>{cam === 'on' ? 'Start game' : 'Turn on camera'}</Button>
      <Button kind="soft" className="btn-big" onClick={() => begin('feel')}>Play without camera</Button>
    </Ready>
  )
  if (how) {
    body = (
      <div className="copycat beat">
        <h1>{wait ? 'Get ready' : yours ? (hit ? 'In time!' : 'Your turn') : `Watch: ${word(SIGNS[id])}`}</h1>
        <ol className="pulse" aria-hidden>{Array.from({ length: BEATS }, (_, i) => <li key={i} data-on={beat === i + 1 || undefined} data-hit={(hit && yours) || undefined} />)}</ol>
        <div className={how === 'camera' ? 'check-stage' : 'beat-solo'}>
          <div className="check-signer">
            {yours || wait
              ? <SignerView who={3} label="The signer, waiting for you" />
              : <SignerView key={n} signs={[id]} play="once" speed={1.1} who={3} onEnd={start} />}
          </div>
          {how === 'camera' && (
            <CameraPane
              good={hit} onSkipCamera={() => setHow('feel')}
              onFrame={(f) => {
                if (!live) setLive(true)
                if (yours && coach.current?.push(f.obs).pass) {
                  coach.current = null
                  buzz(20)
                  tone('good')
                  setHit(true)
                  setScore((s) => s + 1)
                }
              }}
            />
          )}
        </div>
      </div>
    )
  }
  return <GameFrame id="beat" score={score} calm left={ROUNDS - n} total={ROUNDS} over={over} again={again}>{body}</GameFrame>
}

// ---- Sound off ----
/** Same English word on every card, but only one signer means it. Read faces and hands under time. */
export function Spot({ again }: { again: () => void }) {
  const [r] = useState(() => rng(Date.now() % 1e9))
  const [on, setOn] = useState(false)
  const [n, setN] = useState(0)
  const [score, setScore] = useState(0)
  const [note, setNote] = useState('')
  const [picked, setPicked] = useState<string>()
  const [deck] = useState(() => deckOf(60, r).map((id) => ({ id, cards: shuffle([id, ...distractors(id, 3, r)], r) })))
  const { over, ...clock } = useRound(75, on, n)
  const { id, cards } = deck[n % deck.length]
  const pick = (c: string) => {
    if (picked) return
    const right = c === id
    setPicked(c)
    tone(right ? 'good' : 'miss')
    buzz(right ? 20 : [20, 50, 20])
    setNote(right ? `Yes, ${said(SIGNS[id])}` : `That one was ${said(SIGNS[c])}`)
    if (right) setScore(score + 1)
  }
  useEffect(() => {
    if (!picked) return
    const t = setTimeout(() => {
      setPicked(undefined)
      setN((x) => x + 1)
    }, picked === id ? 600 : 1500)
    return () => clearTimeout(t)
  }, [picked, id])
  useEffect(() => {
    if (on && !over) say(said(SIGNS[id]))
  }, [on, over, id])
  return (
    <GameFrame id="spot" score={score} {...clock} over={over} again={again}>
      {!on ? <Ready id="spot" onStart={() => setOn(true)} /> : (
        <div className="match">
          <h1 className="hint">Who is signing “{word(SIGNS[id])}”?</h1>
          <ol className="cards" data-n="2">
            {cards.map((c, i) => (
              <li key={`${n}-${c}`}>
                <button type="button" data-up data-right={(picked && c === id) || undefined} data-wrong={(picked === c && c !== id) || undefined} onClick={() => pick(c)} aria-label={`Signer ${i + 1}`}>
                  <SignerView signs={[c]} who={n + i} label="" />
                </button>
              </li>
            ))}
          </ol>
          <p className="spot-note" role="status">{note}</p>
        </div>
      )}
    </GameFrame>
  )
}

// ---- stories ----
/** `id` for one story, or whichever comes next. */
export function StoryPlayer({ id }: { id?: string }) {
  const [story] = useState(() => {
    const mine = storiesFor(get().age)
    return STORIES.find((s) => s.id === id) ?? mine[(get().best.story ?? 0) % mine.length]
  })
  const [ex] = useState((): Exercise[] => {
    const l = story.lines[story.yours]
    return [{ kind: 'story', story, seed: Date.now() % 1e6 }, { kind: 'perform', sentence: { ...l, id: story.id, not: ['', ''] } }]
  })
  return (
    <Player
      exercises={ex} title={story.title} paper={story.paper} cast={story.who} home="talk"
      onFinish={() => {
        set((p) => ({ best: { ...p.best, story: (p.best.story ?? 0) + 1 } }))
        return {}
      }}
    />
  )
}
