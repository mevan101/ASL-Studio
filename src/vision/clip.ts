import { camera } from './camera'

/** The last few seconds of the learner's own video, in memory only, so they can watch themselves back. */
export class Clip {
  private shots: { at: number; c: HTMLCanvasElement }[] = []
  private spare: HTMLCanvasElement[] = []
  private last = 0
  static SECONDS = 4

  add(now: number) {
    const v = camera.video
    if (now - this.last < 0.075 || !v.videoWidth) return
    this.last = now
    while (this.shots.length && now - this.shots[0].at > Clip.SECONDS) this.spare.push(this.shots.shift()!.c)
    const c = this.spare.pop() ?? document.createElement('canvas')
    c.width = 420
    c.height = Math.round((420 * v.videoHeight) / v.videoWidth)
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height)
    this.shots.push({ at: now, c })
  }
  get length() {
    return this.shots.length > 3 ? this.shots[this.shots.length - 1].at - this.shots[0].at : 0
  }
  /** The picture `t` seconds in. */
  at(t: number) {
    const from = this.shots[0].at
    return (this.shots.find((s) => s.at - from >= t) ?? this.shots[this.shots.length - 1]).c
  }
  clear() {
    this.shots = []
    this.spare = []
  }
}
