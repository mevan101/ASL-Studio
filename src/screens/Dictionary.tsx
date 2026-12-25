import { ArrowLeft, ArrowSquareOut, MagnifyingGlass, VideoCamera, X } from '@phosphor-icons/react'
import { useDeferredValue, useMemo, useState } from 'react'
import { SHAPES } from '../core/shapes'
import { K, type Sign, timeline } from '../core/sign'
import { CHANGES, COURSE, unitOf } from '../data/course'
import { SIGN_LIST, SIGNS, word } from '../data/signs'
import { useProfile } from '../state/store'
import { Button } from '../ui/bits'
import { go } from '../ui/route'
import { Cast, SignerView } from '../ui/SignerView'
import { PartsList, Viewer } from './Exercises'

const uses = (id: string, shape: string) => SIGNS[id].keys.some((k) => k.shape === shape)
/** Handshapes that open the most signs, most useful first. */
const COMMON = Object.keys(SHAPES)
  .map((id) => ({ id, n: SIGN_LIST.filter((s) => uses(s.id, id)).length }))
  .filter((s) => s.n > 1)
  .sort((a, b) => b.n - a.n)

export function Dictionary() {
  const [text, setText] = useState('')
  const [shape, setShape] = useState<string>()
  const q = useDeferredValue(text.trim().toLowerCase())
  const found = useMemo(() => SIGN_LIST.filter((s) => (!shape || uses(s.id, shape)) && (!q || s.en.some((e) => e.toLowerCase().includes(q)))), [q, shape])
  const filtered = !!q || !!shape
  return (
    <div className="page dict">
      <div className="dict-top">
        <h1>Dictionary</h1>
        <label className="search">
          <MagnifyingGlass size={22} weight="bold" aria-hidden />
          <span className="sr">Search {SIGN_LIST.length} signs</span>
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={`Search ${SIGN_LIST.length} signs`} />
        </label>
      </div>
      <div className="shapes" role="group" aria-label="Find a sign by its handshape">
        <p>Saw a sign and don't know the word? Pick its handshape.</p>
        <div className="shapes-row">
          {COMMON.map(({ id, n }) => (
            <button type="button" key={id} aria-pressed={shape === id} onClick={() => setShape(shape === id ? undefined : id)} aria-label={`${SHAPES[id].name}, ${n} signs`}>
              <ShapePhoto id={id} />
              <span>{SHAPES[id].name.replace(/ hand$/, '')}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="dict-count" role="status">
        {filtered && <>{found.length} {found.length === 1 ? 'sign' : 'signs'}{shape && ` with the ${SHAPES[shape].name}`}{q && ` matching “${q}”`}
          <Button kind="plain" icon={X} onClick={() => (setText(''), setShape(undefined))}>Clear search</Button></>}
      </p>
      {filtered && !found.length && <p className="lede">No sign here yet. You can always fingerspell it, or <a href={`https://www.signingsavvy.com/search/${encodeURIComponent(q)}`} target="_blank" rel="noreferrer">look it up on Signing Savvy</a>.</p>}
      {filtered ? <Prints ids={found.map((s) => s.id)} /> : COURSE.map((u) => {
        const ids = u.lessons.flatMap((l) => l.signs)
        return !!ids.length && <section key={u.id}><h2>{u.title}</h2><Prints ids={ids} /></section>
      })}
    </div>
  )
}

const shapeTimeline = (id: string) => timeline([{ id, gloss: id, en: [id], keys: [K(id, 'front', 'palm', 'out', 'up')], how: '', topic: '' } satisfies Sign])
/** A handshape alone, palm out. */
function ShapePhoto({ id }: { id: string }) {
  const tl = useMemo(() => shapeTimeline(id), [id])
  return <SignerView timeline={tl} play="still" framing="hand" who={1} yaw={0} label="" />
}

function Prints({ ids }: { ids: string[] }) {
  return (
    <ul className="prints prints-small">
      {ids.map((id) => {
        const u = unitOf(id)!
        return (
          <li key={id} className={`paper-${u.paper}`}>
            <a className="print" href={`#/dictionary/${id}`} data-done>
              <span className="print-photo"><SignerView signs={[id]} play="still" who={COURSE.indexOf(u)} label="" /></span>
              <span className="print-title">{word(SIGNS[id])}</span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}

export function SignPage({ id }: { id: string }) {
  const s = SIGNS[id]
  const u = unitOf(id)!
  const { memory } = useProfile()
  const pairs = CHANGES.filter((c) => c[0] === id || c[1] === id).map((c) => (c[0] === id ? c[1] : c[0]))
  const last = s.keys[s.keys.length - 1]
  const alike = [...new Set([...pairs, ...SIGN_LIST.filter((x) => x.id !== id && x.topic !== 'letters' && x.keys[x.keys.length - 1].shape === last.shape && x.keys[x.keys.length - 1].loc === last.loc).map((x) => x.id)])].slice(0, 5)
  const m = memory[id]
  // Look up the plain verb for GIVE-YOU and friends, and the grammar term for classifiers.
  const plain = id.startsWith('cl_') ? 'classifier' : (id.match(/^(give|help|ask|tell)_/)?.[1] ?? word(s).toLowerCase().replace(/ \(.*\)/, ''))
  const query = encodeURIComponent(plain)
  return (
    <Cast value={COURSE.indexOf(u)}>
      <article className={`sign-page paper-${u.paper}`}>
        <div className="sign-page-in">
          <div className="split-text">
            <a className="back" href="#/dictionary"><ArrowLeft size={20} weight="bold" aria-hidden />Dictionary</a>
            <h1>{word(s)}</h1>
            {s.en.length > 1 && <p className="also">Also: {s.en.slice(1).join(', ')}</p>}
            <p className="lede">{s.how}</p>
            {s.hook && <p className="hook">{s.hook}</p>}
            <PartsList sign={id} />
            <div className="row">
              <Button icon={VideoCamera} onClick={() => go(`play/${id}`)}>Practise this sign</Button>
            </div>
            <p className="native">
              See real people sign it on{' '}
              <a href={`https://www.signingsavvy.com/search/${query}`} target="_blank" rel="noreferrer">Signing Savvy<ArrowSquareOut size={16} weight="bold" aria-hidden /></a> or{' '}
              <a href={`https://www.signasl.org/sign/${query.replace(/%20/g, '-')}`} target="_blank" rel="noreferrer">SignASL<ArrowSquareOut size={16} weight="bold" aria-hidden /></a>.
              Signs vary by region, age and community.
              Does ours look wrong? <a href={`https://github.com/mevan101/ASL-Studio/issues/new?title=${encodeURIComponent(`Sign: ${word(s)}`)}&body=${encodeURIComponent('What looks wrong, and how do you sign it? A link to a video helps a lot.')}`} target="_blank" rel="noreferrer">Tell us<ArrowSquareOut size={16} weight="bold" aria-hidden /></a>.
            </p>
            {m && <p className="also">{m.due <= Date.now() ? 'Ready for review now.' : `Next review ${new Date(m.due).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}.`}</p>}
          </div>
          <Viewer signs={[id]} />
        </div>
      </article>
      {alike.length > 0 && (
        <section className="page alike">
          <h2>Easy to mix up with</h2>
          <Prints ids={alike} />
        </section>
      )}
    </Cast>
  )
}
