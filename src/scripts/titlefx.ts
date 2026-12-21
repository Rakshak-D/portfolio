// How each project's title card answers a pointer, a tap, or a quiet moment. One idea per project,
// taken from what the project does, expressed only as a change in the size of the punched holes.
export type Id = 'rag' | 'north' | 'cortex' | 'seo' | 'punctum' | 'aura' | 'slate'
export interface Cell { x: number; y: number; r0: number; u: number; nx: number; ny: number; j: number; h: number }
export interface Ctx {
  t: number          // seconds, for rhythms
  px: number; py: number // pointer in card pixels
  pk: number         // pointer presence 0..1
  W: number; H: number; pitch: number; S: number
  m: number          // idle moment progress 0..1, or -1
}
const sm = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }
const env = (m: number) => (m < 0 ? 0 : Math.sin(Math.min(1, m) * Math.PI))

/** Radius multiplier for one cell. Hover and the idle moment drive the same expression, so what a visitor
 *  discovers with the pointer is what the title does by itself once in a while. */
export function mul(id: Id, q: Cell, c: Ctx): number {
  const dx = q.x - c.px, dy = q.y - c.py
  const sig = c.pitch * 13
  const w = c.pk > 0.003 ? Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig)) * c.pk : 0
  const e = env(c.m)
  switch (id) {
    case 'rag': {
      // ranking: the score falls off in steps, so the nearest passages are "retrieved" in tiers
      const tier = Math.round(w * 5) / 5
      const moment = e > 0 ? sm((q.h - (1 - 0.42 * e)) / 0.12) * 0.3 : 0
      return 1 + 0.36 * tier + moment
    }
    case 'north': {
      // an envelope flap: the crease is a V that points at the pointer; the paper above it lifts, the fold itself catches the light
      const ax = c.pk > 0.05 ? c.px : c.m >= 0 ? (0.12 + 0.76 * c.m) * c.W : null
      if (ax === null) return 1
      const ay = c.pk > 0.05 ? c.py : c.H * 0.62
      const amp = Math.max(c.pk, e)
      const d = q.y - (ay - Math.abs(q.x - ax) * 0.6) // negative above the two arms of the V
      const crease = Math.exp(-Math.pow(d / (c.pitch * 1.5), 2)) * 0.34
      const lift = d < 0 ? 0.13 * sm(-d / (c.pitch * 6)) : 0
      return 1 + (crease + lift) * amp
    }
    case 'cortex': {
      // constrained redistribution: area grows where the budget goes (normalised afterwards, so the rest gives way)
      const hump = c.m >= 0 ? Math.exp(-Math.pow((q.nx - (-0.1 + c.m * 1.2)) / 0.11, 2)) * 0.5 : 0
      return 1 + 0.5 * w + hump
    }
    case 'seo': {
      // scanning: a band under the pointer, or sweeping across when idle
      const bx = c.pk > 0.05 ? c.px : c.m >= 0 ? (-0.08 + c.m * 1.16) * c.W : -1e4
      const d = Math.abs(q.x - bx) / (c.W * 0.045)
      const edge = Math.exp(-Math.pow((q.x - bx + c.W * 0.045) / (c.pitch * 1.6), 2)) * 0.18
      return 1 + (d < 1 ? 0.5 * (1 - d * d) * Math.max(c.pk, e) : 0) + edge * Math.max(c.pk, e)
    }
    case 'punctum': {
      // rhythm: rows of the tape pulse one after another
      const amp = Math.max(Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig * 3)) * c.pk, e)
      return 1 + 0.2 * amp * Math.sin(c.t * 4.4 - q.j * 0.7)
    }
    case 'aura': {
      // an authorization boundary: inside it holes hold their size, outside they shrink back to the floor
      const gx = c.pk > 0.05 ? c.px : c.m >= 0 ? (c.m < 0.5 ? c.m * 2 : 2 - c.m * 2) * c.W : null
      if (gx === null) return 1
      const amp = Math.max(c.pk, e)
      const near = Math.exp(-Math.pow((q.x - gx) / (c.pitch * 1.4), 2)) * 0.45
      return (q.x < gx ? 1.1 : 0.78) * amp + (1 - amp) + near * amp
    }
    case 'slate': {
      // assembly: rows lift into place from the bottom, or in steps around the pointer
      const wave = c.m >= 0 ? sm((c.m * 1.5 - (1 - q.ny)) * 3) : 0
      const lift = Math.sin(Math.PI * Math.min(1, wave)) * 0.32
      const pr = c.py / (c.pitch * 0.866)
      const band = c.pk > 0.05 ? Math.max(0, 1 - Math.abs(q.j - pr) / 3.2) * Math.exp(-(dx * dx) / (2 * sig * sig * 2.2)) * c.pk : 0
      return 1 + lift + 0.34 * Math.round(band * 3) / 3
    }
  }
}

/** A ring that leaves a tap or a poke: a wave of larger holes moving outwards. */
export function ring(q: Cell, x: number, y: number, age: number, S: number) {
  if (age > 1.5) return 0
  const d = Math.hypot(q.x - x, q.y - y)
  const front = 560 * S * age
  return 0.38 * Math.exp(-Math.pow((d - front) / (24 * S), 2)) * Math.exp(-age * 1.7)
}
