import { useMemo, useRef, useState } from 'react'
import type { HandFeatures } from '../core/features'
import { rankShapes, SHAPES } from '../core/shapes'
import { unitOf } from '../data/course'
import { SIGN_LIST, SIGNS, word } from '../data/signs'
import { useProfile } from '../state/store'
import { CameraPane } from '../ui/CameraPane'
import type { Frame } from '../vision/tracker'

const mixIn = (a: HandFeatures | undefined, b: HandFeatures): HandFeatures => {
  if (!a) return b
  const m = <T extends number[]>(x: T, y: T) => x.map((v, i) => v * 0.75 + y[i] * 0.25) as T
  return { mcp: m(a.mcp, b.mcp), pip: m(a.pip, b.pip), lean: m(a.lean, b.lean), tip: m(a.tip, b.tip), ip: m(a.ip, b.ip), touch: m(a.touch, b.touch), mid: m(a.mid, b.mid), cross: a.cross * 0.75 + b.cross * 0.25, gap: m(a.gap, b.gap) }
}

/** Free play: hold up a hand, see which handshape it is and which signs start there. */
export function MirrorPage() {
  const { leftHanded } = useProfile()
  const calm = useRef<HandFeatures>(undefined)
  const last = useRef(0)
  const [top, setTop] = useState<{ id: string; score: number }[]>([])
  const onFrame = (f: Frame) => {
    const h = leftHanded ? (f.obs.left ?? f.obs.right) : (f.obs.right ?? f.obs.left)
    calm.current = h && mixIn(calm.current, h.features)
    if (f.obs.t - last.current < 0.2) return
    last.current = f.obs.t
    setTop(calm.current ? rankShapes(calm.current).slice(0, 4).map((r) => ({ id: r.id, score: r.score })) : [])
  }
  const best = top[0]?.score > 0.45 ? top[0].id : undefined
  const signs = useMemo(() => (best ? SIGN_LIST.filter((s) => s.keys.some((k) => k.shape === best)).slice(0, 14) : []), [best])
  return (
    <div className="page mirror">
      <CameraPane onFrame={onFrame} />
      <div className="mirror-side">
        <h1>{best ? SHAPES[best].name : 'Hold up a hand'}</h1>
        <p className="lede">{best ? SHAPES[best].how : 'Make any handshape and the mirror tells you what it sees, and which signs use it.'}</p>
        {top.length > 0 && (
          <ul className="meters" aria-label="What the camera sees">
            {top.map((t) => (
              <li key={t.id}><span>{SHAPES[t.id].name}</span><i aria-hidden><b style={{ transform: `scaleX(${t.score})` }} /></i><em>{Math.round(t.score * 100)}%</em></li>
            ))}
          </ul>
        )}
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
