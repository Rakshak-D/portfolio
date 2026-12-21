// The name, punched. The canvas is the hero's whole sheet of paper: holes are really cut through
// it, so the colour fixed behind the page shows through. The h1 keeps the real text.
import { dpr, fit, hexGrid, punch, type Hole } from './holes'
import { emitChad, reduced } from './chads'
import { S } from './trail'

interface Cell { x: number; y: number; r0: number; r: number; delay: number; punched: boolean }

export function initHero() {
  const hero = document.getElementById('top')
  const canvas = hero?.querySelector<HTMLCanvasElement>('.hero-canvas')
  const h1 = hero?.querySelector<HTMLElement>('.hero-name')
  if (!hero || !canvas || !h1) return
  const ctx = canvas.getContext('2d')!
  const bands = document.querySelector<HTMLElement>('.sub-bands')

  let cells: Cell[] = []
  let guides: { x: number; y: number }[] = []
  let W = 0, H = 0, pitch = 10, rmax = 5
  let t0 = 0
  let animating = false
  let visible = true
  let px = -999, py = -999, pActive = 0, lastMove = 0
  let intro = reduced() ? 0 : 1100
  // idle: a reader lamp passes along the name now and then, swelling each dot as it goes
  let nameX0 = 0, nameW = 1, sweepT0 = 0, lastTouch = performance.now()
  for (const t of ['pointermove', 'pointerdown', 'keydown', 'scroll'] as const) addEventListener(t, () => { lastTouch = performance.now() }, { passive: true })

  let lastScale = 0
  function layout() {
    const f = fit(canvas!)
    W = f.w; H = f.h; lastScale = f.d
    if (W < 10) return
    const nw0 = h1!.getBoundingClientRect().width
    const narrow = nw0 < 640
    // On a phone the name stays on one line, filling the width, and the box is cut to the height
    // the letters really need.
    h1!.style.height = ''
    if (narrow) {
      const pm = Math.max(4.2, Math.min(11.4, nw0 / 80))
      const m0 = document.createElement('canvas').getContext('2d')!
      m0.font = '800 100px "Newsreader Variable", Georgia, serif'
      const asc0 = m0.measureText('Rakshak').actualBoundingBoxAscent / 100
      const fs0 = (100 * (nw0 - pm * 1.2)) / m0.measureText('Rakshak D').width
      h1!.style.height = Math.ceil(asc0 * fs0 + pm * 3.4) + 'px'
    }
    const cr = canvas!.getBoundingClientRect()
    const nr = h1!.getBoundingClientRect()
    const ox = nr.left - cr.left, oy = nr.top - cr.top, nw = nr.width, nh = nr.height
    nameX0 = ox; nameW = nw
    pitch = Math.max(narrow ? 4.8 : 6.2, Math.min(11.4 * (narrow ? 1 : S()), nw / (narrow ? 64 : 112)))
    rmax = pitch * 0.47
    const lines = ['Rakshak D']
    // rasterise the name into the name box
    const m = document.createElement('canvas'); m.width = Math.ceil(W); m.height = Math.ceil(H)
    const g = m.getContext('2d')!
    g.fillStyle = '#000'; g.textBaseline = 'alphabetic'
    const family = '"Newsreader Variable", Georgia, serif'
    g.font = `800 100px ${family}`
    let fs = (100 * (nw - pitch * 1.2)) / Math.max(...lines.map((s) => g.measureText(s).width))
    const asc = g.measureText('Rakshak').actualBoundingBoxAscent / 100
    const gap = 0.16
    fs = Math.min(fs, (nh - pitch) / (lines.length * asc + (lines.length - 1) * gap))
    g.font = `800 ${fs}px ${family}`
    const capH = asc * fs, lineGap = gap * fs
    let y = oy + (nh - (lines.length * capH + (lines.length - 1) * lineGap)) / 2 + capH
    lines.forEach((s) => { g.fillText(s, ox + pitch * 0.55, y); y += capH + lineGap })

    const grid = hexGrid(W, H, pitch)
    const sm = document.createElement('canvas'); sm.width = grid.cols; sm.height = grid.rows
    const sg = sm.getContext('2d')!
    sg.imageSmoothingQuality = 'high'; sg.drawImage(m, 0, 0, grid.cols, grid.rows)
    const data = sg.getImageData(0, 0, grid.cols, grid.rows).data
    const keep = cells.filter((c) => c.punched)
    const prev = new Map(cells.map((c) => [`${Math.round(c.x)},${Math.round(c.y)}`, c]))
    cells = keep; guides = []
    const zone = { x0: ox - pitch * 2, x1: ox + nw + pitch * 2, y0: oy - pitch * 2, y1: oy + nh + pitch * 2 }
    for (const p of grid.pts) {
      const cov = data[(p.j * grid.cols + p.i) * 4 + 3] / 255
      if (cov < 0.07) {
        if (p.x > zone.x0 && p.x < zone.x1 && p.y > zone.y0 && p.y < zone.y1 && !keep.some((c) => Math.abs(c.x - p.x) < 1 && Math.abs(c.y - p.y) < 1)) guides.push({ x: p.x, y: p.y })
        continue
      }
      const r0 = Math.min(rmax, rmax * Math.pow(cov, 0.6))
      const old = prev.get(`${Math.round(p.x)},${Math.round(p.y)}`)
      cells.push({ x: p.x, y: p.y, r0, r: old ? old.r : intro ? 0 : r0, delay: ((p.x - ox) / nw) * 650 + Math.random() * 280, punched: false })
    }
    const rl = document.querySelector('.roll')!.getBoundingClientRect().left
    bands?.style.setProperty('--bx0', cr.left - rl + ox + 'px'); bands?.style.setProperty('--bx1', cr.left - rl + ox + nw + 'px')
    draw()
  }

  const ease = (x: number) => 1 - Math.pow(1 - x, 3)
  const draw = () => punch(ctx, W, H, cells as Hole[], { guides })

  function frame(now: number) {
    const el = Math.max(0, now - t0)
    let busy = false
    const sig2 = 2 * (pitch * 5) ** 2
    // a pointer that has stopped lets the ripple settle, so a resting mouse costs nothing
    if (pActive > 0 && now - lastMove > 450) { pActive *= 0.88; if (pActive < 0.01) pActive = 0 }
    // the lamp's position, -0.2 (before the name) to 1.2 (after it), or null when it is parked
    const sweep = sweepT0 ? (now - sweepT0) / 1800 * 1.4 - 0.2 : null
    if (sweep !== null && sweep > 1.2) sweepT0 = 0
    if (sweepT0) busy = true
    for (const c of cells) {
      let r = c.r0
      if (!c.punched && intro && el < intro + 1000) {
        const k = Math.max(0, Math.min(1, (el - c.delay) / 420))
        r = c.r0 * ease(k)
        if (k < 1) busy = true
      }
      if (pActive > 0.01 && !c.punched) {
        const d2 = (c.x - px) ** 2 + (c.y - py) ** 2
        r = Math.min(rmax * 1.02, r * (1 + 0.26 * pActive * Math.exp(-d2 / sig2)))
      }
      if (sweep !== null && !c.punched) {
        const dx = ((c.x - nameX0) / nameW - sweep) / 0.09
        r = Math.min(rmax * 1.04, r * (1 + 0.2 * Math.exp(-dx * dx)))
      }
      if (c.punched) r = c.r + (c.r0 - c.r) * 0.3 + 0.1 > c.r0 ? c.r0 : c.r + (c.r0 - c.r) * 0.3 + 0.1
      if (Math.abs(r - c.r) > 0.002) busy = true
      c.r = r
    }
    // start a sweep when the visitor has been still for a while and the intro is over
    draw()
    if (pActive > 0.01) busy = true
    animating = busy && visible
    if (animating) requestAnimationFrame(frame)
  }
  const kick = () => { if (!animating && visible) { animating = true; requestAnimationFrame(frame) } }
  // every so often, if the visitor has been still for a while, send the lamp along the name
  const lamp = () => {
    const now = performance.now()
    if (!reduced() && visible && !sweepT0 && now - lastTouch > 4500 && now - t0 > intro + 1500) { sweepT0 = now; kick() }
    setTimeout(lamp, 9000 + Math.random() * 5000)
  }
  setTimeout(lamp, 8000)

  const local = (e: PointerEvent) => { const r = canvas!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, r } }
  canvas.addEventListener('pointermove', (e) => {
    if (reduced() || e.pointerType === 'touch') return
    const p = local(e); px = p.x; py = p.y; pActive = 1; lastMove = performance.now(); kick()
  })
  canvas.addEventListener('pointerleave', () => {
    const fade = () => { pActive *= 0.86; if (pActive > 0.01) requestAnimationFrame(fade); else pActive = 0; kick() }
    fade()
  })
  // click or tap: punch the nearest empty spot and drop its chad
  canvas.addEventListener('pointerdown', (e) => {
    const p = local(e)
    const snap = (v: number, o: number, s: number) => o + Math.round((v - o) / s) * s
    let x = p.x, y = p.y
    let bd = 1e9
    for (const q of guides) { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < bd) { bd = d; x = q.x; y = q.y } }
    if (bd > (pitch * 1.4) ** 2) { const dy = pitch * 0.866; y = snap(p.y, dy / 2, dy); const row = Math.round((y - dy / 2) / dy); x = snap(p.x, pitch / 2 + (row % 2 ? pitch / 2 : 0), pitch) }
    if (cells.some((c) => Math.hypot(c.x - x, c.y - y) < pitch * 0.5)) return
    const c: Cell = { x, y, r0: pitch * 0.36, r: reduced() ? pitch * 0.36 : 0.5, delay: 0, punched: true }
    cells.push(c)
    guides = guides.filter((q) => Math.hypot(q.x - x, q.y - y) > 1)
    emitChad(p.r.left + x, p.r.top + y, pitch * 0.36)
    if ('vibrate' in navigator && !reduced()) navigator.vibrate?.(8)
    kick()
  })

  const start = () => { t0 = performance.now(); hero.classList.add('punched'); h1.classList.add('holed'); layout(); kick() }
  document.fonts.load('800 100px "Newsreader Variable"').then(() => document.fonts.ready).then(start, start)

  let rto = 0
  new ResizeObserver(() => {
    clearTimeout(rto)
    rto = window.setTimeout(() => {
      if (!hero.classList.contains('punched')) return
      const box = canvas.getBoundingClientRect()
      if (box.width === W && box.height === H && h1.getBoundingClientRect().width === nameW && lastScale === dpr()) return
      layout(); kick()
    }, 80)
  }).observe(hero)
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick() }).observe(hero)
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { intro = 0; cells.forEach((c) => (c.r = c.r0)); draw() })
}
