import { CameraSlash, CircleNotch, VideoCamera } from '@phosphor-icons/react'
import { type ReactNode, useEffect, useRef } from 'react'
import { toImage } from '../core/observe'
import type { V3 } from '../core/vec'
import { get, set, useProfile } from '../state/store'
import { camera, useCamera } from '../vision/camera'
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

  const state = useCamera(wanted === 'on', (f) => {
    onFrame(f)
    draw(f)
  })

  const draw = (f: Frame) => {
    const el = box.current
    if (!el || !lines.current || !chalk.current) return
    const dpr = Math.min(2, devicePixelRatio)
    const [w, h] = [el.clientWidth * dpr, el.clientHeight * dpr]
    // Same crop as object-fit: cover.
    const scale = Math.max(w / f.aspect, h)
    const map = (p: P): P => ({ x: w / 2 + (p.x - 0.5) * scale * f.aspect, y: h / 2 + (p.y - 0.5) * scale })
    const unit = scale / f.body.metres
    const ctx = [lines.current, chalk.current].map((c) => {
      if (c.width !== Math.round(w) || c.height !== Math.round(h)) {
        c.width = Math.round(w)
        c.height = Math.round(h)
      }
      const x = c.getContext('2d')!
      x.clearRect(0, 0, w, h)
      return x
    })
    const g = goodNow.current ? undefined : ghost?.()
    if (g) {
      const right = !get().leftHanded
      const hands = [g.main.map((p) => map(toImage(p, right, f.aspect, f.body)))]
      if (g.other) hands.push(g.other.map((p) => map(toImage(p, !right, f.aspect, f.body))))
      // An ink edge, so it shows on a white wall and on a dark shirt.
      for (const [colour, grow] of [['#0f2747', 0.007], ['#ffffff', 0]] as const) {
        ctx[1].fillStyle = ctx[1].strokeStyle = colour
        hands.forEach((h) => solidHand(ctx[1], h, unit, grow))
      }
    }
    f.hands.forEach((hand) => lineHand(ctx[0], hand.points.map(map), unit, goodNow.current ? '#8ef0b4' : '#ffffff'))
  }

  useEffect(() => {
    if (wanted !== 'on') return
    const el = box.current!
    el.prepend(camera.video)
    void camera.video.play().catch(() => {})
    return () => {
      if (camera.video.parentElement === el) camera.video.remove()
    }
  }, [wanted])

  const running = wanted === 'on' && state.at === 'running'
  return (
    <div className="cam" data-small={small || undefined} data-good={good || undefined} data-running={running || undefined} data-left={leftHanded || undefined}>
      <div className="cam-view" ref={box}>
        <canvas ref={chalk} className="cam-chalk" aria-hidden />
        <canvas ref={lines} aria-hidden />
      </div>
      {running && children}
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
