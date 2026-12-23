// Punctum’s music box, as the app works it out (domain/Watch.kt, domain/Score.kt and sound/Tine.kt at v3.0.0).
// The three-hour watch picks the scale, a later minute in it is a higher note, and long gaps are folded into rests.
const KR = 16 / 15, R = 9 / 8, KG = 6 / 5, G = 5 / 4, M = 4 / 3, TM = 45 / 32, P = 3 / 2, KD = 8 / 5, D = 5 / 3, KN = 9 / 5, N = 15 / 8
const WATCHES: [scale: number[], drone: number][] = [
  [[1, KG, M, KD, KN], M], [[1, KR, G, M, TM, D, N], M], [[1, KR, G, M, P, KD, N], P], [[1, KR, KG, TM, P, KD, N], P],
  [[1, R, M, P, N], P], [[1, KG, TM, P, N], P], [[1, R, G, TM, P, D, N], P], [[1, KG, M, D, KN], M],
]
export const SA = 277.18, BEAT = 190
const watch = (minute: number) => WATCHES[Math.min(7, Math.max(0, Math.floor(minute / 180)))]
export function pitch(minute: number) { const s = watch(minute)[0], t = Math.floor(((minute % 180) * 8) / 180); return SA * s[t % s.length] * 2 ** Math.floor(t / s.length) }
const rest = (gap: number) => (gap <= 12 ? 1 : gap <= 30 ? 2 : gap <= 75 ? 3 : gap <= 180 ? 4 : 6)
export interface Note { at: number; hz: number; gain: number }
export interface Beat { at: number; minute: number }
/** Milliseconds for every note, and where the disc is at each beat. */
export function score(minutes: number[]) {
  const m = [...minutes].sort((a, b) => a - b), notes: Note[] = [], beats: Beat[] = [{ at: 0, minute: Math.max(0, m[0] - 45) }]
  let t = 3 * BEAT
  m.forEach((minute, i) => {
    const gap = i ? rest(minute - m[i - 1]) : 6
    if (i) t += gap * BEAT
    beats.push({ at: t, minute }); notes.push({ at: t, hz: pitch(minute), gain: gap >= 3 ? 1 : 0.78 })
  })
  const end = t + 5 * BEAT
  beats.push({ at: end, minute: 1440 })
  for (let at = 0; at < end; at += 16 * BEAT) {          // four slow strokes underneath, the way a tanpura is played
    const drone = watch(beats.filter((b) => b.at <= at).at(-1)!.minute)[1]
    ;[drone / 2, 1, 1, 0.5].forEach((ratio, i) => { const s = at + i * 4 * BEAT; if (s < end) notes.push({ at: s, hz: SA * ratio, gain: 0.16 }) })
  }
  return { notes: notes.sort((a, b) => a.at - b.at), beats, end }
}
/** The minute under the comb, `ms` into the score. */
export function minuteAt(beats: Beat[], ms: number) {
  let i = beats.findLastIndex((b) => b.at <= ms); if (i < 0) i = 0
  const a = beats[i], b = beats[i + 1]
  return b ? a.minute + ((b.minute - a.minute) * (ms - a.at)) / Math.max(1, b.at - a.at) : a.minute
}
/** One steel tine. A bar held at one end rings at 1, 6.27 and 17.55 times its lowest note; the high ones die at once and leave the “tink”. */
export function tine(hz: number, rate: number) {
  const length = Math.min(1.7, Math.max(0.5, (440 / hz) ** 0.45)), out = new Float32Array(Math.floor(rate * 2.6 * length))
  for (const [ratio, loud, seconds] of [[1, 1, 2.6], [2.001, 0.16, 1.5], [6.267, 0.2, 0.38], [17.55, 0.05, 0.07]]) {
    const f = hz * ratio
    if (f > rate * 0.42) continue
    const w = (2 * Math.PI * f) / rate, r = Math.exp(Math.log(0.001) / (seconds * length * rate)), a = 2 * r * Math.cos(w), b = r * r
    let y1 = 0, y2 = (-Math.sin(w) * loud) / r
    for (let i = 0; i < out.length; i++) { const y = a * y1 - b * y2; y2 = y1; y1 = y; out[i] += y }
  }
  const rise = Math.max(1, Math.floor(rate * 0.0012)), tail = Math.floor(rate * 0.02)
  for (let i = 0; i < rise; i++) out[i] *= i / rise
  for (let i = 0; i < tail; i++) out[out.length - 1 - i] *= i / tail
  return out
}
