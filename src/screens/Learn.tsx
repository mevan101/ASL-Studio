import { ArrowsClockwise, HandWaving, Play, Sparkle } from '@phosphor-icons/react'
import { useState } from 'react'
import { LEVELS, type Unit } from '../data/course'
import { byLevel, kindOf, lessonsFor, pathFor, signsOf } from '../data/paths'
import { SIGNS, word } from '../data/signs'
import { dueSigns, useMode, useProfile } from '../state/store'
import { Ages } from '../ui/Ages'
import { Button, Stars } from '../ui/bits'
import { go } from '../ui/route'
import { SignerView } from '../ui/SignerView'

/** What the signer does when you tap them. */
const FUN = ['i_love_you', 'dance', 'laugh', 'elephant', 'cookie', 'funny', 'excited', 'cat', 'party', 'butterfly', 'surprised', 'cool'].filter((s) => SIGNS[s])

export function Learn() {
  const p = useProfile()
  const m = useMode()
  const path = pathFor(p.age)
  const all = lessonsFor(p.age)
  const next = all.find((l) => !p.lessons[l.id]) ?? all[all.length - 1]
  const due = dueSigns(p)
  const shows = signsOf(next)
  const [i, setI] = useState(0)
  const [now, setNow] = useState(-1)
  /** A sign out of turn, because somebody tapped the signer. */
  const [extra, setExtra] = useState<string>()
  const showing = extra ?? shows[i % shows.length]
  const surprise = () => setExtra((was) => {
    const others = FUN.filter((s) => s !== was)
    return others[Math.floor(Math.random() * others.length)]
  })
  const fresh = !Object.keys(p.lessons).length
  const cast = path.indexOf(next.unit)
  return (
    <>
      <section className={`hero paper-${next.unit.paper}`}>
        <div className="hero-text">
          <h1>{fresh ? m.hello : next.title}</h1>
          <p className="lede">
            {fresh
              ? m.lede
              : `${next.unit.title}. ${next.unit.about}`}
          </p>
          {fresh && !p.started && <Ages legend="Who is learning?" />}
          <div className="row">
            {fresh && !p.started && <Button icon={HandWaving} className="btn-big" onClick={() => go('welcome')}>Get started</Button>}
            <Button icon={Play} kind={fresh && !p.started ? 'soft' : 'main'} className="btn-big" onClick={() => go(`lesson/${next.id}`)}>{fresh ? (p.started ? 'Start with hello' : 'Straight to hello') : 'Start lesson'}</Button>
            {due.length > 0 && <Button kind="soft" className="btn-big" icon={ArrowsClockwise} onClick={() => go('play/review')}>Review {due.length} {due.length === 1 ? 'sign' : 'signs'}</Button>}
          </div>
        </div>
        <div className="hero-signer">
          <SignerView signs={[showing]} who={cast} play="loop" onSign={setNow} onEnd={() => (setExtra(undefined), setI(i + 1))} onTap={surprise} turnable label={`The signer, showing ${word(SIGNS[showing])}`} />
          <p className="hero-word" data-on={now >= 0 || undefined}>{word(SIGNS[showing])}</p>
          <Button kind="soft" icon={Sparkle} className="hero-more" onClick={surprise}>Surprise me</Button>
        </div>
      </section>

      <div className="course">
        {!byLevel(p.age) && <h2 className="sr">Your lessons</h2>}
        {!byLevel(p.age) && path.map((u) => <UnitRow key={u.id} u={u} next={next.id} />)}
        {byLevel(p.age) && LEVELS.map((lv) => (
          <section key={lv.id} aria-labelledby={lv.id}>
            <header className="level">
              <h2 id={lv.id}>{lv.name}</h2>
              <p>{lv.blurb}</p>
            </header>
            {path.filter((u) => u.level === lv.id).map((u) => <UnitRow key={u.id} u={u} next={next.id} />)}
          </section>
        ))}
        <p className="course-foot">
          ASL belongs to the Deaf community, and this app is only a start. Meet Deaf signers, take a class with a Deaf teacher, and watch native signers whenever you can. Every sign in the <a href="#/dictionary">dictionary</a> links to videos of real people.
        </p>
      </div>
    </>
  )
}

function UnitRow({ u, next }: { u: Unit; next: string }) {
  const { lessons, age } = useProfile()
  const cast = pathFor(age).indexOf(u)
  const done = u.lessons.filter((l) => lessons[l.id]).length
  return (
    <article className={`unit paper-${u.paper}`}>
      <div className="unit-text">
        <h3>{u.title}</h3>
        <p>{u.about}</p>
        <p className="unit-count">{done === u.lessons.length ? 'All done' : `${done} of ${u.lessons.length} done`}</p>
      </div>
      <ul className="prints">
        {u.lessons.map((l) => {
          const s = lessons[l.id]
          const signs = signsOf(l)
          return (
            <li key={l.id}>
              <a className="print" href={`#/lesson/${l.id}`} data-done={!!s || undefined} data-next={l.id === next || undefined}>
                <span className="print-photo">
                  <SignerView signs={[signs[0]]} who={cast} play="still" label="" />
                </span>
                <span className="print-title">{l.title}</span>
                {s ? <Stars n={s.stars} /> : <span className="print-sub">{l.id === next ? 'Up next' : l.signs.length ? `${l.signs.length} signs` : kindOf(l)}</span>}
              </a>
            </li>
          )
        })}
      </ul>
    </article>
  )
}
