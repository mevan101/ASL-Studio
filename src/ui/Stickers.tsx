import type { Unit } from '../data/course'
import { pathFor, signsOf } from '../data/paths'
import { type Profile, useProfile } from '../state/store'
import { SignerView } from './SignerView'

export const finished = (u: Unit, lessons: Profile['lessons']) => u.lessons.every((l) => lessons[l.id])

/** A signer cut out of the unit's own paper. */
export function Sticker({ unit }: { unit: Unit }) {
  const last = unit.lessons[unit.lessons.length - 1]
  return (
    <span className={`sticker paper-${unit.paper}`}>
      <SignerView signs={[signsOf(last)[0]]} who={unit.title.length} play="still" label="" />
    </span>
  )
}
/** One for each finished unit. Only shows what you have, and what is closest. */
export function StickerBook() {
  const { age, lessons } = useProfile()
  const path = pathFor(age)
  const mine = path.filter((u) => finished(u, lessons))
  const left = (u: Unit) => u.lessons.filter((l) => !lessons[l.id]).length
  const near = path.filter((u) => left(u)).sort((a, b) => left(a) / a.lessons.length - left(b) / b.lessons.length)[0]
  return (
    <>
      <p>
        {mine.length ? `${mine.length} of ${path.length} collected. ` : 'Finish every lesson in a unit and its signer joins your collection. '}
        {near && <>Closest: <a href={`#/lesson/${near.lessons.find((l) => !lessons[l.id])!.id}`}>{near.title}</a>, {left(near)} {left(near) === 1 ? 'lesson' : 'lessons'} to go.</>}
      </p>
      {mine.length > 0 && <ul className="stickers">{mine.map((u) => <li key={u.id}><Sticker unit={u} /><span>{u.title}</span></li>)}</ul>}
    </>
  )
}
