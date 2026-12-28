import { ArrowLeft, Check, Eye, SpeakerHigh, X } from '@phosphor-icons/react'
import { useEffect, useMemo, useState } from 'react'
import { HOST, spell } from '../data/chat'
import { phrase, PHRASES, type Reply, type Scene, SCENES, scenesFor, withName } from '../data/talk'
import { SIGNS } from '../data/signs'
import { addXp, castOf, set, useProfile } from '../state/store'
import { Button } from '../ui/bits'
import { Me, NoCam } from '../ui/Me'
import { go } from '../ui/route'
import { SignCheck } from '../ui/SignCheck'
import { Cast, SignerView } from '../ui/SignerView'
import { sayNow } from '../ui/sound'
import { storiesFor } from '../data/stories'
import { Viewer } from './Exercises'
import { Idioms } from './IdiomPage'

/** Conversations, phrases to show people, and anything you like spelled out. */
export function Talk() {
  const { age } = useProfile()
  const kids = age === 'kids'
  const host = castOf(age)[HOST].name
  return (
    <div className="page talk">
      <section className="type-it paper-turquoise">
        <div>
          <h1>Talk with {host}</h1>
          <p className="lede">{kids ? `Type something. ${host} signs back.` : 'Say anything, or type it. They answer you in sign, and you can turn the sound on too.'}</p>
          <a className="btn btn-main" href="#/talk/live">Start talking</a>
        </div>
        <SignerView signs={['hello']} who={HOST} fixed label="" />
      </section>
      <section>
        <h2>{kids ? 'Talk with a friend' : 'Have a conversation'}</h2>
        <p className="lede">{kids ? 'They sign to you. You sign back.' : 'They sign, you choose what to say, and you sign it back. Nobody is keeping score.'}</p>
        <ul className="scenes">
          {scenesFor(age).map((s) => (
            <li key={s.id} className={`paper-${s.paper}`}>
              <a className="scene" href={`#/talk/${s.id}`}>
                <span className="scene-photo"><SignerView signs={s.turns[0].they.signs.slice(0, 1)} who={s.who} play="still" label="" /></span>
                <strong>{s.title}</strong>
                <span>{s.about}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Stories</h2>
        <p>Half a minute each. Watch, answer, then sign a line yourself.</p>
        <ul className="scenes">
          {storiesFor(age).map((s) => (
            <li key={s.id} className={`paper-${s.paper}`}>
              <a className="scene" href={`#/play/story-${s.id}`}>
                <span className="scene-photo"><SignerView signs={s.lines[s.lines.length - 1].signs.slice(-1)} who={s.who} play="still" label="" /></span>
                <strong>{s.title}</strong>
                <span>{s.about}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <TypeIt />
      {!kids && <Idioms />}
      <section>
        <h2>Phrasebook</h2>
        <p>Open one and hold up your screen. They read the English while you sign it.</p>
        <div className="phrases">
          {PHRASES.map((g) => (
            <div key={g.title}>
              <h3>{g.title}</h3>
              <ul>{g.list.map((p) => <li key={p.id}><a href={`#/say/${p.id}`}>{p.en}</a></li>)}</ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function TypeIt() {
  const [text, setText] = useState('')
  const [take, setTake] = useState(0)
  const [word, setWord] = useState('hello')
  // Start again once the typing stops, not on every key.
  useEffect(() => {
    const t = setTimeout(() => setWord(text || 'hello'), 500)
    return () => clearTimeout(t)
  }, [text])
  const signs = useMemo(() => spell(word), [word])
  return (
    <section className="type-it paper-sky">
      <div>
        <h2>Spell a name</h2>
        <p>Type a name, a street or a place, and copy the signer.</p>
        <label className="field">
          <span>Your word</span>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={24} autoComplete="off" spellCheck={false} placeholder="hello" />
        </label>
        <Button kind="soft" onClick={() => setTake(take + 1)}>Spell it again</Button>
      </div>
      <SignerView signs={signs.length ? signs : ['letter_a']} take={take} speed={0.75} who={2} label={`The signer, spelling ${word}`} />
    </section>
  )
}

/** One phrase, large enough to read across a counter. */
export function SayPage({ id }: { id: string }) {
  const p = phrase(id)
  if (!p) return <div className="loading"><h1>That phrase does not exist</h1><p><a className="btn btn-soft" href="#/talk">See all phrases</a></p></div>
  return (
    <Cast value={1}>
      <div className="sign-page say paper-sky">
        <a className="back" href="#/talk"><ArrowLeft size={20} weight="bold" aria-hidden /> All phrases</a>
        <h1 className="say-text">{p.en}</h1>
        <div className="say-loud"><Button kind="soft" icon={SpeakerHigh} onClick={() => sayNow(p.en)}>Say it out loud</Button></div>
        <div className="say-signer">
          <Viewer signs={p.signs} faces={p.faces} me />
          <ol className="gloss" aria-label="Signs in order">{p.signs.map((s, i) => <li key={i}><a href={`#/dictionary/${s}`}>{SIGNS[s].gloss}</a></li>)}</ol>
        </div>
      </div>
    </Cast>
  )
}

export function SceneRoute({ id }: { id: string }) {
  const scene = SCENES.find((s) => s.id === id)
  if (!scene) return <main className="loading"><h1>That conversation does not exist</h1><p><a className="btn btn-soft" href="#/talk">See all conversations</a></p></main>
  return <Play scene={scene} />
}

function Play({ scene }: { scene: Scene }) {
  const { age, name } = useProfile()
  const [at, setAt] = useState(0)
  const [step, setStep] = useState<'they' | 'you' | 'done'>('they')
  const [reply, setReply] = useState<Reply>()
  const [oops, setOops] = useState<string>()
  // Children see the words straight away; everyone else gets to try reading the signs first.
  const [english, setEnglish] = useState(age === 'kids')
  const [noCam, setNoCam] = useState(false)
  const [signed, setSigned] = useState(false)
  const [log, setLog] = useState<string[]>([])
  const over = step === 'done'
  const turn = scene.turns[at]
  const line = over ? scene.end : turn.they

  const choose = (r: Reply) => {
    if (r.off) return setOops(r.off)
    setOops(undefined)
    setReply(r)
    setSigned(false)
    setStep('you')
  }
  const next = () => {
    addXp(3)
    setLog([...log, `${turn.they.en}|${reply!.en}`])
    setEnglish(age === 'kids')
    if (at + 1 < scene.turns.length) {
      setAt(at + 1)
      setStep('they')
    } else setStep('done')
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && go('talk')
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])

  return (
    <Cast value={scene.who}>
      <NoCam value={noCam}>
        <div className={`player paper-${scene.paper}`}>
          <header className="player-top">
            <a className="icon-btn" href="#/talk" aria-label="Leave this conversation"><X size={24} weight="bold" /></a>
            <div className="progress" role="progressbar" aria-label={scene.title} aria-valuemin={0} aria-valuemax={scene.turns.length} aria-valuenow={over ? scene.turns.length : at}>
              <span style={{ transform: `scaleX(${over ? 1 : (at + (step === 'you' ? 0.5 : 0)) / scene.turns.length})` }} />
            </div>
          </header>
          <main className="player-main">
            {step === 'you' ? (
              <div className="player-ex" key={`${at}-you`}>
                <Cast value={scene.who + 2}>
                  <SignCheck signs={reply!.signs} faces={reply!.faces} title={`You: ${reply!.en}`} noCam={noCam} onNoCam={() => setNoCam(true)} onDone={() => setSigned(true)} />
                </Cast>
              </div>
            ) : (
              <div className="player-ex" key={`${at}-${step}`}>
                <div className="split split-quiz">
                  <div className="viewer" data-me><Me /><SignerView signs={line.signs} faces={line.faces} who={scene.who} label="They sign to you" /></div>
                  <div className="split-text">
                    <h1>{english || over ? line.en : 'What are they saying?'}</h1>
                    {!english && !over && <Button kind="soft" icon={Eye} onClick={() => setEnglish(true)}>Show me in English</Button>}
                    {over ? (
                      <>
                        <ul className="talk-log">{log.map((l, i) => <li key={i}><span>{l.split('|')[0]}</span><b>{l.split('|')[1]}</b></li>)}</ul>
                        <div className="row"><Button onClick={() => go('talk')}>More conversations</Button></div>
                      </>
                    ) : (
                      <>
                        {turn.you.some((r) => r.en.includes('Sam')) && (
                          <label className="field name-field">
                            <span>Your name</span>
                            <input value={name} onChange={(e) => set({ name: e.target.value })} maxLength={12} placeholder="Sam" autoComplete="off" spellCheck={false} />
                          </label>
                        )}
                        <h2 className="say-what">You sign</h2>
                        <div className="options" role="group" aria-label="Your answer">
                          {turn.you.map((r) => withName(r, spell(name), name.trim())).map((r) => <button type="button" key={r.en} onClick={() => choose(r)}><span>{r.en}</span></button>)}
                        </div>
                        <p role="status" className="oops">{oops}</p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </main>
          {step === 'you' && signed && (
            <footer className="dock" data-state="right">
              <div className="dock-in">
                <div className="dock-say" role="status"><span className="dock-icon" aria-hidden><Check size={28} weight="bold" /></span><div><strong>You said it</strong><p>{reply!.en}</p></div></div>
                <Button onClick={next}>See their answer</Button>
              </div>
            </footer>
          )}
        </div>
      </NoCam>
    </Cast>
  )
}
