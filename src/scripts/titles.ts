// Chapter title cards: the project's name punched into the sheet at monumental size. Every dot is
// present from the start (at FLOOR of its size) and grows to full as the card travels up the screen;
// each project's punch head grows them in a different order. The card carries its own background in
// the project colour, so the holes always show that colour and never the previous chapter's.
//
// A title answers a pointer or a tap with a behaviour taken from its project (see titlefx.ts) wherever it is
// on screen: how far it has grown with the scroll has nothing to do with whether it can be played with. Once
// in a while, if it is on screen and left alone, it performs that behaviour by itself for under two seconds
// and goes still again. Nothing here runs for a card that is off screen, and a card whose picture has not
// changed is not redrawn.
import { fit, hexGrid, punch, type Hole } from './holes'
import { emitChad, reduced } from './chads'
import { S } from './trail'
import { mul, ring, type Cell, type Id } from './titlefx'

type Mode = 'sweep' | 'scatter' | 'rows' | 'radial' | 'rise' | 'unfold'

interface Card {
  el: HTMLElement
  canvas: HTMLCanvasElement
  section: HTMLElement
  id: Id
  ctx: CanvasRenderingContext2D
  title: string
  mode: Mode
  cells: Cell[]
  W: number
  H: number
  pitch: number
  visible: boolean
  k: number
  multipliers: Float32Array
  // interaction
  client: { x: number; y: number } | null // where the pointer is in the viewport (the card moves under it as the page scrolls)
  mouse: boolean
  ptr: { x: number; y: number } | null   // the same point in card pixels
  holes: Hole[] // reused every frame
  live: boolean // drawn with an effect on the last frame, so one more plain frame is owed when it ends
  last: number[] // pointer presence, position and light of the last drawn frame
  pk: number
  light: [number, number]
  moment: number // start time of the idle moment, 0 when none
  nextMoment: number
  pulses: { x: number; y: number; t0: number }[]
  pops: Map<number, number>
}

const ease = (x: number) => x * x * (3 - 2 * x)
const FLOOR = 0.58
const MOMENT_MS = 1700
const DEFAULT_LIGHT: [number, number] = [0.61, 0.79]
const cards: Card[] = []

export function initTitles() {
  cards.push(...[...document.querySelectorAll<HTMLElement>('.tcard')].flatMap((el) => {
    const canvas = el.querySelector('canvas')
    const section = el.closest<HTMLElement>('.chapter')
    if (!canvas || !section) return []
    return [{
      el, canvas, section, id: section.id as Id, ctx: canvas.getContext('2d')!, title: el.dataset.title || '', mode: (el.dataset.mode as Mode) || 'sweep',
      cells: [], W: 0, H: 0, pitch: 8, visible: false, k: -1, multipliers: new Float32Array(0),
      client: null, mouse: true, ptr: null, holes: [], live: false, last: [], pk: 0, light: [...DEFAULT_LIGHT] as [number, number], moment: 0, nextMoment: 0, pulses: [], pops: new Map(),
    } satisfies Card]
  }))
  if (!cards.length) return
  const still = () => reduced()

  // Reserve all seven ink-fitted boxes together. Rasterisation is independent of
  // layout and can yield between cards, with visible titles always first.
  const unpainted = new Map<Card, () => void>()
  function prepare(c: Card) {
    const paint = unpainted.get(c)
    if (!paint) return
    unpainted.delete(c)
    paint()
  }

  function layout(c: Card) {
    const section = c.section
    const width = section.getBoundingClientRect().width
    if (width < 40) return
    const narrow = width < 700
    const k = narrow ? 1 : S()
    const lines = narrow ? c.title.split(/(?<=-)|\s+/) : [c.title]
    const pitch = narrow ? Math.max(3.6, Math.min(5.2, width / 72)) : Math.max(6.4, Math.min(9 * k, width / 138))
    c.pitch = pitch
    const padV = pitch * 3.2
    // the name is set on the same two edges as the text and the perforation under it (a phone keeps 14px on the right)
    const cs = getComputedStyle(section)
    const left = parseFloat(cs.paddingLeft) || 0
    const right = narrow ? Math.min(14, parseFloat(cs.paddingRight) || 14) : parseFloat(cs.paddingRight) || 0
    const m = document.createElement('canvas')
    const g = m.getContext('2d')!
    const family = '"Newsreader Variable", Georgia, serif'
    g.font = `800 100px ${family}`
    const asc = g.measureText('H').actualBoundingBoxAscent / 100
    // fitted by the ink, not the advance width: an A or a P reaches past (or stops short of) its advance
    const ink = lines.map((s) => g.measureText(s))
    const hang = Math.max(...ink.map((t) => t.actualBoundingBoxLeft)) / 100
    const widest = Math.max(...ink.map((t) => hang * 100 + t.actualBoundingBoxRight)) / 100
    const bleed = pitch * 0.55 // how far the outermost dots reach past the letter's own edge
    const capMax = narrow ? 170 : Math.min(250 * k, width * 0.2)
    const fs = Math.min((width - left - right - bleed * 2) / widest, capMax / asc)
    const gap = 0.2 * asc * fs
    const capH = asc * fs
    const H = Math.ceil(lines.length * capH + (lines.length - 1) * gap + padV * 2)
    return () => {
      c.el.style.setProperty('--tch', H + 'px')
      section.style.setProperty('--tch', H + 'px')
      c.canvas.style.height = H + 'px'
      unpainted.set(c, rasterize)
    }

    function rasterize() {
      const f = fit(c.canvas)
      c.W = f.w; c.H = f.h
      m.width = Math.ceil(c.W); m.height = Math.ceil(c.H)
      const mg = m.getContext('2d')!
      mg.fillStyle = '#000'; mg.textBaseline = 'alphabetic'; mg.font = `800 ${fs}px ${family}`
      let y = padV + capH
      for (const s of lines) { mg.fillText(s, left + bleed + hang * fs, y); y += capH + gap }
      const grid = hexGrid(c.W, c.H, pitch)
      const sm = document.createElement('canvas'); sm.width = grid.cols; sm.height = grid.rows
      const sg = sm.getContext('2d')!
      sg.imageSmoothingQuality = 'high'; sg.drawImage(m, 0, 0, grid.cols, grid.rows)
      const data = sg.getImageData(0, 0, grid.cols, grid.rows).data
      const rmax = pitch * (narrow ? 0.56 : 0.5)
      c.cells = []
      for (const p of grid.pts) {
        const cov = data[(p.j * grid.cols + p.i) * 4 + 3] / 255
        if (cov < 0.07) continue
        const nx = p.x / c.W, ny = p.y / c.H
        let u = nx
        if (c.mode === 'scatter') u = hash(p.i, p.j)
        else if (c.mode === 'rows') u = ny * 0.85 + hash(p.i, p.j) * 0.15
        else if (c.mode === 'radial') u = Math.min(1, Math.hypot((nx - 0.3) * 1.3, (ny - 0.5) * 0.9) * 1.25)
        else if (c.mode === 'rise') u = 1 - ny
        else if (c.mode === 'unfold') u = Math.min(1, Math.abs(nx - 0.5) * 2 * 0.92 + (1 - ny) * 0.08) // a letter opening from its centre crease
        c.cells.push({ x: p.x, y: p.y, r0: Math.min(rmax, rmax * Math.pow(cov, 0.6)), u, nx, ny, j: p.j, h: hash(p.j + 7, p.i + 3) })
      }
      c.holes = c.cells.map((q) => ({ x: q.x, y: q.y, r: q.r0 }))
      c.multipliers = new Float32Array(c.cells.length)
      c.k = -1
      c.pops.clear(); c.pulses.length = 0
      c.el.classList.add('ready')
      draw(c, true)
    }
  }

  function progress(c: Card) {
    const r = c.el.getBoundingClientRect()
    // 0 when the card's top meets the bottom of the screen, 1 when its middle reaches 38% of the screen
    const mid = r.top + r.height / 2
    const p = (innerHeight - mid) / (innerHeight * 0.62)
    return Math.max(0, Math.min(1, p))
  }

  const busy = (c: Card) => c.pk > 0.003 || c.moment > 0 || c.pulses.length > 0 || c.pops.size > 0

  function draw(c: Card, force = false) {
    const p = still() ? 1 : progress(c)
    if (!force && !busy(c) && Math.abs(p - c.k) < 0.003) return
    c.k = p
    const now = performance.now()
    // the effect rides on top of however far the scroll has grown the title
    const fxOn = busy(c)
    const m = c.moment ? Math.min(1, (now - c.moment) / MOMENT_MS) : -1
    const cx = { t: now / 1000, px: c.ptr?.x ?? -999, py: c.ptr?.y ?? -999, pk: c.pk, W: c.W, H: c.H, pitch: c.pitch, S: S(), m }
    const holes = c.holes
    holes.length = c.cells.length
    const mults = fxOn ? c.multipliers : null
    if (mults) {
      let sum2 = 0
      for (let i = 0; i < c.cells.length; i++) {
        const q = c.cells[i]
        let v = mul(c.id, q, cx)
        for (const pu of c.pulses) v += ring(q, pu.x, pu.y, (now - pu.t0) / 1000, cx.S)
        const pop = c.pops.get(i)
        if (pop !== undefined) v += 0.55 * Math.exp(-(now - pop) / 260)
        mults[i] = v; sum2 += v * v
      }
      // CORTEX: a budget is a maximum. Whatever one part gains, the rest gives up.
      if (c.id === 'cortex') { const n = Math.sqrt(c.cells.length / sum2); for (let i = 0; i < mults.length; i++) mults[i] *= n }
    }
    // Every cell is always a legible dot (FLOOR of its full size); scrolling grows each one to full,
    // in the order its mode sets. No state is blank, so an interrupted scroll never hides the name.
    for (let i = 0; i < c.cells.length; i++) {
      const q = c.cells[i]
      const k = FLOOR + (1 - FLOOR) * ease(Math.max(0, Math.min(1, (p * 1.5 - q.u * 0.5) / 0.5)))
      const r = q.r0 * k * (mults ? mults[i] : 1)
      const h = holes[i]
      h.x = q.x; h.y = q.y; h.r = Math.min(r, c.pitch * 0.64)
    }
    punch(c.ctx, c.W, c.H, holes, { grainOffset: [0, 0], light: fxOn ? c.light : undefined })
    c.last = [c.pk, c.ptr?.x ?? -999, c.ptr?.y ?? -999, c.light[0], c.light[1]]
    c.live = fxOn
    // age out what has finished
    if (c.moment && now - c.moment > MOMENT_MS) c.moment = 0
    c.pulses = c.pulses.filter((u) => now - u.t0 < 1500)
    for (const [i, t] of c.pops) if (now - t > 900) c.pops.delete(i)
  }

  // ───── the loop: runs only while some visible card is being played with ─────
  let raf = 0, lastFrame = 0
  function loop(now: number) {
    raf = 0
    if (now - lastFrame < 30) { raf = requestAnimationFrame(loop); return }
    lastFrame = now
    let any = false
    for (const c of cards) {
      if (!c.visible || !c.cells.length) continue
      sync(c)
      const target = c.ptr ? 1 : 0
      c.pk = still() ? target : c.pk + (target - c.pk) * 0.16
      if (Math.abs(c.pk - target) < 0.004) c.pk = target
      // the light follows the pointer, and returns to the upper left when it leaves
      const want: [number, number] = c.ptr && c.pk > 0.05 ? norm(c.W / 2 - c.ptr.x, c.H / 2 - c.ptr.y, DEFAULT_LIGHT) : DEFAULT_LIGHT
      for (let k = 0; k < 2; k++) { const d = want[k] - c.light[k]; c.light[k] = Math.abs(d) < 0.003 ? want[k] : c.light[k] + d * 0.2 } // eases, then lands exactly so a still pointer settles
      if (busy(c)) {
        // A resting pointer on a quiet title changes nothing, so it costs nothing: no drawing, and the loop below
        // stops altogether until the next input (pointer, scroll) or a time-driven effect starts it again.
        const changed = timeDriven(c) || moved(c)
        if (changed) { draw(c, true); any = true }
      } else if (c.live) { draw(c, true); any = true } // the effect has just ended: one plain frame to settle on
    }
    if (any && !document.hidden) raf = requestAnimationFrame(loop)
  }
  const kick = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(loop) }
  // Effects that change with time alone (a moment, a ring, a pop, the Punctum pulse) need every frame; the others only when the input moved.
  const timeDriven = (c: Card) => c.moment > 0 || c.pulses.length > 0 || c.pops.size > 0 || (c.id === 'punctum' && c.pk > 0.003)
  const moved = (c: Card) => c.last[0] !== c.pk || c.last[1] !== (c.ptr?.x ?? -999) || c.last[2] !== (c.ptr?.y ?? -999) || c.last[3] !== c.light[0] || c.last[4] !== c.light[1]
  /** The pointer in card pixels, from where it is now: a card that scrolls under a still mouse must follow it, and let go of it when it has gone. */
  function sync(c: Card) {
    if (!c.client) { c.ptr = null; return }
    const r = c.canvas.getBoundingClientRect()
    const x = c.client.x - r.left, y = c.client.y - r.top
    if (c.mouse && (x < 0 || y < 0 || x > r.width || y > r.height)) { c.client = null; c.ptr = null; return }
    c.ptr = { x, y }
  }

  // ───── pointer, touch, keyboard-free by design: the name is also real text for everyone else ─────
  let lastInput = performance.now()
  for (const c of cards) {
    let leave = 0
    const hold = (e: PointerEvent) => {
      c.client = { x: e.clientX, y: e.clientY }; c.mouse = e.pointerType === 'mouse'
      if (!c.mouse) { clearTimeout(leave); leave = window.setTimeout(() => { c.client = null; c.ptr = null; kick() }, 900) }
    }
    c.canvas.addEventListener('pointermove', (e) => {
      lastInput = performance.now()
      if (still() && e.pointerType !== 'mouse') return
      hold(e); kick()
    })
    const gone = () => { clearTimeout(leave); c.client = null; c.ptr = null; kick() }
    c.canvas.addEventListener('pointerleave', gone)
    c.canvas.addEventListener('pointercancel', gone)
    // a tap or click punches the nearest hole out: a disc falls, and a ring of larger holes spreads from it
    c.canvas.addEventListener('pointerdown', (e) => {
      lastInput = performance.now()
      prepare(c)
      const r = c.canvas.getBoundingClientRect()
      punchAt(c, e.clientX - r.left, e.clientY - r.top, r.left, r.top)
      if (e.pointerType !== 'mouse') hold(e)
      kick()
    })
  }

  function punchAt(c: Card, x: number, y: number, ox: number, oy: number) {
    let best = -1, bd = 1e9
    c.cells.forEach((q, i) => { const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < bd) { bd = d; best = i } })
    if (best < 0 || bd > (c.pitch * 3) ** 2) return false
    const q = c.cells[best]
    const now = performance.now()
    if (!still()) {
      c.pops.set(best, now); c.pulses.push({ x: q.x, y: q.y, t0: now })
      emitChad(ox + q.x, oy + q.y, q.r0 * 0.85, (Math.random() - 0.5) * 50)
      if ('vibrate' in navigator) navigator.vibrate?.(6)
    }
    return true
  }

  // ───── idle moments: only for an open title that has been left alone ─────
  setInterval(() => {
    if (document.hidden || still()) return
    const now = performance.now()
    if (now - lastInput < 2200) return
    for (const c of cards) {
      if (!c.visible || c.moment || c.pk > 0 || now < c.nextMoment || shown(c) < 0.85) continue // on screen, clear of the bars, and left alone
      c.moment = now; c.nextMoment = now + 11000 + Math.random() * 6000
      kick(); break
    }
  }, 500)
  for (const c of cards) c.nextMoment = performance.now() + 3200

  const io = new IntersectionObserver((es) => {
    for (const e of es) {
      const c = cards.find((q) => q.el === e.target)
      if (c) { c.visible = e.isIntersecting; if (c.visible) prepare(c); else { c.ptr = null; c.moment = 0; c.pk = 0 } }
    }
    request()
  }, { rootMargin: '10% 0px' })
  cards.forEach((c) => io.observe(c.el))

  let queued = false
  function request() {
    if (queued) return
    queued = true
    requestAnimationFrame(() => { queued = false; for (const c of cards) if (c.visible && c.cells.length) { if (c.client) sync(c); draw(c) } })
  }
  addEventListener('scroll', () => { lastInput = performance.now(); request(); if (cards.some((c) => c.client)) kick() }, { passive: true })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick() })

  // Prepare the next sheet before its text-to-canvas transition would be
  // visible. An instant jump can bypass the lead, so the visibility observer
  // and pointerdown above also call prepare(). No timer sweeps distant cards.
  const ahead = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const card = cards.find((c) => c.el === entry.target)
      if (card) prepare(card)
    }
  }, { rootMargin: '120% 0px' })
  const relayout = () => {
    ahead.disconnect()
    unpainted.clear()
    const sizes = cards.map(layout)
    sizes.forEach((apply) => apply?.())
    for (const c of cards) {
      if (c.visible) prepare(c)
      ahead.observe(c.el)
    }
  }
  let rto = 0
  addEventListener('resize', () => { clearTimeout(rto); rto = window.setTimeout(relayout, 120) })
  document.fonts.load('800 100px "Newsreader Variable"').then(() => document.fonts.ready).then(relayout, relayout)
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => cards.forEach((c) => { c.moment = 0; c.pulses.length = 0; c.pops.clear(); draw(c, true) }))
}

// ───── what Chad needs from the titles ─────
/** The part of the viewport a reader can actually see: below the top bar, above the phone's bottom bar. */
function clear() {
  const top = document.querySelector<HTMLElement>('.topbar-in')?.getBoundingClientRect().bottom ?? 0
  const bar = matchMedia('(max-width: 820px)').matches ? document.querySelector<HTMLElement>('.bottombar')?.offsetHeight ?? 0 : 0
  return { top: Math.max(0, top), bottom: innerHeight - bar }
}
/** How much of a card (0..1) is inside the part of the viewport a reader can see. */
function shown(c: Card) {
  const r = c.el.getBoundingClientRect(), v = clear()
  return Math.max(0, Math.min(r.bottom, v.bottom) - Math.max(r.top, v.top)) / Math.max(1, r.height)
}
/** A spot on a letter of a title that is plainly on screen, in viewport pixels. Whichever title is on screen will do; the active chapter's is preferred. */
export function pokeTarget(prefer?: string): { id: string; x: number; y: number } | null {
  const v = clear()
  const ok = cards.filter((c) => c.cells.length && c.visible && shown(c) >= 0.9)
  const c = ok.find((q) => q.id === prefer) || ok[0]
  if (!c) return null
  const r = c.el.getBoundingClientRect()
  const pool = c.cells.filter((q) => q.nx > 0.25 && q.nx < 0.8 && q.ny > 0.32 && q.ny < 0.68 && r.top + q.y > v.top + 16 && r.top + q.y < v.bottom - 16)
  if (!pool.length) return null
  const q = pool[Math.floor(Math.random() * pool.length)]
  return { id: c.id, x: r.left + q.x, y: r.top + q.y }
}
/** Punch the hole at a viewport point (a visitor tap and Chad's own poke do the same thing). */
export function poke(id: string, sx: number, sy: number) {
  const c = cards.find((q) => q.id === id)
  if (!c) return false
  const r = c.canvas.getBoundingClientRect()
  const x = sx - r.left, y = sy - r.top
  let best = -1, bd = 1e9
  c.cells.forEach((q, i) => { const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < bd) { bd = d; best = i } })
  if (best < 0 || bd > (c.pitch * 4) ** 2) return false
  const q = c.cells[best], now = performance.now()
  c.pops.set(best, now); c.pulses.push({ x: q.x, y: q.y, t0: now })
  for (let i = 0; i < 3; i++) setTimeout(() => emitChad(r.left + q.x + (i - 1) * c.pitch * 1.5, r.top + q.y, q.r0 * 0.85, (i - 1) * 40), i * 70)
  window.dispatchEvent(new Event('title:poked'))
  return true
}
const norm = (x: number, y: number, fallback: [number, number]): [number, number] => { const m = Math.hypot(x, y); return m < 1 ? fallback : [(x / m) * 1.15, (y / m) * 1.15] }
function hash(i: number, j: number) {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return s - Math.floor(s)
}
