import { ArrowsClockwise, ClosedCaptioning } from '@phosphor-icons/react'
import { useState } from 'react'
import { glossOf } from '../data/exercises'
import { ENGLISH_IDIOM, IDIOM } from '../data/idioms'
import { rng, shuffle } from '../data/exercises'
import { useProfile } from '../state/store'
import { Button } from '../ui/bits'
import { Me } from '../ui/Me'
import { SignerView } from '../ui/SignerView'
import { type ExerciseProps, Options, Viewer } from './Exercises'

/** Read an ASL idiom. */
export function IdiomQuiz({ ex, settle, result }: ExerciseProps<'idiom'>) {
  const [picked, setPicked] = useState<string>()
  const x = IDIOM[ex.id]
  return (
    <div className="split split-quiz">
      <Viewer signs={x.signs} faces={x.faces} me />
      <div className="split-text">
        <h1>What do they mean?</h1>
        <p className="lede">Word for word: “{x.literal}”</p>
        <Options
          label="Meanings" answer={x.en} picked={picked} list={ex.options.map((o) => ({ id: o, label: o }))}
          onPick={(o) => {
            setPicked(o)
            settle({ right: o === x.en, title: `${x.title}: ${x.en}`, detail: x.use })
          }}
        />
        {result && <p className="also">{x.title}</p>}
      </div>
    </div>
  )
}

/** Put an English idiom into ASL, without falling for the words. */
export function EnglishQuiz({ ex, settle }: ExerciseProps<'english'>) {
  const [picked, setPicked] = useState<string>()
  const x = ENGLISH_IDIOM[ex.id]
  const answer = glossOf(x.signs)
  return (
    <div className="split split-quiz">
      {picked
        ? <Viewer signs={x.signs} faces={x.faces} me />
        : <div className="viewer" data-me><Me /><SignerView label="The signer, waiting for your answer" /></div>}
      <div className="split-text">
        <h1>“{x.en}”</h1>
        <p className="lede">What would you sign?</p>
        <Options
          label="Signs" answer={answer} picked={picked} list={ex.options.map((o) => ({ id: o, label: o }))}
          onPick={(o) => {
            setPicked(o)
            settle({ right: o === answer, title: x.means, detail: x.why })
          }}
        />
      </div>
    </div>
  )
}

/** How things are done among signers. The signer waits; there is nothing to copy. */
export function KnowQuiz({ ex, settle, result }: ExerciseProps<'know'>) {
  const [picked, setPicked] = useState<string>()
  const { q, right, why } = ex.know
  return (
    <div className="split split-quiz">
      <div className="viewer"><SignerView signs={result ? [result.right ? 'yes' : 'no'] : undefined} label={result ? 'The signer, answering' : 'The signer, waiting for your answer'} /></div>
      <div className="split-text">
        <h1 className="know">{q}</h1>
        <Options
          label="Answers" answer={right} picked={picked} list={ex.options.map((o) => ({ id: o, label: o }))}
          onPick={(o) => {
            setPicked(o)
            settle({ right: o === right, title: right, detail: why })
          }}
        />
      </div>
    </div>
  )
}

/** Watch a very short story, then answer about it. */
export function StoryTime({ ex, settle, result }: ExerciseProps<'story'>) {
  const { story } = ex
  const { age } = useProfile()
  const [at, setAt] = useState(0)
  const [take, setTake] = useState(0)
  const [read, setRead] = useState(age === 'kids')
  const [ask, setAsk] = useState(-1)
  const [picked, setPicked] = useState<string>()
  const [right, setRight] = useState(0)
  const line = story.lines[at]
  const more = at + 1 < story.lines.length
  const q = story.asks[ask]
  const [options] = useState(() => story.asks.map((a, i) => shuffle([a.right, ...a.not], rng(ex.seed + i))))
  const replay = () => {
    setAt(0)
    setTake(take + 1)
  }
  return (
    <div className="split split-quiz">
      <div className="viewer" data-me>
        <Me />
        <SignerView signs={line.signs} faces={line.faces} play="once" take={take} onEnd={() => !result && ask < 0 && more && setAt(at + 1)} label={`The storyteller, line ${at + 1} of ${story.lines.length}`} />
        <div className="viewer-bar">
          <Button kind="soft" icon={ArrowsClockwise} onClick={() => setTake(take + 1)}>This line again</Button>
          <Button kind="soft" onClick={replay}>From the start</Button>
        </div>
      </div>
      <div className="split-text">
        {q ? (
          <>
            <h1>{q.q}</h1>
            <Options
              key={ask} label="Answers" answer={q.right} picked={picked} list={options[ask].map((o) => ({ id: o, label: o }))}
              onPick={(o) => {
                const n = right + (o === q.right ? 1 : 0)
                setPicked(o)
                setRight(n)
                if (ask + 1 === story.asks.length) settle({ right: n === story.asks.length, title: n === story.asks.length ? 'You followed the whole story' : `${n} of ${story.asks.length} right`, detail: 'Now sign one line of it yourself.' })
              }}
            />
            {picked && !result && <Button onClick={() => (setAsk(ask + 1), setPicked(undefined))}>Next question</Button>}
          </>
        ) : (
          <>
            <h1>{story.title}</h1>
            <ol className="tale">
              {story.lines.map((l, i) => (
                <li key={i} data-now={i === at || undefined}>
                  <button type="button" onClick={() => (setAt(i), setTake(take + 1))} aria-label={`Line ${i + 1}${read ? `: ${l.en}` : ''}`}>
                    <b>{i + 1}</b><span>{read ? l.en : ''}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="row">
              <Button onClick={() => setAsk(0)}>I got it, ask me</Button>
              <Button kind="soft" icon={ClosedCaptioning} aria-pressed={read} onClick={() => setRead(!read)}>{read ? 'Hide English' : 'Show English'}</Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
