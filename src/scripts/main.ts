// One screen, ten posters. This file owns moving between them, the refusal, the index, the notes panel and the word on the
// first and last poster. The machines are in machines.ts and the rubber is in stage.ts.
import { no, ring, spin, tile, type Box } from '../lib/shapes.ts'
import { INKS, ORDER } from '../lib/scenes.ts'
import type { Scene } from '../lib/poses.ts'
import { FEEL, Stage } from './stage.ts'
import { machines } from './machines.ts'
import { type Ctx, type Toy, cancelDrag, drag } from './toy.ts'

const app = document.getElementById('app')!
const one = <T extends Element = HTMLElement>(s: string, from: ParentNode = document) => from.querySelector<T>(s)!
const each = <T extends Element = HTMLElement>(s: string, from: ParentNode = document) => [...from.querySelectorAll<T>(s)]
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const reduced = () => calm.matches
const stage = new Stage(one<SVGSVGElement>('#stage'), reduced)
const sections = new Map(ORDER.map((id) => [id, document.getElementById(id)!]))
const links = new Map(ORDER.map((id) => [id, each<HTMLAnchorElement>(`#nav a[href="#${id}"], #index a[href="#${id}"]`)]))
const why = one('#why'), theme = one<HTMLMetaElement>('meta[name=theme-color]'), ground = one('#ground')
const sheet = one<HTMLDialogElement>('#sheet'), index = one<HTMLDialogElement>('#index'), open = () => sheet.open || index.open
const chrome = each('.chrome'), bar = { pic: one('#bar .pic use'), now: one('#bar .now'), count: one('#bar .count'), prev: one('#bar [data-step="-1"]'), next: one('#bar [data-step="1"]') }
const nameOf = (id: Scene) => one('span', links.get(id)![0]).textContent!

let now: Scene = 'cover'
const timers = new Set<number>()
function later(ms: number, fn: () => void) {
  if (ms <= 0) return fn()
  const id = window.setTimeout(() => { timers.delete(id); fn() }, ms)
  timers.add(id)
}
const clearTimers = () => { timers.forEach((id) => clearTimeout(id)); timers.clear() }
function interrupt() {
  if (release) return
  clearTimers(); stage.drive = null
}

// Asking the browser where things are is slow while a page is turning, so every answer is kept until something resizes.
const kept = new Map<string, unknown>()
const keep = <T>(key: string, ask: () => T) => { if (!kept.has(key)) kept.set(key, ask()); return kept.get(key) as T }
const foot = () => keep('foot', () => one('#nav').offsetHeight || one('#bar').offsetHeight)
const size = () => keep('size', () => ({ w: app.clientWidth, h: app.clientHeight, top: one('#top').offsetHeight, bottom: app.clientHeight - foot() }))
const zoneOf = (id: Scene): Box => keep(id, () => {
  const r = one('.zone', sections.get(id)!).getBoundingClientRect(), a = app.getBoundingClientRect()
  return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height }
})

// ── who has said no so far ────────────────────────────────────────────────────────────────────────────────────────
const told = new Set<string>()
try { for (const id of JSON.parse(sessionStorage.getItem('no') || '[]')) if (typeof id === 'string' && Object.hasOwn(machines, id)) told.add(id) } catch {}   // storage can be blocked or stale
const total = Object.keys(machines).length
function count() {
  for (const id of told) {
    for (const a of links.get(id as Scene)!) one('i', a).hidden = false
    one('[data-more]', sections.get(id as Scene)!).textContent = 'See the code that said no'
  }
  const n = told.size
  one('#tally').textContent = n === 0 ? `You haven’t been told no yet. There are ${total} chances.` : n < total ? `You’ve been told no by ${n} of ${total}. This one won’t.` : `All ${total} have told you no. This one won’t.`
}

// ── the refusal ───────────────────────────────────────────────────────────────────────────────────────────────────
let release: (() => void) | null = null                      // set while a NO is up; calling it ends the NO
const word = () => {
  const s = size(), pad = Math.min(s.w, s.h) * 0.045
  return no({ x: pad, y: pad, w: s.w - pad * 2, h: s.bottom - why.offsetHeight - 28 - pad * 1.3 })
}
function refuse(id: Scene, reason: string, say: (t: string) => void, after?: () => void) {
  if (release || now !== id) return
  cancelDrag(); clearTimers(); stage.drive = null; stage.press = null
  why.textContent = reason; app.classList.add('no')
  stage.to(word(), FEEL.slam)
  later(reduced() ? 0 : 150, () => stage.shake(Math.min(size().w * 0.035, 46)))
  navigator.vibrate?.([30, 50, 30])
  told.add(id); try { sessionStorage.setItem('no', JSON.stringify([...told])) } catch {}
  release = () => {
    release = null; removeEventListener('pointerdown', skip, true); removeEventListener('keydown', skip, true)
    app.classList.remove('no'); clearTimers(); count()
    say(reason)
    after?.()
    toys.get(id)?.layout?.()
    if (now === id) stage.to(pose(id))
  }
  later(1900, release)
  later(450, () => { addEventListener('pointerdown', skip, true); addEventListener('keydown', skip, true) })   // anyone in a hurry may move on
}
const skip = () => release?.()

// ── the machines ──────────────────────────────────────────────────────────────────────────────────────────────────
const toys = new Map<Scene, Toy>()
for (const [id, make] of Object.entries(machines) as [Scene, (c: Ctx) => Toy][]) {
  const el = sections.get(id)!, line = one('.say', el), prompt = line.textContent!
  const say = (t: string) => { line.textContent = t }
  const ctx: Ctx = {
    el, marks: one('.marks', el), extra: one<SVGGElement>(`#x-${id}`), stage, size, reduced, interrupt, later, say,
    zone: () => zoneOf(id), here: () => now === id && !release,
    refuse: (reason, after) => refuse(id, reason, say, after),
    pose: (feel = FEEL.move) => { if (now === id && !release) stage.to(toy.pose(), feel) },
  }
  const toy = make(ctx), reset = toy.reset
  toy.reset = () => { reset(); say(prompt) }
  toys.set(id, toy)
  el.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-act]')
    if (b && !release && now === id) { cancelDrag(); interrupt(); toy.act(b.dataset.act!) }
  })
}

// ── the word on the first and last poster ─────────────────────────────────────────────────────────────────────────
let angle = Math.PI, spinTo = Math.PI
function pose(id: Scene) {
  if (id === 'cover') return no(zoneOf(id))
  if (id === 'on') { const z = zoneOf(id); return spin(no(z), z.x + z.w / 2, z.y + z.h / 2, angle) }
  return toys.get(id)!.pose()
}
/** On the last poster NO turns half a circle and reads ON. */
function flip(from: number) {
  angle = from; spinTo = Math.PI
  if (reduced()) { angle = spinTo; return stage.to(pose('on')) }
  let speed = 0
  stage.drive = (dt) => {
    speed += ((spinTo - angle) * 46 - speed * 8.6) * dt; angle += speed * dt
    stage.to(pose('on'), FEEL.hold)
    return Math.abs(spinTo - angle) > 0.002 || Math.abs(speed) > 0.01
  }
  stage.wake()
}
for (const id of ['cover', 'on'] as const) {
  const pad = one('.grab', sections.get(id)!)
  const reach = () => Math.min(zoneOf(id).w, zoneOf(id).h) * 0.5
  let from = { x: 0, y: 0 }, a0 = 0, start = 0
  const turnOf = (x: number, y: number) => { const z = zoneOf('on'); return Math.atan2(y - z.y - z.h / 2, x - z.x - z.w / 2) }
  pad.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || pad.classList.contains('held') || reduced()) return
    const a = app.getBoundingClientRect()
    stage.press = { x: e.clientX - a.left, y: e.clientY - a.top, r: reach() * 0.62, dx: 0, dy: 0, hold: false }; stage.wake()
  })
  pad.addEventListener('pointerleave', () => { if (stage.press && !stage.press.hold) { stage.press = null; stage.wake() } })
  drag(pad, {
    cancel() { stage.press = null; if (now === id) { if (id === 'on') angle = Math.PI; stage.to(pose(id)) } },
    start(x, y) { interrupt(); from = { x, y }; stage.press = null; stage.drive = null; a0 = turnOf(x, y); start = angle },
    move(x, y) {
      if (id === 'on') { angle = start + turnOf(x, y) - a0; return stage.to(pose('on'), FEEL.hold) }
      if (reduced()) return
      const far = Math.hypot(x - from.x, y - from.y), give = 1 / (1 + far / 420)       // the harder the pull, the less it gives
      stage.press = { ...from, r: reach() * 1.1, dx: (x - from.x) * give, dy: (y - from.y) * give, hold: true }; stage.wake()
    },
    end(_x, _y, moved) {
      stage.press = null
      if (now !== id) return
      if (id === 'on') { while (angle > Math.PI * 2) angle -= Math.PI * 2; while (angle < 0) angle += Math.PI * 2; return flip(moved ? angle : angle - Math.PI * 2) }
      stage.to(pose('cover'), FEEL.move); stage.shake(Math.min(size().w * 0.02, 26)); stage.wake()
    },
  })
}

// ── moving between posters ────────────────────────────────────────────────────────────────────────────────────────
const title = document.title
/** Recolours only what lies outside the posters. A new sheet of ground fades in over whatever is there. */
function paint(id: Scene) {
  const k = INKS[id]
  stage.paint(k)
  for (const e of chrome) { e.style.setProperty('--ink', k.ink); e.style.setProperty('--ground', k.ground) }
  document.documentElement.style.background = theme.content = k.ground
  const sheet = document.createElement('i'), below = () => { while (sheet.previousSibling) sheet.previousSibling.remove() }
  sheet.style.background = k.ground; ground.append(sheet)
  if (reduced() || ground.childElementCount === 1) return below()
  sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' }).finished.then(below, () => {})
}
function show(id: Scene, on: boolean) {
  const s = sections.get(id)!
  s.inert = !on; s.classList.toggle('here', on); if (on) s.classList.add('ready')
  for (const a of links.get(id)!) if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current')
}
function go(id: Scene, how: 'push' | 'replace' | 'none' = 'push', first = false) {
  if (id === now && !first) return
  release?.(); cancelDrag(); clearTimers(); opening = 0; swipe = false; stage.drive = null; stage.press = null
  const moveFocus = sections.get(now)!.contains(document.activeElement)
  toys.get(now)?.reset()
  if (first) for (const k of ORDER) show(k, k === id); else { show(now, false); show(id, true) }
  now = id; app.dataset.scene = id
  if (moveFocus) one("h1,h2", sections.get(id)!).focus({ preventScroll: true })
  paint(id)
  const i = ORDER.indexOf(id)
  bar.pic.setAttribute('href', '#p-' + id); bar.now.textContent = nameOf(id); bar.count.textContent = `${i + 1} of ${ORDER.length}`
  for (const [b, k, way] of [[bar.prev, i - 1, 'Previous'], [bar.next, i + 1, 'Next']] as const) { b.setAttribute('aria-disabled', String(!ORDER[k])); b.setAttribute('aria-label', ORDER[k] ? `${way}: ${nameOf(ORDER[k])}` : way) }
  document.title = id === 'cover' ? title : `${one('h2', sections.get(id)!).dataset.name}, Rakshak D`
  const url = id === 'cover' ? location.pathname : '#' + id
  if (how === 'push') history.pushState(null, '', url); else if (how === 'replace') history.replaceState(null, '', url)
  toys.get(id)?.reset(); toys.get(id)?.layout?.()
  if (first && id === 'cover' && !reduced()) {       // the site opens by saying it
    const s = size(), t = Math.min(s.w, s.h) * 0.12, g = s.w / 5, y = s.h + t * 2
    stage.to({ a: tile(g, y, t, t * 3, 0.5), b: tile(g * 2, y, t, t * 3, -0.4), c: tile(g * 3, y, t, t * 3, 0.9), ...ring(g * 4, y, t, t * 0.4) })
    later(140, () => stage.to(pose('cover'), { k: 210, c: 21 })); later(620, () => stage.shake(Math.min(s.w * 0.02, 26)))
    opening = performance.now() + 700
    return
  }
  if (id === 'on') { count(); first ? stage.to(pose('on')) : (angle = 0, stage.to(pose('on'), FEEL.move), later(reduced() ? 0 : 520, () => flip(0))) } else stage.to(pose(id), FEEL.move)
}
const step = (d: number) => { const i = ORDER.indexOf(now) + d; if (i >= 0 && i < ORDER.length) go(ORDER[i], 'replace') }
const OLD: Record<string, Scene> = { about: 'on', top: 'cover', sources: 'on' }     // links to the previous site still work
const fromHash = (): Scene => { const h = location.hash.slice(1); return ORDER.includes(h as Scene) ? (h as Scene) : Object.hasOwn(OLD, h) ? OLD[h] : 'cover' }

document.addEventListener('click', (e) => {
  const t = e.target as Element, a = t.closest<HTMLAnchorElement>('a[href^="#"]')
  if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    const id = a.getAttribute('href')!.slice(1)
    if (ORDER.includes(id as Scene)) { e.preventDefault(); sheet.close(); index.close(); go(id as Scene) }
  }
  const turn = t.closest<HTMLElement>('[data-step]')
  if (turn) step(Number(turn.dataset.step))
  if (t.closest('[data-index]')) { release?.(); cancelDrag(); one('[data-index]').focus(); index.showModal(); one('[aria-current]', index).scrollIntoView({ block: 'nearest' }) }
  const more = t.closest<HTMLElement>('[data-more]')
  if (more && !release) {
    cancelDrag()
    for (const x of each('article', sheet)) x.hidden = x.dataset.d !== more.dataset.more
    sheet.setAttribute('aria-labelledby', 'd-' + more.dataset.more)
    more.focus()                                         // Safari doesn't focus a clicked button, so closing would lose the place
    sheet.showModal(); sheet.scrollTop = 0
  }
  if (t === sheet || t.closest('[data-close]')) t.closest('dialog')!.close()
})
addEventListener('popstate', () => { sheet.close(); index.close(); go(fromHash(), 'none') })
addEventListener('hashchange', () => go(fromHash(), 'none'))
addEventListener('keydown', (e) => {
  if (open() || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || (e.target as Element).closest?.('input')) return
  const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]
  if (d && !tall()) { e.preventDefault(); step(d) } else if (d && e.key.startsWith('Arrow')) step(d)
})
/** True when the window is too small for a poster and the page scrolls instead. Then scrolling is left alone. */
const tall = () => document.documentElement.scrollHeight > innerHeight + 2
let sum = 0, quiet = 0, wait = 0
addEventListener('wheel', (e) => {
  if (open() || e.ctrlKey || tall() || (window.visualViewport?.scale ?? 1) > 1) return
  const t = performance.now(), d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
  if (t - quiet > 160) sum = 0
  quiet = t
  if (t < wait) return
  sum += d * (e.deltaMode === 1 ? 30 : 1)
  if (Math.abs(sum) > 60) { step(Math.sign(sum)); sum = 0; wait = t + 850 }
}, { passive: true })
// A swipe turns the page. On the big letters, where a finger also pulls and turns, only a flick does: a finger that is
// still moving fast on average when it lifts. Judged by speed, not by time, so a busy phone doesn’t swallow it.
let sx = 0, sy = 0, began = 0, swipe = false, flick = false
addEventListener('touchstart', (e) => {
  const t = e.target as Element
  flick = !!t.closest('.grab'); swipe = e.touches.length === 1 && !open() && (window.visualViewport?.scale ?? 1) <= 1 && (flick || !t.closest('[data-grab], .chrome, input'))
  sx = e.touches[0].clientX; sy = e.touches[0].clientY; began = e.timeStamp
}, { passive: true })
addEventListener('touchcancel', () => { swipe = false }, { passive: true })
addEventListener('blur', () => { swipe = false; cancelDrag() })
addEventListener('touchend', (e) => {
  if (!swipe || open() || e.touches.length || !e.changedTouches.length) return
  swipe = false
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy
  if (flick && Math.hypot(dx, dy) / (e.timeStamp - began) < 0.34) return          // pixels per millisecond
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1)
  else if (!tall() && Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx) * 1.4) step(dy < 0 ? 1 : -1)
}, { passive: true })

// ── start ─────────────────────────────────────────────────────────────────────────────────────────────────────────
let opening = 0, settling = 0
/** The window changed or the font arrived: put everything where it belongs now, including a NO that is on screen. */
const settle = () => {
  kept.clear()
  clearTimeout(settling)
  if (performance.now() < opening) { settling = window.setTimeout(settle, 750); return }
  app.style.setProperty('--headh', one('main').offsetTop + 'px'); app.style.setProperty('--navh', foot() + 'px')
  toys.get(now)?.layout?.()
  stage.to(release ? word() : pose(now)); stage.snap()
}
/** Only the free area moved, because a line of text grew or shrank: follow it. */
const drift = () => { kept.clear(); if (release || performance.now() < opening) return; toys.get(now)?.layout?.(); stage.to(pose(now)) }
const watch = new ResizeObserver((all) => {
  if (all.some((e) => e.target === app)) return settle()
  const ids = all.map((e) => e.target.closest('.scene')!.id)
  if (ids.includes(now)) drift(); else ids.forEach((id) => kept.delete(id))
})
watch.observe(app); for (const s of sections.values()) watch.observe(one('.zone', s))
calm.addEventListener('change', () => {
  if (!reduced()) return
  opening = 0; stage.press = null
  if (now === 'on') { stage.drive = null; angle = Math.PI }
  settle()
})
document.fonts?.ready.then(settle)
go(fromHash(), 'none', true)
/** Lays out the other posters one at a time, so the first turn of each page is as quick as the second. */
const idle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 120))
const ready = () => { const s = [...sections.values()].find((s) => !s.classList.contains('ready')); if (s) { s.classList.add('ready'); idle(ready) } }
setTimeout(() => idle(ready), 1600)
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('warm')))      // the first poster is simply there; only later ones fade
count()
