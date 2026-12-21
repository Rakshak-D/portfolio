// What the visitor has seen, shared by the track (which marks it) and Chad (who remembers it),
// and the one place that maps reading progress to a height on the track.
const KEY = 'pt-trail-1'
export const visited = new Set<string>()
export const explored = new Set<string>()

try {
  const s = JSON.parse(sessionStorage.getItem(KEY) || '{}')
  for (const id of s.v || []) visited.add(id)
  for (const id of s.e || []) explored.add(id)
} catch { /* storage can be unavailable; the trail then lasts for the page only */ }

export function mark(kind: 'visited' | 'explored', id: string) {
  const set = kind === 'visited' ? visited : explored
  if (set.has(id)) return false
  set.add(id)
  try { sessionStorage.setItem(KEY, JSON.stringify({ v: [...visited], e: [...explored] })) } catch { /* ignore */ }
  document.dispatchEvent(new CustomEvent('trail:change', { detail: { kind, id } }))
  return true
}

const narrow = () => matchMedia('(max-width: 820px)').matches
/** How much larger than the 16px design the sheet is drawn (wide or zoomed-out windows scale it up). */
export const S = () => (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16
/** Space kept clear above the track for the top bar, and below it for the bottom bar. */
export const topPad = () => (document.querySelector<HTMLElement>('.topbar-in')?.offsetHeight || 56) + (narrow() ? 18 : 24) * S()
export const bottomPad = () => {
  if (!narrow()) return 28 * S()
  const bar = document.querySelector<HTMLElement>('.bottombar')
  return (bar?.offsetHeight || 60) + 38 // room for the prop that hangs under Chad on a phone
}

// The track is a metro-style map of the page: every chapter top sits on its marker, the markers are evenly
// spaced (so their labels never collide, even on short landscape screens), and the reading position is
// interpolated between them. Chad, the markers and the scrub all use this one map.
let knots: { s: number; y: number }[] = [{ s: 0, y: 80 }, { s: 1, y: 600 }]
export let markerY: number[] = []
export function setKnots(tops: number[], maxScroll: number, vh: number) {
  const top = topPad(), bot = vh - bottomPad(), n = tops.length
  const ms = Math.max(1, maxScroll)
  if (!n || bot <= top) return
  const gap = Math.min(32 * S(), (bot - top) / (n + 0.5))
  // Evenly spaced stops, like a transit map: every chapter is the same distance from the next, whatever its length.
  const lim = bot - gap
  const ys = tops.map((_, i) => top + (i * (lim - top)) / Math.max(1, n - 1))
  markerY = ys
  const k: { s: number; y: number }[] = []
  tops.forEach((t, i) => {
    const sc = Math.min(t, ms)
    if (k.length && sc <= k[k.length - 1].s) return
    k.push({ s: sc, y: ys[i] })
  })
  if (k[k.length - 1].s < ms) k.push({ s: ms, y: bot })
  else k[k.length - 1].y = Math.max(k[k.length - 1].y, bot)
  knots = k
}
/** Height on the track for a scroll position. */
export function yOf(scroll: number) {
  const k = knots
  if (scroll <= k[0].s) return k[0].y
  for (let i = 1; i < k.length; i++) if (scroll <= k[i].s) return lerp(k[i - 1].y, k[i].y, (scroll - k[i - 1].s) / (k[i].s - k[i - 1].s))
  return k[k.length - 1].y
}
/** Scroll position for a height on the track (dragging Chad, pulling the track). */
export function scrollOf(y: number) {
  const k = knots
  if (y <= k[0].y) return k[0].s
  for (let i = 1; i < k.length; i++) if (y <= k[i].y) return lerp(k[i - 1].s, k[i].s, (y - k[i - 1].y) / Math.max(0.001, k[i].y - k[i - 1].y))
  return k[k.length - 1].s
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
