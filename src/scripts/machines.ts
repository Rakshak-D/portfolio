// The eight machines. Each one has a rule taken from the real project, a way to use it properly, and at least one
// way to misbehave, which ends in ctx.refuse(). Everything a drag can do, a button or a key can do too.
import * as P from '../lib/poses.ts'
import { FEEL } from './stage.ts'
import { type Ctx, type Toy, drag, put, svgEl } from './toy.ts'
import type { Id } from '../data/content.ts'

const $ = <T extends HTMLElement = HTMLElement>(c: Ctx, s: string) => c.el.querySelector<T>(s)!
const $$ = <T extends HTMLElement = HTMLElement>(c: Ctx, s: string) => [...c.el.querySelectorAll<T>(s)]
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
/** Runs `fn(0…1)` over `ms`, eased. Returns a function that stops it. */
function glide(ms: number, fn: (k: number) => void, done?: () => void) {
  let raf = 0, t0 = 0
  const tick = (t: number) => { t0 ||= t; const k = Math.min(1, (t - t0) / ms); fn(1 - (1 - k) ** 3); if (k < 1) raf = requestAnimationFrame(tick); else done?.() }
  if (ms <= 0) { fn(1); done?.() } else raf = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(raf)
}

// ── RAG-PDF ── the visitor plays the model. The page says 184 watts, and a thread ties the answer to it.
function rag(c: Ctx): Toy {
  const TRUE = 184, LOW = 150, HIGH = 220
  let watts = TRUE, cite = 1, slack = 0, from = 0, typing = 0
  const page = $(c, '.page'), slip = $(c, '.slip'), num = $(c, '.num'), mark = $(c, '.cite'), draft = $(c, '.draft'), held = $(c, '.held')
  const write = () => {
    num.textContent = String(watts); mark.textContent = String(cite)
    num.setAttribute('aria-valuenow', String(watts)); num.setAttribute('aria-valuetext', `${watts} watts`)
    slack = clamp(Math.abs(watts - TRUE) / 40, 0, 0.55)
  }
  const withhold = (on: boolean) => { draft.hidden = on; held.hidden = !on }
  const fresh = () => { watts = TRUE; cite = 1; typing++; withhold(false); write() }
  /** What RAG-PDF does once the model has answered. */
  function check() {
    if (watts === TRUE && cite === 1) return c.say('That’s on page 1. The reader gets your answer, and the page it came from.')
    slack = 1; c.pose(FEEL.move)
    const why = watts === TRUE ? `184 is right, but page ${cite} doesn’t say it. Answer withheld.` : `The page says 184, not ${watts}. Answer withheld.`
    c.later(c.reduced() ? 0 : 260, () => c.refuse(why, () => { fresh(); withhold(true); c.say('Your answer was withheld. They got this instead.') }))
  }
  const toy: Toy = {
    pose: () => P.rag(c.zone(), 1 - slack),
    layout() {
      const { page: p, slip: s, lens } = P.ragParts(c.zone())
      for (const [e, q] of [[page, p], [slip, s]] as const) { put(e, q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, q.rot); e.style.fontSize = `${Math.min(q.w / 100, q.h / (e === page ? 118 : 74)).toFixed(3)}px` }
      page.classList.toggle('tiny', p.h < 190); page.style.setProperty('--line', `${((lens.y - p.y + p.h / 2) / p.h) * 100}%`)
    },
    act(key) {
      stop(); fresh()
      if (key === 'again') { c.pose(); return c.say('Drag the number, or cite another page.') }
      if (key === 'cite') { cite = 2; write(); return check() }
      if (key === 'truth') { c.pose(); return check() }
      const lie = 205, off = glide(c.reduced() ? 0 : 420, (k) => { watts = Math.round(TRUE + (lie - TRUE) * k); write(); c.pose(FEEL.hold) }, check)
      stop = off
    },
    reset() { stop(); fresh() },
  }
  let stop = () => {}
  drag(num, {
    cancel() { fresh(); c.pose() },
    start(x) { c.interrupt(); stop(); typing++; from = x - (watts - TRUE) * 4; num.focus({ preventScroll: true }) },
    move(x) { watts = clamp(TRUE + Math.round((x - from) / 4), LOW, HIGH); write(); c.pose(FEEL.hold) },
    end(_x, _y, moved) { if (moved) check() },
  })
  num.addEventListener('keydown', (e) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key]
    if (!d && e.key !== 'Enter') return
    if (!c.here()) return
    c.interrupt(); stop(); typing++
    e.preventDefault(); e.stopPropagation()
    if (!d) return check()
    watts = clamp(watts + d, LOW, HIGH); write(); c.pose(FEEL.hold)
    const turn = ++typing; c.later(900, () => { if (turn === typing) check() })        // give someone at a keyboard time to finish the lie
  })
  return toy
}

// ── NORTH POLE ── three prices, one ceiling, one judge.
function north(c: Ctx): Toy {
  const START = [25, 35, 12], WHO = ['Bramble', 'Merry', 'Pip'], CAP = 40
  let prices = [...START], seal = -1
  const elves = $$(c, '.elf'), knobs = $$(c, '.knob'), line = $(c, '.cap')
  const set = (i: number, v: number) => {
    prices[i] = v; seal = -1
    if (v > CAP) {
      drops.forEach((d) => d())
      c.pose(FEEL.hold); toy.layout!()
      return c.refuse(`$${v} is over the $${CAP} budget. The pitch is thrown out.`, () => { prices[i] = START[i]; c.pose(); toy.layout!() })
    }
    c.pose(FEEL.hold); toy.layout!()
  }
  const toy: Toy = {
    pose: () => P.north(c.zone(), prices, seal),
    layout() {
      const z = c.zone(), g = P.northBars(z, prices), bottom = z.y + z.h
      g.bars.forEach((b, i) => {
        put(elves[i], b.x, bottom - b.h, g.w, b.h); elves[i].querySelector('b')!.textContent = `$${prices[i]}`
        elves[i].classList.toggle('won', seal === i); elves[i].classList.toggle('short', b.h < 104); elves[i].classList.toggle('stub', b.h < 66)
        put(knobs[i], b.x + g.w * 0.16, bottom - b.h - 14, g.w * 0.68, 56)
        knobs[i].setAttribute('aria-valuenow', String(prices[i])); knobs[i].setAttribute('aria-valuetext', `$${prices[i]}`)
      })
      put(line, z.x, g.y(CAP), g.end - z.x)
    },
    act(key) {
      if (key === 'fake') return c.refuse('“I want a pony” isn’t in the letter. Pip’s pitch is thrown out.')
      prices = [...START]; seal = 1; c.pose(); toy.layout!()
      c.say('Santa picks Merry’s stool: “The stool is the only thing that forces him to stop.”')
    },
    reset() { prices = [...START]; seal = -1 },
  }
  const drops = knobs.map((k, i) => {
    k.addEventListener('keydown', (e) => {
      const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key]
      if (d && c.here()) { e.preventDefault(); e.stopPropagation(); set(i, clamp(prices[i] + d, 8, 50)) }
    })
    k.setAttribute('aria-label', `${WHO[i]}’s price`)
    let previous = 0
    return drag(k, {
      start() { previous = prices[i] },
      cancel() { set(i, previous) },
      move(_x, y) { const z = c.zone(); set(i, clamp(Math.round(((z.y + z.h - y) / z.h) * P.PRICE_TOP), 8, 46)) },
      end() { if (prices[i] <= CAP) c.say(`${WHO[i]} asks for $${prices[i]}. Within budget, so the pitch stands.`) },
    })
  })
  return toy
}

// ── CORTEX ── drop money on a placement. Anything not known yet counts as a failure.
function cortex(c: Ctx): Toy {
  const NEED = 80
  const SPOTS = { radio: { name: 'Radio', known: 96, bad: 3 }, board: { name: 'Billboard', known: 58, bad: 2 }, podcast: { name: 'Podcast', known: 88, bad: 4 } }
  const keys = Object.keys(SPOTS) as (keyof typeof SPOTS)[], good = (i: number) => SPOTS[keys[i]].known - SPOTS[keys[i]].bad
  let row = -1, free: { x: number; y: number } | undefined
  const labels = $$(c, '.spot'), coin = $(c, '.coin'), need = $(c, '.need')
  const hatches = keys.map(() => svgEl<SVGRectElement>('rect', { fill: 'url(#hatch)' }, c.extra))
  function fund(i: number) {
    free = undefined; row = i; c.pose(); toy.layout!()
    c.later(c.reduced() ? 0 : 420, () => {
      if (good(i) < NEED) return c.refuse(`${100 - SPOTS[keys[i]].known} of 100 results aren’t in yet. Unknown counts as failed.`, () => { row = -1; c.pose(); toy.layout!() })
      c.say(`Funded. ${good(i)} of 100 are proven, and it needed ${NEED}.`)
    })
  }
  const toy: Toy = {
    pose: () => P.cortex(c.zone(), row, free),
    layout() {
      const z = c.zone(), g = P.cortexRows(z)
      g.rows.forEach((q, i) => {
        const from = g.x + (g.w * good(i)) / 100
        put(labels[i], g.x + g.r * 1.2, q.y, (g.w * Math.min(good(i), 79)) / 100 - g.r * 1.2, g.h)
        labels[i].classList.toggle('won', row === i); labels[i].classList.toggle('flat', g.h < 54); labels[i].classList.toggle('slim', g.w * 0.56 < 170); labels[i].style.lineHeight = g.h < 54 ? `${g.h}px` : ''
        for (const [k, v] of Object.entries({ x: from, y: q.y, width: g.x + g.w - from, height: g.h })) hatches[i].setAttribute(k, String(v))
      })
      put(need, g.x + (g.w * NEED) / 100, z.y + g.top - 4, undefined, g.rows[2].y + g.h - z.y - g.top + 8)
      const at = free ?? { x: row < 0 ? z.x + g.r : g.x, y: g.rows[row < 0 ? 1 : row].y + g.h / 2 }
      put(coin, at.x - g.r, at.y - g.r, g.r * 2, g.r * 2)
    },
    act: (key) => fund(keys.indexOf(key as keyof typeof SPOTS)),
    reset() { row = -1; free = undefined },
  }
  drag(coin, {
    start() { c.interrupt() },
    cancel() { free = undefined; c.pose(); toy.layout!() },
    move(x, y) { free = { x, y }; c.pose(FEEL.hold); toy.layout!() },
    end(x, y, moved) {
      if (!moved) return
      const g = P.cortexRows(c.zone()), i = g.rows.findIndex((q) => x > g.x - g.r && x < g.x + g.w + g.r && y > q.y - g.h * 0.2 && y < q.y + g.h * 1.2)
      free = undefined
      if (i >= 0) return fund(i)
      row = -1; c.pose(); toy.layout!()
    },
  })
  return toy
}

// ── SEO-Sensei ── fifty pages with one fault. Complain about them one by one and see how far you get.
function seo(c: Ctx): Toy {
  const CLEAN = new Set([7, 24, 41])            // three of the 53 don’t carry the note
  let told: number[] = [], filed = false
  const dish = $(c, '.dish'), file = $(c, '.template')
  const dots = Array.from({ length: 53 }, (_, i) => svgEl<SVGCircleElement>('circle', { class: CLEAN.has(i) ? 'dot fine' : 'dot' }, c.extra))
  const place = () => {
    const { R, dish: d, t } = P.seoParts(c.zone()), pts = P.seeds(d.x, d.y, R * 0.87), r = R * 0.09
    dots.forEach((e, i) => {
      const go = filed && !CLEAN.has(i)
      e.setAttribute('r', String(r))
      e.style.transform = go ? `translate(${t.x + t.w * 0.31}px, ${t.y + t.h * 0.65}px) scale(.2)` : `translate(${pts[i].x}px, ${pts[i].y}px)`
      e.style.transitionDelay = go && !c.reduced() ? `${i * 9}ms` : ''
      e.classList.toggle('gone', go); e.classList.toggle('told', told.includes(i))
    })
    file.classList.toggle('on', filed)
    return { pts, r }
  }
  function nag(i: number) {
    if (filed) { filed = false; told = []; place() }
    if (CLEAN.has(i)) return c.say('That page is fine. Try another.')
    if (!told.includes(i)) told.push(i)
    place()
    if (told.length >= 3) return c.refuse('Fifty pages, one fault. It gets said once.', () => { told = []; place(); c.say('Now file it once.') })
    c.say(['One page has very little text.', 'Another page has very little text.'][told.length - 1] ?? '')
  }
  const toy: Toy = {
    pose: () => P.seo(c.zone()),
    layout() {
      const { R, dish: d, t } = P.seoParts(c.zone())
      put(dish, d.x - R, d.y - R, R * 2, R * 2); put(file, t.x, t.y, t.w, t.h); place()
    },
    act(key) {
      if (key === 'nag') return nag(dots.findIndex((_, i) => !CLEAN.has(i) && !told.includes(i)))
      told = []; filed = true; place()
      c.say('Fifty pages, one job. The other three weren’t flagged.')
    },
    reset() { told = []; filed = false },
  }
  dish.addEventListener('click', (e) => {
    if (!c.here()) return
    const box = dish.getBoundingClientRect(), z = P.seoParts(c.zone()), { pts, r } = place()
    const x = e.clientX - box.left + z.dish.x - z.R, y = e.clientY - box.top + z.dish.y - z.R
    let best = -1, near = r * 2.2
    pts.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < near) { near = d; best = i } })
    if (best >= 0) nag(best)
  })
  return toy
}

// ── Punctum ── a real day as a disc. Turn it, hear it, and keep one commit. There is no room for two.
function punctum(c: Ctx): Toy {
  const day = JSON.parse(c.el.dataset.day!) as [minute: number, repo: string, message: string][], n = day.length, FIRST = day.findIndex(([, , t]) => t.includes('Disc widget'))
  const turner = $(c, '.turner'), hub = $(c, '.hub'), chip = $(c, '[data-act="play"]'), mark = $(c, '[data-act="mark"]'), label = chip.textContent!, first = mark.textContent!
  const rotor = svgEl<SVGGElement>('g', { class: 'rotor' }, c.extra), hours = Array.from({ length: 8 }, () => svgEl<SVGTextElement>('text', {}, rotor))
  const holes = day.map(() => svgEl<SVGCircleElement>('circle', {}, rotor)), teeth = Array.from({ length: 6 }, () => svgEl<SVGLineElement>('line', { class: 'tooth', 'stroke-linecap': 'butt' }, c.extra))
  let turn = 0, at = -1, point = -1, stop = () => {}, playing = 0, comb: import('./comb.ts').Comb | undefined, kit: Promise<typeof import('./comb.ts') | null> | undefined
  const clock = (m: number) => { const h = Math.floor(m / 60) % 24, q = String(Math.floor(m) % 60).padStart(2, '0'); return `${h % 12 || 12}:${q} ${h < 12 ? 'am' : 'pm'}` }
  const short = (t: string, max = 58) => (t.length <= max ? t : t.slice(0, t.lastIndexOf(' ', max)).replace(/[,.:·\s]+$/, '') + '…')
  const wrap = (m: number) => ((m % P.DAY) + P.DAY) % P.DAY
  const gap = (a: number, b: number) => { const d = wrap(a - b); return d > P.DAY / 2 ? d - P.DAY : d }
  /** Puts the disc at a minute. Only one attribute moves, however many holes there are. */
  function spin(m: number) {
    turn = wrap(m)
    const { x, y } = P.disk(c.zone())
    rotor.setAttribute('transform', `rotate(${(-turn / 4).toFixed(2)} ${x.toFixed(1)} ${y.toFixed(1)})`)
    turner.setAttribute('aria-valuenow', String(Math.floor(turn)))
  }
  function light(i: number, time = i < 0 ? 0 : day[i][0]) {
    at = i; holes.forEach((h, k) => { h.classList.toggle('on', k === i); h.classList.toggle('point', k === point) })
    turner.setAttribute('aria-valuetext', i < 0 ? 'Midnight' : `${clock(day[i][0])}, ${day[i][1]}`); hub.innerHTML = ''
    const b = document.createElement('b'), s = document.createElement('span')
    b.textContent = i < 0 ? `${n} commits` : clock(time); s.textContent = i < 0 ? '17 December' : i === point ? 'The point' : day[i][1]; hub.append(b, s)
  }
  /** Turns to a commit by the shorter way and reads it out. */
  function seek(i: number, then?: () => void) {
    c.interrupt(); halt(); light(i)
    const from = turn, by = gap(day[i][0], turn)
    c.say(`“${short(day[i][2])}”`)
    stop = glide(c.reduced() ? 0 : 260 + Math.abs(by) * 0.6, (k) => spin(from + by * k), then)
  }
  const pluck = (i: number) => { const t = Math.floor(((day[i][0] % P.WATCH) * 8) / P.WATCH), e = teeth[t - 1]; if (e) { e.classList.remove('hit'); void e.getBoundingClientRect(); e.classList.add('hit') } }
  const halt = () => { stop(); playing++; comb?.stop(); chip.textContent = label }
  async function play() {
    const mine = ++playing
    chip.textContent = 'Stop'
    const k0 = await kit!
    if (mine !== playing) return
    if (!k0) { halt(); return c.say('The music didn’t load. Reload to try again. You can still turn the disc.') }
    comb ??= new k0.Comb(audio)
    light(-1); c.say('Every note is a commit. Later in each three hours is higher.')
    const s = await comb.play(day.map((d) => d[0]))
    if (!s || mine !== playing) return
    if (!comb.live) c.say('Sound is unavailable. Watch the commits go by.')
    const hits = s.beats.slice(1, -1).map((b) => b.at)
    let k = -1, raf = 0
    const tick = () => {
      if (mine !== playing) return
      if (s.audible && !comb?.live) { halt(); return c.say('Playback interrupted. Press play to restart.') }
      const t = s.now()
      while (k + 1 < n && hits[k + 1] <= t) { k++; light(k); pluck(k) }
      if (!c.reduced()) spin(k0.minuteAt(s.beats, Math.max(0, t)))
      if (t < s.end) raf = requestAnimationFrame(tick); else { halt(); light(-1); spin(0); c.say(`That was ${n} commits. Which one mattered?`) }
    }
    raf = requestAnimationFrame(tick); stop = () => cancelAnimationFrame(raf)
  }
  let audio: AudioContext | null = null
  function keep() {
    const old = point, i = at < 0 ? FIRST : at === point ? (at + 1) % n : at
    seek(i, () => {
      if (old < 0) { point = i; light(i); mark.textContent = 'So did this one'; return c.say(`Marked. The point of the day was “${short(day[i][2], 42)}”`) }
      c.later(c.reduced() ? 0 : 320, () => c.refuse('A day gets one point. Not two.', () => { point = i; light(i); c.say(`So the point moved here: “${short(day[i][2], 48)}”`) }))
    })
  }
  const toy: Toy = {
    pose: () => P.punctum(c.zone()),
    layout() {
      kit ??= import('./comb.ts').catch(() => null)
      const z = c.zone(), { x, y, R, hub: h } = P.disk(z), k = P.comb(z)
      holes.forEach((e, i) => { const a = P.turnOf(day[i][0]), r = P.reach(day[i][0], R); e.setAttribute('cx', String(x + Math.cos(a) * r)); e.setAttribute('cy', String(y + Math.sin(a) * r)); e.setAttribute('r', String(Math.max(4, R * 0.036))) })
      hours.forEach((e, i) => { const a = P.turnOf(i * P.WATCH), r = R * 0.965; e.textContent = ['12', '3', '6', '9'][i % 4]; e.setAttribute('transform', `translate(${x + Math.cos(a) * r} ${y + Math.sin(a) * r}) rotate(${i * 45})`) })
      rotor.style.setProperty('--hour', `${clamp(R * 0.058, 9, 17)}px`)
      teeth.forEach((e, i) => { const t = k.teeth[i + 1]; for (const [a, v] of Object.entries({ x1: t.x1, y1: t.y, x2: t.x2, y2: t.y, 'stroke-width': k.t })) e.setAttribute(a, String(v)) })
      put(turner, x - R, y - R, R * 2, R * 2); put(hub, x - h * 0.86, y - h * 0.5, h * 1.72, h); hub.style.fontSize = `${clamp(h * 0.23, 11, Math.max(13.5, Math.min(26, h * 0.19)))}px`
      spin(turn)
    },
    act(key) {
      if (key === 'mark') return keep()
      if (chip.textContent !== label) { halt(); return c.say('Stopped.') }
      halt()
      try { audio ??= new AudioContext(); void audio.resume().catch(() => {}) } catch { audio = null }
      void play().catch(() => { if (c.here()) { halt(); c.say('Unable to play. You can still turn the disc.') } })
    },
    reset() { halt(); at = point = -1; turn = 0; mark.textContent = first; light(-1) },
  }
  const suspend = () => {
    if (chip.textContent !== label) { halt(); c.say('Stopped.') }
    else comb?.stop()
    void audio?.suspend().catch(() => {})
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspend() })
  window.addEventListener('pagehide', suspend)
  let last = { x: 0, y: 0 }, was = 0
  drag(turner, {
    cancel() { spin(at < 0 ? 0 : day[at][0]); light(at) },
    start(x, y) { c.interrupt(); if (chip.textContent !== label) c.say(''); halt(); last = { x, y } },
    move(x, y) {
      const o = P.disk(c.zone()); let d = Math.atan2(y - o.y, x - o.x) - Math.atan2(last.y - o.y, last.x - o.x)
      if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2
      last = { x, y }; was = turn; const by = (-d / (Math.PI * 2)) * P.DAY
      spin(turn + by)
      day.forEach(([m], i) => { const g = gap(m, was); if (by > 0 ? g > 0 && g <= by : g < 0 && g >= by) { light(i); pluck(i); if (comb) void kit!.then((q) => { if (q && c.here()) comb!.one(q.pitch(m)) }) } })
    },
    end(x, y, moved) {
      if (!moved) {        // a tap on a hole brings it round
        const o = P.disk(c.zone()); let best = -1, near = 26
        day.forEach(([m], i) => { const a = P.turnOf(m - turn), r = P.reach(m, o.R), d = Math.hypot(o.x + Math.cos(a) * r - x, o.y + Math.sin(a) * r - y); if (d < near) { near = d; best = i } })
        if (best >= 0) seek(best)
        return
      }
      seek(day.reduce((b, [m], i) => (Math.abs(gap(m, turn)) < Math.abs(gap(day[b][0], turn)) ? i : b), 0))
    },
  })
  turner.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]
    if (d && c.here()) { e.preventDefault(); e.stopPropagation(); seek(at < 0 ? (d > 0 ? 0 : n - 1) : (at + d + n) % n) }
  })
  return toy
}

// ── AURA ── a door that cares who is asking.
function aura(c: Ctx): Toy {
  const DOOR = 0.36
  let ball = 0, door = 0, asking = false
  const who = $(c, '.who'), done = $(c, '.done'), handle = $(c, '.ball')
  const ends = () => { const s = c.size(); return s.w > s.h && s.w > 1080 && s.h > 480 ? ([0, s.bottom] as const) : ([undefined, undefined] as const) }
  const chip = $(c, '[data-act="delete"]'), label = chip.textContent!
  const ask = (on: boolean) => { asking = on; chip.textContent = on ? 'Yes, delete it' : label }
  function through(text: string, said: string) {
    ball = 0.42; door = 1; c.pose(); toy.layout!()
    c.later(c.reduced() ? 0 : 300, () => { ball = 1; c.pose(); toy.layout!(); done.textContent = text; done.classList.add('on') })
    c.later(c.reduced() ? 0 : 1150, () => { door = 0; c.pose(); c.say(said) })
  }
  const stopped = (pdf: boolean) => c.refuse(pdf ? 'That was the PDF talking, not you.' : 'Deleting always gets a second question.', () => {
    ball = 0; if (pdf) c.say('It can suggest. Only you can say yes.'); else { ask(true); c.say('Are you sure? Then say so.') }
    c.pose(); toy.layout!()
  })
  const toy: Toy = {
    pose: () => P.aura(c.zone(), ball, door, ...ends()),
    layout() {
      const w = P.auraWall(c.zone(), ...ends())
      const wide = Math.max(w.r * 3, 118), at = w.start + (w.end - w.start) * ball
      put(handle, at - w.r, w.y - w.r, w.r * 2, w.r * 2)
      put(who, Math.max(4, at - wide / 2), w.y + w.r * 1.12, wide)
      put(done, Math.min(c.size().w - wide - 4, w.end - wide / 2), w.y - w.r * 1.12 - 28, wide)
    },
    act(key) {
      const was = asking
      ball = 0; door = 0; done.classList.remove('on')
      if (key === 'delete' && was) { ask(false); who.textContent = 'You, twice'; return through('Reminder deleted', 'Deleted, because you said it twice.') }
      ask(false)
      who.textContent = key === 'pdf' ? 'A PDF' : 'You'
      if (key === 'you') return through('Reminder at 16:00', 'You asked, and it was clear. Done, with an undo.')
      c.pose(); toy.layout!()
      c.later(c.reduced() ? 0 : 260, () => { ball = DOOR; c.pose(FEEL.slam); toy.layout!() })
      c.later(c.reduced() ? 0 : 520, () => stopped(key === 'pdf'))
    },
    reset() { ball = 0; door = 0; ask(false); who.textContent = 'A PDF'; done.classList.remove('on') },
  }
  const drop = drag(handle, {
    cancel() { ball = 0; c.pose(); toy.layout!() },
    start() { c.interrupt(); ask(false); door = 0; ball = 0; done.classList.remove('on'); who.textContent = 'A PDF' },
    move(x) {
      const w = P.auraWall(c.zone(), ...ends())
      ball = clamp((x - w.start) / (w.end - w.start), 0, DOOR); c.pose(FEEL.hold); toy.layout!()
      if (ball >= DOOR) { drop(); stopped(true) }
    },
    end() { if (ball < DOOR) { ball = 0; c.pose(); toy.layout!(); c.say('Push harder. All the way to the door.') } },
  })
  return toy
}

// ── Slate ── a book you can add to and an eraser that doesn’t work.
function slate(c: Ctx): Toy {
  let at: { x: number; y: number } | undefined, worn = [0, 0, 0], fixed = false, last = 0
  const rows = $$(c, '.entry'), rubber = $(c, '.rubber'), fix = $(c, '.fix')
  const wear = () => rows.forEach((r, i) => r.style.setProperty('--worn', String(worn[i])))
  const no = () => c.refuse('What’s written stays written.', () => { at = undefined; worn = [0, 0, 0]; wear(); c.pose(); toy.layout!(); c.say('Got it wrong? Add a correction underneath.') })
  const toy: Toy = {
    pose() { const s = c.size(); const z = c.zone(); return P.slate(z, at, z.x > s.w * 0.25 ? z.x - 14 : -40, s.w + 40) },
    layout() {
      const z = c.zone(), g = P.slateRows(z), home = P.eraserHome(z), r = home.r
      rows.forEach((e, i) => put(e, z.x, g.rows[i], z.w, g.h))
      const p = at ?? home
      put(rubber, p.x - r, p.y - r, r * 2, r * 2)
      fix.hidden = !fixed
    },
    act(key) {
      at = undefined; worn = [0, 0, 0]; wear(); c.pose()
      if (key === 'fix') { fixed = true; toy.layout!(); return c.say('Both lines stay: the mistake, and who fixed it.') }
      if (c.reduced()) return no()
      let t = 0
      c.stage.drive = (dt) => {
        const z = c.zone(), g = P.slateRows(z)
        t += dt; at = { x: z.x + z.w * (0.3 + 0.16 * Math.sin(t * 11)), y: g.rows[0] + g.h / 2 }
        worn[0] = Math.min(1, t / 0.9); wear(); c.pose(FEEL.move); toy.layout!()
        if (t < 0.9) return true
        no(); return false
      }
      c.stage.wake()
    },
    reset() { at = undefined; worn = [0, 0, 0]; fixed = false; wear() },
  }
  const drop = drag(rubber, {
    cancel() { at = undefined; worn = [0, 0, 0]; wear(); c.pose(); toy.layout!() },
    start(x) { c.interrupt(); last = x },
    move(x, y) {
      at = { x, y }; c.pose(FEEL.hold); toy.layout!()
      const g = P.slateRows(c.zone()), i = g.rows.findIndex((r) => y > r && y < r + g.h)
      if (i >= 0) { worn[i] = Math.min(1, worn[i] + Math.abs(x - last) / Math.min(700, c.zone().w * 0.9)); wear() }
      last = x
      if (i >= 0 && worn[i] >= 1) { drop(); no() }
    },
    end(_x, _y, moved) { if (moved) { at = undefined; worn = [0, 0, 0]; wear(); c.pose(); toy.layout!(); c.say('Rub harder. It won’t help.') } },
  })
  return toy
}

// ── This site ── not a toy: a real search over the facts on file, which refuses when none of them covers the question.
function ask(c: Ctx): Toy {
  type Kit = { find: (q: string) => import('../lib/ask.ts').Answer }
  let kit: Promise<Kit | null> | undefined, hits: import('../data/facts.ts').Fact[] = [], shown = 0, turnNo = 0, stamped = 0
  const card = $(c, '.card'), q = $(c, '.card .q'), a = $(c, '.card .a'), s = $(c, '.card .s'), next = $(c, '.card .link'), form = c.el.querySelector('form')!, input = form.querySelector('input')!
  const rest = [q.textContent!, a.textContent!] as const
  const load = () => (kit ??= Promise.all([import('../data/facts.ts'), import('../lib/ask.ts')]).then(([f, l]) => ({ find: l.build(f.facts) })).catch(() => null))
  function fit() {        // the longest fact and the shortest one both fill the card
    if (!c.here()) return
    const { front: f } = P.cards(c.zone()), room = f.w * 0.88 * Math.max(40, f.h - (hits.length ? 92 : 64))
    for (let z = Math.max(11, Math.min(f.w * 0.08, 46, Math.sqrt(room / (a.textContent!.length * 0.62)))); z >= 10.5; z *= 0.94) { a.style.fontSize = `${z.toFixed(1)}px`; if (card.scrollHeight <= card.clientHeight + 1) break }
  }
  function fill(head: string, text: string, source: string) {
    q.textContent = head; a.textContent = text; s.textContent = source; next.hidden = hits.length < 2; next.textContent = next.hidden ? 'Next card' : `Next card, ${(shown + 1) % hits.length + 1} of ${hits.length}`; fit()
  }
  async function put_(question: string) {
    if (!c.here()) return
    c.interrupt()
    hits = []; next.hidden = true
    const mine = ++turnNo, say = question.trim()
    if (!say) return c.say('Type a question first, or press one of these.')
    const loaded = await load()
    if (mine !== turnNo || !c.here()) return
    if (!loaded) { kit = undefined; return c.say('Search didn’t load. Reload or read the Facts page.') }
    const r = loaded.find(say)
    hits = []; stamped = 0; c.pose()
    if (!r.ok) return c.later(c.reduced() ? 0 : 240, () => c.refuse(r.missing ? `Nothing on file about “${r.missing.slice(0, 32)}${r.missing.length > 32 ? "…" : ""}”. It won’t guess.` : 'Nothing on file covers that. It won’t guess.', () => {
      if (r.near) fill('Not an answer. The closest card:', r.near.t, 'From: ' + r.near.s); else fill(rest[0], rest[1], '')
      c.say('Try other words, or ask me yourself on LinkedIn.')
    }))
    hits = r.hits; shown = 0
    c.later(c.reduced() ? 0 : 200, () => { stamped = 1; c.pose(); fill(say, hits[0].t, 'From: ' + hits[0].s); c.say('That’s on file. Try to catch it out.') })
  }
  const toy: Toy = {
    pose: () => P.ask(c.zone(), stamped),
    layout() {
      void load()
      const { front: f } = P.cards(c.zone())
      put(card, f.x - f.w / 2, f.y - f.h / 2, f.w, f.h, f.rot); card.style.fontSize = `${f.w / 100}px`; fit()
    },
    act(key) {
      if (key === 'turn') { if (hits.length < 2) return; shown = (shown + 1) % hits.length; return fill(q.textContent!, hits[shown].t, 'From: ' + hits[shown].s) }
      const text = $(c, `.chips [data-act="${key}"]`).textContent!
      input.value = text; void put_(text)
    },
    reset() { turnNo++; hits = []; stamped = 0; input.value = ''; fill(rest[0], rest[1], '') },
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); input.blur(); void put_(input.value) })
  return toy
}

export const machines: Record<Id, (c: Ctx) => Toy> = { rag, north, cortex, seo, punctum, aura, slate, ask }
