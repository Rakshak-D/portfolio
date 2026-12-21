// Punctum lab: why a partial sync must not overwrite what GitHub never confirmed.
// Example data is invented for illustration. The merge rule is the one described in the project notes.
import { emitChad, reduced } from './chads'

const DAYS = 14
const ROWS = 8
const R = [0.9, 2.4, 3.6, 4.8, 6]
const PITCH_X = 25
const PITCH_Y = 15
const PAD_X = 6
const PAD_Y = 8

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
function example(): number[][] {
  const r = rng(47)
  const weights = [0.1, 0.06, 0.04, 0.1, 0.34, 0.5, 0.62, 0.42]
  return Array.from({ length: DAYS }, (_, d) => {
    const quiet = d % 7 === 5 || d % 7 === 6 ? 0.45 : 1
    return Array.from({ length: ROWS }, (_, k) => {
      const x = r() < weights[k] * quiet * 1.35 ? 1 + Math.floor(r() * r() * 4.2) : 0
      return x
    })
  })
}

export default function init(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-stage]')!
  const stored = example()
  let window_ = 5
  let day = DAYS - 1

  stage.innerHTML = `
    <div class="pl-grid">
      <div class="pl-tapes">
        <div class="pl-ctl">
          <label for="pl-win">GitHub confirmed the last <output id="pl-win-o">5</output> days</label>
          <input id="pl-win" type="range" min="1" max="${DAYS}" value="5" />
          <p class="pl-tip">Search limits can cut an answer short. Click a hole in the first tape to punch it, or punch it deeper.</p>
        </div>
        <figure class="tp" data-t="stored"><figcaption><b>1 · Stored on the phone</b><span>what Punctum already knows</span></figcaption><svg></svg></figure>
        <figure class="tp" data-t="answer"><figcaption><b>2 · GitHub’s answer</b><span>only the confirmed days</span></figcaption><svg></svg></figure>
        <div class="pl-fork">
          <figure class="tp bad" data-t="naive"><figcaption><b>Naive overwrite</b><span>replace everything with the answer</span></figcaption><svg></svg><p class="verdict" data-v-naive></p></figure>
          <figure class="tp good" data-t="merge"><figcaption><b>Interval merge</b><span>replace only inside the confirmed days</span></figcaption><svg></svg><p class="verdict" data-v-merge></p></figure>
        </div>
      </div>
      <aside class="pl-disc">
        <h3>The same day as a disc</h3>
        <svg class="disc" viewBox="-100 -100 200 200" role="img" aria-label="Disc: midnight at the top, eight three-hour sectors clockwise"></svg>
        <label for="pl-day">Day on the disc: <output id="pl-day-o">today</output></label>
        <input id="pl-day" type="range" min="0" max="${DAYS - 1}" value="${DAYS - 1}" />
        <p class="pl-tip">Midnight at the top, running clockwise. Each sector is three hours.</p>
        <ul class="pl-key" aria-label="Hole sizes"><li><i style="--r:1"></i>0</li><li><i style="--r:2.4"></i>1</li><li><i style="--r:3.6"></i>2</li><li><i style="--r:4.8"></i>3</li><li><i style="--r:6"></i>4+</li></ul>
      </aside>
    </div>`

  const svgOf = (k: string) => stage.querySelector<SVGSVGElement>(`[data-t="${k}"] svg`)!
  const W = PAD_X * 2 + DAYS * PITCH_X
  const H = PAD_Y * 2 + ROWS * PITCH_Y + 12
  ;['stored', 'answer', 'naive', 'merge'].forEach((k) => { const s = svgOf(k); s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.setAttribute('role', 'img') })

  const answer = () => stored.map((col, d) => {
    if (d < DAYS - window_) return null
    const c = col.slice()
    if (d === DAYS - 1) c[6] = Math.min(c[6] + 2, 9)             // two new commits since the last sync
    if (d === DAYS - 3 && c[5] > 0) c[5] -= 1                    // a rewritten commit disappears
    return c
  })
  const zero = () => Array(ROWS).fill(0) as number[]

  function tape(svg: SVGSVGElement, cols: (number[] | null)[], base: (number[] | null)[] | null, opts: { hatch?: boolean; click?: boolean } = {}) {
    const els: string[] = []
    els.push(`<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 12}" fill="#f1efe6" stroke="#14151a" stroke-opacity=".5"/>`)
    cols.forEach((col, d) => {
      const x = PAD_X + d * PITCH_X + PITCH_X / 2
      if (col === null && opts.hatch) els.push(`<rect x="${x - PITCH_X / 2}" y="1" width="${PITCH_X}" height="${H - 13}" fill="url(#hatch)"/>`)
      for (let k = 0; k < ROWS; k++) {
        const y = PAD_Y + k * PITCH_Y + PITCH_Y / 2
        const n = col ? col[k] : 0
        const r = R[Math.min(4, n)]
        const was = base?.[d]?.[k] ?? n
        const changed = !!col && base !== null && was !== n
        const lost = !col && base !== null && (base[d]?.[k] ?? 0) > 0
        if (n === 0) {
          els.push(`<circle cx="${x}" cy="${y}" r="0.9" fill="#14151a" fill-opacity="${col === null ? 0.12 : 0.28}"/>`)
          if (lost) els.push(`<circle cx="${x}" cy="${y}" r="5" fill="none" stroke="#c4321a" stroke-width="1.4" stroke-dasharray="2 2"/>`)
        } else {
          els.push(`<circle cx="${x + 0.6}" cy="${y + 0.8}" r="${r + 0.7}" fill="#fff" fill-opacity=".7"/><circle cx="${x}" cy="${y}" r="${r}" fill="var(--plate)"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#holeShade)"/>`)
          if (changed) els.push(`<circle cx="${x}" cy="${y}" r="${r + 2.4}" fill="none" stroke="#14151a" stroke-width="1.4"/>`)
        }
        if (opts.click) els.push(`<rect class="cell" data-d="${d}" data-k="${k}" x="${x - PITCH_X / 2}" y="${y - PITCH_Y / 2}" width="${PITCH_X}" height="${PITCH_Y}" fill="transparent"/>`)
      }
      if (d % 2 === 1 || d === DAYS - 1) els.push(`<text x="${x}" y="${H - 1}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="7.5" fill="#f3f1e8" fill-opacity=".85">${d === DAYS - 1 ? 'today' : '−' + (DAYS - 1 - d)}</text>`)
    })
    svg.innerHTML = els.join('')
    const total = cols.reduce((n, c) => n + (c ? c.reduce((x, y) => x + y, 0) : 0), 0)
    const gaps = cols.filter((c) => c === null).length
    svg.setAttribute('aria-label', `${svg.closest('figure')!.querySelector('b')!.textContent}: ${total} commits across ${DAYS} days${gaps ? `, ${gaps} days unconfirmed` : ''}`)
  }

  const sumCells = (a: (number[] | null)[]) => a.reduce((n, c) => n + (c ? c.reduce((x, y) => x + y, 0) : 0), 0)

  function render() {
    const ans = answer()
    const naive = stored.map((_c, d) => (ans[d] ? ans[d]! : zero()))
    const merge = stored.map((c, d) => (ans[d] ? ans[d]! : c))
    tape(svgOf('stored'), stored, null, { click: true })
    tape(svgOf('answer'), ans, stored, { hatch: true })
    tape(svgOf('naive'), naive, stored)
    tape(svgOf('merge'), merge, stored)
    const before = sumCells(stored), nv = sumCells(naive), mg = sumCells(merge)
    const quiet = naive.filter((_c, d) => !ans[d] && stored[d].some((x) => x > 0)).length
    stage.querySelector('[data-v-naive]')!.innerHTML = window_ === DAYS ? 'The answer covers every stored day, so both methods agree.' : `${before} commits became <b>${nv}</b>. ${quiet} busy ${quiet === 1 ? 'day' : 'days'} now look empty.`
    stage.querySelector('[data-v-merge]')!.innerHTML = `${before} commits became <b>${mg}</b>. Unconfirmed days keep what Punctum already knew.`
    stage.querySelector('#pl-win-o')!.textContent = String(window_)
    renderDisc()
  }

  function renderDisc() {
    const d = stored[day]
    const parts: string[] = []
    parts.push(`<circle r="96" fill="#f1efe6" stroke="#14151a" stroke-opacity=".5"/>`)
    for (let k = 0; k < ROWS; k++) {
      const a = ((k + 0.5) / ROWS) * Math.PI * 2 - Math.PI / 2
      const x = Math.cos(a) * 66, y = Math.sin(a) * 66
      const n = d[k]
      const r = [1.4, 5, 8, 11, 14][Math.min(4, n)]
      if (n === 0) parts.push(`<circle cx="${x}" cy="${y}" r="1.6" fill="#14151a" fill-opacity=".35"/>`)
      else parts.push(`<circle cx="${x + 1}" cy="${y + 1.3}" r="${r + 1.2}" fill="#fff" fill-opacity=".7"/><circle cx="${x}" cy="${y}" r="${r}" fill="var(--plate)"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#holeShade)"/>`)
      const b = (k / ROWS) * Math.PI * 2 - Math.PI / 2
      parts.push(`<line x1="${Math.cos(b) * 44}" y1="${Math.sin(b) * 44}" x2="${Math.cos(b) * 94}" y2="${Math.sin(b) * 94}" stroke="#14151a" stroke-opacity=".16"/>`)
    }
    parts.push(`<circle r="18" fill="#e4e1d6" stroke="#14151a" stroke-opacity=".4"/>`)
    ;[['00', 0, -81], ['06', 82, 3], ['12', 0, 88], ['18', -82, 3]].forEach(([t, x, y]) => parts.push(`<text x="${x}" y="${y}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="8" fill="#5a5b62">${t}</text>`))
    stage.querySelector('.disc')!.innerHTML = parts.join('')
    stage.querySelector('#pl-day-o')!.textContent = day === DAYS - 1 ? 'today' : `${DAYS - 1 - day} days ago`
  }

  stage.querySelector<HTMLInputElement>('#pl-win')!.addEventListener('input', (e) => { window_ = Number((e.target as HTMLInputElement).value); render() })
  stage.querySelector<HTMLInputElement>('#pl-day')!.addEventListener('input', (e) => { day = Number((e.target as HTMLInputElement).value); renderDisc() })
  svgOf('stored').addEventListener('click', (e) => {
    const c = (e.target as SVGElement).closest<SVGRectElement>('.cell')
    if (!c) return
    const d = Number(c.dataset.d), k = Number(c.dataset.k)
    const was = stored[d][k]
    stored[d][k] = was >= 5 ? 0 : was + 1
    if (was === 0 || was < 4) {
      const b = c.getBoundingClientRect()
      emitChad(b.left + b.width / 2, b.top + b.height / 2, R[Math.min(4, was + 1)] * (b.width / PITCH_X) * 0.9)
      if ('vibrate' in navigator && !reduced()) navigator.vibrate?.(8)
    }
    day = d; (stage.querySelector('#pl-day') as HTMLInputElement).value = String(d)
    render()
  })
  render()
}
