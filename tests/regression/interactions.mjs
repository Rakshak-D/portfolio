// Interaction audit in a real browser: what is actually under the pointer at every control, touch target sizes,
// keyboard focus (visible, reachable, not hidden behind the sticky bar), Chad against controls.
//   node tests/regression/interactions.mjs        (needs the preview on :4322; Chrome)
import { chromium } from 'playwright'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const fails = [], notes = []; let checks = 0
const ok = (c, m) => { checks++; if (!c) { fails.push(m); console.log('  FAIL', m) } }
const note = (m) => { notes.push(m); console.log('  note', m) }

const SEL = 'a[href], button, input, select, textarea, summary, [tabindex="0"], [role="button"]'
// controls that are legitimately not hittable at a given time (closed dialogs, skip link until focused, visually hidden)
const hittable = `(el) => { const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[hidden], [inert], dialog:not([open]), details:not([open]) > :not(summary)')) return false; if (el.classList.contains('skip')) return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && !el.closest('.sr') }`

async function ready(page) {
  await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(1500)
  const H = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < H; y += 700) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(35) }
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300)
}

// ───── 1 · hit testing at the centre of every control, at three heights in the viewport ─────
async function hitTest(page, label) {
  const count = await page.evaluate(([sel, h]) => { const test = eval(h); return [...document.querySelectorAll(sel)].filter(test).length }, [SEL, hittable])
  let bad = 0
  for (let i = 0; i < count; i++) {
    for (const where of ['middle', 'upper', 'lower']) {
      const r = await page.evaluate(([sel, h, i, where]) => {
        const test = eval(h); const el = [...document.querySelectorAll(sel)].filter(test)[i]
        if (!el) return null
        const rect0 = el.getBoundingClientRect()
        const want = where === 'middle' ? innerHeight / 2 : where === 'upper' ? 150 : innerHeight - 150
        // controls taller than the viewport band are tested at their own top/bottom edge instead
        scrollTo({ top: scrollY + rect0.top + Math.min(rect0.height, 60) / 2 - want, behavior: 'instant' })
        const r = el.getBoundingClientRect()
        const x = Math.min(innerWidth - 2, Math.max(2, r.left + Math.min(r.width, 200) / 2)), y = r.top + Math.min(r.height, 60) / 2
        if (y < 0 || y > innerHeight) return { skip: true }
        const hit = document.elementFromPoint(x, y)
        const good = hit && (el === hit || el.contains(hit) || hit.contains(el) || el.closest('label')?.contains(hit))
        const desc = (e) => e ? `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''}` : 'null'
        return { good, el: desc(el) + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30) + '"', hit: desc(hit), y: Math.round(y) }
      }, [SEL, hittable, i, where])
      if (!r || r.skip) continue
      if (!r.good) { bad++; ok(false, `${label}: ${r.el} at the ${where} of the viewport (y=${r.y}) is covered by ${r.hit}`) }
    }
  }
  ok(true, 'x'); console.log(`  ${label}: ${count} controls hit-tested at 3 heights, ${bad} covered`)
}

// ───── 2 · touch target sizes ─────
async function targets(page, label) {
  const small = await page.evaluate(([sel, h]) => {
    const test = eval(h); const out = []
    for (const el of document.querySelectorAll(sel)) {
      if (!test(el)) continue
      const r = el.getBoundingClientRect()
      // inline links inside running text are exempt (WCAG 2.5.8); so is anything that is just a skip/visually hidden control
      const inline = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.closest('p, li, figcaption, dd, td')
      if (inline) continue
      if (el.classList.contains('cite-n')) { // its hit area is a ::after that reaches 9px / 6px beyond the box: prove it by hitting just outside
        el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r2 = el.getBoundingClientRect()
        const x = r2.left - 4, y = r2.top - 6; const hit = document.elementFromPoint(x, y)
        if (hit !== el) out.push({ t: 'under24', el: 'cite marker whose enlarged hit area does not reach (' + Math.round(x) + ',' + Math.round(y) + ') → ' + (hit ? hit.tagName : 'null'), w: Math.round(r.width), h: Math.round(r.height) })
        continue
      }
      if (r.width < 24 || r.height < 24) out.push({ t: 'under24', el: el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24) + '"', w: Math.round(r.width), h: Math.round(r.height) })
      else if (r.width < 44 || r.height < 44) out.push({ t: 'under44', el: el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24) + '"', w: Math.round(r.width), h: Math.round(r.height) })
    }
    return out
  }, [SEL, hittable])
  for (const s of small.filter((x) => x.t === 'under24')) ok(false, `${label}: touch target under 24x24 CSS px: ${s.el} ${s.w}x${s.h}`)
  const u44 = small.filter((x) => x.t === 'under44')
  console.log(`  ${label}: ${u44.length} controls between 24 and 44 px${u44.length ? ': ' + u44.slice(0, 12).map((s) => `${s.el} ${s.w}x${s.h}`).join('; ') : ''}`)
  return u44
}

// ───── 3 · keyboard: tab through everything ─────
async function keyboard(page, label) {
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300)
  await page.evaluate(() => document.activeElement?.blur())
  const stops = []
  for (let i = 0; i < 700; i++) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(18)
    // the page scrolls smoothly to the new focus: judge where it comes to rest, not where it starts
    await page.evaluate(() => new Promise((done) => { let last = -1, same = 0; const t = setInterval(() => { if (Math.abs(scrollY - last) < 0.5) { if (++same >= 3) { clearInterval(t); done() } } else same = 0; last = scrollY }, 30); setTimeout(() => { clearInterval(t); done() }, 1500) }))
    const s = await page.evaluate(() => {
      const el = document.activeElement
      if (!el || el === document.body) return null
      const cs = getComputedStyle(el), r = el.getBoundingClientRect()
      const bar = document.querySelector('.topbar-in')?.getBoundingClientRect().bottom ?? 0
      const bottom = document.querySelector('.bottombar')?.getBoundingClientRect()
      const barTop = bottom && getComputedStyle(document.querySelector('.bottombar')).display !== 'none' ? bottom.top : innerHeight
      const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== 'none')
      return {
        idx: [...document.querySelectorAll('*')].indexOf(el),
        el: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + '.' + String(el.className).split(' ')[0] + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24) + '"',
        top: r.top, bottom: r.bottom, x: r.left, w: r.width, h: r.height, ring, focusVisible: el.matches(':focus-visible'), bar, barTop, inDialog: !!el.closest('dialog'), y: r.top + scrollY, tag: el.tagName,
        vh: innerHeight, visible: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden', inBar: !!el.closest('.topbar, .skip') || el.classList.contains('skip'),
      }
    })
    if (!s) continue
    if (stops.length > 3 && stops.some((x) => x.idx === s.idx)) break // came round to a control already visited
    stops.push(s)
  }
  const seen = new Set()
  let behindBar = 0, noRing = 0
  for (const s of stops) {
    if (seen.has(s.idx)) continue; seen.add(s.idx)
    if (!s.visible) { ok(false, `${label}: focus landed on an invisible element: ${s.el}`); continue }
    if (!s.ring) { noRing++; ok(false, `${label}: no focus indicator on ${s.el}`) }
    if (s.top < s.bar - 1 && s.bottom > 0 && !s.inBar) { behindBar++; ok(false, `${label}: ${s.el} is focused but sits under the top bar (top ${Math.round(s.top)} < ${Math.round(s.bar)})`) }
    // the phone's bar along the bottom: a focused control may not disappear behind it
    if (s.barTop < s.vh && s.top >= s.barTop - 1 && !s.inBar && !s.inDialog && !/bb-|chad/.test(s.el)) { behindBar++; ok(false, `${label}: ${s.el} is focused but hidden behind the bottom bar (top ${Math.round(s.top)} >= ${Math.round(s.barTop)})`) }
  }
  // reading order: the vertical position of focus stops may only go back to the top once (the wrap-around), never jump backwards in the page
  let back = 0
  const ordered = stops.filter((s) => !s.inDialog && !/topbar|brand|topnav|ghost|solid|chad/.test(s.el))
  // (a move to another column may legitimately go back up the page, so only jumps within a column count)
  for (let i = 1; i < ordered.length; i++) if (ordered[i].y < ordered[i - 1].y - 400 && Math.abs(ordered[i].x - ordered[i - 1].x) < 250) { back++; console.log(`    order: ${ordered[i - 1].el} (y ${Math.round(ordered[i - 1].y)}) -> ${ordered[i].el} (y ${Math.round(ordered[i].y)})`) }
  ok(back === 0, `${label}: focus order jumps backwards ${back} times within a column`)
  console.log(`  ${label}: ${seen.size} distinct focus stops, ${noRing} without a visible indicator, ${behindBar} hidden under the bar, ${back} backwards jumps`)
  return stops
}

// ───── 4 · Chad against controls ─────
async function chad(page, label) {
  const H = await page.evaluate(() => document.documentElement.scrollHeight)
  let overlaps = 0, samples = 0
  for (let y = 0; y < H; y += 450) {
    await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); await page.waitForTimeout(420)
    const o = await page.evaluate(([sel, h]) => {
      const test = eval(h)
      const hit = document.querySelector('.chad-hit')?.getBoundingClientRect(); if (!hit) return null
      const bad = []
      for (const el of document.querySelectorAll(sel)) {
        if (!test(el) || el.closest('.chad, .track, .bottombar, .topbar')) continue
        const r = el.getBoundingClientRect()
        const w = Math.min(hit.right, r.right) - Math.max(hit.left, r.left), v = Math.min(hit.bottom, r.bottom) - Math.max(hit.top, r.top)
        if (w > 2 && v > 2) bad.push(el.tagName.toLowerCase() + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24) + '" ' + Math.round(w) + 'x' + Math.round(v))
      }
      return bad
    }, [SEL, hittable])
    if (!o) continue
    samples++
    if (o.length) { overlaps++; ok(false, `${label}: Chad overlaps ${o.join(', ')} at scroll ${y}`) }
  }
  console.log(`  ${label}: Chad checked against every control at ${samples} scroll positions, ${overlaps} overlaps`)
}

// ───── run ─────
console.log('desktop 1440x900')
let ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
let page = await ctx.newPage()
const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
await ready(page)
await hitTest(page, 'desktop')
await targets(page, 'desktop')
await keyboard(page, 'desktop')
await chad(page, 'desktop')
ok(errors.length === 0, `console errors: ${errors.join(' | ')}`)
await ctx.close()

for (const [w, h, nm] of [[390, 844, 'phone-390'], [320, 640, 'phone-320'], [844, 390, 'phone-landscape']]) {
  console.log(nm)
  ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })
  page = await ctx.newPage()
  await ready(page)
  if (nm === 'phone-390') { await hitTest(page, nm); await keyboard(page, nm) }
  await targets(page, nm)
  await chad(page, nm)
  await ctx.close()
}
await browser.close()
console.log(`\ninteractions: ${checks - fails.length}/${checks} checks passed`)
process.exit(fails.length ? 1 : 0)
