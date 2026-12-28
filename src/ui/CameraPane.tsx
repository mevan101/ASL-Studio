import { CameraSlash, CircleNotch, VideoCamera } from '@phosphor-icons/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { toImage } from '../core/observe'
import type { V3 } from '../core/vec'
import { get, set, useProfile } from '../state/store'
import { camera, useCamera } from '../vision/camera'
import { Advisor, framingTip, type Light, lightOf } from '../vision/framing'
import { Steady } from '../vision/smooth'
import type { Frame } from '../vision/tracker'
import { Button } from './bits'

/** Hand poses to draw on the learner, in each hand's own space. */
export interface Ghost {
  main: V3[]
  other?: V3[]
}

const FINGERS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]
const PALM = [0, 1, 5, 9, 13, 17]
type P = { x: number; y: number }

function solidHand(c: CanvasRenderingContext2D, p: P[], unit: number, grow = 0) {
  c.lineCap = c.lineJoin = 'round'
  c.lineWidth = unit * (0.024 + grow)
  c.beginPath()
  PALM.forEach((i, k) => (k ? c.lineTo(p[i].x, p[i].y) : c.moveTo(p[i].x, p[i].y)))
  c.closePath()
  c.fill()
  c.stroke()
  c.lineWidth = unit * (0.017 + grow)
  FINGERS.forEach((f) => {
    c.beginPath()
    f.forEach((i, k) => (k ? c.lineTo(p[i].x, p[i].y) : c.moveTo(p[i].x, p[i].y)))
    c.stroke()
  })
}
function lineHand(c: CanvasRenderingContext2D, p: P[], unit: number, colour: string) {
  const path = () => {
    c.beginPath()
    PALM.forEach((i, k) => (k ? c.lineTo(p[i].x, p[i].y) : c.moveTo(p[i].x, p[i].y)))
    c.closePath()
    FINGERS.forEach((f) => f.forEach((i, k) => (k ? c.lineTo(p[i].x, p[i].y) : c.moveTo(p[i].x, p[i].y))))
  }
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = '#0f2747'
  c.lineWidth = unit * 0.0095
  path()
  c.stroke()
  c.strokeStyle = colour
  c.lineWidth = unit * 0.0052
  path()
  c.stroke()
}

/** Thin lines on the face, so the learner knows it is seen. Eyebrows stand out: in ASL they ask the question. */
function lineFace(c: CanvasRenderingContext2D, lines: P[][], unit: number, brow: number) {
  c.lineCap = c.lineJoin = 'round'
  const path = (l: P[]) => {
    c.beginPath()
    l.forEach((p, k) => (k ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)))
    c.stroke()
  }
  lines.forEach((l, i) => {
    const isBrow = i === 1 || i === 2
    const moved = isBrow && Math.abs(brow) > 0.35
    c.globalAlpha = isBrow ? 1 : 0.55
    if (isBrow) {
      c.strokeStyle = '#0f2747'
      c.lineWidth = unit * 0.0075
      path(l)
    }
    c.strokeStyle = moved ? '#ffc53d' : '#ffffff'
    c.lineWidth = unit * (isBrow ? 0.0042 : 0.002)
    path(l)
  })
  c.globalAlpha = 1
}

/**
 * The learner's own mirror. Asks before it switches the camera on, explains what went
 * wrong if it cannot, and always offers a way to carry on without it.
 */
export function CameraPane({ onFrame, ghost, good, children, onSkipCamera, small }: {
  /** Just a mirror: no long explanations. */
  small?: boolean
  onFrame: (f: Frame) => void
  ghost?: () => Ghost | undefined
  /** The attempt was accepted. */
  good?: boolean
  children?: ReactNode
  onSkipCamera?: () => void
}) {
  const { camera: wanted, leftHanded } = useProfile()
  const box = useRef<HTMLDivElement>(null)
  const lines = useRef<HTMLCanvasElement>(null)
  const chalk = useRef<HTMLCanvasElement>(null)
  const goodNow = useRef(good)
  useEffect(() => {
    goodNow.current = good
  }, [good])

  const [tip, setTip] = useState<string>()
  const advice = useRef<{ advisor: Advisor; light?: Light; lit: number }>(null)
  const advise = (f: Frame) => {
    const a = (advice.current ??= { advisor: new Advisor(), lit: 0 })
    if (f.obs.t - a.lit > 1) {
      a.lit = f.obs.t
      a.light = lightOf(camera.video, f)
    }
    setTip(a.advisor.push(framingTip(f, a.light), f.obs.t))
  }

  const state = useCamera(wanted === 'on', (f) => {
    onFrame(f)
    draw(f)
    if (!small) advise(f)
  })

  /** What is on screen now. The hands are drawn on every screen refresh, not only when a new picture is ready. */
  const seen = useRef<{ f?: Frame; w: number; h: number; hands: Map<boolean, Steady>; face?: Steady; from?: Frame['face'] }>({ w: 0, h: 0, hands: new Map() })
  const canvas = (c: HTMLCanvasElement) => {
    const { w, h } = seen.current
    if (c.width !== w || c.height !== h) Object.assign(c, { width: w, height: h })
    const x = c.getContext('2d')!
    x.clearRect(0, 0, w, h)
    return x
  }
  /** From 0..1 of the camera picture to the canvas, with the same crop as object-fit: cover. */
  const fit = (f: Frame) => {
    const { w, h } = seen.current
    const scale = Math.max(w / f.aspect, h)
    return { unit: scale / f.body.metres, map: (p: P): P => ({ x: w / 2 + (p.x - 0.5) * scale * f.aspect, y: h / 2 + (p.y - 0.5) * scale }) }
  }

  const draw = (f: Frame) => {
    const s = seen.current
    s.f = f
    for (const right of [true, false]) {
      const hand = f.hands.find((h) => h.right === right)
      if (!hand) s.hands.delete(right)
      else {
        if (!s.hands.has(right)) s.hands.set(right, new Steady())
        s.hands.get(right)!.push(hand.points, f.obs.t)
      }
    }
    if (!f.face) s.face = undefined
    else if (f.face !== s.from) (s.face ??= new Steady()).push(f.face.flat(), f.obs.t)
    s.from = f.face
    if (!chalk.current || !s.w) return
    const c = canvas(chalk.current)
    const g = goodNow.current ? undefined : ghost?.()
    if (!g) return
    const { map, unit } = fit(f)
    const right = !get().leftHanded
    const hands = [g.main.map((p) => map(toImage(p, right, f.aspect, f.body)))]
    if (g.other) hands.push(g.other.map((p) => map(toImage(p, !right, f.aspect, f.body))))
    // An ink edge, so it shows on a white wall and on a dark shirt.
    for (const [colour, grow] of [['#0f2747', 0.007], ['#ffffff', 0]] as const) {
      c.fillStyle = c.strokeStyle = colour
      hands.forEach((h) => solidHand(c, h, unit, grow))
    }
  }

  const running = wanted === 'on' && state.at === 'running'
  useEffect(() => {
    if (!running) return
    const s = seen.current
    const size = new ResizeObserver(([e]) => {
      const dpr = Math.min(2, devicePixelRatio)
      s.w = Math.round(e.contentRect.width * dpr)
      s.h = Math.round(e.contentRect.height * dpr)
    })
    size.observe(box.current!)
    let raf = 0
    let empty = false
    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (!s.f || !s.w || !lines.current || (empty && !s.hands.size && !s.face)) return
      empty = !s.hands.size && !s.face
      const c = canvas(lines.current)
      const { map, unit } = fit(s.f)
      const now = performance.now() / 1000
      if (s.face && s.f.face) {
        const p = s.face.at(now).map(map)
        let i = 0
        lineFace(c, s.f.face.map((l) => p.slice(i, (i += l.length))), unit, s.f.obs.face?.brow ?? 0)
      }
      s.hands.forEach((hand) => {
        c.globalAlpha = hand.trust(now)
        lineHand(c, hand.at(now).map(map), unit, goodNow.current ? '#8ef0b4' : '#ffffff')
      })
      c.globalAlpha = 1
    }
    tick()
    return () => {
      cancelAnimationFrame(raf)
      size.disconnect()
      s.f = undefined
      s.hands.clear()
      s.face = undefined
    }
  }, [running])

  useEffect(() => {
    if (wanted !== 'on') return
    const el = box.current!
    el.prepend(camera.video)
    void camera.video.play().catch(() => {})
    return () => {
      if (camera.video.parentElement === el) camera.video.remove()
    }
  }, [wanted])

  return (
    <div className="cam" data-small={small || undefined} data-good={good || undefined} data-running={running || undefined} data-left={leftHanded || undefined}>
      <div className="cam-view" ref={box}>
        <canvas ref={chalk} className="cam-chalk" aria-hidden />
        <canvas ref={lines} aria-hidden />
      </div>
      {running && children}
      {running && tip && !good && <p className="cam-tip" role="status">{tip}</p>}
      {wanted === 'on' && (state.at === 'loading' || state.at === 'idle') && (
        <div className="cam-note" role="status">
          <CircleNotch className="spin" size={36} weight="bold" aria-hidden />
          <p>{state.at === 'loading' ? state.what : 'Starting your camera'}</p>
        </div>
      )}
      {wanted === 'on' && state.at === 'error' && (
        <div className="cam-note" role="alert">
          <CameraSlash size={40} weight="bold" aria-hidden />
          <h2>{state.title}</h2>
          <p>{state.fix}</p>
          <div className="row">
            <Button onClick={camera.retry}>Try again</Button>
            {onSkipCamera && <Button kind="soft" onClick={onSkipCamera}>Go without camera</Button>}
          </div>
        </div>
      )}
      {wanted !== 'on' && (
        <div className="cam-note">
          <VideoCamera size={40} weight="bold" aria-hidden />
          <h2>Sign back to the camera</h2>
          <p>Your coach watches your hands and tells you what to adjust. The video stays on this device. Nothing is recorded or sent.</p>
          <div className="row">
            <Button onClick={() => set({ camera: 'on' })}>Turn on camera</Button>
            {onSkipCamera && <Button kind="soft" onClick={onSkipCamera}>Go without camera</Button>}
          </div>
        </div>
      )}
    </div>
  )
}
