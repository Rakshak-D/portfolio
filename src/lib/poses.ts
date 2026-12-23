// Where the four shapes go for each machine. Pure geometry: `z` is the free area the layout leaves for the machine,
// the second argument is whatever the visitor has changed. The defaults are the pose at rest.
import { type Box, type Pose, bar, disc, no, quad, rect, ring, spin, tile } from './shapes.ts'

const mid = (z: Box) => ({ x: z.x + z.w / 2, y: z.y + z.h / 2 })

// RAG-PDF: a page, the model’s answer, the thread between them, and a lens on the passage
export interface Sheet { x: number; y: number; w: number; h: number; rot: number }
export function ragParts(z: Box) {
  const wide = z.w > z.h * 1.2
  const page: Sheet = wide ? { w: Math.min(z.w * 0.5, z.h * 0.86), h: z.h * 0.96, x: 0, y: z.y + z.h * 0.49, rot: -0.035 } : { w: z.w * 0.6, h: z.h * 0.86, x: 0, y: z.y + z.h * 0.45, rot: -0.03 }
  page.x = z.x + page.w / 2 + z.w * 0.012
  const slip: Sheet = wide ? { w: z.w * 0.47, h: Math.min(z.h * 0.54, z.w * 0.36), x: 0, y: z.y + z.h * 0.68, rot: 0.03 } : { w: z.w * 0.6, h: z.h * 0.5, x: 0, y: z.y + z.h * 0.735, rot: 0.03 }
  slip.x = z.x + z.w - slip.w / 2 - z.w * 0.012
  const r = page.w * 0.31, lens = { x: page.x - page.w * 0.13, y: page.y - page.h * (wide ? 0.08 : 0.1), r }
  return { page, slip, lens, wide }
}
/** `thread` is 1 while the answer hangs on its passage and 0 once it has come loose. */
export function rag(z: Box, thread = 1, look?: { x: number; y: number }): Pose {
  const { page, slip, lens, wide } = ragParts(z), t = Math.max(4, z.h * 0.02), at = look ?? lens
  const from = { x: lens.x + lens.r * 0.9, y: lens.y - lens.r * 0.1 }, to = { x: slip.x + slip.w * (wide ? 0.1 : 0.24), y: slip.y - slip.h * 0.49 }
  const loose = { x: to.x + slip.w * 0.16, y: to.y - Math.hypot(to.x - from.x, to.y - from.y) * 0.8 }, mix = (a: number, b: number) => b + (a - b) * thread
  return {
    a: tile(page.x, page.y, page.w, page.h, page.rot), b: tile(slip.x, slip.y, slip.w, slip.h, slip.rot),
    c: bar(mix(from.x, loose.x), mix(from.y, loose.y), to.x, to.y, t), ...ring(at.x, at.y, lens.r, lens.r * 0.86),
  }
}

// NORTH POLE: three prices under a budget line, and Santa's seal
export const PRICE_TOP = 60
export function northBars(z: Box, prices = [25, 35, 12]) {
  const narrow = z.w < z.h * 1.35, room = narrow ? z.w : z.w * 0.76
  const gap = room * 0.012, w = (room - gap * 2) / 3
  return { w, y: (price: number) => z.y + z.h - (z.h * price) / PRICE_TOP, bars: prices.map((p, i) => ({ x: z.x + i * (w + gap), h: (z.h * p) / PRICE_TOP })), end: z.x + room }
}
/** An elf is a stroke with a pointed hat: wide at the floor, narrow at the price. */
const elf = (x: number, top: number, w: number, bottom: number) => quad([[x + w * 0.44, top], [x + w * 0.56, top], [x + w, bottom], [x, bottom]])
export function north(z: Box, prices = [25, 35, 12], seal = -1): Pose {
  const { w, bars, end } = northBars(z, prices), bottom = z.y + z.h
  const g = bars.map((b) => elf(b.x, bottom - b.h, w, bottom))
  const narrow = end > z.x + z.w * 0.9
  const r = narrow ? Math.min(w * 0.42, z.h * 0.14) : Math.min(z.w * 0.09, z.h * 0.24)
  const parked = narrow ? { x: bars[2].x + w / 2, y: z.y + r } : { x: z.x + z.w - r, y: bottom - r }
  const at = seal < 0 ? parked : { x: bars[seal].x + w / 2, y: bottom - bars[seal].h * 0.62 }
  return { a: g[0], b: g[1], c: g[2], ...ring(at.x, at.y, r, r * 0.42) }
}

// CORTEX: three placements as long bars, the line their proven results must reach, and one coin
export function cortexRows(z: Box) {
  const r = Math.min(z.h * 0.15, z.w * 0.11), x = z.x + r * 2.3, w = z.x + z.w - x, top = z.h < 60 ? 0 : Math.max(z.h * 0.075, 24), h = (z.h - top) * 0.28, gap = (z.h - top) * 0.08
  return { r, x, w, h, top, rows: [0, 1, 2].map((i) => ({ y: z.y + top + i * (h + gap) })) }
}
export function cortex(z: Box, row = -1, free?: { x: number; y: number }): Pose {
  const { r, x, w, h, rows } = cortexRows(z), g = rows.map((q) => rect(x, q.y, w, h))
  const at = free ?? { x: row < 0 ? z.x + r : x, y: (row < 0 ? rows[1].y : rows[row].y) + h / 2 }
  return { a: g[0], b: g[1], c: g[2], ...ring(at.x, at.y, r, r * 0.36) }
}

// SEO-Sensei: 53 pages in a dish, and the template they came from
export function seoParts(z: Box) {
  const tall = z.w < z.h * 1.12
  const R = tall ? Math.min(z.w * 0.5, z.h * 0.39) : Math.min(z.h * 0.5, z.w * 0.34)
  const dish = tall ? { x: z.x + z.w - R, y: z.y + R } : { x: z.x + z.w - R, y: z.y + z.h / 2 }
  const s = tall ? Math.min(z.h * 0.24, z.w * 0.34) : z.w * 0.24
  const t: Box = tall ? { x: z.x, y: z.y + z.h - s, w: s * 1.15, h: s } : { x: z.x, y: z.y + z.h / 2 - s * 0.6, w: s, h: s * 1.2 }
  return { R, dish, t }
}
export function seo(z: Box): Pose {
  const { R, dish, t } = seoParts(z), g = t.w * 0.08
  return {
    a: rect(t.x, t.y, t.w, t.h * 0.24),
    b: rect(t.x, t.y + t.h * 0.24 + g, t.w * 0.62, t.h * 0.76 - g),
    c: rect(t.x + t.w * 0.62 + g, t.y + t.h * 0.24 + g, t.w * 0.38 - g, t.h * 0.76 - g),
    ...ring(dish.x, dish.y, R, R * (z.h < 60 ? 0.62 : 0.955)),
  }
}
/** 53 dots spread like the seeds of a sunflower, which fills a disc evenly at any size. */
export function seeds(cx: number, cy: number, R: number, n = 53) {
  return Array.from({ length: n }, (_, k) => { const r = R * Math.sqrt((k + 0.5) / n), t = k * 2.399963; return { x: cx + Math.cos(t) * r, y: cy + Math.sin(t) * r } })
}

// Punctum: a day as a disc, and the comb that plays it. The geometry of the holes is the app’s own (art/Rosette.kt):
// the angle is the minute, and in each three-hour watch the holes climb from the hub to the rim.
export const DAY = 1440, WATCH = 180
export function disk(z: Box) { const R = Math.min(z.w, z.h) * 0.5; return { ...mid(z), R, hub: R * 0.42 } }
export const reach = (minute: number, R: number) => R * (0.5 + 0.44 * (0.05 + (0.88 * (minute % WATCH)) / WATCH))
export const turnOf = (minute: number) => (minute / DAY) * Math.PI * 2 - Math.PI / 2
/** Eight steel teeth over the top of the disc, one to a note: long ones low, short ones high (ui/Disc.kt). */
export function comb(z: Box) {
  const { x, y, R } = disk(z), top = y - R * 0.94, low = y - R * 0.5, base = (v: number) => x + R * (0.066 + (0.09 * (v - top)) / (low - top))
  return { spine: { x1: base(top), y1: top, x2: base(low), y2: low }, teeth: Array.from({ length: 8 }, (_, t) => { const v = y - reach(((t + 0.5) * WATCH) / 8, R); return { x1: x + R * 0.012, x2: base(v), y: v } }), t: Math.max(2, R * 0.024) }
}
export function punctum(z: Box): Pose {
  const { x, y, R, hub } = disk(z), { spine: s, teeth, t } = comb(z), [a, c] = [teeth[0], teeth[7]]
  return { a: bar(s.x1, s.y1, s.x2, s.y2, t * 1.7), b: bar(a.x1, a.y, a.x2, a.y, t), c: bar(c.x1, c.y, c.x2, c.y, t), ...ring(x, y, R, hub) }
}

// AURA: a wall with one door, and whoever is asking
export function auraWall(z: Box, top = z.y, bottom = z.y + z.h) {
  const r = Math.min(z.h * 0.27, z.w * (z.w < 560 ? 0.155 : 0.13)), t = r * 0.62, x = z.x + z.w * 0.47, y = z.y + z.h * 0.5
  return { r, t, x, y, gap: r * 1.22, top, bottom, start: Math.max(z.x + r, x - Math.min(z.w * 0.36, r * 4.4)), end: Math.min(x + r * 3.1, z.x + z.w - r) }
}
export function aura(z: Box, ball = 0, door = 0, top?: number, bottom?: number): Pose {
  const w = auraWall(z, top, bottom), hy = w.y - w.gap, a = Math.PI / 2 - door * Math.PI * 0.47, l = w.gap * 2
  return {
    a: rect(w.x - w.t / 2, w.top, w.t, hy - w.top),
    b: bar(w.x, hy, w.x + Math.cos(a) * l, hy + Math.sin(a) * l, w.t * (1 - door * 0.35)),
    c: rect(w.x - w.t / 2, w.y + w.gap, w.t, w.bottom - w.y - w.gap),
    ...ring(w.start + (w.end - w.start) * ball, w.y, w.r, w.r * 0.4),
  }
}

// Slate: three lines in the book, and an eraser
export function slateRows(z: Box) { const g = z.h * 0.07, h = (z.h - g * 2) / 3; return { h, rows: [0, 1, 2].map((i) => z.y + i * (h + g)) } }
export const eraserHome = (z: Box) => { const r = Math.min(z.h * 0.25, z.w * 0.13); return { x: z.x + z.w * 0.66, y: z.y + z.h - r * 1.02, r } }
export function slate(z: Box, eraser?: { x: number; y: number }, x0 = z.x, x1 = z.x + z.w): Pose {
  const { h, rows } = slateRows(z), g = rows.map((y) => rect(x0, y, x1 - x0, h)), r = Math.min(z.h * 0.25, z.w * 0.13)
  const at = eraser ?? eraserHome(z)
  return { a: g[0], b: g[1], c: g[2], ...ring(at.x, at.y, r, r * 0.34) }
}

// This site: three cards from the file, the best match in front, and the stamp that says where it came from
export function cards(z: Box) {
  // a low zone gets a wider card, so an answer still fits
  const w = Math.min(z.w * 0.92, z.h * Math.min(2.8, Math.max(1.5, 1.5 + (240 - z.h) / 90))), h = Math.min(w * 0.66, z.h * 0.8), x = z.x + z.w - w / 2 - z.w * 0.02, y = z.y + z.h * 0.55
  return { front: { x, y, w, h, rot: -0.015 }, back: [{ x: x - w * 0.02, y: y - h * 0.09, w: w * 0.97, h, rot: -0.085 }, { x: x + w * 0.015, y: y - h * 0.07, w: w * 0.97, h, rot: 0.06 }], r: Math.min(h * 0.2, w * 0.13) }
}
export function ask(z: Box, stamped = 0): Pose {
  const { front: f, back: [p, q], r } = cards(z)
  const at = stamped ? { x: f.x + f.w * 0.5 - r * 0.78, y: f.y + f.h * 0.5 - r * 0.62 } : { x: f.x + f.w * 0.5 - r * 0.9, y: Math.max(z.y + r * 0.9, f.y - f.h * 0.56) }
  return { a: tile(p.x, p.y, p.w, p.h, p.rot), b: tile(f.x, f.y, f.w, f.h, f.rot), c: tile(q.x, q.y, q.w, q.h, q.rot), ...ring(at.x, at.y, r, r * 0.45) }
}

// The opening and the ending are the word itself.
export const cover = (z: Box) => no(z)
export const on = (z: Box, rot = Math.PI) => { const c = mid(z); return spin(no(z), c.x, c.y, rot) }

export const POSES = { cover, rag, north, cortex, seo, punctum, aura, slate, ask, on } as const
export type Scene = keyof typeof POSES
export { disc, quad }
