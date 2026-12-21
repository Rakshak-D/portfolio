// Chad, its prop and the monumental titles, measured from pixels (bounding boxes cannot see canvas artwork).
//   node tests/visual/clearance.mjs              every viewport below, against the preview on :4322
//   VP=390x844 SHOTS=dir node tests/visual/clearance.mjs
//   ENGINE=firefox|webkit node tests/visual/clearance.mjs
//
// For every project, at the scroll position that puts its title level with Chad:
//   - "swept": every pixel Chad's canvas paints over one full prop cycle (excursions to the title are intentional and excluded)
//   - "ink":   every pixel the title paints (screenshot with the title minus one of bare paper in its place;
//             the card behind the punched canvas is the project colour, so it has to be papered over too)
// Fails when the two come within CLEAR px, when a title is closer than EDGE px to the right of the screen,
// or when a title starts left of the text column or Chad paints into that column at all.
import { mkdirSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const engine = process.env.ENGINE || 'chromium'
const launch = { chromium: () => chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' }), firefox: () => firefox.launch(), webkit: () => webkit.launch() }[engine]
const VPS = (process.env.VP || '320x568,360x800,375x812,390x844,412x915,430x932,768x1024,820x1180,844x390,667x375,1024x768,1138x712,1280x720,1366x768,1440x900,1536x864,1920x1080,2560x1440,3440x1440').split(',')
const CHAPTERS = ['rag', 'north', 'cortex', 'seo', 'punctum', 'aura', 'slate']
const CLEAR = 4, EDGE = 12
const SHOTS = process.env.SHOTS
if (SHOTS) mkdirSync(SHOTS, { recursive: true })

/** Runs in the page: every pixel Chad paints over one full prop cycle, in viewport coordinates. */
async function sweep() {
  const wrap = document.querySelector('body > .chad'), cv = wrap?.querySelector('canvas')
  if (!cv) return null
  const set = new Set(), props = new Set()
  const g = cv.getContext('2d', { willReadFrequently: true })
  let minX = 1e9, maxX = -1e9
  const end = performance.now() + 3900
  while (performance.now() < end) {
    if (wrap.dataset.trip !== '1') {
      if (wrap.dataset.prop) props.add(wrap.dataset.prop)
      const r = cv.getBoundingClientRect(), k = cv.width / r.width
      const d = g.getImageData(0, 0, cv.width, cv.height).data
      for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 130) {
        const px = Math.round(r.left + x / k)
        minX = Math.min(minX, px); maxX = Math.max(maxX, px)
        if (px >= 0) set.add(Math.round(r.top + y / k) * 10000 + px)
      }
    }
    await new Promise((ok) => setTimeout(ok, 90))
  }
  return { pts: [...set], props: [...props], minX, maxX }
}

const browser = await launch()
const fails = []
let checked = 0

for (const vp of VPS) {
  const [width, height] = vp.split('x').map(Number)
  const phone = width <= 820
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: phone && engine !== 'firefox' })
  const page = await ctx.newPage()
  await page.goto(url, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(2600)
  const row = []
  for (const id of CHAPTERS) {
    // put the middle of the title level with Chad (two passes: Chad moves as the page does)
    await page.evaluate((id) => scrollTo({ top: document.getElementById(id).getBoundingClientRect().top + scrollY, behavior: 'instant' }), id)
    await page.waitForTimeout(350)
    for (let pass = 0; pass < 2; pass++) {
      await page.evaluate((id) => {
        const t = document.querySelector(`#${id} .tcard`).getBoundingClientRect()
        const c = document.querySelector('.chad-hit')?.getBoundingClientRect()
        if (c) scrollBy({ top: t.top + t.height / 2 - (c.top + c.height / 2), behavior: 'instant' })
      }, id)
      await page.waitForTimeout(350)
    }
    await page.mouse.move(width - 2, 2)
    await page.waitForTimeout(1100)
    const swept = await page.evaluate(sweep)
    const shot = async (hideTitle) => {
      const s = await page.addStyleTag({ content: `body>.chad,.chad-say,#chads{visibility:hidden!important}${hideTitle ? '.tcard canvas{visibility:hidden!important}.tcard{background:var(--paper)!important}' : ''}` })
      const png = (await page.screenshot()).toString('base64')
      await s.evaluate((e) => e.remove())
      return png
    }
    const a = await shot(false), b = await shot(true)
    const ink = await page.evaluate(async ({ a, b, id }) => {
      const load = async (s) => { const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height) }
      const A = await load(a), B = await load(b)
      const card = document.querySelector(`#${id} .tcard`).getBoundingClientRect()
      const top = Math.max(0, Math.round(card.top), Math.round(document.querySelector('.topbar-in')?.getBoundingClientRect().bottom ?? 0))
      const bar = document.querySelector('.bottombar')
      const bottom = Math.min(A.height, Math.round(card.bottom), bar && bar.offsetHeight ? Math.round(bar.getBoundingClientRect().top) : A.height)
      const pts = []; let minX = 1e9, maxX = -1
      for (let y = top; y < bottom; y++) for (let x = 0; x < A.width; x++) {
        const i = (y * A.width + x) * 4
        // the title's dots, not the faint paper grain or their soft shadows
        if (Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]) > 90) { pts.push(y * 10000 + x); if (x < minX) minX = x; if (x > maxX) maxX = x }
      }
      const sec = document.getElementById(id)
      const column = Math.round(sec.getBoundingClientRect().left + parseFloat(getComputedStyle(sec).paddingLeft))
      return { pts, minX, maxX, column, vw: document.documentElement.clientWidth }
    }, { a, b, id })
    checked++
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${vp}-${id}.png` })
    if (!ink.pts.length) { fails.push(`${vp} ${id}: title not on screen, nothing measured`); continue }
    const right = ink.vw - 1 - ink.maxX
    if (right < EDGE) fails.push(`${vp} ${id}: title ${right}px from the right edge`)
    if (ink.minX < ink.column - 3) fails.push(`${vp} ${id}: title starts ${ink.column - ink.minX}px left of the text column`)
    if (!swept) continue // short screens without room for Chad have none
    const set = new Set(swept.pts)
    let near = 0
    const chadMax = swept.maxX
    for (const p of ink.pts) {
      let hit = false
      for (let dy = -CLEAR; dy <= CLEAR && !hit; dy++) for (let dx = -CLEAR; dx <= CLEAR; dx++) if (set.has(p + dy * 10000 + dx)) { hit = true; break }
      if (hit) near++
    }
    if (near) fails.push(`${vp} ${id}: Chad (${swept.props.join(',') || 'no prop'}) within ${CLEAR}px of the title (${near} title pixels; Chad reaches x=${chadMax}, title starts x=${ink.minX})`)
    if (chadMax > ink.column - 2) fails.push(`${vp} ${id}: Chad paints to x=${chadMax}, text column starts x=${ink.column}`)
    if (swept.minX < 0) fails.push(`${vp} ${id}: Chad is cut off by the left edge of the screen (x=${swept.minX})`)
    // the chapter's own prop, once Chad has settled on it
    let own = swept
    if (!swept.props.includes(id)) {
      await page.evaluate((id) => scrollTo({ top: document.getElementById(id).getBoundingClientRect().top + scrollY + innerHeight * 0.5, behavior: 'instant' }), id)
      await page.waitForTimeout(1500)
      own = await page.evaluate(sweep)
      if (!own.props.includes(id) && id !== 'punctum') fails.push(`${vp} ${id}: its prop never appeared, so its size is unmeasured`)
      if (own.maxX > ink.column - 2) fails.push(`${vp} ${id}: Chad's ${id} prop paints to x=${own.maxX}, text column starts x=${ink.column}`)
    }
    row.push(`${id} chad ${own.minX}–${Math.max(chadMax, own.maxX)} title ${ink.minX}–${ink.maxX}`)
  }
  // the last chapter and the footer carry the highlighter
  for (const [name, sel] of [['about', '#about'], ['footer', '.foot']]) {
    await page.evaluate((sel) => scrollTo({ top: document.querySelector(sel).getBoundingClientRect().top + scrollY + 40, behavior: 'instant' }), sel)
    await page.waitForTimeout(1500)
    const s = await page.evaluate(sweep)
    const column = await page.evaluate((sel) => { const e = document.querySelector(sel); return Math.round(e.getBoundingClientRect().left + parseFloat(getComputedStyle(e).paddingLeft)) }, sel)
    if (s && s.maxX > column - 2) fails.push(`${vp} ${name}: Chad paints to x=${s.maxX}, text column starts x=${column}`)
  }
  console.log(vp, '·', row.join(' · '))
  await ctx.close()
}
await browser.close()
console.log(fails.length ? `\n${fails.length} clearance failures (${engine}, ${checked} title views):\n  ` + fails.join('\n  ') : `\nclear: ${checked} title views, ${engine}`)
process.exit(fails.length ? 1 : 0)
