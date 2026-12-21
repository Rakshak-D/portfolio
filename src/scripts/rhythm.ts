// The About tape: every commit I authored in my project repositories, as punched paper.
// Source: src/data/rhythm.json, a dated snapshot of default-branch Git history (counts per day, three-hour row and
// repository only). Repository names and colours come from that file and are checked against the chapters at
// build time (scripts/validate-data.mjs), so nothing here keeps a second list of them.
import rhythm from '../data/rhythm.json'
import { dpr, shade } from './holes'

const PITCH_X = 16
const PITCH_Y = 25
const LEFT = 12
const TOP = 46          // room for the month names and the day numbers
const R = [2.4, 3.6, 4.8, 6, 7] // hole radius for 1, 2, 3, 4 and 5+ commits in one row
const MAP_H = 34

type Counts = number[] // commits per repository

export default function init(fig: HTMLElement) {
  const wrap = fig.querySelector<HTMLElement>('.tape-wrap')!
  const cv = fig.querySelector<HTMLCanvasElement>('.tape')!
  const read = fig.querySelector<HTMLElement>('[data-read]')!
  const status = fig.querySelector<HTMLElement>('[data-status]')!
  const tbody = fig.querySelector<HTMLElement>('[data-rows]')!
  const map = fig.querySelector<HTMLCanvasElement>('.tape-map')!
  const legend = [...fig.querySelectorAll<HTMLButtonElement>('[data-repo]')]
  const prev = fig.querySelector<HTMLButtonElement>('[data-prev]')!
  const next = fig.querySelector<HTMLButtonElement>('[data-next]')!
  const repos = rhythm.repos
  const NR = repos.length
  const D = rhythm.days
  const W = D * PITCH_X + LEFT * 2
  const H = TOP + 8 * PITCH_Y + 10
  const start = Date.UTC(+rhythm.start.slice(0, 4), +rhythm.start.slice(5, 7) - 1, +rhythm.start.slice(8, 10))

  const cells = new Map<string, Counts>() // `${d},${bin}` -> commits per repository
  const days = new Map<number, Counts>() // d -> commits per repository
  const zeros = (): Counts => Array(NR).fill(0)
  for (const [d, bin, repo, n] of rhythm.cells) {
    if (repo < 0 || repo >= NR) throw new Error(`rhythm.json: unknown repository index ${repo}`) // validate-data.mjs stops this earlier
    const k = `${d},${bin}`
    const c = cells.get(k) || zeros(); c[repo] += n; cells.set(k, c)
    const dd = days.get(d) || zeros(); dd[repo] += n; days.set(d, dd)
  }
  const active = [...days.keys()].sort((a, b) => a - b)
  const sum = (c: Counts) => c.reduce((a, b) => a + b, 0)
  const dateOf = (d: number) => new Date(start + d * 864e5)
  const fmt = (d: number) => dateOf(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  const short = (d: number) => dateOf(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const rowName = (b: number) => `${String(b * 3).padStart(2, '0')}–${String(b * 3 + 3).padStart(2, '0')}`
  const parts = (c: Counts) => c.map((n, i) => (n ? `${repos[i].name} ${n}` : '')).filter(Boolean).join(', ')
  const dots = (c: Counts) => c.map((n, i) => (n ? `<span class="rp"><i style="background:${repos[i].color}"></i>${repos[i].name} ${n}</span>` : '')).join('')

  // frame: row labels stay put while the tape scrolls
  const inner = cv.parentElement!
  const hl = document.createElement('i'); hl.className = 'col-hl'; hl.hidden = true
  const tag = document.createElement('b'); tag.className = 'col-tag'; hl.append(tag)
  const ring = document.createElement('i'); ring.className = 'cell-hl'; ring.hidden = true
  inner.append(hl, ring)
  const labels = fig.querySelector<HTMLElement>('.tape-rows')!
  labels.innerHTML = [...Array(8).keys()].map((b) => `<li style="top:${TOP + b * PITCH_Y + PITCH_Y / 2}px">${String(b * 3).padStart(2, '0')}</li>`).join('')

  let focus = -1 // repository picked in the legend, or -1
  function draw() {
    const d = dpr()
    cv.width = Math.round(W * d); cv.height = Math.round(H * d)
    cv.style.width = W + 'px'; cv.style.height = H + 'px'
    const g = cv.getContext('2d')!
    g.setTransform(d, 0, 0, d, 0, 0)
    g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, W, H)
    // guide dots, month names and a day number for each Monday
    g.fillStyle = 'rgba(20,21,26,.2)'
    for (let day = 0; day < D; day++) for (let b = 0; b < 8; b++) { g.beginPath(); g.arc(LEFT + day * PITCH_X + PITCH_X / 2, TOP + b * PITCH_Y + PITCH_Y / 2, 0.9, 0, 6.2832); g.fill() }
    g.textBaseline = 'alphabetic'
    for (let day = 0; day < D; day++) {
      const dt = dateOf(day)
      const x = LEFT + day * PITCH_X
      if (dt.getUTCDate() === 1 || day === 0) {
        g.fillStyle = '#3a3b42'; g.fillRect(x, 6, 1, TOP - 12)
        g.font = '600 10.5px "IBM Plex Mono", monospace'
        g.fillText(dt.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }).toUpperCase() + (dt.getUTCMonth() === 0 || day === 0 ? ' ' + dt.getUTCFullYear() : ''), x + 4, 16)
      }
      if (dt.getUTCDay() === 1) { g.fillStyle = '#6a6b72'; g.font = '500 9px "IBM Plex Mono", monospace'; g.fillText(String(dt.getUTCDate()), x + 2, 33) }
    }
    // holes: one hole per day and three-hour row, split into sectors when several repositories share it
    for (const [k, c] of cells) {
      const [day, b] = k.split(',').map(Number)
      const x = LEFT + day * PITCH_X + PITCH_X / 2, y = TOP + b * PITCH_Y + PITCH_Y / 2
      const total = sum(c)
      const r = R[Math.min(4, total - 1)]
      const dim = focus >= 0 && !c[focus]
      g.globalAlpha = dim ? 0.2 : 1
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x + 0.7, y + 0.9, r + 0.9, 0, 6.2832); g.fill()
      const used = c.map((n, i) => [n, i]).filter(([n]) => n)
      if (used.length === 1) {
        g.fillStyle = repos[used[0][1]].color; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill()
      } else {
        let a = -Math.PI / 2
        for (const [n, i] of used) {
          const e = a + (n / total) * 6.2832
          g.fillStyle = repos[i].color; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a, e); g.closePath(); g.fill()
          a = e
        }
        g.strokeStyle = '#f4f2ea'; g.lineWidth = 0.9; g.beginPath()
        a = -Math.PI / 2
        for (const [n] of used) { g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); a += (n / total) * 6.2832 }
        g.stroke()
      }
      g.drawImage(shade(r, d), x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2)
      g.strokeStyle = 'rgba(20,21,26,.55)'; g.lineWidth = 0.7; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.stroke()
      g.globalAlpha = 1
    }
  }

  // the whole range at a glance, and a handle on where the tape is looking
  const mapView = document.createElement('i'); mapView.className = 'map-view'
  map.after(mapView)
  function drawMap() {
    const w = map.clientWidth
    if (!w) return
    const d = dpr()
    map.width = Math.round(w * d); map.height = Math.round(MAP_H * d)
    const g = map.getContext('2d')!
    g.setTransform(d, 0, 0, d, 0, 0)
    g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, w, MAP_H)
    const cw = w / D, base = MAP_H - 11
    g.fillStyle = 'rgba(20,21,26,.35)'
    for (let day = 0; day < D; day++) {
      const dt = dateOf(day)
      if (dt.getUTCDate() === 1 || day === 0) {
        g.fillRect(Math.round(day * cw), base, 1, 4)
        if (dt.getUTCMonth() % 3 === 0 || day === 0) { g.fillStyle = '#5a5b62'; g.font = '500 9px "IBM Plex Mono", monospace'; g.fillText(dt.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }).toUpperCase() + (dt.getUTCMonth() === 0 || day === 0 ? ' ' + String(dt.getUTCFullYear()).slice(2) : ''), Math.round(day * cw) + 3, MAP_H - 2); g.fillStyle = 'rgba(20,21,26,.35)' }
      }
    }
    for (const [day, c] of days) {
      const total = sum(c), h = Math.min(base - 2, 4 + total * 1.6)
      let y = base
      const dim = focus >= 0 && !c[focus]
      g.globalAlpha = dim ? 0.2 : 1
      for (let i = 0; i < NR; i++) if (c[i]) { const hh = h * (c[i] / total); y -= hh; g.fillStyle = repos[i].color; g.fillRect(Math.round(day * cw), y, Math.max(1.5, cw - 0.4), hh) }
      g.globalAlpha = 1
    }
    placeView()
  }
  function placeView() {
    const w = map.clientWidth
    if (!w) return
    const k = w / W
    const vw = Math.min(w, Math.max(10, wrap.clientWidth * k))
    mapView.style.left = Math.max(0, Math.min(w - vw, wrap.scrollLeft * k)) + 'px' // the box never leaves the strip
    mapView.style.width = vw + 'px'
  }

  // ───── selection: hover previews, a click, tap or key pins, and the read-out always matches the highlighted column ─────
  let pinned = -1, hover = -1, hoverRow = -1
  const shown = () => (hover >= 0 ? hover : pinned)
  function paint() {
    const day = shown()
    if (day < 0 || day >= D) { hl.hidden = true; ring.hidden = true; return }
    hl.hidden = false; hl.style.left = LEFT + day * PITCH_X + 'px'
    tag.textContent = short(day)
    tag.style.transform = `translateX(${Math.max(-day * PITCH_X - LEFT + 2, Math.min(W - LEFT - day * PITCH_X - 36, -22))}px)`
    const c = days.get(day)
    if (hover >= 0 && hoverRow >= 0 && cells.has(`${day},${hoverRow}`)) { ring.hidden = false; ring.style.left = LEFT + day * PITCH_X + PITCH_X / 2 + 'px'; ring.style.top = TOP + hoverRow * PITCH_Y + PITCH_Y / 2 + 'px' } else ring.hidden = true
    if (!c) { read.innerHTML = `<p class="tr-head"><strong>${fmt(day)}</strong> · no commits. Blank paper.</p>`; return }
    const rows = [...Array(8).keys()].filter((b) => cells.has(`${day},${b}`))
    read.innerHTML = `<p class="tr-head"><strong>${fmt(day)}</strong> · ${sum(c)} commit${sum(c) > 1 ? 's' : ''}</p>` +
      `<ul class="tr-rows">${rows.map((b) => `<li${b === hoverRow && hover >= 0 ? ' class="on"' : ''}><span class="rt">${rowName(b)} IST</span>${dots(cells.get(`${day},${b}`)!)}</li>`).join('')}</ul>`
  }
  function say(day: number) {
    const c = days.get(day)
    status.textContent = c ? `${fmt(day)}: ${sum(c)} commit${sum(c) > 1 ? 's' : ''} (${parts(c)}) in ${[...Array(8).keys()].filter((b) => cells.has(`${day},${b}`)).map(rowName).join(', ')} IST.` : `${fmt(day)}: no commits. Blank paper.`
  }
  function pin(day: number, scroll = false) {
    if (day < 0 || day >= D) return
    pinned = day; hover = -1; paint(); say(day)
    const i = active.indexOf(day)
    prev.disabled = !(active.some((d) => d < day)); next.disabled = !(active.some((d) => d > day)); void i
    if (scroll) {
      const x = LEFT + day * PITCH_X
      if (x < wrap.scrollLeft + 40 || x > wrap.scrollLeft + wrap.clientWidth - 40) wrap.scrollTo({ left: x - wrap.clientWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
  }
  const step = (dir: 1 | -1) => {
    const from = pinned < 0 ? (dir > 0 ? -1 : D) : pinned
    const to = dir > 0 ? active.find((d) => d > from) : [...active].reverse().find((d) => d < from)
    if (to !== undefined) pin(to, true)
  }

  draw()
  drawMap()
  wrap.scrollLeft = wrap.scrollWidth // open on the latest days
  pin(active[active.length - 1])
  placeView()

  const at = (e: PointerEvent) => {
    const r = inner.getBoundingClientRect()
    return { day: Math.floor((e.clientX - r.left - LEFT) / PITCH_X), row: Math.floor((e.clientY - r.top - TOP) / PITCH_Y) }
  }

  // mouse: hover previews, a drag pulls the tape (and does not count as a click)
  let dragging = false, moved = false, sx = 0, sl = 0
  wrap.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    if (dragging) { if (Math.abs(e.clientX - sx) > 4) moved = true; wrap.scrollLeft = sl - (e.clientX - sx); return }
    const p = at(e)
    if (p.day < 0 || p.day >= D) { hover = -1; paint(); return }
    hover = p.day; hoverRow = p.row; paint()
  })
  wrap.addEventListener('pointerleave', () => { if (!dragging) { hover = -1; paint() } })
  wrap.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') { if (e.button !== 0) return; dragging = true; moved = false; sx = e.clientX; sl = wrap.scrollLeft; wrap.setPointerCapture(e.pointerId) }
    else { const p = at(e); if (p.day >= 0 && p.day < D) { hoverRow = p.row; pin(p.day) } }
  })
  const up = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && dragging) {
      dragging = false
      if (!moved) { const p = at(e); if (p.day >= 0 && p.day < D) { hoverRow = p.row; pin(p.day); hover = p.day; paint() } }
    }
  }
  wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', () => { dragging = false })
  wrap.addEventListener('scroll', placeView, { passive: true })

  // keyboard: arrows move between active days, Home and End jump to the first and last
  wrap.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) return
    e.preventDefault()
    if (e.key === 'Home') pin(active[0], true)
    else if (e.key === 'End') pin(active[active.length - 1], true)
    else if (e.key === 'ArrowRight') step(1)
    else if (e.key === 'ArrowLeft') step(-1)
    else { // a page is about a month of days
      const from = pinned < 0 ? D - 1 : pinned
      const to = e.key === 'PageDown' ? active.find((d) => d > from + 27) : [...active].reverse().find((d) => d < from - 27)
      if (to !== undefined) pin(to, true)
    }
  })
  prev.addEventListener('click', () => step(-1))
  next.addEventListener('click', () => step(1))

  // the overview: click or drag to move the tape
  const seek = (e: PointerEvent) => {
    const r = map.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W
    wrap.scrollLeft = x - wrap.clientWidth / 2
  }
  let seeking = false
  map.parentElement!.addEventListener('pointerdown', (e) => { seeking = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); seek(e as PointerEvent) })
  map.parentElement!.addEventListener('pointermove', (e) => { if (seeking) seek(e as PointerEvent) })
  map.parentElement!.addEventListener('pointerup', () => { seeking = false }); map.parentElement!.addEventListener('pointercancel', () => { seeking = false })

  // legend: pick a repository to see only its holes
  legend.forEach((b, i) => b.addEventListener('click', () => {
    focus = focus === i ? -1 : i
    legend.forEach((x, j) => x.setAttribute('aria-pressed', String(focus === j)))
    draw(); drawMap()
  }))

  tbody.innerHTML = active.map((d) => { const c = days.get(d)!; return `<tr><th scope="row">${fmt(d)}</th><td>${sum(c)} (${parts(c)})</td></tr>` }).join('')

  // the paper is drawn at the screen's pixel density: redraw when the browser zoom changes it, and re-fit the overview when the box changes
  const watchDpr = () => matchMedia(`(resolution: ${dpr()}dppx)`).addEventListener('change', () => { draw(); drawMap(); watchDpr() }, { once: true })
  watchDpr()
  let rto = 0
  new ResizeObserver(() => { clearTimeout(rto); rto = window.setTimeout(drawMap, 60) }).observe(map)
}
