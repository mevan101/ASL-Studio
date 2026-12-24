import { ArrowLeft } from '@phosphor-icons/react'
import { glossOf } from '../data/exercises'
import { ENGLISH, ENGLISH_IDIOM, IDIOM, IDIOMS } from '../data/idioms'
import { SIGNS } from '../data/signs'
import { Button } from '../ui/bits'
import { go } from '../ui/route'
import { Cast } from '../ui/SignerView'
import { Viewer } from './Exercises'

/** Both kinds of idioms, side by side. */
export function Idioms() {
  return (
    <section>
      <h2>Idioms</h2>
      <p>Expressions that mean more than their words. ASL has its own, and English ones need translating by meaning.</p>
      <div className="phrases idioms">
        <div>
          <h3>How Deaf friends say it</h3>
          <ul>{IDIOMS.map((x) => <li key={x.id}><a href={`#/idiom/${x.id}`}><b>{x.title}</b> {x.en}</a></li>)}</ul>
        </div>
        <div>
          <h3>English idioms, in ASL</h3>
          <ul>{ENGLISH.map((x) => <li key={x.id}><a href={`#/idiom/${x.id}`}>{x.en}</a></li>)}</ul>
        </div>
      </div>
      <Button kind="soft" onClick={() => go('lesson/idioms-1')}>Learn them in a lesson</Button>
    </section>
  )
}

export function IdiomPage({ id }: { id: string }) {
  const a = IDIOM[id]
  const e = ENGLISH_IDIOM[id]
  const x = a ?? e
  if (!x) return <p className="loading">That idiom does not exist. <a href="#/talk">See all idioms</a></p>
  return (
    <Cast value={2}>
      <article className="sign-page paper-pink">
        <div className="sign-page-in">
          <div className="split-text">
            <a className="back" href="#/talk"><ArrowLeft size={20} weight="bold" aria-hidden /> Talk</a>
            <h1>{a ? a.title : `“${e.en}”`}</h1>
            <p className="lede">{a ? a.en : e.means}</p>
            <p className="hook">{a ? `Word for word: “${a.literal}”` : `Not: ${e.not[0]}`}</p>
            <p>{a ? a.use : e.why}</p>
            <ol className="gloss" aria-label="Signs in order">
              {e && x.signs.some((s) => s.startsWith('letter_'))
                ? <li>{glossOf(x.signs)}</li>
                : x.signs.map((s, i) => <li key={i}><a href={`#/dictionary/${s}`}>{SIGNS[s].gloss}</a></li>)}
            </ol>
            <p className="native">
              Read more from a Deaf teacher: <a href="https://www.lifeprint.com/asl101/pages-layout/idioms.htm" target="_blank" rel="noreferrer">ASL idioms at Lifeprint</a>.
            </p>
          </div>
          <Viewer signs={x.signs} faces={x.faces} me />
        </div>
      </article>
    </Cast>
  )
}
