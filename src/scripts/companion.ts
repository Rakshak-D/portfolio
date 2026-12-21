// Chad: the disc a punch removes. It rides the roll as the reading position (the lime notch's
// replacement), its eyes are two punched holes that show the current chapter's colour, and each
// chapter gives it a small paper prop built from that project's engineering idea.
// It is decoration with a few honest jobs: show where you are, remember what you opened, nudge you
// toward a demonstration you have not touched, and be draggable to scrub the roll.
import { dpr } from './holes'
import { emitChad, reduced } from './chads'
import { S, explored, mark, scrollOf, visited, yOf } from './trail'
import { pokeTarget, poke } from './titles'

const PAPER = '#f4f2ea', PAPER2 = '#cfccbf', INK = '#14151a', LIME = '#d4f03a'
const TAU = Math.PI * 2
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const easeOutBack = (x: number) => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2) }

// What Chad says. Each line is something the page itself already says; none is a new claim.
const SAY: Record<string, { try?: string; notes: string[] }> = {
  top: { try: 'Click the name: every hole you punch drops a chad.', notes: ['I am a chad, the disc a punch removes. I ride the roll.', 'Press / to ask this page a question.', 'Drag me, or the track, to scrub the roll.'] },
  rag: { try: 'This page is the document. Ask it something.', notes: ['BM25 for exact words, trigrams for spelling, merged by reciprocal rank.', 'The hosted reader needs a local engine. This lab is a TypeScript copy of the ranking.'] },
  north: { try: 'Back one of the three gifts, then break the seal.', notes: ['Each elf has to cite a numbered line of the letter.', 'This debate is a recording from 13 December 2026. The page calls no model.', 'Santa decides without seeing your pick.'] },
  cortex: { try: 'Tighten the limit and watch which options get held out.', notes: ['24.6 of 30 is an output score, not accuracy.', 'CORTEX recommends. It never executes a transaction.'] },
  seo: { try: 'Every square is a page. Hover one, or switch to By cause.', notes: ['The crawl is recorded. The fix-and-recheck is a simulation.'] },
  punctum: { try: 'Drag the edge of what GitHub confirmed.', notes: ['The disc starts at midnight and runs clockwise.', 'A partial sync can look like a quiet week.'] },
  aura: { try: 'Drag a slip into the hopper, or press Enter on one.', notes: ['AURA is archived. These examples perform no actions.'] },
  slate: { try: 'Switch the view: contractor, engineer, owner.', notes: ['Only "the engineer never sees wage amounts" comes from the handbook.'] },
  about: { notes: ['That is the whole roll. The résumé is in the bar above.', 'Each numbered chip opens the source of its sentence.'] },
}

const hex = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }

export function initCompanion() {
  const track = document.getElementById("track") as HTMLElement
  if (!track) return
  const root = document.documentElement
  const body = document.body
  const chapters = [...document.querySelectorAll<HTMLElement>('[data-chapter]')]
  const colors = new Map(chapters.map((c) => [c.id, c.dataset.color || '#0e1116']))
  const names = new Map(chapters.map((c) => [c.id, c.dataset.name || '']))

  // ───── DOM ─────
  const wrap = document.createElement('div')
  wrap.className = 'chad'
  wrap.dataset.mood = 'idle'
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'chad-hit'
  btn.setAttribute('aria-label', 'Chad, the paper disc that marks your place. Press for a note about this chapter. Drag to scrub the page.')
  const say = document.createElement('div')
  say.className = 'chad-say'
  say.setAttribute('aria-hidden', 'true')
  const live = document.createElement('p')
  live.className = 'sr'
  live.setAttribute('role', 'status')
  wrap.append(canvas, btn)
  body.append(wrap, say, live)
  root.classList.add('has-chad')
  document.dispatchEvent(new CustomEvent('trail:change'))
  const ctx = canvas.getContext('2d')!

  // ───── geometry ─────
  let wideTrack = true
  let r = 17, W = 0, H = 0, ax = 0, ay = 0, d = 1, hit = 44
  let vw = innerWidth, vh = innerHeight, docH = root.scrollHeight
  const layout = () => {
    const wide = track.clientWidth >= 40
    wideTrack = wide
    r = wide ? Math.round((innerHeight < 520 / S() ? 12 : 17) * S()) : 10
    ax = r * 2.3; ay = r * 3.1
    W = Math.ceil(r * 7.4); H = Math.ceil(r * (wide ? 5.7 : 6.8))
    d = dpr()
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d)
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px'
    hit = Math.max(44, r * 2 + 8)
    btn.style.width = btn.style.height = hit + 'px'
    btn.style.left = ax - hit / 2 + 'px'; btn.style.top = ay - hit / 2 + 'px'
    vw = innerWidth; vh = innerHeight
    docH = root.scrollHeight
  }
  layout()

  // ───── state ─────
  let x = 0, y = 0
  let ang = 0
  let vel = 0
  let lastY = scrollY
  let last = performance.now()
  let lastAct = last
  let lastFast = 0
  let started = false
  let drop = { on: false, y: 0, v: 0, bounces: 0, landed: 0 }
  let hop = { t: -1, h: 0 }
  let squash = 0
  let blinkAt = last + 2500, blinkT = -1, dbl = false
  let gaze = { x: 0.6, y: 0.1, tx: 0.6, ty: 0.1 }
  let wanderAt = last + 5000, wanderUntil = 0
  let rollT = -1, rollFrom = 0, rollBy = 0
  let startle = 0, happy = 0, yawnAt = 0
  let pointer = { x: -999, y: -999, at: -1e9, kind: 'mouse' }
  let chapter = body.dataset.active || 'top'
  let chapterSince = last, settled = '', settledAt = 0
  let propId = '', shownId = '', propT = 0
  let tint = hex(colors.get(chapter) || '#0e1116')
  let dragging = false, dragMoved = false, suppress = false
  let sayUntil = 0, sayHide = 0, sayY = 0
  let nudged = new Set<string>()
  let noteIx = new Map<string, number>()
  let clicks: number[] = []
  let redact = 0
  let dim = 1 // overall opacity, for the arrival
  if (!reduced() && scrollY < 40) dim = 0

  const mood = () => (drop.on ? 'falling' : dragging ? 'held' : startle > 0 ? 'startled' : lastAct + 15000 < performance.now() ? 'asleep' : 'awake')

  // ───── speech ─────
  function show(text: string, ms = 4200, announce = false) {
    say.textContent = text
    say.classList.add('on')
    sayUntil = performance.now() + ms; sayY = scrollY
    clearTimeout(sayHide)
    sayHide = window.setTimeout(() => say.classList.remove('on'), ms)
    if (announce) live.textContent = text
    placeSay()
  }
  const hush = () => { say.classList.remove('on'); sayUntil = 0 }
  function placeSay() {
    const wide = wideTrack
    const left = x + (wide ? r * 3.6 : r * 1.8) + 6
    const maxW = Math.min(wide ? 250 : 190, vw - left - 12)
    say.style.maxWidth = Math.max(120, maxW) + 'px'
    const h = say.offsetHeight || 48
    const top = clamp(y - h / 2, topPadSafe(), vh - h - 12 - (wide ? 0 : 64))
    say.style.transform = `translate(${left}px, ${top}px)`
    say.style.setProperty('--tail', clamp(y - top, 12, h - 12) + 'px')
  }
  const topPadSafe = () => (wideTrack ? 62 : 58)

  // ───── events that wake Chad ─────
  const act = (e?: Event) => {
    const t = performance.now()
    if (mood() === 'asleep' && !reduced()) { startle = 0.7; hop = { t: 0, h: 9 }; }
    lastAct = t
    void e
  }
  addEventListener('scroll', () => act(), { passive: true })
  addEventListener('keydown', () => act(), { passive: true })
  addEventListener('pointermove', (e) => { pointer = { x: e.clientX, y: e.clientY, at: performance.now(), kind: e.pointerType }; act() }, { passive: true })
  addEventListener('pointerdown', (e) => {
    pointer = { x: e.clientX, y: e.clientY, at: performance.now(), kind: e.pointerType }; act()
    // a lab the visitor operates is a lab explored
    if ((e.target as HTMLElement).closest?.('.hero-canvas')) { happy = 0.8; hop = { t: 0, h: 5 } }
    const lab = (e.target as HTMLElement).closest?.('.plate.lab, .rhythm, .decode')
    const ch = lab?.closest<HTMLElement>('[data-chapter]')
    if (ch && mark('explored', ch.id)) { happy = 1; hop = { t: 0, h: 6 } }
  }, { passive: true })
  addEventListener('keydown', (e) => {
    const lab = (e.target as HTMLElement).closest?.('.plate.lab')
    const ch = lab?.closest<HTMLElement>('[data-chapter]')
    if (ch && e.key !== 'Tab' && mark('explored', ch.id)) { happy = 1; hop = { t: 0, h: 6 } }
  })

  // ───── dragging Chad scrubs the roll ─────
  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    dragging = true; dragMoved = false; suppress = false
    btn.setPointerCapture(e.pointerId)
    wrap.classList.add('held')
  })
  btn.addEventListener('pointermove', (e) => {
    if (!dragging) return
    if (!dragMoved && Math.abs(e.clientY - y) < 5) return
    dragMoved = true; suppress = true
    hush()
    scrollTo({ top: scrollOf(e.clientY), behavior: 'instant' as ScrollBehavior })
  })
  const release = () => { if (!dragging) return; dragging = false; wrap.classList.remove('held'); if (dragMoved) { hop = { t: 0, h: 7 }; squash = 0.3 } }
  btn.addEventListener('pointerup', release)
  btn.addEventListener('pointercancel', release)
  btn.addEventListener('click', () => {
    if (suppress) { suppress = false; return }
    const t = performance.now()
    clicks = clicks.filter((c) => t - c < 3200); clicks.push(t)
    hop = { t: 0, h: 11 }; happy = 1
    if (clicks.length >= 6) {
      clicks = []
      show('Careful. I am only paper.', 2600, true)
      if (!reduced()) for (let i = 0; i < 14; i++) setTimeout(() => emitChad(x + (Math.random() - 0.5) * 80, y - 30, r * 0.4, (Math.random() - 0.5) * 120), i * 55)
      return
    }
    const list = SAY[chapter]?.notes || SAY.top.notes
    const i = (noteIx.get(chapter) || 0) % list.length
    noteIx.set(chapter, i + 1)
    show(list[i], 5200, true)
  })

  // ───── chapter tracking ─────
  new MutationObserver(() => {
    const id = body.dataset.active || 'top'
    if (id === chapter) return
    chapter = id; chapterSince = performance.now()
    if (propId) propId = '' // the old prop folds away at once; the new one comes when the page settles
    hush()
    wake() // a loop stopped under reduced motion would otherwise never hear of the new chapter
  }).observe(body, { attributes: true, attributeFilter: ['data-active'] })

  // ───── prop drawings (local coordinates, origin at Chad's centre, unit r) ─────
  const T0 = 1.7
  // A wide rail has room beside the disc, so Chad holds its prop out. A phone's rail does not (the text starts
  // about two radii past the disc), so the prop hangs under Chad on a string: [its centre, how far down], in radii.
  const HANG: Record<string, [number, number]> = { rag: [2.33, 2.2], north: [2.47, 2.1], cortex: [2.45, 1.95], seo: [2.49, 2.1], aura: [2.5, 2], about: [2.2, 1.95] }
  function prop(c: CanvasRenderingContext2D, id: string, t: number, T: number) {
    const s = easeOutBack(clamp(t, 0, 1))
    if (s <= 0.01) return
    c.save()
    c.scale(s, s)
    c.lineWidth = Math.max(1, r * 0.07); c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'
    const hang = wideTrack ? undefined : HANG[id]
    if (hang) {
      c.beginPath(); c.moveTo(0, r * 0.6); c.lineTo(0, r * (hang[1] - 0.2)); c.stroke()
      c.translate(-hang[0] * r, hang[1] * r)
    }
    const arm = (x1: number, y1: number) => { if (hang) return; c.beginPath(); c.moveTo(r * 0.82, r * 0.28); c.quadraticCurveTo((r * 0.82 + x1) / 2, r * 0.7, x1, y1); c.stroke() }
    const box = (bx: number, by: number, bw: number, bh: number, fill = PAPER) => { c.fillStyle = fill; c.fillRect(bx, by, bw, bh); c.strokeRect(bx, by, bw, bh) }
    if (id === 'rag') {
      // a page whose lines are ranked: the highlighter settles on one, then another
      const px = r * 1.85, py = -r * 0.85, pw = r * 0.95, ph = r * 1.35
      arm(px, r * 0.45)
      box(px, py, pw, ph)
      c.fillStyle = PAPER2
      c.beginPath(); c.moveTo(px + pw, py); c.lineTo(px + pw - r * 0.25, py); c.lineTo(px + pw, py + r * 0.25); c.closePath(); c.fill(); c.stroke()
      const k = (T / 1.15) % 3, i = Math.floor(k), f = k - i
      const hy = py + r * 0.38 + (i + (f > 0.8 ? (f - 0.8) / 0.2 : 0)) * r * 0.26
      c.fillStyle = LIME; c.fillRect(px + r * 0.1, hy - r * 0.09, pw - r * 0.2, r * 0.19)
      c.strokeStyle = 'rgba(20,21,26,.55)'; c.lineWidth = Math.max(1, r * 0.06)
      for (let n = 0; n < 4; n++) { const ly = py + r * 0.38 + n * r * 0.26; c.beginPath(); c.moveTo(px + r * 0.14, ly); c.lineTo(px + pw - r * (n % 2 ? 0.34 : 0.14), ly); c.stroke() }
    } else if (id === 'north') {
      // an envelope: the flap lifts, a slip rises out of it, the flap folds down and the seal is pressed shut again
      const ex = r * 1.8, ey = -r * 0.3, ew = r * 1.35, eh = r * 0.9
      arm(ex + r * 0.1, ey + eh - r * 0.1)
      const cyc = 3.6, u = (T % cyc) / cyc
      const open = u < 0.16 ? u / 0.16 : u < 0.6 ? 1 : u < 0.78 ? 1 - (u - 0.6) / 0.18 : 0
      const slip = u > 0.18 && u < 0.58 ? Math.min(1, (u - 0.18) / 0.18) : u >= 0.58 && u < 0.68 ? 1 - (u - 0.58) / 0.1 : 0
      box(ex + ew * 0.14, ey + eh * 0.1 - slip * eh * 0.62, ew * 0.72, eh * 0.78, LIME)
      c.strokeStyle = 'rgba(20,21,26,.55)'; c.lineWidth = Math.max(1, r * 0.05)
      for (let n = 0; n < 2; n++) { const ly = ey + eh * 0.28 - slip * eh * 0.62 + n * r * 0.17; c.beginPath(); c.moveTo(ex + ew * 0.24, ly); c.lineTo(ex + ew * 0.76, ly); c.stroke() }
      c.strokeStyle = INK; c.lineWidth = Math.max(1, r * 0.07)
      box(ex, ey, ew, eh)
      const apex = ey + eh * (0.58 - 1.05 * open)
      c.fillStyle = PAPER2; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + ew, ey); c.lineTo(ex + ew / 2, apex); c.closePath(); c.fill(); c.stroke()
      if (open < 0.08) { c.fillStyle = '#a62a13'; c.beginPath(); c.arc(ex + ew / 2, ey + eh * 0.58, r * 0.12, 0, 6.2832); c.fill(); c.stroke() }
    } else if (id === 'cortex') {
      // bars that want to grow past a ceiling and are held at it
      const bx = r * 1.9, base = r * 0.7, cap = r * 1.15
      arm(bx + r * 0.1, base - r * 0.2)
      for (let n = 0; n < 3; n++) {
        const want = r * (0.7 + 0.7 * (0.5 + 0.5 * Math.sin(T * 1.25 + n * 2.1)))
        const h = Math.min(want, cap)
        c.fillStyle = PAPER; c.fillRect(bx + n * r * 0.4, base - h, r * 0.3, h); c.strokeRect(bx + n * r * 0.4, base - h, r * 0.3, h)
        if (want >= cap) { c.fillStyle = LIME; c.fillRect(bx + n * r * 0.4, base - h, r * 0.3, r * 0.2) }
      }
      c.setLineDash([r * 0.18, r * 0.14]); c.beginPath(); c.moveTo(bx - r * 0.15, base - cap); c.lineTo(bx + r * 1.3, base - cap); c.stroke(); c.setLineDash([])
      c.beginPath(); c.moveTo(bx - r * 0.15, base); c.lineTo(bx + r * 1.3, base); c.stroke()
    } else if (id === 'seo') {
      // a crawl: squares are pages, the lime one is being read, the hatched one failed
      const gx = r * 1.85, gy = -r * 0.75, q = r * 0.36, g = r * 0.1
      arm(gx + r * 0.1, gy + 3 * (q + g) - r * 0.1)
      const cur = Math.floor(T * 3.2) % 9
      for (let n = 0; n < 9; n++) {
        const qx = gx + (n % 3) * (q + g), qy = gy + Math.floor(n / 3) * (q + g)
        box(qx, qy, q, q, n === cur ? LIME : n < cur ? PAPER2 : PAPER)
        if (n === 5) { c.save(); c.beginPath(); c.rect(qx, qy, q, q); c.clip(); c.lineWidth = Math.max(1, r * 0.05); for (let k = -2; k < 4; k++) { c.beginPath(); c.moveTo(qx + k * q * 0.5, qy + q); c.lineTo(qx + k * q * 0.5 + q, qy); c.stroke() } c.restore() }
      }
    } else if (id === 'aura') {
      // a hopper that lets some slips through and turns the rest away
      const hx = r * 2.0, hy = -r * 0.1
      arm(hx - r * 0.05, hy + r * 0.5)
      c.fillStyle = PAPER
      c.beginPath(); c.moveTo(hx - r * 0.1, hy - r * 0.4); c.lineTo(hx + r * 1.1, hy - r * 0.4); c.lineTo(hx + r * 0.75, hy + r * 0.5); c.lineTo(hx + r * 0.25, hy + r * 0.5); c.closePath(); c.fill(); c.stroke()
      const cyc = 2.2, n = Math.floor(T / cyc), u = (T / cyc) % 1, ok = n % 2 === 0
      const sx = hx + r * 0.5
      let sy: number, sxx = sx, a = 1
      if (u < 0.45) sy = lerp(hy - r * 1.4, hy - r * 0.35, u / 0.45)
      else if (ok) { sy = lerp(hy - r * 0.35, hy + r * 1.3, (u - 0.45) / 0.55); a = 1 - (u - 0.45) / 0.55 }
      else { const k = (u - 0.45) / 0.55; sxx = sx + k * r * 1.1; sy = hy - r * 0.35 - Math.sin(k * Math.PI) * r * 0.5 + k * r * 0.4; a = 1 - k }
      c.globalAlpha = clamp(a, 0, 1)
      c.fillStyle = ok ? LIME : PAPER; c.fillRect(sxx - r * 0.22, sy - r * 0.13, r * 0.44, r * 0.26); c.strokeRect(sxx - r * 0.22, sy - r * 0.13, r * 0.44, r * 0.26)
      if (!ok && u > 0.5) { c.strokeStyle = '#a62a13'; c.beginPath(); c.moveTo(sxx - r * 0.1, sy - r * 0.05); c.lineTo(sxx + r * 0.1, sy + r * 0.05); c.moveTo(sxx + r * 0.1, sy - r * 0.05); c.lineTo(sxx - r * 0.1, sy + r * 0.05); c.stroke() }
      c.globalAlpha = 1
    } else if (id === 'slate') {
      // a site hard hat; the redaction bar belongs to the eyes and is drawn with the face
      c.fillStyle = LIME
      c.beginPath(); c.arc(0, -r * 0.62, r * 0.78, Math.PI, 0); c.closePath(); c.fill(); c.stroke()
      c.fillRect(-r * 0.95, -r * 0.62, r * 1.9, r * 0.16); c.strokeRect(-r * 0.95, -r * 0.62, r * 1.9, r * 0.16)
      c.beginPath(); c.moveTo(0, -r * 1.4); c.lineTo(0, -r * 0.64); c.stroke()
    } else if (id === 'about') {
      // a highlighter, drawing a short stroke and lifting again
      const k = (T % 3.6) / 3.6, wob = Math.sin(T * 2) * 0.05
      c.save(); c.translate(r * 1.95, r * 0.3); c.rotate(-0.7 + wob)
      arm(0, 0)
      c.restore()
      c.save(); c.translate(r * 2.0, r * 0.15); c.rotate(-0.7 + wob)
      c.fillStyle = LIME; c.fillRect(0, -r * 0.2, r * 1.2, r * 0.4); c.strokeRect(0, -r * 0.2, r * 1.2, r * 0.4)
      c.fillStyle = INK; c.beginPath(); c.moveTo(0, -r * 0.2); c.lineTo(-r * 0.3, 0); c.lineTo(0, r * 0.2); c.closePath(); c.fill()
      c.restore()
      const len = k < 0.6 ? k / 0.6 : 1, fade = k > 0.85 ? 1 - (k - 0.85) / 0.15 : 1
      c.globalAlpha = fade; c.fillStyle = LIME; c.fillRect(r * 1.4, r * 0.95, r * 1.7 * len, r * 0.22); c.globalAlpha = 1
    }
    c.restore()
  }

  // ───── drawing ─────
  function render(T: number, dt: number) {
    const c = ctx
    c.setTransform(d, 0, 0, d, 0, 0)
    c.clearRect(0, 0, W, H)
    if (dim <= 0.01) return
    c.globalAlpha = dim
    const still = reduced()
    const now = performance.now()
    const speed = Math.abs(vel)
    const fast = speed > 2600
    // expression
    const asleep = mood() === 'asleep'
    let open = 1
    if (blinkT >= 0) open = blinkT < 0.07 ? 1 - blinkT / 0.07 : (blinkT - 0.07) / 0.07
    if (asleep) open = 0.03 + 0.02 * Math.sin(T * 1.6)
    const yawning = yawnAt > 0 && now - yawnAt < 1700
    if (yawning) open = Math.min(open, 0.3)
    if (fast) open = Math.min(open, 0.35)
    if (startle > 0) open = 1
    if (happy > 0) open = Math.min(open, 0.45)
    if (drop.on && drop.landed === 0 && started) open = Math.min(open, 0.05)
    const o = clamp(open, 0, 1)
    const breath = asleep && !still ? 1 + 0.025 * Math.sin(T * 1.6) : 1

    // a hanging prop goes behind the disc, so it (and a slip falling into AURA's hopper) comes out from under Chad
    const carry = () => { c.save(); c.translate(ax, ay); prop(c, shownId, propT, still ? T0 : T); c.restore() }
    if (!wideTrack && shownId !== 'slate') carry()
    // body
    const stretch = clamp(speed / 9000, 0, 0.16)
    const sy = (1 + stretch - squash * 0.22) * breath, sx = (1 - stretch * 0.7 + squash * 0.18) * breath
    c.save()
    c.translate(ax, ay)
    c.scale(sx, sy)
    c.shadowColor = 'rgba(20,21,26,.38)'; c.shadowBlur = r * 0.28; c.shadowOffsetX = r * 0.08; c.shadowOffsetY = r * 0.14
    c.fillStyle = PAPER
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill()
    c.shadowColor = 'transparent'
    c.lineWidth = 1; c.strokeStyle = 'rgba(20,21,26,.62)'; c.stroke()
    // paper thickness: a light edge lower right
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1; c.beginPath(); c.arc(0.4, 0.5, r - 1.2, 0.1, 1.4); c.stroke()
    // the sprocket ring: it is what rolls
    const dots = 16
    const hand = id2hand()
    for (let n = 0; n < dots; n++) {
      const a = ang + (n / dots) * TAU
      const px = Math.cos(a) * r * 0.8, py = Math.sin(a) * r * 0.8
      let rad = r * 0.058, col = 'rgba(20,21,26,.5)'
      if (hand !== null) {
        const da = Math.abs(((Math.atan2(py, px) - hand + Math.PI * 3) % TAU) - Math.PI)
        const near = clamp(1 - Math.min(da, TAU - da) / 0.9, 0, 1)
        rad += near * r * 0.07; if (near > 0.3) col = LIME
        if (near > 0.3) { c.fillStyle = INK; c.beginPath(); c.arc(px, py, rad + 0.9, 0, TAU); c.fill() }
      }
      c.fillStyle = col; c.beginPath(); c.arc(px, py, rad, 0, TAU); c.fill()
    }
    if (hand !== null) { c.strokeStyle = INK; c.lineWidth = Math.max(1, r * 0.07); c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(hand) * r * 0.5, Math.sin(hand) * r * 0.5); c.stroke() }

    // face: shifts a little toward where it is looking, which is what makes it look round
    const fx = gaze.x * r * 0.07, fy = gaze.y * r * 0.06
    c.translate(fx, fy)
    const col = `rgb(${tint[0] | 0},${tint[1] | 0},${tint[2] | 0})`
    for (const sgn of [-1, 1]) {
      const ex = sgn * r * 0.36 + gaze.x * r * 0.04, ey = -r * 0.12
      const rx = r * 0.2, ry = r * 0.2 * Math.max(0.0, o)
      if (o < 0.1) {
        c.strokeStyle = INK; c.lineWidth = Math.max(1, r * 0.075); c.lineCap = 'round'
        c.beginPath(); c.arc(ex, ey + r * 0.04, rx * 0.8, asleep || happy > 0 ? Math.PI * 1.1 : 0.15 * Math.PI, asleep || happy > 0 ? Math.PI * 1.9 : 0.85 * Math.PI, false); c.stroke()
        continue
      }
      c.save()
      c.beginPath(); c.ellipse(ex, ey, rx, ry, 0, 0, TAU); c.clip()
      c.fillStyle = col; c.fillRect(ex - rx, ey - ry, rx * 2, ry * 2)
      const g = c.createLinearGradient(ex - rx, ey - ry, ex + rx * 0.4, ey + ry * 0.4)
      g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(0.7, 'rgba(0,0,0,0)')
      c.fillStyle = g; c.fillRect(ex - rx, ey - ry, rx * 2, ry * 2)
      if (o > 0.4) { c.fillStyle = PAPER; c.beginPath(); c.arc(ex + gaze.x * rx * 0.42, ey + gaze.y * ry * 0.4, r * 0.085, 0, TAU); c.fill() }
      c.restore()
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1; c.beginPath(); c.ellipse(ex + 0.3, ey + 0.4, rx + 0.4, ry + 0.4, 0, 0.2, 1.3); c.stroke()
    }
    // slate: the engineer never sees the amounts
    if (redact > 0.01) {
      c.fillStyle = INK
      const bw = r * 1.2, bh = r * 0.36
      c.globalAlpha = dim * Math.min(1, redact * 1.6) // slides on from the side of the face, not from off the screen
      c.fillRect(-bw / 2 - (1 - redact) * r * 0.55, -r * 0.12 - bh / 2, bw, bh)
      c.globalAlpha = dim
    }
    // mouth
    const my = r * 0.38
    if (startle > 0 || yawning || (fast && !still)) {
      const mr = yawning ? r * 0.17 * (0.6 + 0.4 * Math.sin(clamp((now - yawnAt) / 1700, 0, 1) * Math.PI)) + r * 0.05 : r * 0.1
      c.fillStyle = col; c.beginPath(); c.ellipse(0, my, mr, mr * 1.1, 0, 0, TAU); c.fill()
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.beginPath(); c.arc(0.3, my + 0.4, mr, 0.2, 1.3); c.stroke()
    } else {
      const sm = asleep ? 0.06 : happy > 0 ? 0.34 : dragging ? 0 : 0.2
      c.strokeStyle = INK; c.lineWidth = Math.max(1, r * 0.075); c.lineCap = 'round'
      c.beginPath(); c.moveTo(-r * 0.2, my - r * 0.04); c.quadraticCurveTo(0, my - r * 0.04 + r * sm * 1.7, r * 0.2, my - r * 0.04); c.stroke()
    }
    c.restore()

    // z z z, punched
    if (asleep && !still) {
      for (let n = 0; n < 3; n++) {
        const k = ((T * 0.45 + n / 3) % 1)
        c.globalAlpha = dim * Math.sin(k * Math.PI) * 0.9
        c.fillStyle = col
        const zr = r * (0.15 + 0.12 * k)
        c.beginPath(); c.arc(ax + r * (0.9 + k * 0.9) + Math.sin(k * 6 + n) * 3, ay - r * (0.9 + k * 1.7), zr, 0, TAU); c.fill()
        c.lineWidth = 1; c.strokeStyle = 'rgba(20,21,26,.6)'; c.stroke()
      }
      c.globalAlpha = dim
    }
    // the prop for this chapter (held beside the disc, or the hard hat, which is worn)
    if (wideTrack || shownId === 'slate') carry()
    c.globalAlpha = 1
    void dt
  }
  const id2hand = () => (shownId === 'punctum' && propT > 0.05 ? (performance.now() / 1000) * 0.55 - Math.PI / 2 : null)

  // ───── excursions to the title ─────
  let trip: { id: string; x: number; y: number; sy: number; t: number; phase: 'out' | 'stay' | 'back'; k0?: number } | null = null
  let tripK = 0
  let tripAfter = performance.now() + 14000
  const easeIO = (k: number) => k * k * (3 - 2 * k)
  // ───── main loop ─────
  let raf = 0
  let lastDraw = 0
  function frame(now: number) {
    raf = 0
    // never negative: a frame's timestamp can be older than a clock read by a scroll handler, and a negative step
    // turns the easing below inside out (Chad used to fly thousands of pixels off the sheet during smooth scrolls)
    const dt = clamp((now - last) / 1000, 0, 0.05); last = now
    const still = reduced()
    const T = now / 1000

    // an excursion: once in a while Chad leaves the rail, pokes a hole of the open title, and comes home
    if (trip) {
      const aborted = dragging || Math.abs(vel) > 80 || scrollY !== trip.sy || document.hidden
      trip.t += dt
      const out = 0.85, stay = 0.7, back = 0.8
      if (aborted && trip.phase !== 'back') { trip.phase = 'back'; trip.t = 0; trip.k0 = tripK }
      if (trip.phase === 'out') { tripK = easeIO(clamp(trip.t / out, 0, 1)); if (trip.t >= out) { trip.phase = 'stay'; trip.t = 0; hop = { t: 0, h: 8 }; if (poke(trip.id, trip.x, trip.y)) happy = 1 } }
      else if (trip.phase === 'stay') { tripK = 1; if (trip.t >= stay) { trip.phase = 'back'; trip.t = 0; trip.k0 = 1 } }
      else { tripK = (trip.k0 ?? 1) * (1 - easeIO(clamp(trip.t / back, 0, 1))); if (trip.t >= back) { trip = null; tripK = 0; hop = { t: 0, h: 5 } } }
      lastAct = Math.max(lastAct, trip ? now - 2600 : now)
    }
    // where the roll is
    const tx = (() => { const rc = track.getBoundingClientRect(); return Math.max(r * 1.2 + 2, rc.left + rc.width * (wideTrack ? 0.3 : 0.5)) })() // never clipped by the screen edge
    const ty = yOf(scrollY)
    const ox = x, oy = y
    if (!started) { x = tx; y = ty; started = true; lastY = scrollY; if (dim === 0) { drop = { on: true, y: -(ty + r * 3), v: 0, bounces: 0, landed: 0 } } }
    x = tx
    y = dragging && dragMoved ? ty : lerp(y, ty, 1 - Math.exp(-dt / 0.055))
    if (still) y = ty
    const dy = y - oy
    ang += dy / r
    const rawV = dt > 0 ? (scrollY - lastY) / dt : 0
    lastY = scrollY
    vel = lerp(vel, rawV, 1 - Math.exp(-dt / 0.09))
    if (Math.abs(vel) > 60) lastAct = Math.max(lastAct, now)
    if (Math.abs(vel) > 900) lastFast = now

    // the arrival: Chad drops in once the hero has punched its name
    if (drop.on) {
      if (dim < 1) dim = Math.min(1, dim + dt * 6)
      drop.v += 2300 * dt; drop.y += drop.v * dt
      if (drop.y >= 0) {
        drop.y = 0
        if (drop.bounces < 2 && drop.v > 250) { drop.v *= -0.34; drop.bounces++; squash = 1 }
        else {
          drop.on = false; drop.landed = now; squash = 1
          setTimeout(() => { if (!reduced()) { hop = { t: 0, h: 7 }; happy = 1 } }, 380)
          setTimeout(() => { if (wideTrack && scrollY < 80 && !say.classList.contains('on') && !visited.has('hello')) { mark('visited', 'hello'); show(SAY.top.try!, 4800) } }, 2600)
        }
      }
    }

    // timers
    const idle = (now - lastAct) / 1000
    if (!still) {
      if (blinkT >= 0) { blinkT += dt; if (blinkT >= 0.14) { blinkT = -1; if (dbl) { dbl = false; blinkAt = now + 120 } } }
      else if (now > blinkAt && mood() !== 'asleep') { blinkT = 0; dbl = Math.random() < 0.25; blinkAt = now + 2200 + Math.random() * 3600 }
      if (hop.t >= 0) { hop.t += dt / 0.5; if (hop.t >= 1) { hop.t = -1; squash = Math.max(squash, 0.5) } }
      squash = Math.max(0, squash - dt * 5)
      startle = Math.max(0, startle - dt); happy = Math.max(0, happy - dt * 0.7)
      // idling: look around, roll a little, yawn, sleep
      if (idle > 2.5 && idle < 11 && now > wanderAt) {
        wanderAt = now + 4500 + Math.random() * 4500
        wanderUntil = now + 1300
        gaze.tx = (Math.random() - 0.3) * 1.6; gaze.ty = (Math.random() - 0.5) * 1.0
        if (Math.random() < 0.4) { rollT = 0; rollFrom = ang; rollBy = (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 1.4) }
      }
      if (idle > 11 && idle < 13 && !yawnAt) yawnAt = now
      if (idle < 5) yawnAt = 0
      if (rollT >= 0) { rollT += dt / 0.7; const k = clamp(rollT, 0, 1); ang = rollFrom + rollBy * (1 - Math.pow(1 - k, 3)); if (rollT >= 1) rollT = -1 }
    }

    // gaze
    const sincePtr = now - pointer.at
    if (!still || sincePtr < 3000) {
      if (sincePtr < (pointer.kind === 'mouse' ? 4500 : 2600)) {
        const vx = pointer.x - x, vy = pointer.y - y, m = Math.hypot(vx, vy) || 1
        const k = Math.min(1, m / 160)
        gaze.tx = (vx / m) * k; gaze.ty = (vy / m) * k
      } else if (now > wanderUntil) {
        gaze.tx = 0.55; gaze.ty = clamp(vel / 2500, -0.7, 0.7)
      }
      if (dragging) { gaze.tx = 0.2; gaze.ty = 0.8 }
      if (trip && trip.phase !== 'back') { gaze.tx = 1; gaze.ty = 0 }
    }
    const gk = 1 - Math.exp(-dt / 0.09)
    gaze.x = lerp(gaze.x, gaze.tx, gk); gaze.y = lerp(gaze.y, gaze.ty, gk)

    // the colour in the eyes follows the chapter
    const tc = hex(colors.get(chapter) || '#0e1116')
    const ck = 1 - Math.exp(-dt / 0.22)
    tint = [lerp(tint[0], tc[0], ck), lerp(tint[1], tc[1], ck), lerp(tint[2], tc[2], ck)]

    // settling on a chapter: the prop arrives, a revisit is recognised, a quiet demonstration gets a nudge
    const slow = Math.abs(vel) < 140
    if (slow && settled !== chapter && now - chapterSince > 420) {
      settled = chapter; settledAt = now
      propId = chapter
      const first = mark('visited', chapter)
      if (!still) { hop = { t: 0, h: first ? 8 : 5 }; if (!first) happy = 0.9 }
    }
    if (!slow && settled !== chapter) propId = ''
    const wantProp = propId && propId === shownId && settled === chapter && !trip ? 1 : 0
    propT = still ? wantProp : clamp(propT + (wantProp ? dt / 0.5 : -dt / 0.16), 0, 1)
    if (still && !wantProp) propT = 0
    if (propT < 0.02 && shownId !== propId) { shownId = propId; if (still && shownId) propT = 1 }
    const u6 = (T % 6) / 6
    redact = lerp(redact, shownId === 'slate' && propT > 0.9 && u6 > 0.3 && u6 < 0.7 && !still ? 1 : 0, 1 - Math.exp(-dt / 0.12))
    if (settled === chapter && !nudged.has(chapter) && SAY[chapter]?.try && chapter !== 'top' && !explored.has(chapter) && now - settledAt > 7500 && idle > 3 && !say.classList.contains('on')) {
      nudged.add(chapter)
      hop = { t: 0, h: 9 }
      // on a phone a bubble has nowhere to go but over the text being read, so the hop alone invites the tap
      if (wideTrack) show(SAY[chapter].try!, 5200)
    }
    // (any title that is plainly on screen will do, not only the active chapter's: Chad goes where the reader can see)
    if (!trip && !still && settled === chapter && now > tripAfter && idle > 6.5 && idle < 20 && !say.classList.contains('on') && !dragging && !drop.on && now - settledAt > 3000) {
      const tg = pokeTarget(chapter)
      tripAfter = now + 30000 + Math.random() * 20000
      if (tg && tg.x > x + r * 4) trip = { id: tg.id, x: tg.x, y: tg.y, sy: scrollY, t: 0, phase: 'out' }
    }
    if (say.classList.contains('on')) { if (Math.abs(scrollY - sayY) > 90) hush(); else placeSay() }

    // placement
    let hy = 0
    if (hop.t >= 0) hy = -hop.h * 4 * hop.t * (1 - hop.t)
    const dropY = drop.on ? drop.y : 0
    const gx = trip ? lerp(0, trip.x - r * 1.9 - x, tripK) : 0, gy = trip ? lerp(0, trip.y - y, tripK) : 0
    wrap.style.transform = `translate3d(${(x - ax + gx).toFixed(2)}px, ${(y - ay + hy + dropY + gy).toFixed(2)}px, 0)`
    wrap.dataset.mood = mood()
    wrap.dataset.prop = propT > 0.5 ? shownId : ''
    wrap.dataset.trip = trip ? '1' : '' // on purpose over a title; the clearance test leaves these frames out

    // draw, at full rate while anything moves and at half rate while only the face is alive
    const busy = !!trip || Math.abs(dy) > 0.02 || drop.on || hop.t >= 0 || squash > 0 || dragging || rollT >= 0 || blinkT >= 0 || startle > 0 || (propT > 0 && propT < 1 && !still)
    // (under reduced motion the loop stops right after a change, so the frame that makes it must also draw it)
    if (busy || still || now - lastDraw > 30) { render(T, dt); lastDraw = now }
    // a quiet Chad ticks at about 15 fps; a still one under reduced motion stops until something happens
    const calm = !busy && idle > 1.5
    const pending = settled !== chapter || shownId !== propId || (!!propId && propT < 1)
    schedule(!(still && !busy && !pending && Math.abs(gaze.x - gaze.tx) < 0.01 && redact < 0.01), calm, propT > 0 && !still ? 40 : 66)
  }
  let slowTimer = 0
  function schedule(on: boolean, slow = false, every = 66) {
    if (!on || document.hidden || raf) return
    clearTimeout(slowTimer)
    if (slow) { slowTimer = window.setTimeout(() => { raf = requestAnimationFrame(frame) }, every); raf = -1; return }
    raf = requestAnimationFrame(frame)
  }
  const wake = () => { if (raf === -1) { clearTimeout(slowTimer); raf = 0 } if (!raf) last = performance.now(); schedule(true) }
  addEventListener('scroll', wake, { passive: true })
  addEventListener('pointermove', wake, { passive: true })
  addEventListener('pointerdown', wake, { passive: true })
  addEventListener('keydown', wake, { passive: true })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake() })
  addEventListener('resize', () => { layout(); wake() })
  new ResizeObserver(() => { const h = root.scrollHeight; if (Math.abs(h - docH) > 2) docH = h }).observe(body)
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { dim = 1; wake() })
  document.fonts?.ready.then(() => { docH = root.scrollHeight })
  btn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { happy = 0.6; wake() } })
  document.addEventListener('trail:change', () => wake())
  // the end of the roll has just been punched: Chad is pleased to have got there
  document.addEventListener('tape:punched', () => { happy = 1; hop = { t: 0, h: 10 }; wake() })

  // The first frame waits for the hero to punch its name, so the arrival is not hidden behind it.
  const begin = () => { dim = reduced() ? 1 : dim; wake() }
  if (document.readyState === 'complete') setTimeout(begin, reduced() ? 0 : 1500)
  else addEventListener('load', () => setTimeout(begin, reduced() ? 0 : 1500), { once: true })
  void names
}
