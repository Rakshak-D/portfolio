// The four shapes as rubber. Every point of every loop hangs on its own damped spring; points on the leading edge of a
// move are a little quicker than those behind it, which is what makes a shape stretch when it travels. The loop sleeps
// as soon as everything has arrived, so a still page costs nothing.
import { KEYS, overlap, path, type Pose } from '../lib/shapes.ts'
import type { Inks } from '../lib/scenes.ts'

export interface Feel { k: number; c: number }
export const FEEL = { move: { k: 150, c: 19 }, slam: { k: 520, c: 34 }, hold: { k: 900, c: 56 }, soft: { k: 90, c: 17 } } satisfies Record<string, Feel>

const SKINS = ['a', 'b', 'c', 'o', 'x', 'x2'] as const
type Skin = (typeof SKINS)[number]
type Part = { p: Float64Array; v: Float64Array; t: Float64Array; m: Float64Array }

export class Stage {
  private parts = {} as Record<(typeof KEYS)[number], Part>
  /** The six drawn paths: three strokes, the ring, and the places where they cross, which are printed darker. */
  private els: Record<Skin, SVGPathElement>
  private drawn: Partial<Record<Skin, string>> = {}
  private skin = {} as Record<Skin, { now: number[]; from: number[]; to: number[] }>
  private fade = 1
  private feel: Feel = FEEL.move
  private raf = 0
  private last = 0
  private ready = false
  /** Sideways offset added to every target, as a function of time: the head shake. */
  private shakeAt = 0
  private shakeSize = 0
  /** A finger or cursor pressing into the word. */
  press: { x: number; y: number; r: number; dx: number; dy: number; hold: boolean } | null = null
  /** Called before each step while a machine wants to move its own targets. Return false when it has finished. */
  drive: ((dt: number) => boolean) | null = null

  constructor(svg: SVGSVGElement, private reduced: () => boolean) {
    this.els = Object.fromEntries(SKINS.map((k) => [k, svg.querySelector(`[data-s="${k}"]`)])) as Record<Skin, SVGPathElement>
  }
  /** The colours blend inside the same loop as the movement, so nothing but these six paths is ever restyled. */
  paint(inks: Inks) {
    const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), first = !this.ready || this.reduced()
    for (const k of SKINS) { const to = rgb(inks[k]), now = this.skin[k]?.now ?? to; this.skin[k] = { now: first ? to : now, from: now, to } }
    this.fade = first ? 1 : 0
    if (first) this.ink()
  }
  private ink() { for (const k of SKINS) this.els[k].setAttribute('fill', `rgb(${this.skin[k].now.map(Math.round).join()})`) }

  to(pose: Pose, feel: Feel = FEEL.move) {
    if (!KEYS.every((key) => pose[key].every(Number.isFinite))) return            // no room to draw in (a window being dragged to nothing)
    this.feel = feel
    for (const key of KEYS) {
      const t = pose[key]
      let part = this.parts[key]
      if (!part) part = this.parts[key] = { p: Float64Array.from(t), v: new Float64Array(t.length), t: Float64Array.from(t), m: new Float64Array(t.length / 2).fill(1) }
      let sx = 0, sy = 0, cx = 0, cy = 0
      const n = t.length / 2
      for (let k = 0; k < t.length; k += 2) { sx += t[k] - part.p[k]; sy += t[k + 1] - part.p[k + 1]; cx += part.p[k]; cy += part.p[k + 1] }
      sx /= n; sy /= n; cx /= n; cy /= n
      const len = Math.hypot(sx, sy)
      let far = 1
      if (len > 4) for (let k = 0; k < t.length; k += 2) far = Math.max(far, Math.abs(((part.p[k] - cx) * sx + (part.p[k + 1] - cy) * sy) / len))
      for (let k = 0; k < n; k++) part.m[k] = len > 4 ? 1 + 0.4 * (((part.p[k * 2] - cx) * sx + (part.p[k * 2 + 1] - cy) * sy) / len / far) : 1
      part.t.set(t)
    }
    if (!this.ready || this.reduced()) return this.snap()
    this.wake()
  }
  /** Arrive at once: first paint, resizing, reduced motion. */
  snap() {
    this.shakeSize = 0
    if (this.fade < 1) { this.fade = 1; for (const k of SKINS) this.skin[k].now = this.skin[k].to; this.ink() }
    for (const key of KEYS) { const s = this.parts[key]; s.p.set(s.t); s.v.fill(0) }
    this.ready = true
    this.draw()
  }
  shake(size: number) { if (this.reduced()) return; this.shakeAt = performance.now(); this.shakeSize = size; this.wake() }
  wake() { if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(this.frame) } }

  private frame = (now: number) => {
    // A device that manages ten frames a second sees fewer of them, not a slower film: the springs are stepped finely below.
    const dt = this.last ? Math.min(0.1, Math.max(0, (now - this.last) / 1000)) : 1 / 60
    this.last = now
    let busy = this.drive ? this.drive(dt) : false
    if (!busy) this.drive = null
    if (this.fade < 1) {
      this.fade = Math.min(1, this.fade + dt / 0.3); busy = true
      for (const k of SKINS) { const s = this.skin[k]; s.now = s.to.map((v, i) => s.from[i] + (v - s.from[i]) * this.fade) }
      this.ink()
    }
    let off = 0
    if (this.shakeSize) {
      const s = (now - this.shakeAt) / 1000
      if (s > 0.72) this.shakeSize = 0
      else { off = Math.sin(s * Math.PI * 2 * 4.2) * this.shakeSize * (1 - s / 0.72); busy = true }
    }
    const steps = Math.max(1, Math.ceil(dt / 0.009)), h = dt / steps
    const { k, c } = this.feel, q = this.press
    let energy = 0
    for (const key of KEYS) {
      const { p, v, t, m } = this.parts[key]
      const lag = key === 'o' || key === 'i' ? 0.75 : 1          // the O shakes its head a little later than the N
      for (let j = 0; j < p.length; j += 2) {
        let tx = t[j] + off * lag, ty = t[j + 1]
        if (q) {
          const ex = t[j] - q.x, ey = t[j + 1] - q.y, d = Math.hypot(ex, ey), f = Math.max(0, 1 - d / q.r)
          if (f > 0) {
            const g = f * f * (3 - 2 * f)
            if (q.hold) { tx += q.dx * g; ty += q.dy * g } else { tx += (ex / (d || 1)) * g * q.r * 0.24; ty += (ey / (d || 1)) * g * q.r * 0.24 }
          }
        }
        const kk = k * m[j >> 1]
        for (let s = 0; s < steps; s++) {
          v[j] += (kk * (tx - p[j]) - c * v[j]) * h; v[j + 1] += (kk * (ty - p[j + 1]) - c * v[j + 1]) * h
          p[j] += v[j] * h; p[j + 1] += v[j + 1] * h
        }
        energy = Math.max(energy, Math.abs(v[j]) + Math.abs(v[j + 1]), (Math.abs(tx - p[j]) + Math.abs(ty - p[j + 1])) * 8)
      }
    }
    const awake = busy || energy > 2.5
    if (!awake && !q) for (const key of KEYS) { const s = this.parts[key]; s.p.set(s.t); s.v.fill(0) }      // settle exactly
    this.draw()
    this.raf = awake ? requestAnimationFrame(this.frame) : 0
  }
  private set(k: Skin, d: string) { if (this.drawn[k] !== d) { this.drawn[k] = d; this.els[k].setAttribute('d', d) } }
  private draw() {
    const { a, b, c, o, i } = this.parts
    this.set('a', path(a.p)); this.set('b', path(b.p)); this.set('c', path(c.p)); this.set('o', path(o.p) + path(i.p))
    this.set('x', overlap(b.p, a.p) + overlap(b.p, c.p))
    this.set('x2', [a, b, c].map((s) => { const d = overlap(o.p, s.p); return d && d + overlap(i.p, s.p, true) }).join(''))
  }
}
