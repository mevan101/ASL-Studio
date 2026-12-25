import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { timeline, type Timeline } from '../core/sign'
import type { Sentence } from '../data/course'
import { type Age, MODES } from '../data/ages'
import { SIGNS } from '../data/signs'
import type { View } from '../signer/stage'
import { castOf, useProfile } from '../state/store'

/** Which member of the cast is on; each unit has its own. */
export const Cast = createContext(0)

export interface SignerProps {
  signs?: string[]
  timeline?: Timeline
  faces?: Sentence['faces']
  who?: number
  /** Someone from another age group's cast. */
  age?: Age
  /** Show `who` even if the learner picked someone else. */
  fixed?: boolean
  yaw?: number
  speed?: number
  /** `still` is a portrait: one frame, held at the end of the sign. */
  play?: 'loop' | 'once' | 'still'
  /** Change to start again from the top. */
  take?: number
  framing?: View['framing']
  label?: string
  className?: string
  /** Drag sideways to walk around the signer. */
  turnable?: boolean
  /** Tapped, not dragged. The page needs a button for this as well. */
  onTap?: () => void
  onSign?: (index: number) => void
  onEnd?: () => void
}

let broken = false
/** three.js is most of the download, so the page is drawn before it arrives. */
const loadStage = () => import('../signer/stage').then((m) => m.stage)

export function SignerView(p: SignerProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const view = useRef<View>(null)
  const profile = useProfile()
  const unitCast = useContext(Cast)
  const cast = castOf(p.age ?? profile.age)
  const who = profile.signer === 'mix' || p.fixed ? (p.who ?? unitCast) % cast.length : profile.signer
  const [failed, setFailed] = useState(broken)
  const [turn, setTurn] = useState(0)
  const play = p.play ?? 'loop'
  const key = p.signs?.join(' ') ?? ''
  const tl = useMemo(
    () => p.timeline ?? (key ? timeline(key.split(' ').map((s) => SIGNS[s]), { faces: p.faces }) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, p.faces, p.timeline],
  )
  // Come closer when the hand is all there is to see.
  const framing = p.framing ?? (key && key.split(' ').every((s) => /^(letter|num)_/.test(s)) ? 'near' : 'bust')
  const on = useRef({ onSign: p.onSign, onEnd: p.onEnd })
  useEffect(() => {
    on.current = { onSign: p.onSign, onEnd: p.onEnd }
  })

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const v: View = {
      canvas: el, time: 0, playing: false, loop: true, speed: 1, yaw: 0, mirrored: false,
      look: castOf('adults')[0].look, framing: 'bust', visible: false, idle: true, dirty: true, size: { w: 0, h: 0 },
    }
    view.current = v
    let gone = false
    let remove = () => {}
    loadStage().then(async (stage) => {
      await stage.ready()
      if (!gone) remove = stage.add(v)
    }).catch((e) => {
      console.error(e)
      broken = true
      setFailed(true)
    })
    const seen = new IntersectionObserver(([e]) => {
      v.visible = e.isIntersecting
      v.dirty = true
    }, { rootMargin: '120px' })
    const size = new ResizeObserver(([e]) => {
      v.size = { w: e.contentRect.width, h: e.contentRect.height }
      v.dirty = true
    })
    seen.observe(el)
    size.observe(el)
    return () => {
      gone = true
      seen.disconnect()
      size.disconnect()
      remove()
    }
  }, [])

  // Without 3D, games still have to hear that the sign is over.
  useEffect(() => {
    if (!failed || !tl || play === 'still') return
    on.current.onSign?.(0)
    const t = setInterval(() => {
      if (play === 'once') clearInterval(t)
      on.current.onEnd?.()
    }, (Math.min(tl.duration, 20) + 2) * 1000)
    return () => clearInterval(t)
  }, [failed, tl, play, p.take])

  useEffect(() => {
    const v = view.current
    if (!v) return
    v.timeline = tl
    v.time = play === 'still' && tl?.marks.length ? tl.marks[0].to - 0.12 : 0
    v.playing = play !== 'still' && !!tl
    v.loop = play === 'loop'
    v.idle = play !== 'still'
    v.dirty = true
    let last = -1
    v.onTime = tl && ((t) => {
      const i = tl.marks.findIndex((m) => t >= m.from - 0.15 && t < m.to + 0.15)
      if (i !== last) {
        last = i
        on.current.onSign?.(i)
      }
    })
    v.onEnd = () => on.current.onEnd?.()
  }, [tl, play, p.take])

  useEffect(() => {
    const v = view.current
    if (!v) return
    v.look = castOf(p.age ?? profile.age)[who].look
    v.mirrored = profile.leftHanded
    v.speed = (p.speed ?? 1) * profile.speed * MODES[profile.age].speed
    v.yaw = (p.yaw ?? 14) + turn
    v.framing = framing
    v.dirty = true
  }, [who, p.age, profile.age, profile.leftHanded, profile.speed, p.speed, p.yaw, framing, turn])

  const drag = useRef<{ x: number; from: number; moved: boolean }>(null)
  if (failed) {
    return (
      <div className={`signer signer-off ${p.className ?? ''}`}>
        {/* Portraits are decoration: a page full of the same message helps nobody. */}
        {play !== 'still' && <p>This browser cannot show the 3D signer{p.signs?.length ? ', so here is the sign in words' : ''}.</p>}
        {play !== 'still' && p.signs?.map((s, i) => <p key={i}>{p.signs!.length > 1 && `${i + 1}. `}{SIGNS[s].how}</p>)}
      </div>
    )
  }
  return (
    <canvas
      ref={canvas}
      {...(p.label === '' ? { 'aria-hidden': true } : { role: 'img', 'aria-label': p.label ?? 'The signer, making a sign' })}
      className={['signer', p.turnable && 'turnable', p.className].filter(Boolean).join(' ')}
      {...(p.turnable && {
        onPointerDown: (e) => {
          drag.current = { x: e.clientX, from: turn, moved: false }
          e.currentTarget.setPointerCapture(e.pointerId)
        },
        onPointerMove: (e) => {
          const d = drag.current
          if (!d) return
          d.moved ||= Math.abs(d.x - e.clientX) > 6
          if (d.moved) setTurn(d.from + (d.x - e.clientX) * 0.6 * (profile.leftHanded ? -1 : 1))
        },
        onPointerUp: () => {
          if (drag.current && !drag.current.moved) p.onTap?.()
          drag.current = null
        },
        onPointerCancel: () => (drag.current = null),
      })}
    />
  )
}
