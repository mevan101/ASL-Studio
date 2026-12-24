import * as THREE from 'three'
import { rest, type Timeline } from '../core/sign'
import { Pace } from './pace'
import { type Look, loadSigner, setIdle, type Signer } from './rig'

export interface View {
  canvas: HTMLCanvasElement
  timeline?: Timeline
  /** Seconds into the timeline. */
  time: number
  playing: boolean
  loop: boolean
  speed: number
  /** Camera orbit in degrees. 180 shows the signer from behind. */
  yaw: number
  /** Show the signer left-handed. */
  mirrored: boolean
  look: Look
  framing: 'bust' | 'near' | 'hand' | 'face'
  onEnd?: () => void
  onTime?: (t: number) => void
  visible: boolean
  /** Breathe and blink while no sign is playing. Off for still portraits. */
  idle: boolean
  /** Redraw even if nothing is playing. */
  dirty: boolean
  /** Size on the page in CSS pixels, kept up to date by whoever owns the canvas. */
  size: { w: number; h: number }
}

/** Portraits may take this many milliseconds of each frame. The rest wait for the next one. */
const STILLS = 9

/**
 * One WebGL renderer shared by every signer on screen. Each view poses the same
 * character, renders, and copies the picture to its own 2D canvas, so a page can
 * show many signers without running out of GL contexts.
 */
class Stage {
  private renderer?: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(24, 1, 0.1, 10)
  private signer?: Signer
  private views = new Set<View>()
  private clock = 0
  private raf = 0
  private starting?: Promise<void>
  private pace = new Pace(globalThis.devicePixelRatio || 1)
  private odd = false
  /** Prefers-reduced-motion: idle sway is switched off; the signs themselves still move. */
  still = false

  private async start() {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    r.setPixelRatio(1)
    r.shadowMap.enabled = true
    r.shadowMap.type = THREE.PCFSoftShadowMap
    r.toneMapping = THREE.NeutralToneMapping
    r.toneMappingExposure = 1.05
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#b9a493', 1.75))
    const key = new THREE.DirectionalLight('#fff4e4', 2.5)
    key.position.set(1.1, 1.5, 2.1)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.radius = 5
    key.shadow.bias = -0.0006
    key.shadow.normalBias = 0.012
    Object.assign(key.shadow.camera, { left: -0.6, right: 0.6, top: 0.7, bottom: -0.7, near: 0.5, far: 5 })
    const rim = new THREE.DirectionalLight('#dcefff', 1.5)
    rim.position.set(-1.6, 1, -1.4)
    this.scene.add(key, rim)
    setIdle(rest())
    this.signer = await loadSigner(import.meta.env.BASE_URL)
    this.scene.add(this.signer.root)
    this.renderer = r
  }

  ready() {
    return (this.starting ??= this.start())
  }

  add(view: View) {
    this.views.add(view)
    void this.ready().then(() => {
      view.dirty = true
      if (!this.raf) {
        this.clock = performance.now()
        this.raf = requestAnimationFrame(this.tick)
      }
    })
    return () => {
      this.views.delete(view)
      if (!this.views.size) {
        cancelAnimationFrame(this.raf)
        this.raf = 0
      }
    }
  }

  private tick = (now: number) => {
    const dt = Math.min(0.1, (now - this.clock) / 1000)
    this.pace.push(now - this.clock, now)
    this.clock = now
    this.odd = !this.odd
    const portraits: View[] = []
    for (const view of [...this.views]) {
      const tl = view.timeline
      if (view.playing && tl) {
        view.time += dt * view.speed
        if (view.time >= tl.duration) {
          if (view.loop) view.time = 0
          else {
            view.time = tl.duration
            view.playing = false
          }
          view.onEnd?.()
        }
        view.onTime?.(view.time)
      }
      if (!view.visible) continue
      if (view.playing) this.draw(view, now / 1000)
      else if (!view.idle) view.dirty && portraits.push(view)
      // Breathing looks the same at half the rate.
      else if (view.dirty || (this.odd && !this.still)) this.draw(view, now / 1000)
    }
    // A page full of portraits fills in over a few frames, so scrolling stays smooth.
    const from = performance.now()
    for (const view of portraits) {
      this.draw(view, now / 1000)
      if (performance.now() - from > STILLS) break
    }
    this.raf = this.views.size ? requestAnimationFrame(this.tick) : 0
  }

  draw(view: View, now: number) {
    const { canvas } = view
    // Portraits are drawn once, so they are always sharp.
    const dpr = Math.min(view.idle ? this.pace.sharp : 2, devicePixelRatio || 1)
    const w = Math.round(view.size.w * dpr)
    const h = Math.round(view.size.h * dpr)
    if (!w || !h || !this.renderer || !this.signer) return
    view.dirty = false
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    // Grow only, and draw into a corner: resizing the buffer for every view would be slow.
    const gl = this.renderer.domElement
    if (gl.width < w || gl.height < h) this.renderer.setSize(Math.max(gl.width, w), Math.max(gl.height, h), false)
    this.renderer.setViewport(0, 0, w, h)

    this.signer.dress(view.look)
    this.signer.handOnly(view.framing === 'hand')
    const m = view.timeline?.at(view.time) ?? { face: {}, active: 0 }
    this.signer.set(m, this.still || !view.idle ? 0.8 : now)

    const aspect = w / h
    const f = FRAMING[view.framing]
    // Fit a box of fixed size in signer space, whatever the canvas shape.
    const fitH = Math.max(f.h, f.w / aspect)
    const distance = fitH / 2 / Math.tan((this.camera.fov * Math.PI) / 360)
    const a = (view.yaw * Math.PI) / 180
    // When the canvas is taller than the box, keep the signer's feet on the bottom edge.
    const cy = f.y - f.h / 2 + fitH / 2
    this.camera.aspect = aspect
    this.camera.position.set(f.x + Math.sin(a) * distance, cy + 0.05, f.z + Math.cos(a) * distance)
    this.camera.lookAt(f.x, cy, f.z)
    this.camera.updateProjectionMatrix()
    this.renderer.render(this.scene, this.camera)

    const ctx = canvas.getContext('2d')!
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, w, h)
    if (view.mirrored) ctx.setTransform(-1, 0, 0, 1, w, 0)
    ctx.drawImage(gl, 0, gl.height - h, w, h, 0, 0, w, h)
  }
}

const FRAMING = {
  bust: { x: -0.015, y: 0.055, z: 0.08, w: 0.84, h: 0.86 },
  near: { x: -0.02, y: 0.115, z: 0.12, w: 0.68, h: 0.63 },
  face: { x: 0, y: 0.24, z: 0.05, w: 0.36, h: 0.4 },
  hand: { x: -0.13, y: 0.0, z: 0.3, w: 0.27, h: 0.27 },
} as const

export const stage = new Stage()

const reduce = matchMedia('(prefers-reduced-motion: reduce)')
stage.still = reduce.matches
reduce.addEventListener('change', () => (stage.still = reduce.matches))
