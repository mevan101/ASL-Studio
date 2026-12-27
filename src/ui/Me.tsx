import { ArrowsInSimple, ArrowsOutSimple, EyeSlash, VideoCamera } from '@phosphor-icons/react'
import { createContext, useContext, useEffect, useRef } from 'react'
import { set, useProfile } from '../state/store'
import type { Clip } from '../vision/clip'
import { Button } from './bits'
import { CameraPane } from './CameraPane'

/** True when the learner said "not now" to the camera for this lesson. */
export const NoCam = createContext(false)
export const useSeesMe = () => {
  const off = useContext(NoCam)
  const p = useProfile()
  return !off && p.camera === 'on' && p.mirror !== 'hidden'
}
const nothing = () => {}

/** The learner's own picture, next to whatever they are practising. No scoring, just a mirror. */
export function Me({ className = '' }: { className?: string }) {
  const off = useContext(NoCam)
  const on = useSeesMe()
  const { mirror } = useProfile()
  if (off) return null
  if (!on) {
    return (
      <div className={`me-off ${className}`}>
        <Button kind="soft" icon={VideoCamera} onClick={() => set({ camera: 'on', mirror: 'small' })}>See yourself</Button>
      </div>
    )
  }
  const big = mirror === 'big'
  return (
    <div className={`me ${className}`} data-big={big || undefined}>
      <CameraPane onFrame={nothing} small onSkipCamera={() => set({ mirror: 'hidden' })} />
      <div className="me-bar">
        <button type="button" className="icon-btn" aria-label={big ? 'Make my picture smaller' : 'Make my picture bigger'} onClick={() => set({ mirror: big ? 'small' : 'big' })}>
          {big ? <ArrowsInSimple size={20} weight="bold" /> : <ArrowsOutSimple size={20} weight="bold" />}
        </button>
        <button type="button" className="icon-btn" aria-label="Hide my picture" onClick={() => set({ mirror: 'hidden' })}><EyeSlash size={20} weight="bold" /></button>
      </div>
    </div>
  )
}

/** Plays a clip of the learner on a loop, mirrored like the live picture. */
export function Replay({ clip }: { clip: Clip }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const from = performance.now()
    let raf = 0
    const draw = () => {
      const c = canvas.current
      if (c && clip.length) {
        const shot = clip.at(((performance.now() - from) / 1000) % (clip.length + 0.5))
        if (c.width !== shot.width || c.height !== shot.height) Object.assign(c, { width: shot.width, height: shot.height })
        c.getContext('2d')!.drawImage(shot, 0, 0)
      }
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [clip])
  return <canvas ref={canvas} className="replay" role="img" aria-label="You, a moment ago" />
}
