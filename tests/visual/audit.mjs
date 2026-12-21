// Visual and animation audit. Functional tests cannot tell that text is invisible, so this one measures what is rendered.
//   node tests/visual/audit.mjs [outdir=output/visual] [engines=chromium,firefox,webkit]
// For every engine and viewport it scrolls the real page in small steps, and at each position it:
//   · computes the contrast of every visible piece of text against the colour actually behind it,
//   · finds flat bands of a single non-paper colour (the "unexplained colour band" class of defect),
//   · measures how much of the screenshot is one flat colour (blank regions),
//   · checks that every visible title card is neither blank nor solid (its holes cover 3-45%),
//   · optionally saves the screenshot for review (SHOTS=1).
// Then it exercises the animation under stress: fast scroll, reversal, direct jumps, back/forward,
// reload midway, resize midway, delayed fonts, touch scrolling and reduced motion.
import { chromium, firefox, webkit } from 'playwright'
import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'

const out = process.argv[2] || 'output/visual'
const engines = (process.argv[3] || 'chromium,firefox,webkit').split(',')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const launch = { chromium: () => chromium.launch({ channel: 'chrome' }), firefox: () => firefox.launch(), webkit: () => webkit.launch() }
const viewports = [
  { name: 'desktop-1440', width: 1440, height: 900, step: 0.5 },
  { name: 'tablet-820', width: 820, height: 1180, step: 0.6, touch: true },
  { name: 'phone-390', width: 390, height: 844, step: 0.6, touch: true },
  { name: 'phone-landscape-844', width: 844, height: 390, step: 0.7, touch: true },
]
if (process.env.QUICK) { viewports.splice(1, 1); viewports.pop() }
const only = process.env.ONLY   // ONLY=labs runs just the lab-state checks; ONLY=sweep just the scroll sweeps
if (process.env.VP) { const keep = process.env.VP.split(','); for (let i = viewports.length - 1; i >= 0; i--) if (!keep.includes(viewports[i].name)) viewports.splice(i, 1) }
const labVps = [...viewports]

const problems = []
const note = (ctx, kind, msg) => { problems.push({ ctx, kind, msg }); console.log(`  ✗ ${ctx} [${kind}] ${msg}`) }
const log = []

// ---- in-page analysers -------------------------------------------------------------------------
const textProbe = () => {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 } }
  const header = document.querySelector('.topbar-in')?.getBoundingClientRect()
  const hb = header ? header.bottom : 0
  const out = [], seen = new Set()
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('canvas, svg, script, style, .sr, [hidden], [inert], .tcard, .sub, dialog:not([open])')) continue
    if (!([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1))) continue
    const r = el.getBoundingClientRect()
    if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue
    const inHeader = !!el.closest('.topbar, .bottombar')
    if (!inHeader) {                                   // text hidden under a fixed bar or another layer is not visible, so it is not judged
      const cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))
      const pts = [[cx, cy], [r.left + 2, r.top + 2], [r.right - 2, r.top + 2], [r.left + 2, r.bottom - 2], [r.right - 2, r.bottom - 2]]
      let hidden = false
      for (const [x, y] of pts) { if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue; const top = document.elementFromPoint(x, y); if (!top || !(el.contains(top) || top.contains(el))) { hidden = true; break } }
      if (hidden) continue                                     // partly covered by a bar or another layer
    }
    const cs = getComputedStyle(el)
    if (cs.visibility === 'hidden' || cs.display === 'none') continue
    let op = 1; for (let p = el; p && p !== document.documentElement; p = p.parentElement) op *= parseFloat(getComputedStyle(p).opacity)
    if (op < 0.05) continue
    if (Math.min(innerHeight, r.bottom) - Math.max(0, r.top) < Math.min(r.height * 0.6, 12)) continue   // a sliver at the screen edge cannot be judged
    let clipped = false
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ps = getComputedStyle(p)
      if (/(hidden|clip)/.test(ps.overflow + ps.overflowY)) { const pr = p.getBoundingClientRect(); if (r.top >= pr.bottom - 1 || r.bottom <= pr.top + 1) { clipped = true; break } }
    }
    if (clipped) continue
    const fg = parse(cs.color); if (!fg) continue
    const px = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight) >= 700
    const key = el.className + '|' + el.textContent.trim().slice(0, 24)
    if (seen.has(key)) continue; seen.add(key)
    out.push({ sel: (el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0]).slice(0, 40), text: el.textContent.trim().slice(0, 40), fg: [fg.r, fg.g, fg.b, fg.a * op], need: px >= 24 || (px >= 18.66 && bold) ? 3 : 4.5, rect: (() => {
      // the box of the element's own text, not of everything inside it (a label wraps its input)
      const rg = document.createRange(); let u = null
      for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { rg.selectNodeContents(n); for (const q of rg.getClientRects()) u = u ? { l: Math.min(u.l, q.left), t: Math.min(u.t, q.top), r: Math.max(u.r, q.right), b: Math.max(u.b, q.bottom) } : { l: q.left, t: q.top, r: q.right, b: q.bottom } }
      const bx = u || { l: r.left, t: r.top, r: r.right, b: r.bottom }
      const l = Math.max(0, bx.l), t = Math.max(0, bx.t), rr = Math.min(innerWidth, bx.r), b = Math.min(innerHeight, bx.b)
      return [l, t, Math.max(1, rr - l), Math.max(1, b - t)]
    })() })
  }
  return out
}
// Anything poking out of its plate (or the page) sideways, unless it sits inside a deliberate scroller.
const overflowProbe = () => {
  const out = []
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`page scrolls sideways: ${document.documentElement.scrollWidth} > ${innerWidth}`)
  for (const pl of document.querySelectorAll('.plate')) {
    const pr = pl.getBoundingClientRect(); if (pr.bottom < 0 || pr.top > innerHeight || pl.closest('[inert]')) continue
    for (const el of pl.querySelectorAll('*')) {
      if (el.closest('svg, canvas, [inert], [hidden], .tape-wrap, .ledger-scroll, .slate-scroll, [data-scroll]')) continue
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) continue
      const cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.visibility === 'hidden' || cs.display === 'none' || (el.matches('.slip') && el.classList.contains('lift'))) continue
      let sc = false; for (let p = el.parentElement; p && p !== pl; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') { sc = true; break } }
      if (!sc && r.right > pr.right + 1) out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} pokes ${Math.round(r.right - pr.right)}px out of its plate`)
    }
  }
  return [...new Set(out)].slice(0, 4)
}
// the header must be opaque enough that the text scrolling under it does not ghost through
const headerProbe = () => {
  const h = document.querySelector('.topbar-in'); if (!h) return null
  const c = getComputedStyle(h).backgroundColor.match(/rgba?\(([^)]+)\)/); if (!c) return 0
  const p = c[1].split(/[ ,/]+/).filter(Boolean).map(Number); return p[3] ?? 1
}
const cardProbe = () => [...document.querySelectorAll('.tcard')].map((c) => {
  const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return null
  const cv = c.querySelector('canvas'); const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data
  let t = 0, n = 0; for (let i = 3; i < d.length; i += 4) { n++; if (d[i] < 128) t++ }
  return { title: c.dataset.title, ready: c.classList.contains('ready'), holes: +(t / n).toFixed(3), text: getComputedStyle(c.querySelector('.tcard-text')).opacity }
}).filter(Boolean)

// Decode in Node to avoid sending three base64 PNGs per position through a
// long-lived scratch page. Keep only the current pair and the original samples.
sharp.cache(false)
sharp.concurrency(1)
const pixels = (buf) => sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
function rendered({ data: bgPixels, info: img }, cands, { data: normal }) {
  const dpr = 1 // newContext defaults to a device scale factor of 1
  const lum = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  const L = (c) => 0.2126 * lum(c[0]) + 0.7152 * lum(c[1]) + 0.0722 * lum(c[2])
  const bad = []
  for (const k of cands) {
    const [x, y, w, h] = k.rect.map((v) => v * dpr)
    const xs = [], ys = []; for (let i = 0; i < 7; i++) xs.push(Math.min(img.width - 1, Math.max(0, Math.round(x + (w * (i + 0.5)) / 7)))); for (let i = 0; i < 3; i++) ys.push(Math.min(img.height - 1, Math.max(0, Math.round(y + (h * (i + 0.5)) / 3))))
    const px = []; for (const yy of ys) for (const xx of xs) { const i = (yy * img.width + xx) * 4; px.push([bgPixels[i], bgPixels[i+1], bgPixels[i+2]]) }
    px.sort((p, q) => L(p) - L(q)); const bg = px[Math.floor(px.length / 2)]
    const a = k.fg[3]; const fg = [0, 1, 2].map((i) => k.fg[i] * a + bg[i] * (1 - a))
    const l1 = L(fg), l2 = L(bg); const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
    if (ratio < k.need) {
      // Arbiter: in the normal screenshot, the most common colour in the box against the colour furthest from it. If the glyphs really do stand out, the sampled background was wrong, not the page.
      const bw = Math.max(1, Math.min(img.width - Math.round(x), Math.round(w))), bh = Math.max(1, Math.min(img.height - Math.round(y), Math.round(h)))
      const d = Buffer.alloc(bw * bh * 4)
      for (let row = 0; row < bh; row++) {
        const start = ((Math.max(0, Math.round(y)) + row) * img.width + Math.max(0, Math.round(x))) * 4
        normal.copy(d, row * bw * 4, start, start + bw * 4)
      }
      const hist = new Map(); for (let i = 0; i < d.length; i += 4) { const kk = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3); hist.set(kk, (hist.get(kk) || 0) + 1) }
      let mk = 0, mv = -1; for (const [kk, v] of hist) if (v > mv) { mv = v; mk = kk }
      const mc = [((mk >> 10) & 31) << 3, ((mk >> 5) & 31) << 3, (mk & 31) << 3]
      let best = 0; for (let i = 0; i < d.length; i += 4) { const q = [d[i], d[i + 1], d[i + 2]]; const l1 = L(q), l2 = L(mc); const rr = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); if (rr > best) best = rr }
      if (best >= k.need) continue
      bad.push({ sel: k.sel, text: k.text, ratio: +Math.max(ratio, best).toFixed(2), need: k.need, bg: bg.join(',') })
    }
  }
  return bad
}

function analyse({ data, info: { width, height } }) {
  const q = (i) => ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3)
  const hist = new Map(); for (let i = 0; i < data.length; i += 16) { const k = q(i); hist.set(k, (hist.get(k) || 0) + 1) }
  let top = 0; for (const v of hist.values()) top = Math.max(top, v)
  const dominant = top / (data.length / 16)
  // flat bands: runs of rows (inside the central 80% of the width) that are one colour, not paper-like and not near-black
  const x0 = Math.floor(width * 0.15), x1 = Math.floor(width * 0.85)
  let run = 0, best = 0, bestCol = '', pr = -1, pg = -1, pb = -1
  for (let y = 0; y < height; y += 2) {
    let same = true; const i0 = (y * width + x0) * 4
    for (let x = x0; x < x1; x += 7) { const i = (y * width + x) * 4; if (Math.abs(data[i] - data[i0]) + Math.abs(data[i + 1] - data[i0 + 1]) + Math.abs(data[i + 2] - data[i0 + 2]) > 14) { same = false; break } }
    const r = data[i0], gg = data[i0 + 1], bb = data[i0 + 2]
    const paperLike = r > 200 && gg > 198 && bb > 185, dark = r < 40 && gg < 40 && bb < 48
    const moved = Math.abs(r - pr) + Math.abs(gg - pg) + Math.abs(bb - pb) > 14; pr = r; pg = gg; pb = bb
    if (moved) run = 0
    if (same && !paperLike && !dark) { run += 2; if (run > best) { best = run; bestCol = `rgb(${r},${gg},${bb})@y${y}` } } else run = 0
  }
  return { dominant: +dominant.toFixed(3), band: best, bandColor: bestCol, h: height }
}

// Structure: every chapter opens with its title card, flush with the chapter's top edge (the SEO chapter once pushed it below the grid).
const structureProbe = () => [...document.querySelectorAll('.chapter')].flatMap((c) => {
  const t = c.querySelector(':scope > .tcard'); const cs = getComputedStyle(c)
  const bad = []
  if (!t && c.id === 'about') { /* the closing chapter is plain type, by design */ }
  else if (!t) bad.push(`${c.id}: no title card as a direct child`)
  else {
    const dy = Math.abs(t.getBoundingClientRect().top - c.getBoundingClientRect().top)
    if (dy > 2) bad.push(`${c.id}: title card ${Math.round(dy)}px below the chapter top`)
    if (c.firstElementChild !== t) bad.push(`${c.id}: title card is not the first child`)
    const tb = getComputedStyle(t).backgroundColor; if (/rgba\(.*, 0\)|transparent/.test(tb)) bad.push(`${c.id}: title card background is transparent, so its holes show whatever is behind`)
  }
  if (/rgba\(.*, 0\)|transparent/.test(cs.backgroundColor)) bad.push(`${c.id}: chapter background is transparent`)
  return bad
})

// Contrast as rendered: hide every glyph, screenshot, and read the colour that is really behind each text box.
async function contrastOf(page, capture) {
  let bufN = null
  // wait until the page has stopped scrolling, so the rectangles and the screenshot describe the same frame
  let last = -1; for (let i = 0; i < 40; i++) { const y = await page.evaluate(() => Math.round(scrollY)); if (y === last) break; last = y; await page.waitForTimeout(110) }
  const cands = await page.evaluate(textProbe)
  const h = await page.evaluate(headerProbe)
  bufN = await page.screenshot()
  const frame = await pixels(bufN)
  if (capture) await capture(frame, bufN)
  await page.evaluate(() => { const s = document.createElement('style'); s.id = '__notext'; s.textContent = '*{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important}'; document.head.append(s) })
  const buf = await page.screenshot()
  await page.evaluate(() => document.getElementById('__notext')?.remove())
  const bad = rendered(await pixels(buf), cands, frame)
  if (h !== null && h < 0.99) bad.push({ sel: 'header', text: 'translucent header lets scrolled text ghost through', ratio: h, need: 0.99 })
  return bad
}

// ---- main sweep --------------------------------------------------------------------------------
for (const engine of engines) {
  const browser = await launch[engine]()
  console.log(`\n== ${engine}`)
  for (const vp of only === 'labs' ? [] : viewports) {
    const ctxName = `${engine}/${vp.name}`
    const dir = `${out}/${engine}/${vp.name}`
    await mkdir(dir, { recursive: true })
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, isMobile: !!vp.touch && engine !== 'firefox' })
    const page = await ctx.newPage()
    const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })
    await page.goto(url); await page.waitForTimeout(1800)
    // Wait for all lazy demonstrations so late mounts cannot hide the footer.
    await page.keyboard.press('Shift')
    await page.waitForSelector('.decode-tape svg', { state: 'attached' })
    await page.waitForSelector('.slate-stage .sl-sheet', { state: 'attached' })
    const total = await page.evaluate(() => document.documentElement.scrollHeight)
    let n = 0
    for (let y = 0; y < total - vp.height * 0.2; y += Math.round(vp.height * vp.step)) {
      await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y)
      await page.waitForTimeout(240)
      let px
      if (n % 10 === 0) console.log(ctxName, 'position', n, y)
      const bad = await contrastOf(page, async (frame, png) => {
        px = analyse(frame)
        if (process.env.SHOTS === '1') await writeFile(`${dir}/${String(n).padStart(3, '0')}-y${y}.png`, png)
      })
      n++
      for (const m of await page.evaluate(overflowProbe)) note(ctxName, 'overflow', `y=${y} ${m}`)
      const cards = await page.evaluate(cardProbe)
      for (const b of bad) note(ctxName, 'contrast', `y=${y} ${b.sel} “${b.text}” ${b.ratio}:1 (needs ${b.need})`)
      for (const c of cards) {
        if (!c.ready) note(ctxName, 'title-card', `y=${y} ${c.title} not ready`)
        else if (c.holes < 0.03 || c.holes > 0.5) note(ctxName, 'title-card', `y=${y} ${c.title} holes ${c.holes}`)
      }
      if (px.band >= 120) note(ctxName, 'flat-band', `y=${y} ${px.band}px band of ${px.bandColor}`)
      if (px.dominant > 0.9) note(ctxName, 'blank', `y=${y} ${Math.round(px.dominant * 100)}% of the screen is one colour`)
    }
    for (const m of await page.evaluate(structureProbe)) note(ctxName, 'structure', m)
    log.push(`${ctxName}: ${n} positions, page ${total}px, script errors ${errs.length}`)
    if (errs.length) note(ctxName, 'script', errs.slice(0, 2).join(' | '))
    await ctx.close()
  }

  // ---- animation stress, desktop and phone ----
  for (const vp of only ? [] : [viewports[0], viewports.find((v) => v.name === 'phone-390')].filter(Boolean)) {
    const ctxName = `${engine}/${vp.name}/stress`
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, isMobile: !!vp.touch && engine !== 'firefox' })
    const page = await ctx.newPage()
    const errs = []; page.on('pageerror', (e) => errs.push(e.message))
    const checkCards = async (label) => {
      const cards = await page.evaluate(cardProbe)
      for (const c of cards) if (!c.ready || c.holes < 0.03 || c.holes > 0.5) note(ctxName, 'title-card', `${label}: ${c.title} ready=${c.ready} holes=${c.holes}`)
      const bad = await contrastOf(page)
      for (const b of bad) note(ctxName, 'contrast', `${label}: ${b.sel} “${b.text}” ${b.ratio}:1`)
    }
    await page.goto(url); await page.waitForTimeout(1500)
    // Wait for all lazy demonstrations so late mounts cannot hide the footer.
    await page.keyboard.press('Shift')
    await page.waitForSelector('.decode-tape svg', { state: 'attached' })
    await page.waitForSelector('.slate-stage .sl-sheet', { state: 'attached' })
    const total = await page.evaluate(() => document.documentElement.scrollHeight)
    // 1 fast scroll to the end and back
    for (const y of [total, 0, total / 2, total * 0.8, total * 0.3]) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(40) }
    await page.waitForTimeout(400); await checkCards('after fast scroll')
    // 2 rapid reversal across every title card
    const tops = await page.evaluate(() => [...document.querySelectorAll('.tcard')].map((c) => c.getBoundingClientRect().top + scrollY))
    for (const t of tops) {
      for (const d of [-vp.height * 0.8, -vp.height * 0.3, 0, -vp.height * 0.5, -vp.height * 0.1, -vp.height * 0.7]) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.max(0, t + d)); await page.waitForTimeout(25) }
      await page.waitForTimeout(150); await checkCards(`reversal at ${Math.round(t)}`)
    }
    // 3 direct chapter navigation
    for (const id of ['cortex', 'slate', 'rag', 'about', 'punctum', 'seo', 'aura']) {
      await page.evaluate((id) => { location.hash = id }, id); await page.waitForTimeout(2600); await checkCards('jump #' + id)
      const act = await page.evaluate(() => document.body.dataset.active)
      if (act !== id) note(ctxName, 'nav', `#${id} left active chapter ${act}`)
    }
    // 4 back and forward
    await page.goBack(); await page.waitForTimeout(700); await checkCards('back')
    await page.goForward(); await page.waitForTimeout(700); await checkCards('forward')
    // 5 resize while a card is mid-transition
    await page.evaluate((t) => scrollTo({ top: t - innerHeight * 0.55, behavior: 'instant' }), tops[2] || 3000)
    await page.waitForTimeout(150)
    await page.setViewportSize({ width: vp.width + 60, height: vp.height - 80 }); await page.waitForTimeout(500); await checkCards('resize 1')
    await page.setViewportSize({ width: vp.width, height: vp.height }); await page.waitForTimeout(500); await checkCards('resize 2')
    // 6 reload midway
    await page.evaluate((t) => scrollTo({ top: t - innerHeight * 0.4, behavior: 'instant' }), tops[3] || 6000)
    await page.waitForTimeout(300); await page.reload(); await page.waitForTimeout(1600); await checkCards('reload midway')
    // 7 touch scrolling (chromium CDP gesture; elsewhere a wheel burst)
    if (engine === 'chromium' && vp.touch) {
      const cdp = await ctx.newCDPSession(page)
      for (let i = 0; i < 6; i++) { await cdp.send('Input.synthesizeScrollGesture', { x: vp.width / 2, y: vp.height * 0.7, yDistance: -vp.height * 0.45, speed: 900, gestureSourceType: 'touch' }); await page.waitForTimeout(120) }
      for (let i = 0; i < 3; i++) { await cdp.send('Input.synthesizeScrollGesture', { x: vp.width / 2, y: vp.height * 0.3, yDistance: vp.height * 0.4, speed: 1200, gestureSourceType: 'touch' }); await page.waitForTimeout(100) }
      await page.waitForTimeout(500); await checkCards('touch scroll')
    } else {
      const burst = async (dy) => (vp.touch ? page.evaluate((d) => scrollBy({ top: d, behavior: 'instant' }), dy) : page.mouse.wheel(0, dy))
      for (let i = 0; i < 8; i++) { await burst(700); await page.waitForTimeout(40) }
      for (let i = 0; i < 4; i++) { await burst(-500); await page.waitForTimeout(40) }
      await page.waitForTimeout(500); await checkCards('wheel burst')
    }
    if (errs.length) note(ctxName, 'script', errs.slice(0, 2).join(' | '))
    log.push(`${ctxName}: stress sequence complete`)
    await ctx.close()
  }

  // ---- lab states: open every demonstration and operate its controls, judging each state as it renders ----
  for (const vp of only === 'sweep' ? [] : [labVps[0], labVps.find((v) => v.name === 'phone-390')].filter(Boolean)) {
    const ctxName = `${engine}/${vp.name}/labs`
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, isMobile: !!vp.touch && engine !== 'firefox' })
    const page = await ctx.newPage()
    const errs = []; page.on('pageerror', (e) => errs.push(e.message))
    await page.goto(url); await page.waitForTimeout(1500)
    const press = async (loc) => { try { await loc.scrollIntoViewIfNeeded({ timeout: 2000 }); await loc.click({ timeout: 2500, force: true }) } catch { return false } return true }
    let states = 0
    for (const lab of ['.rag-lab', '.north-lab', '.cx-lab', '.seo-lab', '.punctum-lab', '.aura-lab', '.slate-lab']) {
      const root = page.locator(lab)
      if (!(await root.count())) { note(ctxName, 'lab', lab + ' missing'); continue }
      await root.first().scrollIntoViewIfNeeded()
      const unfold = page.locator(`${lab} .unfold`)
      if ((await unfold.count()) && (await unfold.first().isVisible()) && (await unfold.first().getAttribute('aria-expanded')) === 'false') { await unfold.first().click(); await page.waitForTimeout(500) }
      const label = lab.slice(1)
      const check = async (what) => {
        states++
        const bad = await contrastOf(page)
        for (const b of bad) note(ctxName, 'contrast', `${label} ${what}: ${b.sel} “${b.text}” ${b.ratio}:1`)
        for (const m of await page.evaluate(overflowProbe)) note(ctxName, 'overflow', `${label} ${what}: ${m}`)
      }
      await check('initial')
      // every segmented control and every tab-like button, one at a time
      const btns = page.locator(`${lab} .seg button, ${lab} [role="tab"]`)
      const n = Math.min(await btns.count(), 8)
      for (let i = 0; i < n; i++) { if (await press(btns.nth(i))) { await page.waitForTimeout(350); await check('control ' + i) } }
      if (lab === '.north-lab') {
        for (const selector of ['[data-elf="Merry"]', '[data-act="challenge"]', '[data-act="verdict"]']) {
          await root.locator(selector).click()
          await check(selector)
        }
      }
      if (lab === '.rag-lab') { const q = page.locator('#rag-q'); await q.fill('which project placed second'); await q.press('Enter'); await page.waitForTimeout(1200); await check('answered') }
      if (lab === '.cx-lab') { const rows = page.locator('.cx-row button'); for (let i = 0; i < Math.min(await rows.count(), 3); i++) { await press(rows.nth(i)); await page.waitForTimeout(250); await check('row ' + i) } await page.locator('#cx-limit').focus(); for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(400); await check('limit tightened') }
      if (lab === '.seo-lab') { const tiles = page.locator('.tile'); if (await press(tiles.nth(3))) { await page.waitForTimeout(300); await check('tile selected') } const re = page.locator('.recheck'); if (await re.count() && await press(re.first())) { await page.waitForTimeout(1800); await check('rechecked') } }
      if (lab === '.punctum-lab') { await page.locator('.punctum-lab input[type=range]').first().focus(); for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(300); await check('slider moved') }
      if (lab === '.aura-lab') {
        for (let i = 0; i < 3; i++) {
          const s = page.locator('.slip:not([disabled])').first(); if (!(await s.count())) break
          await s.scrollIntoViewIfNeeded(); await s.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(1100); await check('slip ' + (i + 1) + ' sent')
          if (vp.width < 641) {                      // a used slip must give its space back on a phone
            const gap = await page.evaluate(() => [...document.querySelectorAll('.au-slips li.spent')].map((l) => l.getBoundingClientRect().height).filter((h) => h > 0).length)
            if (gap) note(ctxName, 'whitespace', 'aura: a spent slip still holds its vertical space on a phone')
          }
        }
      }
    }
    log.push(`${ctxName}: ${states} control states judged`)
    if (errs.length) note(ctxName, 'script', errs.slice(0, 2).join(' | '))
    await ctx.close()
  }

  // ---- delayed fonts: the name must be readable before the canvas is ready, and correct afterwards ----
  if (!only) {
    const ctxName = `${engine}/delayed-assets`
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await ctx.route(/\.(woff2?|ttf)$/, async (r) => { await new Promise((s) => setTimeout(s, 2500)); r.continue() })
    const page = await ctx.newPage()
    await page.goto(url, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(500)
    const early = await page.evaluate(() => { const n = document.querySelector('.hero-name'); const t = n.querySelector('.name-text'); return { text: t.textContent.trim(), opacity: getComputedStyle(t).opacity, h: n.getBoundingClientRect().height } })
    if (early.text !== 'Rakshak D' || +early.opacity < 0.5 || early.h < 40) note(ctxName, 'delayed', `hero name not readable before fonts: ${JSON.stringify(early)}`)
    await page.evaluate(() => document.querySelector('#rag').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(500)
    const card = await page.evaluate(() => { const c = document.querySelector('#rag .tcard'); return { ready: c.classList.contains('ready'), textOpacity: getComputedStyle(c.querySelector('.tcard-text')).opacity } })
    if (!card.ready && +card.textOpacity < 0.5) note(ctxName, 'delayed', 'title card neither drawn nor showing its text fallback while fonts load')
    await page.waitForTimeout(4200)
    const cards = await page.evaluate(cardProbe)
    for (const c of cards) if (!c.ready || c.holes < 0.03) note(ctxName, 'delayed', `after fonts: ${c.title} ready=${c.ready} holes=${c.holes}`)
    log.push(`${ctxName}: ok`)
    await ctx.close()
  }

  // ---- reduced motion: cards fully open, no running animation, text still legible ----
  if (!only) {
    const ctxName = `${engine}/reduced-motion`
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    const page = await ctx.newPage(); await page.goto(url); await page.waitForTimeout(1200)
    const holesAt = []
    for (const y of [800, 1500, 3200, 8200]) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(250); holesAt.push(...(await page.evaluate(cardProbe))) }
    const full = holesAt.filter((c) => c.holes > 0.05)
    if (!full.length) note(ctxName, 'reduced-motion', 'no title card was fully open')
    const bad = await contrastOf(page); for (const b of bad) note(ctxName, 'contrast', `${b.sel} “${b.text}” ${b.ratio}:1`)
    log.push(`${ctxName}: ${holesAt.length} card samples`)
    await ctx.close()
  }
  await browser.close()
}

await mkdir(out, { recursive: true })
await writeFile(`${out}/visual-report.json`, JSON.stringify({ log, problems }, null, 2))
console.log('\n' + log.join('\n'))
console.log(`\n${problems.length} visual problem(s)`)
const kinds = {}; for (const p of problems) kinds[p.kind] = (kinds[p.kind] || 0) + 1
console.log(JSON.stringify(kinds))
process.exit(problems.length ? 1 : 0)
