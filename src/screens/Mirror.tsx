import { Backspace, Trash } from '@phosphor-icons/react'
import { useMemo, useRef, useState } from 'react'
import type { HandFeatures } from '../core/features'
import { rankShapes, SHAPES } from '../core/shapes'
import { Speller } from '../core/speller'
import { unitOf } from '../data/course'
import { SIGN_LIST, SIGNS, word } from '../data/signs'
import { useProfile } from '../state/store'
import { Button, Choice } from '../ui/bits'
import { CameraPane } from '../ui/CameraPane'
import { SignerView } from '../ui/SignerView'
import { say } from '../ui/sound'
import type { Frame } from '../vision/tracker'

const ABC = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']

/** Free play with your own hand: spell with it, or see which signs start with a handshape. */
export function MirrorPage() {
  const [what, setWhat] = useState<'letters' | 'shapes'>('letters')
  return (
    <div className="page mirror">
      <Choice label="What to look for" value={what} options={[{ value: 'letters', label: 'Letters' }, { value: 'shapes', label: 'Handshapes' }]} onChange={setWhat} />
      {what === 'letters' ? <Spell /> : <Shapes />}
    </div>
  )
}
const handOf = (f: Frame, left: boolean) => (left ? (f.obs.left ?? f.obs.right) : (f.obs.right ?? f.obs.left))

/** Hold a letter and it is written down. */
function Spell() {
  const { leftHanded } = useProfile()
  const [speller] = useState(() => new Speller())
  const [now, setNow] = useState<{ letter?: string; held: number }>({ held: 0 })
  const [text, setText] = useState('')
  const [done, setDone] = useState<Set<string>>(() => new Set())
  const [ask, setAsk] = useState<string>('A')
  const last = useRef(0)
  const onFrame = (f: Frame) => {
    const r = speller.push(handOf(f, leftHanded), f.obs.t)
    if (r.wrote) {
      const l = r.wrote
      setText((t) => (t + l).slice(-18))
      setDone((d) => new Set(d).add(l))
      say(l)
    }
    if (!r.wrote && f.obs.t - last.current < 0.08) return
    last.current = f.obs.t
    setNow(r)
  }
  const s = SIGNS[`letter_${ask.toLowerCase()}`]
  return (
    <div className="mirror-in">
      <div className="mirror-cam">
        <CameraPane onFrame={onFrame}>
          {now.letter && <div className="mirror-letter" aria-hidden><b>{now.letter}</b><i><span style={{ transform: `scaleX(${now.held})` }} /></i></div>}
        </CameraPane>
        <div className="mirror-word">
          <output aria-label="What you spelled">{text || <span>Hold a letter still to write it</span>}</output>
          {text && (
            <>
              <button type="button" className="icon-btn" aria-label="Take the last letter away" onClick={() => setText(text.slice(0, -1))}><Backspace size={24} weight="bold" /></button>
              <button type="button" className="icon-btn" aria-label="Start again" onClick={() => setText('')}><Trash size={24} weight="bold" /></button>
            </>
          )}
        </div>
      </div>
      <div className="mirror-side">
        <h1>Spell with your hand</h1>
        <ul className="abc" aria-label="Letters">
          {ABC.map((l) => (
            <li key={l}><button type="button" aria-pressed={l === ask} data-now={now.letter === l || undefined} data-done={done.has(l) || undefined} onClick={() => setAsk(l)}>{l}</button></li>
          ))}
        </ul>
        <div className="mirror-how paper-sky">
          <SignerView signs={[s.id]} label={`The signer, showing ${ask}`} turnable />
          <p>{s.how}</p>
        </div>
        {(ask === 'J' || ask === 'Z') && <p>{ask} is drawn in the air, so it is not written here. <a href={`#/dictionary/${s.id}`}>Practice {ask} with the coach</a>.</p>}
        {text.length > 1 && <Button kind="plain" onClick={() => setText((t) => `${t} `)}>Add a space</Button>}
      </div>
    </div>
  )
}

const mixIn = (a: HandFeatures | undefined, b: HandFeatures): HandFeatures => {
  if (!a) return b
  const m = <T extends number[]>(x: T, y: T) => x.map((v, i) => v * 0.75 + y[i] * 0.25) as T
  return { mcp: m(a.mcp, b.mcp), pip: m(a.pip, b.pip), lean: m(a.lean, b.lean), tip: m(a.tip, b.tip), ip: m(a.ip, b.ip), touch: m(a.touch, b.touch), mid: m(a.mid, b.mid), cross: a.cross * 0.75 + b.cross * 0.25, gap: m(a.gap, b.gap) }
}
/** Hold up a hand, see which handshape it is and which signs start there. */
function Shapes() {
  const { leftHanded } = useProfile()
  const calm = useRef<HandFeatures>(undefined)
  const last = useRef(0)
  const [top, setTop] = useState<string[]>([])
  const onFrame = (f: Frame) => {
    const h = handOf(f, leftHanded)
    calm.current = h && mixIn(calm.current, h.features)
    if (f.obs.t - last.current < 0.25) return
    last.current = f.obs.t
    setTop(calm.current ? rankShapes(calm.current).filter((r) => r.score > 0.4).slice(0, 3).map((r) => r.id) : [])
  }
  const best = top[0]
  const signs = useMemo(() => (best ? SIGN_LIST.filter((s) => s.topic !== 'letters' && s.keys.some((k) => k.shape === best)).slice(0, 12) : []), [best])
  return (
    <div className="mirror-in">
      <div className="mirror-cam"><CameraPane onFrame={onFrame} /></div>
      <div className="mirror-side">
        <h1>{best ? SHAPES[best].name : 'Hold up a hand'}</h1>
        <p className="lede">{best ? SHAPES[best].how : 'Make any handshape and see which signs use it.'}</p>
        {top.length > 1 && <p>It could also be {top.slice(1).map((t) => SHAPES[t].name).join(' or ')}.</p>}
        {signs.length > 0 && (
          <>
            <h2>Signs with this handshape</h2>
            <ul className="tags">{signs.map((s) => <li key={s.id} className={`paper-${unitOf(s.id)?.paper}`}><a href={`#/dictionary/${s.id}`}>{word(SIGNS[s.id])}</a></li>)}</ul>
          </>
        )}
      </div>
    </div>
  )
}
