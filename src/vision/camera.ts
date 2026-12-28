import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import { type Frame, Tracker, type TrackerState } from './tracker'

/** One camera for the whole app. It stays on between exercises and switches off soon after the last one leaves. */
const video = document.createElement('video')
video.muted = true
video.playsInline = true
video.setAttribute('aria-hidden', 'true')

let state: TrackerState = { at: 'idle' }
let tracker: Tracker | undefined
let users = 0
let faces = 0
let timer: ReturnType<typeof setTimeout> | undefined
const watchers = new Set<() => void>()
const readers = new Set<(f: Frame) => void>()

const setState = (s: TrackerState) => {
  state = s
  if (s.at === 'error') tracker = undefined
  watchers.forEach((f) => f())
}
function start() {
  clearTimeout(timer)
  if (tracker) return
  tracker = new Tracker(video, setState, (f) => readers.forEach((r) => r(f)))
  tracker.readFace = faces > 0
  void tracker.start()
}
function stop() {
  tracker?.stop()
  tracker = undefined
  setState({ at: 'idle' })
}
export const camera = {
  video,
  /** Read the learner's eyebrows until the returned function is called. */
  readFace() {
    faces++
    if (tracker) tracker.readFace = true
    return () => {
      faces--
      if (tracker) tracker.readFace = faces > 0
    }
  },
  retry: start,
  use() {
    users++
    start()
    return () => {
      users--
      clearTimeout(timer)
      timer = setTimeout(() => users === 0 && stop(), 2500)
    }
  },
}

export function useCamera(on: boolean, onFrame: (f: Frame) => void): TrackerState {
  const s = useSyncExternalStore(useCallback((f) => (watchers.add(f), () => watchers.delete(f)), []), () => state, () => state)
  const cb = useRef(onFrame)
  useEffect(() => {
    cb.current = onFrame
  })
  useEffect(() => {
    if (!on) return
    const read = (f: Frame) => cb.current(f)
    readers.add(read)
    const release = camera.use()
    return () => {
      readers.delete(read)
      release()
    }
  }, [on])
  return s
}
