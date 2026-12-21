// Layout matrix: real browser zoom, desktop sizes, small and short screens, in Chromium, Firefox and WebKit.
//   node tests/visual/matrix.mjs [outdir=output/matrix]      (needs the preview on :4322)
//   ENGINES=chromium,firefox,webkit  ONLY=zoom|sizes|small   SHOTS=1 keeps a few screenshots
//
// What is real and what is not (every line of the report says which):
//   chromium  ZOOM   Chrome's own per-site zoom (a seeded profile), so devicePixelRatio and the CSS viewport change as with Ctrl +/-.
//   firefox   RESIZED. Playwright's Firefox ignores layout.css.devPixelsPerPx (dpr stayed 1), so no page zoom is claimed; the window is set to the CSS size a zoom would give.
//   webkit    SIZE   Playwright's WebKit has no zoom control. The CSS width a zoom would give is reproduced by RESIZING the viewport.
//                    That is not browser zoom and is labelled "resized" in the report.
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const out = process.argv[2] || 'output/matrix'
const engines = (process.env.ENGINES || 'chromium,firefox,webkit').split(',')
const only = process.env.ONLY
const tmp = process.env.CLAUDE_JOB_DIR ? path.join(process.env.CLAUDE_JOB_DIR, 'tmp') : os.tmpdir()
fs.mkdirSync(out, { recursive: true })

const problems = [], rows = []
const note = (cfg, kind, msg) => { problems.push({ cfg, kind, msg }); console.log(`  ✗ ${cfg} [${kind}] ${msg}`) }

// ───── configurations ─────
const ZOOMS = [0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2]
const cfgs = []
if (!only || only === 'zoom') {
  for (const e of engines) {
    const zs = e === 'chromium' ? ZOOMS : e === 'firefox' ? [0.67, 1, 1.5, 2] : [0.67, 1, 1.5, 2]
    for (const z of zs) cfgs.push({ engine: e, kind: e === 'chromium' ? 'zoom' : 'resized', zoom: z, win: [1440, 900], name: `${e} ${e === 'chromium' ? 'zoom ' : 'resized-as-'}${Math.round(z * 100)}% @1440x900` })
    if (e === 'chromium') for (const z of [1, 1.25, 1.5]) cfgs.push({ engine: e, kind: 'zoom', zoom: z, win: [1366, 768], name: `${e} zoom ${Math.round(z * 100)}% @1366x768` })
  }
}
if (!only || only === 'sizes') {
  for (const e of engines) for (const [w, h, n] of [[1366, 768, '1366x768'], [1920, 1080, '1920x1080'], [2560, 1300, '2560 wide'], [3440, 1440, 'ultrawide 3440x1440']]) cfgs.push({ engine: e, kind: 'size', zoom: 1, win: [w, h], name: `${e} ${n}`, viewportOnly: true })
}
if (!only || only === 'small') {
  for (const e of engines) for (const [w, h, n, touch] of [[320, 640, '320x640 (reflow)', true], [390, 844, '390x844', true], [667, 375, '667x375 short landscape', true], [844, 390, '844x390 short landscape', true], [568, 320, '568x320 short landscape', true]]) cfgs.push({ engine: e, kind: 'size', zoom: 1, win: [w, h], name: `${e} ${n}`, viewportOnly: true, touch })
}

// ───── in-page analysis ─────
const analyse = () => {
  const o = { iw: innerWidth, ih: innerHeight, dpr: devicePixelRatio }
  const de = document.documentElement
  o.hOverflow = de.scrollWidth - de.clientWidth
  const bar = document.querySelector('.topbar-in')
  const rect = (el) => el.getBoundingClientRect()
  const vis = (el) => { const cs = getComputedStyle(el); const r = rect(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && r.width > 1 && r.height > 1 }
  // top bar: its items must fit inside it and not overlap each other
  const items = bar ? [...bar.querySelectorAll('.brand, .topnav a, .topact > *')].filter(vis) : []
  const br = bar ? rect(bar) : null
  o.barOut = items.filter((el) => rect(el).right > br.right + 1 || rect(el).left < br.left - 1).map((el) => (el.textContent || '').trim().slice(0, 14))
  o.barOverlap = []
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = rect(items[i]), b = rect(items[j])
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1.5) o.barOverlap.push(`${(items[i].textContent || '').trim().slice(0, 10)}/${(items[j].textContent || '').trim().slice(0, 10)}`)
  }
  o.barH = br ? br.height : 0
  // anything wider than the viewport that is not inside its own scroller
  o.wide = []
  for (const el of document.body.querySelectorAll('*')) {
    if (!vis(el) || el.closest('.tape-wrap, .decode-tape, canvas, svg, dialog:not([open]), .sub, .track, .trackcol, .chad, pre, .tape-frame, .hero-canvas')) continue
    const r = rect(el)
    if (r.right > innerWidth + 2 && r.left < innerWidth) {
      let p = el.parentElement, scroll = false
      while (p && p !== document.body) { const ox = getComputedStyle(p).overflowX; if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') { scroll = true; break } p = p.parentElement }
      if (!scroll) o.wide.push(el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] + ' +' + Math.round(r.right - innerWidth))
    }
  }
  o.wide = o.wide.slice(0, 6)
  // text cut off by its own box
  o.clipped = []
  for (const el of document.body.querySelectorAll('h1,h2,h3,h4,p,li,a,button,span,b,summary,figcaption,td,th,label,dt,dd')) {
    if (!vis(el) || el.closest('canvas, svg, .sr, .tcard, dialog:not([open]), .tape-wrap, [aria-hidden=true]')) continue
    if (!(el.textContent || '').trim()) continue
    const cs = getComputedStyle(el)
    if (cs.opacity === '0' || el.closest('.hero-name')) continue // the real name is drawn on the canvas; this copy is for screen readers
    if ((cs.overflowX === 'hidden' || cs.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 2 && cs.textOverflow !== 'ellipsis') o.clipped.push(el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] + ' "' + el.textContent.trim().slice(0, 24) + '" ' + el.scrollWidth + '>' + el.clientWidth)
    else if ((cs.overflowY === 'hidden' || cs.overflowY === 'clip') && el.scrollHeight > el.clientHeight + 3 && cs.display !== 'inline') o.clipped.push(el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] + ' "' + el.textContent.trim().slice(0, 24) + '" h ' + el.scrollHeight + '>' + el.clientHeight)
  }
  o.clipped = o.clipped.slice(0, 6)
  // the chart
  const wr = document.querySelector('.tape-wrap'), fr = document.querySelector('.tape-frame')
  if (wr && fr) { o.chart = { vy: wr.scrollHeight - wr.clientHeight, ys: getComputedStyle(wr).overflowY, frameX: fr.scrollWidth - fr.clientWidth, h: Math.round(rect(fr).height), w: Math.round(rect(fr).width) } }
  // Chad stays on screen
  const chad = document.querySelector('.chad-hit')
  if (chad) { const r = rect(chad); const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2; o.chadIn = cx >= 11 && cx <= innerWidth - 11 && cy >= 11 && cy <= innerHeight - 11 }
  // (the 44px hit box may reach 5px past the edge; the disc itself, about 22px, must not)
  // the controls a reader needs are present and big enough to hit (coarse check: nothing interactive under 24px)
  o.tiny = []
  for (const el of document.querySelectorAll('a[href], button, input, summary, select')) {
    if (!vis(el) || el.closest('.sr, dialog:not([open]), .skip') || el.classList.contains('skip')) continue
    const r = rect(el)
    if (el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.closest('p, li, figcaption, dd, td')) continue
    if (el.classList.contains('cite-n')) continue // 14x15 to look at, with a larger invisible hit area (checked by regression/interactions.mjs)
    if (r.width < 24 || r.height < 24) o.tiny.push(el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] + ' ' + Math.round(r.width) + 'x' + Math.round(r.height))
  }
  o.tiny = o.tiny.slice(0, 6)
  return o
}
// every title card shows its name: holes cover a sensible share of the card once it is on screen
const titleProbe = () => [...document.querySelectorAll('.tcard canvas')].map((cv) => {
  const g = cv.getContext('2d'), d = g.getImageData(0, 0, cv.width, cv.height).data
  let clear = 0, n = 0
  for (let i = 3; i < d.length; i += 4 * 17) { n++; if (d[i] < 40) clear++ }
  return { id: cv.closest('.chapter').id, cover: n ? clear / n : 0, w: cv.width, h: cv.height }
})

async function walk(page, cfg) {
  const H = await page.evaluate(() => document.documentElement.scrollHeight)
  const step = Math.max(300, Math.round((await page.evaluate(() => innerHeight)) * 0.8))
  for (let y = 0; y < H; y += step) { await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); await page.waitForTimeout(45) }
}

async function openContext(cfg) {
  const [w, h] = cfg.win
  if (cfg.engine === 'chromium' && cfg.kind === 'zoom') {
    const dir = fs.mkdtempSync(path.join(tmp, 'zoom-'))
    fs.mkdirSync(path.join(dir, 'Default'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'Default', 'Preferences'), JSON.stringify({ partition: { per_host_zoom_levels: { x: { '127.0.0.1': { zoom_level: Math.log(cfg.zoom) / Math.log(1.2) } } } } }))
    const ctx = await chromium.launchPersistentContext(dir, { channel: 'chrome', headless: true, viewport: null, args: [`--window-size=${w},${h}`] })
    return { ctx, page: ctx.pages()[0] || (await ctx.newPage()), close: async () => { await ctx.close(); fs.rmSync(dir, { recursive: true, force: true }) } }
  }
  if (cfg.engine === 'firefox' && cfg.kind === 'zoom') {
    const b = await firefox.launch({ firefoxUserPrefs: { 'layout.css.devPixelsPerPx': String(cfg.zoom) } })
    const ctx = await b.newContext({ viewport: { width: w, height: h } })
    return { ctx, page: await ctx.newPage(), close: async () => b.close() }
  }
  const launch = { chromium: () => chromium.launch({ channel: 'chrome' }), firefox: () => firefox.launch(), webkit: () => webkit.launch() }[cfg.engine]
  const b = await launch()
  // "resized-as-zoom": the viewport a zoom would produce, NOT a zoom
  const vw = cfg.kind === 'resized' ? Math.round(w / cfg.zoom) : w, vh = cfg.kind === 'resized' ? Math.round(h / cfg.zoom) : h
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, hasTouch: !!cfg.touch, isMobile: !!cfg.touch && cfg.engine !== 'firefox', deviceScaleFactor: cfg.kind === 'resized' ? 1 : cfg.touch ? 2 : 1 })
  return { ctx, page: await ctx.newPage(), close: async () => b.close() }
}

let n = 0
for (const cfg of cfgs) {
  n++
  let h
  try {
    h = await openContext(cfg)
    const { page } = h
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(4800) // long enough for Chad's arrival drop to land
    const a0 = await page.evaluate(analyse)
    // is the zoom real?
    if (cfg.kind === 'zoom') {
      const want = cfg.zoom
      if (Math.abs(a0.dpr / (cfg.engine === 'firefox' ? 1 : 1) - want) > 0.03) note(cfg.name, 'zoom', `devicePixelRatio ${a0.dpr}, expected ${want}: this is not the zoom it claims to be`)
    }
    await walk(page, cfg)
    // sample the layout at the top, in a project, in About and at the foot of the page
    const spots = ['#top', '#rag', '#seo', '#aura', '#about', 'footer']
    const agg = { hOverflow: 0, barOut: new Set(), barOverlap: new Set(), wide: new Set(), clipped: new Set(), tiny: new Set(), chart: null, chadOut: 0 }
    for (const s of spots) {
      await page.evaluate((sel) => { const el = document.querySelector(sel); if (el) scrollTo({ top: sel === 'footer' ? document.documentElement.scrollHeight : el.getBoundingClientRect().top + scrollY + (sel === '#top' ? 0 : 60), behavior: 'instant' }) }, s)
      await page.waitForTimeout(450)
      const a = await page.evaluate(analyse)
      agg.hOverflow = Math.max(agg.hOverflow, a.hOverflow)
      a.barOut.forEach((x) => agg.barOut.add(x)); a.barOverlap.forEach((x) => agg.barOverlap.add(x)); a.wide.forEach((x) => agg.wide.add(x)); a.clipped.forEach((x) => agg.clipped.add(x)); a.tiny.forEach((x) => agg.tiny.add(x))
      if (a.chart) agg.chart = a.chart
      if (a.chadIn === false) agg.chadOut++
    }
    // title cards, one at a time on screen
    const covers = []
    for (const id of await page.evaluate(() => [...document.querySelectorAll('.tcard')].map((t) => t.closest('section').id))) {
      await page.evaluate((i) => { const r = document.querySelector(`#${i} .tcard`).getBoundingClientRect(); scrollTo({ top: scrollY + r.top - innerHeight * 0.18, behavior: 'instant' }) }, id)
      await page.waitForTimeout(380)
      const t = (await page.evaluate(titleProbe)).find((x) => x.id === id)
      covers.push(t)
      if (!t || t.cover < 0.03 || t.cover > 0.5) note(cfg.name, 'title', `${id} title card holes cover ${t ? (t.cover * 100).toFixed(1) : '?'}%`)
    }
    // the chart in this layout
    await page.evaluate(() => { const r = document.querySelector('.rhythm'); scrollTo({ top: scrollY + r.getBoundingClientRect().top - 70, behavior: 'instant' }) }); await page.waitForTimeout(500)
    const chart = (await page.evaluate(analyse)).chart
    if (process.env.SHOTS && /zoom (67|80|100|125|150|200)%|resized-as-(67|80|100|125|150|200)%/.test(cfg.name) && cfg.win[0] === 1440) {
      const base = path.join(out, cfg.name.replace(/[^a-z0-9]+/gi, '-'))
      // Playwright's own screenshot of a really zoomed window is cropped (it sizes the frame from the layout viewport), so ask Chrome for what the window shows
      const cdp = await page.context().newCDPSession(page)
      const snap = async (file) => fs.writeFileSync(file, Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
      await snap(`${base}-about.png`)
      // the same four places at every zoom: the first screen, a title with its text, NORTH POLE's demo, the achievements
      for (const [tag, sel, off] of [['hero', null, 0], ['title', '#rag .tcard', 0.25], ['north-demo', '#north .plate.lab', 0.08], ['achievements', '.awards', 0.1]]) {
        await page.evaluate(([q, o]) => { if (!q) { scrollTo({ top: 0, behavior: 'instant' }); return } const e = document.querySelector(q); scrollTo({ top: scrollY + e.getBoundingClientRect().top - innerHeight * o, behavior: 'instant' }) }, [sel, off]); await page.waitForTimeout(700)
        await snap(`${base}-${tag}.png`)
      }
      await cdp.detach()
    }
    // report
    if (agg.hOverflow > 0) note(cfg.name, 'overflow', `page is ${agg.hOverflow}px wider than the window`)
    if (agg.barOut.size) note(cfg.name, 'topbar', `items outside the top bar: ${[...agg.barOut].join(', ')}`)
    if (agg.barOverlap.size) note(cfg.name, 'topbar', `top bar items overlap: ${[...agg.barOverlap].join(', ')}`)
    if (agg.wide.size) note(cfg.name, 'wide', `${[...agg.wide].join('; ')}`)
    if (agg.clipped.size) note(cfg.name, 'clipped', `${[...agg.clipped].join('; ')}`)
    if (cfg.touch && agg.tiny.size) note(cfg.name, 'target', `touch targets under 24px: ${[...agg.tiny].join('; ')}`)
    if (chart && (chart.vy > 0 || chart.ys !== 'hidden')) note(cfg.name, 'chart', `tape scrolls vertically (${chart.vy}px, ${chart.ys})`)
    if (chart && chart.frameX > 0) note(cfg.name, 'chart', `chart frame overflows by ${chart.frameX}px`)
    if (agg.chadOut > 2) note(cfg.name, 'chad', `Chad off screen at ${agg.chadOut} of ${spots.length} positions`)
    if (errors.length) note(cfg.name, 'errors', errors.join(' | '))
    rows.push({ cfg: cfg.name, kind: cfg.kind, dpr: +a0.dpr.toFixed(2), cssW: a0.iw, cssH: a0.ih, bar: Math.round(a0.barH), chart: chart ? `${chart.w}x${chart.h}` : '-' })
    console.log(`[${n}/${cfgs.length}] ${cfg.name}: ${cfg.kind}, dpr ${a0.dpr.toFixed(2)}, CSS ${a0.iw}x${a0.ih}, title cover ${covers.map((c) => c ? Math.round(c.cover * 100) : '?').join('/')}%`)
  } catch (e) {
    note(cfg.name, 'run', String(e.message).split('\n')[0])
  } finally { await h?.close().catch(() => {}) }
}
fs.writeFileSync(path.join(out, 'matrix.json'), JSON.stringify({ rows, problems }, null, 1))
console.log(`\nmatrix: ${cfgs.length} configurations, ${problems.length} problems`)
process.exit(problems.length ? 1 : 0)
