// Layout detectors for the defects that functional tests and contrast checks cannot see, and proof that they work.
//   node tests/visual/layout-checks.mjs                      clean page, several widths (must find nothing)
//   node tests/visual/layout-checks.mjs --fixtures           every detector must catch a page broken on purpose
//   ENGINE=firefox node tests/visual/layout-checks.mjs       another engine (chromium by default)
//
// What each detector looks for, measured from the rendered layout, not from the source:
//   text-over-image    text that is not part of a screenshot, demonstration or canvas but is drawn over it
//   note-collision     a margin source note whose box touches a screenshot, demonstration or another note
//   duplicate-note     the same source printed twice in the margin of one chapter
//   perforation-text   a chapter's dotted perforation line crossing a piece of text
//   orphan-mark        a source number, arrow, unit or one short word alone on the last line of a block
//   arrow-alone        an arrow or external-link mark wrapped away from the word it belongs to
//   tiny-text          rendered text under 11 CSS px
//   page-overflow      the page scrolls sideways
//   empty-slab         a coloured plate or title card with no content or no ink
//   ticket-tear        an achievement ticket whose punched bites are not centred on its tear line
import { chromium, firefox, webkit } from 'playwright'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const engine = process.env.ENGINE || 'chromium'
const launch = { chromium: () => chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' }), firefox: () => firefox.launch(), webkit: () => webkit.launch() }[engine]
const WIDTHS = (process.env.WIDTHS || '1440,1293,1280,1200,1138,1100,1024,820,600,390,320').split(',').map(Number)

/** Runs inside the page. Returns { kind: [description…] }. */
export const detect = () => {
  const out = {}
  const add = (k, m) => { const l = (out[k] ||= []); if (!l.includes(m)) l.push(m) }
  const abs = (r) => ({ l: r.left + scrollX, t: r.top + scrollY, r: r.right + scrollX, b: r.bottom + scrollY })
  const hit = (a, b, pad = 0) => a.l < b.r - pad && a.r > b.l + pad && a.t < b.b - pad && a.b > b.t + pad
  const shown = (el) => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getClientRects().length > 0 }
  const label = (el) => (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()) + ':' + (el.textContent || '').trim().slice(0, 28).replace(/\s+/g, ' ')
  const chapterOf = (el) => el.closest('section[id], footer')?.id || 'page'
  const fixedAncestor = (el) => { for (let p = el; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p).position; if (ps === 'fixed' || ps === 'sticky') return true } return false }

  const media = [...document.querySelectorAll('.shot img, .shot, .phones, .plate, .tape-frame, figure.cx-cert, .cx-cert img')].filter(shown).map((el) => ({ el, box: abs(el.getBoundingClientRect()) }))

  // text nodes outside any figure or demonstration
  const walker = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT)
  const texts = []
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue
    const el = n.parentElement
    if (!el || el.closest('script, style, noscript, canvas, svg, .sr, [hidden], dialog:not([open]), .tcard, .hero-canvas') || !shown(el) || fixedAncestor(el)) continue
    const rg = document.createRange(); rg.selectNodeContents(n)
    const rects = [...rg.getClientRects()].filter((r) => r.width > 1 && r.height > 1)
    if (rects.length) texts.push({ n, el, rects: rects.map(abs) })
  }

  // 1. text over an image or demonstration
  for (const t of texts) for (const m of media) {
    if (m.el.contains(t.el)) continue
    if (t.el.closest('.sn') && !(getComputedStyle(t.el.closest('.sn')).display === 'none')) continue   // judged below as a note
    if (!t.rects.some((r) => hit(r, m.box, 2)) || t.el.contains(m.el)) continue
    // Range returns the entire mounted lab even when the teaser clips it.
    // Keep partially visible lines and still catch a missing overflow rule.
    const fold = t.el.closest('.folded')
    if (fold && ['hidden', 'clip'].includes(getComputedStyle(fold).overflowY)) {
      const box = abs(fold.getBoundingClientRect())
      const visible = t.rects.map((r) => ({ ...r, t: Math.max(r.t, box.t), b: Math.min(r.b, box.b) }))
      if (!visible.some((r) => r.b > r.t && hit(r, m.box, 2))) continue
    }
    add('text-over-image', `${label(t.el)}  over  ${label(m.el)}`)
    break
  }
  // 2. margin notes: against media and against each other
  const notes = [...document.querySelectorAll('.sn')].filter((s) => shown(s)).map((el) => ({ el, box: abs(el.getBoundingClientRect()) }))
  const obstacles = media.concat([...document.querySelectorAll('.chapter :is(h2,h3,.links,.tcard,button,input,select),.tickets,.rhythm')]
    .filter((el) => !el.closest('.cite') && shown(el))
    .map((el) => ({ el, box: abs(el.getBoundingClientRect()) })))
  for (const s of notes) {
    if (s.el.closest('.cite.open, [data-inline-notes]') || getComputedStyle(s.el).float === 'none') continue
    for (const m of obstacles) if (hit(s.box, m.box, 1)) { add('note-collision', `${label(s.el)}  touches  ${label(m.el)}`); break }
  }
  const floated = notes.filter((s) => getComputedStyle(s.el).float !== 'none' && !s.el.closest('.cite.open'))
  for (let i = 0; i < floated.length; i++) for (let j = i + 1; j < floated.length; j++) if (hit(floated[i].box, floated[j].box, 1)) add('note-collision', `${label(floated[i].el)}  overlaps  ${label(floated[j].el)}`)
  // 3. the same source printed twice in one chapter's margin
  const seen = new Map()
  for (const s of floated) { const a = s.el.querySelector('a'); const k = chapterOf(s.el) + '|' + (a ? a.getAttribute('href') + a.textContent.slice(0, 40) : label(s.el)); if (seen.has(k)) add('duplicate-note', `${chapterOf(s.el)}: ${label(s.el)}`); else seen.set(k, 1) }
  // 4. perforation line through text
  for (const ch of document.querySelectorAll('.chapter')) {
    const cr = abs(ch.getBoundingClientRect()), tch = parseFloat(getComputedStyle(ch).getPropertyValue('--tch')) || 0
    const band = { l: cr.l, r: cr.r, t: cr.t + tch, b: cr.t + tch + 10 }
    for (const t of texts) if (ch.contains(t.el) && !t.el.closest('.tcard') && t.rects.some((r) => hit(r, band, 1))) { add('perforation-text', `${ch.id}: ${label(t.el)}`); break }
  }
  // 5. orphans: the last line of a multi-line block is one short token, a source number or an arrow
  for (const el of document.querySelectorAll('main p, main li, main dd, main h2, main h3, main figcaption')) {
    if (!shown(el) || el.closest('.sr, .tcard, [hidden], dialog:not([open])') || fixedAncestor(el) || /grid|flex/.test(getComputedStyle(el).display) || [...el.children].some((c) => /^(block|grid|flex|list-item|table)/.test(getComputedStyle(c).display))) continue   // containers of several blocks are judged through their blocks
    const rs = []   // the boxes of the text itself, so icons and inline-blocks do not count as lines
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (!n.textContent.trim() || n.parentElement.closest('.sn, .sr')) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 0.5 && r.height > 4) rs.push(r) }
    if (!rs.length) continue
    const lines = []; for (const r of rs.sort((a, b) => a.top - b.top || a.left - b.left)) { const L = lines.find((l) => Math.abs(l.top - r.top) < r.height * 0.5); if (L) { L.left = Math.min(L.left, r.left); L.right = Math.max(L.right, r.right) } else lines.push({ top: r.top, left: r.left, right: r.right, h: r.height }) }
    if (lines.length < 2) continue
    const last = lines[lines.length - 1], fs = parseFloat(getComputedStyle(el).fontSize) || 16
    const prev = lines[lines.length - 2]
    if (last.right - last.left < fs * 2.6 && prev.right - prev.left > fs * 8) add('orphan-mark', `${label(el)}  (last line ${Math.round(last.right - last.left)}px)`)
  }
  // 6. an arrow or external mark alone on its line, away from its label
  for (const a of document.querySelectorAll('main a, main button, .topbar a, .idx a')) {
    for (const mk of a.querySelectorAll('span[aria-hidden="true"]')) {
      if (!/^[\s\u2190-\u2199\u2197\u2191\u2193→↗↑↓]+$/.test(mk.textContent) || !shown(a) || !shown(mk)) continue
      const mr = mk.getBoundingClientRect(), ar = a.getBoundingClientRect()
      const rg = document.createRange(); rg.selectNodeContents(a); rg.setEndBefore(mk)
      const before = [...rg.getClientRects()].filter((r) => r.width > 0.5)
      if (before.length && mr.top > Math.max(...before.map((r) => r.bottom)) - 2 && ar.height > mr.height * 1.6) add('arrow-alone', label(a))
    }
  }
  // 7. text under 11px
  for (const t of texts) { const fs = parseFloat(getComputedStyle(t.el).fontSize); if (fs < 11 && t.n.textContent.trim().length > 2 && !t.el.closest('.sn')) add('tiny-text', `${fs.toFixed(1)}px ${t.el.tagName.toLowerCase()}${typeof t.el.className === 'string' && t.el.className ? '.' + t.el.className.trim().split(/\s+/).join('.') : ''} in ${t.el.parentElement?.className?.toString().split(' ')[0] || t.el.parentElement?.tagName.toLowerCase()}`) }
  // 8. a plate or card with nothing in it
  for (const p of document.querySelectorAll('.plate')) if (shown(p) && p.getBoundingClientRect().height < 90 && !p.querySelector('canvas, svg, img')) add('empty-slab', label(p))
  // 9. the page itself scrolls sideways (one unbreakable string or an over-wide child anywhere is enough)
  const de = document.documentElement
  if (de.scrollWidth > de.clientWidth + 1) add('page-overflow', `page is ${de.scrollWidth}px wide in a ${de.clientWidth}px window`)
  // 10. the two punched bites of a ticket sit on its dashed tear line (2px, centred 1px inside the stub's edge)
  for (const t of document.querySelectorAll('.ticket')) {
    if (!shown(t)) continue
    const b = getComputedStyle(t, '::before'), box = t.getBoundingClientRect()
    const bite = box.left + parseFloat(getComputedStyle(t).borderLeftWidth) + parseFloat(b.left) + parseFloat(b.width) / 2
    const line = t.querySelector('.tk-stub').getBoundingClientRect().right - 1
    if (Math.abs(bite - line) > 1.2) add('ticket-tear', `${label(t)}  bite ${bite.toFixed(1)} vs line ${line.toFixed(1)}`)
  }
  return out
}

/** Deliberately broken pages. Every detector needs a fixture that it catches, otherwise it proves nothing. */
export const FIXTURES = {
  'text-over-image': () => { const f = document.querySelector('.shot-rag, .shot'); const p = document.createElement('p'); p.textContent = 'Stray caption drawn on top of the screenshot'; p.style.cssText = 'position:absolute;z-index:3;font:16px serif;margin:0'; f.style.position = 'relative'; f.append(p); p.style.top = '30px'; p.style.left = '20px' },
  'note-collision': () => { for (const c of document.querySelectorAll('.cite')) c.classList.remove('inl', 'dup'); const s = document.querySelector('.ch-rag .shot'); const n = document.querySelector('.ch-rag .cite .sn'); n.style.cssText = 'display:block;float:none;position:absolute;width:15rem'; s.style.position = 'relative'; s.append(n) },
  'duplicate-note': () => { const c = document.querySelector('.ch-rag .cite:not(.dup)'); for (const x of document.querySelectorAll('.cite.dup')) x.classList.remove('dup'); const copy = c.cloneNode(true); copy.removeAttribute('id'); c.parentElement.append(copy) },
  'perforation-text': () => { const a = document.getElementById('about'); a.style.setProperty('--tch', '40px'); a.querySelector('.kicker').style.cssText += ';position:relative;top:-' + (a.querySelector('.kicker').getBoundingClientRect().top - a.getBoundingClientRect().top - 42) + 'px' },
  'orphan-mark': () => { const p = document.querySelector('.about-voice p'); p.style.width = '30rem'; p.innerHTML = 'This sentence is deliberately long enough to fill a whole line of a narrow measure, and then a lone mark follows on its own line.<br><span>1</span>' },
  'arrow-alone': () => { const a = document.querySelector('.links a'); a.style.cssText = 'display:inline-block;width:14rem'; a.innerHTML = 'Source code of the whole project<br><span aria-hidden="true">\u2197</span>' },
  'tiny-text': () => { const p = document.querySelector('.lead, .about-voice p'); p.style.fontSize = '9px' },
  'ticket-tear': () => { document.querySelector('.ticket').style.gridTemplateColumns = '8.4rem minmax(0, 1fr)' },
  'page-overflow': () => { const d = document.createElement('div'); d.style.cssText = 'white-space:nowrap;width:3000px;height:4px'; d.textContent = 'x'; document.querySelector('.paper').append(d) },
  'empty-slab': () => { const p = document.querySelector('.plate'); p.style.height = '40px'; p.style.overflow = 'hidden'; for (const c of [...p.children]) c.remove() },
}

const run = async () => {
  const fixtures = process.argv.includes('--fixtures')
  const browser = await launch()
  let bad = 0
  for (const width of fixtures ? [1440] : WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: width < 700 ? 800 : 900 } })
    const page = await ctx.newPage()
    const names = fixtures ? Object.keys(FIXTURES) : [null]
    for (const name of names) {
      await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(900)
      const h = await page.evaluate(() => document.documentElement.scrollHeight)
      for (let y = 0; y < h; y += 700) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(60) }          // mounts every lab
      await page.evaluate(() => document.querySelectorAll('.folded > .unfold').forEach((b) => b.click())); await page.waitForTimeout(500)
      await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400)
      if (name) await page.evaluate(`(${FIXTURES[name]})()`)
      const found = await page.evaluate(`(${detect})()`)
      if (name) {
        const hitFix = (found[name] || []).length > 0
        console.log(`${hitFix ? 'caught ' : 'MISSED '} ${name}${hitFix ? '  → ' + found[name][0] : ''}`)
        if (!hitFix) bad++
      } else {
        const kinds = Object.keys(found)
        console.log(`${engine} ${width}px: ${kinds.length ? '' : 'clean'}`)
        for (const k of kinds) { bad += found[k].length; console.log(`  ✗ ${k} (${found[k].length})`); for (const m of found[k].slice(0, +(process.env.SHOW || 6))) console.log('      ' + m) }
      }
    }
    await ctx.close()
  }
  await browser.close()
  console.log(bad ? `\n${bad} problem(s)` : '\nlayout checks: ok')
  process.exit(bad ? 1 : 0)
}
if (import.meta.url === new URL(process.argv[1], 'file://').href || process.argv[1]?.endsWith('layout-checks.mjs')) await run()
