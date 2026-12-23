// The whole site is drawn with four shapes: the three strokes of an N (a, b, c) and the ring of an O (o outside, i inside).
// Every shape is a loop of K points, so any pose can become any other pose. These functions are pure: the browser uses
// them for the stage, and the build uses them for the navigation pictograms, the no-script posters and the icons.
export const K = 128
export type Loop = number[]                     // x0, y0, x1, y1 …
export interface Pose { a: Loop; b: Loop; c: Loop; o: Loop; i: Loop }
export interface Box { x: number; y: number; w: number; h: number }
export const KEYS = ['a', 'b', 'c', 'o', 'i'] as const

/** Four corners, clockwise from the top left. Each side gets K/4 points, so corners stay corners. */
export function quad(p: [number, number][]): Loop {
  const out: Loop = []
  for (let s = 0; s < 4; s++) {
    const [ax, ay] = p[s], [bx, by] = p[(s + 1) % 4]
    for (let k = 0; k < K / 4; k++) { const t = k / (K / 4); out.push(ax + (bx - ax) * t, ay + (by - ay) * t) }
  }
  return out
}
export const rect = (x: number, y: number, w: number, h: number) => quad([[x, y], [x + w, y], [x + w, y + h], [x, y + h]])
/** A rectangle around its centre, turned by `rot` radians. */
export function tile(cx: number, cy: number, w: number, h: number, rot = 0): Loop {
  const c = Math.cos(rot), s = Math.sin(rot)
  return quad(([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] as [number, number][]).map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]))
}
/** A circle whose first point is at the top left, matching a quad's first corner. */
export function disc(cx: number, cy: number, r: number): Loop {
  const out: Loop = []
  for (let k = 0; k < K; k++) { const t = (k / K) * Math.PI * 2 - Math.PI * 0.75; out.push(cx + Math.cos(t) * r, cy + Math.sin(t) * r) }
  return out
}
export const ring = (cx: number, cy: number, r: number, hole: number) => ({ o: disc(cx, cy, r), i: disc(cx, cy, hole) })
/** A stroke from one point to another. */
export function bar(x1: number, y1: number, x2: number, y2: number, t: number): Loop {
  const l = Math.hypot(x2 - x1, y2 - y1) || 1, nx = (-(y2 - y1) / l) * t / 2, ny = ((x2 - x1) / l) * t / 2
  return quad([[x1 - nx, y1 - ny], [x2 - nx, y2 - ny], [x2 + nx, y2 + ny], [x1 + nx, y1 + ny]])
}
export function turn(l: Loop, cx: number, cy: number, rot: number): Loop {
  const c = Math.cos(rot), s = Math.sin(rot), out: Loop = []
  for (let k = 0; k < l.length; k += 2) { const x = l[k] - cx, y = l[k + 1] - cy; out.push(cx + x * c - y * s, cy + x * s + y * c) }
  return out
}
export function path(l: ArrayLike<number>): string {
  let d = 'M'
  for (let k = 0; k < l.length; k += 2) d += (k ? 'L' : '') + (Math.round(l[k] * 10) / 10) + ' ' + (Math.round(l[k + 1] * 10) / 10)
  return d + 'Z'
}

/** The part of `subject` inside a four-sided `stroke`, or nothing. Sixteen of the stroke’s points are enough: its corners
 *  and three on each side, so a stroke that is bending in flight still cuts true. `flip` runs the result the other way
 *  round, which is how a hole is cut out of a disc. */
export function overlap(subject: ArrayLike<number>, stroke: ArrayLike<number>, flip = false): string {
  let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity, L = Infinity, R = -Infinity, T = Infinity, B = -Infinity
  for (let k = 0; k < subject.length; k += 2) { const x = subject[k], y = subject[k + 1]; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y }
  for (let k = 0; k < stroke.length; k += 16) { const x = stroke[k], y = stroke[k + 1]; if (x < L) L = x; if (x > R) R = x; if (y < T) T = y; if (y > B) B = y }
  if (l >= R || L >= r || t >= B || T >= b) return ''
  let area = 0
  for (let k = 0; k < stroke.length; k += 16) { const n = (k + 16) % stroke.length; area += stroke[k] * stroke[n + 1] - stroke[n] * stroke[k + 1] }
  const side = area < 0 ? -1 : 1
  let p = Array.from(subject)
  for (let k = 0; k < stroke.length && p.length; k += 16) {
    const n = (k + 16) % stroke.length, ax = stroke[k], ay = stroke[k + 1], dx = (stroke[n] - ax) * side, dy = (stroke[n + 1] - ay) * side, q: number[] = []
    let px = p[p.length - 2], py = p[p.length - 1], pin = dx * (py - ay) - dy * (px - ax)
    for (let j = 0; j < p.length; j += 2) {
      const x = p[j], y = p[j + 1], inn = dx * (y - ay) - dy * (x - ax)
      if (inn >= 0 !== pin >= 0) { const f = pin / (pin - inn); q.push(px + (x - px) * f, py + (y - py) * f) }
      if (inn >= 0) q.push(x, y)
      px = x; py = y; pin = inn
    }
    p = q
  }
  if (p.length < 6) return ''
  if (!flip) return path(p)
  const back: number[] = []
  for (let k = p.length - 2; k >= 0; k -= 2) back.push(p[k], p[k + 1])
  return path(back)
}

/** The same pose written with corners and arcs instead of loops, for markup that never moves (a tenth of the bytes). */
export function still(p: Pose) {
  const f = (v: number) => String(Math.round(v * 100) / 100)
  const corners = (l: Loop) => 'M' + [0, 1, 2, 3].map((s) => f(l[(s * K) / 2]) + ' ' + f(l[(s * K) / 2 + 1])).join('L') + 'Z'
  const circle = (l: Loop) => { const x = l[0], y = l[1], X = l[K], Y = l[K + 1], r = f(Math.hypot(X - x, Y - y) / 2); return `M${f(x)} ${f(y)}A${r} ${r} 0 1 1 ${f(X)} ${f(Y)}A${r} ${r} 0 1 1 ${f(x)} ${f(y)}Z` }
  return { a: corners(p.a), b: corners(p.b), c: corners(p.c), o: circle(p.o) + circle(p.i) }
}

// ── the word ──────────────────────────────────────────────────────────────────────────────────────────────────────
const NW = 0.92, T = 0.285, GAP = 0.05, OD = 1.03     // all relative to the height of the N
type Form = 'side' | 'stack' | 'step'
/** How tall the N can be in each arrangement: side by side, N above O, or N at the top left with O tucked under its shoulder. */
function sizes(b: Box): Record<Form, number> {
  let step = Math.min(b.w, b.h)
  const clear = (h: number) => Math.hypot(Math.max(0, b.w - (NW + OD / 2) * h), Math.max(0, b.h - (1 + OD / 2) * h)) >= OD * h * 0.32
  while (step > 1 && !clear(step)) step *= 0.985
  return { side: Math.min(b.h / OD, b.w / (NW + GAP + OD)), stack: Math.min(b.w / OD, b.h / (1 + GAP + OD)), step }
}
/** NO, as large as the box allows. Both letters look the same upside down, so turning the word by half a circle makes it
 *  read ON, in every arrangement. */
export function no(b: Box, form?: Form): Pose {
  const all = sizes(b), f = form ?? (all.step > Math.max(all.side, all.stack) * 1.07 ? 'step' : all.stack > all.side ? 'stack' : 'side'), h = all[f]
  // with width to spare the N gets wider, the O stays a circle
  const w = f === 'side' ? Math.min(1.62 * h, Math.max(NW * h, b.w - (GAP + OD) * h)) : NW * h, t = T * h
  const d = 1.06 * t * Math.hypot(1, w / h - 0.348), r = (OD * h) / 2
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2
  const tw = f === 'side' ? w + (GAP + OD) * h : b.w, th = f === 'stack' ? (1 + GAP + OD) * h : b.h
  const nx = f === 'stack' ? cx - w / 2 : cx - tw / 2, ny = f === 'side' ? cy - h / 2 : cy - th / 2
  const ox = f === 'stack' ? cx : cx + tw / 2 - r, oy = f === 'side' ? cy : cy + th / 2 - r
  return {
    a: rect(nx, ny, t, h),
    b: quad([[nx, ny], [nx + d, ny], [nx + w, ny + h], [nx + w - d, ny + h]]),
    c: rect(nx + w - t, ny, t, h),
    ...ring(ox, oy, r, r - t),
  }
}
export function spin(p: Pose, cx: number, cy: number, rot: number): Pose {
  return { a: turn(p.a, cx, cy, rot), b: turn(p.b, cx, cy, rot), c: turn(p.c, cx, cy, rot), o: turn(p.o, cx, cy, rot), i: turn(p.i, cx, cy, rot) }
}
