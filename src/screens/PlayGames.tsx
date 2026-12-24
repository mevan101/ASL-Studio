import { ArrowCounterClockwise, ArrowsClockwise, Check, ClosedCaptioning, X } from '@phosphor-icons/react'
import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react'
import type { Coach } from '../core/grade'
import { distractors, rng, shuffle } from '../data/exercises'
import { type Quest, questsFor } from '../data/quests'
import { ASKED, FAMILIES } from '../data/replies'
import { said, SIGNS, word } from '../data/signs'
import { coachFor } from '../state/coach'
import { addXp, get, mode as ageMode, set, useProfile } from '../state/store'
import { buzz, Button } from '../ui/bits'
import { CameraPane } from '../ui/CameraPane'
import { Me } from '../ui/Me'
import { hasPicture, Picture } from '../ui/Picture'
import { go } from '../ui/route'
import { SignerView } from '../ui/SignerView'
import { SoundButton } from '../ui/SoundButton'
import { say, tone } from '../ui/sound'
import { Options } from './Exercises'
import { GameFrame, Ready, useRound } from './Games'
import { deckOf } from './MoreGames'

const useSeed = () => useState(() => rng(Date.now() % 1e9))[0]

// ---- Your Move ----
/** Which endings of a story somebody has seen, kept as `quest-<story>-<ending>` beside the best scores. */
const endings = (q: Quest) => Object.keys(q.stops).filter((s) => !q.stops[s].picks)
const seenOf = (best: Record<string, number>, q: Quest) => endings(q).filter((e) => best[`quest-${q.id}-${e}`])

export function Quests({ again }: { again: () => void }) {
  const { age, best } = useProfile()
  const [quest, setQuest] = useState<Quest>()
  const mine = questsFor(age)
  if (quest) return <Journey quest={quest} leave={again} />
  return (
    <div className="player paper-marigold">
      <header className="player-top">
        <a className="icon-btn" href="#/practice" aria-label="Leave this game"><X size={24} weight="bold" /></a>
        <div className="progress-gap" />
      </header>
      <main className="player-main">
        <div className="quests">
          <h1>Your Move</h1>
          <p className="lede">Sign a word and the story goes there. Pick one to start.</p>
          <ul className="scenes">
            {mine.map((q) => (
              <li key={q.id} className={`paper-${q.paper}`}>
                <button type="button" className="scene" onClick={() => setQuest(q)}>
                  <span className="scene-photo"><SignerView signs={q.stops.start.they.signs.slice(-1)} who={q.who} play="still" label="" /></span>
                  <strong>{q.title}</strong>
                  <span>{q.about}</span>
                  <b>{seenOf(best, q).length} of {endings(q).length} endings found</b>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  )
}

function Journey({ quest, leave }: { quest: Quest; leave: () => void }) {
  const { camera, age, leftHanded, best } = useProfile()
  const [how, setHow] = useState<'camera' | 'tap' | undefined>(camera === 'ask' ? undefined : camera === 'on' ? 'camera' : 'tap')
  const [trail, setTrail] = useState(['start'])
  const [read, setRead] = useState(age === 'kids')
  const [take, setTake] = useState(0)
  /** The sign that was just accepted, shown for a moment before the story moves. */
  const [took, setTook] = useState<string>()
  /** Look at how a word is signed. */
  const [peek, setPeek] = useState<string>()
  const here = trail[trail.length - 1]
  const { they, picks } = quest.stops[here]
  const coaches = useRef<{ sign: string; coach: Coach }[]>([])
  useEffect(() => {
    coaches.current = Object.keys(picks ?? {}).map((sign) => ({ sign, coach: coachFor(sign) }))
  }, [picks, leftHanded])
  const pick = useCallback((sign: string) => {
    coaches.current = []
    buzz(20)
    tone('good')
    say(said(SIGNS[sign]))
    setTook(sign)
    setPeek(undefined)
  }, [])
  useEffect(() => {
    if (!took || !picks) return
    const t = setTimeout(() => {
      setTook(undefined)
      setTrail((x) => [...x, picks[took]])
    }, 1100)
    return () => clearTimeout(t)
  }, [took, picks])
  useEffect(() => {
    if (picks) return
    tone('win')
    say(they.en)
    const id = `quest-${quest.id}-${here}`
    if (get().best[id]) return void addXp(5)
    addXp(15)
    set((p) => ({ best: { ...p.best, [id]: 1, quest: (p.best.quest ?? 0) + 1 } }))
  }, [picks, here, quest.id, they.en])
  const back = () => {
    setTook(undefined)
    setPeek(undefined)
    setTrail((x) => x.slice(0, -1))
  }
  const found = seenOf(best, quest).length
  const all = endings(quest).length

  return (
    <div className={`player paper-${quest.paper}`}>
      <header className="player-top">
        <button type="button" className="icon-btn" onClick={leave} aria-label="Leave this story"><X size={24} weight="bold" /></button>
        <ol className="trail" aria-label="Your way so far">
          {trail.slice(1).map((s, i) => {
            const by = Object.entries(quest.stops[trail[i]].picks ?? {}).find(([, to]) => to === s)![0]
            return <li key={i}>{word(SIGNS[by])}</li>
          })}
        </ol>
        <SoundButton />
      </header>
      <main className="player-main">
        <div className="journey" key={here}>
          <div className="journey-tell">
            <div className="journey-signer">
              <SignerView
                key={peek ?? 'tell'} signs={peek ? [peek] : they.signs} faces={peek ? undefined : they.faces} take={take} who={quest.who} turnable
                label={peek ? `The signer, showing ${said(SIGNS[peek])}` : 'The storyteller'}
                onSign={(i) => i === 0 && take === 0 && !peek && read && picks && say(they.en)}
              />
            </div>
            <p className="journey-say" data-read={read || peek || !picks || undefined}>{peek ? `This is ${said(SIGNS[peek])}` : read || !picks ? they.en : 'What are they telling you?'}</p>
            <div className="row journey-bar">
              {peek
                ? <Button kind="soft" onClick={() => setPeek(undefined)}>Back to the story</Button>
                : <Button kind="soft" icon={ArrowsClockwise} onClick={() => setTake(take + 1)}>Tell me again</Button>}
              {picks && <Button kind="soft" icon={ClosedCaptioning} aria-pressed={read} onClick={() => setRead(!read)}>{read ? 'Hide English' : 'Show English'}</Button>}
            </div>
          </div>
          {!picks ? (
            <div className="journey-end">
              <h1>The end</h1>
              <p className="lede">{found} of {all} endings found.{found < all ? ' There is more to see.' : ' You have seen them all!'}</p>
              <div className="row">
                <Button onClick={() => setTrail(['start'])}>{found < all ? 'Find another ending' : 'Play it again'}</Button>
                <Button kind="soft" onClick={leave}>Other stories</Button>
                <Button kind="plain" onClick={() => go('practice')}>All games</Button>
              </div>
            </div>
          ) : (
            <div className="journey-pick">
              <h1>{took ? `${word(SIGNS[took])}!` : how === 'camera' ? 'Sign where to go' : 'Where to?'}</h1>
              <div className="forks" role="group" aria-label="Where to go">
                {Object.keys(picks).map((s) => (
                  <div key={s} className="fork" data-on={took === s || undefined} data-off={(took && took !== s) || undefined}>
                    <button type="button" disabled={!!took || !how} onClick={() => pick(s)}>
                      {hasPicture(s) && <Picture sign={s} size={56} />}<span>{word(SIGNS[s])}</span>
                    </button>
                    <Button kind="plain" disabled={!!took} onClick={() => setPeek(s)}>How to sign it</Button>
                  </div>
                ))}
              </div>
              {how === 'camera' && (
                <CameraPane
                  good={!!took} onSkipCamera={() => setHow('tap')}
                  onFrame={(f) => {
                    const hit = coaches.current.find(({ coach }) => coach.push(f.obs).pass)
                    if (hit) pick(hit.sign)
                  }}
                />
              )}
              {!how && (
                <div className="row">
                  <Button onClick={() => (set({ camera: 'on' }), setHow('camera'))}>Turn on camera</Button>
                  <Button kind="soft" onClick={() => setHow('tap')}>Tap instead</Button>
                </div>
              )}
              {trail.length > 1 && !took && <Button kind="plain" icon={ArrowCounterClockwise} onClick={back}>Go back one step</Button>}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

// ---- Quick Answer ----
/** Understand a question in ASL well enough to answer it. The English only appears afterwards. */
export function QuickAnswer({ again }: { again: () => void }) {
  const r = useSeed()
  const [on, setOn] = useState(false)
  const [n, setN] = useState(0)
  const [score, setScore] = useState(0)
  const [take, setTake] = useState(0)
  const [picked, setPicked] = useState<string>()
  // The first ten are easier. Shuffle inside each half, so it still gets harder.
  const [deck] = useState(() => [...shuffle(ASKED.slice(0, 10), r), ...shuffle(ASKED.slice(10), r)].map((a) => ({ ...a, options: shuffle([a.right, ...a.not], r) })))
  const { over, ...clock } = useRound(120, on, n)
  const a = deck[n % deck.length]
  const pick = (o: string) => {
    if (picked) return
    const right = o === a.right
    setPicked(o)
    tone(right ? 'good' : 'miss')
    say(a.they.en)
    if (right) setScore(score + 1)
  }
  return (
    <GameFrame id="answer" score={score} {...clock} over={over} again={again}>
      {!on ? <Ready id="answer" onStart={() => setOn(true)} /> : (
        <div className="split split-quiz">
          <div className="viewer" data-me>
            <Me />
            <SignerView key={n} signs={a.they.signs} faces={a.they.faces} take={take} who={n} label="Somebody asking you something" />
            <div className="viewer-bar"><Button kind="soft" icon={ArrowsClockwise} onClick={() => setTake(take + 1)}>Ask me again</Button></div>
          </div>
          <div className="split-text">
            <h1>{picked ? `“${a.they.en}”` : 'What do you say?'}</h1>
            <Options key={n} label="Replies" answer={a.right} picked={picked} list={a.options.map((o) => ({ id: o, label: o }))} onPick={pick} />
            {picked && <Button autoFocus onClick={() => (setPicked(undefined), setN(n + 1))}>Next question</Button>}
          </div>
        </div>
      )}
    </GameFrame>
  )
}

// ---- Odd One Out ----
/** Two from one family, one from another. No reading needed until you have answered. */
export function Odd({ again }: { again: () => void }) {
  const r = useSeed()
  const [on, setOn] = useState(false)
  const [n, setN] = useState(0)
  const [score, setScore] = useState(0)
  const [picked, setPicked] = useState<number>()
  const [deck] = useState(() => {
    const kids = get().age === 'kids'
    const fams = FAMILIES.map((f) => ({ ...f, signs: f.signs.filter((s) => !kids || hasPicture(s) || f.name === 'family') })).filter((f) => f.signs.length > 1)
    return Array.from({ length: 40 }, () => {
      const [home, other] = shuffle(fams, r)
      const [x, y] = shuffle(home.signs, r)
      const odd = shuffle(other.signs, r)[0]
      return { name: home.name, odd, cards: shuffle([x, y, odd], r) }
    })
  })
  const { over, ...clock } = useRound(90, on, n)
  const { cards, odd, name } = deck[n % deck.length]
  const pick = (i: number) => {
    if (picked !== undefined) return
    const right = cards[i] === odd
    setPicked(i)
    tone(right ? 'good' : 'miss')
    buzz(right ? 20 : [20, 50, 20])
    if (right) setScore(score + 1)
  }
  return (
    <GameFrame id="odd" score={score} {...clock} over={over} again={again}>
      {!on ? <Ready id="odd" onStart={() => setOn(true)} /> : (
        <div className="match odd">
          <h1 className="hint">{picked === undefined ? 'Which one does not belong?' : `${word(SIGNS[odd])} is the odd one out`}</h1>
          <ol className="cards" data-n="3">
            {cards.map((c, i) => (
              <li key={`${n}-${c}`}>
                <button type="button" data-up data-right={(picked !== undefined && c === odd) || undefined} data-wrong={(picked === i && c !== odd) || undefined} onClick={() => pick(i)} aria-label={picked === undefined ? `Signer ${i + 1}` : word(SIGNS[c])}>
                  <SignerView signs={[c]} who={n + i} label="" />
                  {picked !== undefined && <span className="odd-word">{hasPicture(c) && <Picture sign={c} size={30} />}{word(SIGNS[c])}</span>}
                </button>
              </li>
            ))}
          </ol>
          <div className="odd-foot">
            <p className="spot-note" role="status">{picked !== undefined && `The other two are ${name}.`}</p>
            {picked !== undefined && <Button autoFocus onClick={() => (setPicked(undefined), setN(n + 1))}>Next</Button>}
          </div>
        </div>
      )}
    </GameFrame>
  )
}

// ---- Pass and Play ----
const TURNS = 8
/** Two people, one screen: one looks and signs, the other guesses. You win or lose it together. */
export function Charades({ again }: { again: () => void }) {
  const r = useSeed()
  const kids = get().age === 'kids'
  const [step, setStep] = useState<'ready' | 'pass' | 'look' | 'guess'>('ready')
  const [n, setN] = useState(0)
  const [score, setScore] = useState(0)
  const [picked, setPicked] = useState<string>()
  const [deck] = useState(() => deckOf(TURNS, r, (s) => !kids || hasPicture(s)).map((id) => {
    const options = kids
      ? [id, ...shuffle(deckOf(400, r, (s) => hasPicture(s) && s !== id && word(SIGNS[s]) !== word(SIGNS[id])), r).slice(0, 3)]
      : [id, ...distractors(id, 3, r)]
    return { id, options: shuffle(options, r) }
  }))
  const over = n >= TURNS
  const { id, options } = deck[Math.min(n, TURNS - 1)]
  const signer = n % 2 ? 'Player 2' : 'Player 1'
  const other = n % 2 ? 'Player 1' : 'Player 2'
  const pick = (o: string) => {
    const right = o === id
    setPicked(o)
    tone(right ? 'good' : 'miss')
    say(said(SIGNS[id]))
    if (right) setScore(score + 1)
  }
  return (
    <GameFrame id="charades" score={score} calm left={TURNS - n} total={TURNS} over={over} again={again}>
      {step === 'ready' ? <Ready id="charades" onStart={() => setStep('pass')} /> : step === 'pass' ? (
        <div className="over pass">
          <div className="pass-who" style={{ '--n': n % 2 } as CSSProperties} aria-hidden>{(n % 2) + 1}</div>
          <h1>{signer}, take the screen</h1>
          <p className="lede">{other}, look away. No peeking.</p>
          <div className="row"><Button className="btn-big" onClick={() => setStep('look')}>I have it, show me</Button></div>
        </div>
      ) : step === 'look' ? (
        <div className="split split-quiz">
          <div className="viewer"><SignerView signs={[id]} who={n} speed={ageMode().speed < 1 ? 0.8 : 1} turnable label={`The signer, showing ${said(SIGNS[id])}`} /></div>
          <div className="split-text">
            <h1>{word(SIGNS[id])}</h1>
            <p className="lede">{SIGNS[id].how}</p>
            <p>Try it a few times. When you are ready, hide it and sign it to {other}. No talking!</p>
            <Button onClick={() => setStep('guess')}>Hide it, I am ready</Button>
          </div>
        </div>
      ) : (
        <div className="guess">
          <h1>{picked ? (picked === id ? 'Yes! Well signed, well read' : `It was ${said(SIGNS[id])}`) : `${other}, what did they sign?`}</h1>
          <Options label="Signs" answer={id} picked={picked} pictures={kids} list={options.map((o) => ({ id: o, label: word(SIGNS[o]) }))} onPick={pick} />
          {picked && <Button autoFocus icon={Check} onClick={() => (setPicked(undefined), setN(n + 1), setStep('pass'))}>{n + 1 < TURNS ? 'Swap places' : 'Finish'}</Button>}
        </div>
      )}
    </GameFrame>
  )
}
