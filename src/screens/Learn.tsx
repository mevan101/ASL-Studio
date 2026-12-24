import { ArrowsClockwise, Play } from '@phosphor-icons/react'
import { useState } from 'react'
import { AGES } from '../data/ages'
import { LEVELS, type Lesson, SENTENCES, type Unit } from '../data/course'
import { byLevel, lessonsFor, pathFor } from '../data/paths'
import { SIGNS, word } from '../data/signs'
import { dueSigns, set, useMode, useProfile } from '../state/store'
import { Button, Choice, Stars } from '../ui/bits'
import { go } from '../ui/route'
import { SignerView } from '../ui/SignerView'

const signsOf = (l: Lesson) => (l.signs.length ? l.signs : SENTENCES[l.sentences![0]].signs)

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
          {fresh && (
            <fieldset className="ages">
              <legend>Who is learning?</legend>
              {AGES.map((a) => (
                <label key={a.id} className="age">
                  <input type="radio" name="age" className="sr" checked={p.age === a.id} onChange={() => set({ age: a.id })} />
                  <span className="age-face"><SignerView age={a.id} who={0} fixed framing="face" play="still" label="" /></span>
                  <b>{a.name}</b><span>{a.span}</span>
                </label>
              ))}
            </fieldset>
          )}
          <div className="row">
            <Button icon={Play} className="btn-big" onClick={() => go(`lesson/${next.id}`)}>{fresh ? 'Start with hello' : 'Start lesson'}</Button>
            {due.length > 0 && <Button kind="soft" className="btn-big" icon={ArrowsClockwise} onClick={() => go('play/review')}>Review {due.length} {due.length === 1 ? 'sign' : 'signs'}</Button>}
          </div>
          {fresh && (
            <div className="hero-hand">
              <span id="hand-q">I write with my</span>
              <Choice
                label="I write with my" value={p.leftHanded ? 'left' : 'right'} onChange={(v) => set({ leftHanded: v === 'left' })}
                options={[{ value: 'left', label: 'Left hand' }, { value: 'right', label: 'Right hand' }]}
              />
            </div>
          )}
        </div>
        <div className="hero-signer">
          <SignerView signs={[shows[i % shows.length]]} who={cast} play="loop" onSign={setNow} onEnd={() => setI(i + 1)} turnable label={`The signer, showing ${word(SIGNS[shows[i % shows.length]])}`} />
          <p className="hero-word" data-on={now >= 0 || undefined}>{word(SIGNS[shows[i % shows.length]])}</p>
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
                {s ? <Stars n={s.stars} /> : <span className="print-sub">{l.id === next ? 'Up next' : l.signs.length ? `${l.signs.length} signs` : 'Sentences'}</span>}
              </a>
            </li>
          )
        })}
      </ul>
    </article>
  )
}
