export type V3 = [number, number, number]

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s]
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2])
export const dist = (a: V3, b: V3) => len(sub(a, b))
export const norm = (a: V3): V3 => {
  const l = len(a)
  return l < 1e-9 ? [0, 0, 0] : [a[0] / l, a[1] / l, a[2] / l]
}
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
/** Angle between two vectors, in degrees. */
export const angle = (a: V3, b: V3) => {
  const d = len(a) * len(b)
  return d < 1e-9 ? 0 : (Math.acos(clamp(dot(a, b) / d, -1, 1)) * 180) / Math.PI
}
/** Component of `a` perpendicular to unit vector `n`. */
export const reject = (a: V3, n: V3): V3 => sub(a, mul(n, dot(a, n)))
/** Rotate `v` around unit `axis` by `deg` degrees. */
export const rotate = (v: V3, axis: V3, deg: number): V3 => {
  const r = (deg * Math.PI) / 180
  const c = Math.cos(r)
  const s = Math.sin(r)
  return add(add(mul(v, c), mul(cross(axis, v), s)), mul(axis, dot(axis, v) * (1 - c)))
}

/** Orthonormal hand frame: x towards the thumb, y along the palm towards the fingers, z out of the palm. */
export interface Frame {
  x: V3
  y: V3
  z: V3
}
export const toWorld = (f: Frame, p: V3): V3 => add(add(mul(f.x, p[0]), mul(f.y, p[1])), mul(f.z, p[2]))
export const toLocal = (f: Frame, p: V3): V3 => [dot(p, f.x), dot(p, f.y), dot(p, f.z)]
/** Build a frame from a finger direction and an approximate palm normal. */
export const frameFrom = (dir: V3, palm: V3): Frame => {
  const y = norm(dir)
  let z = norm(reject(palm, y))
  if (len(z) < 0.5) z = norm(reject(Math.abs(y[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1], y))
  return { x: cross(y, z), y, z }
}
