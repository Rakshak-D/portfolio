// Chad must stay on the sheet, whatever the page is doing. Checked on every animation frame through wheel
// scrolling, smooth and instant jumps, a dialog, rotation and resizing, then the six-click easter egg.
// (A negative time step used to fling it thousands of pixels away during smooth scrolls.)
// Under reduced motion, every chapter's prop must actually be painted, not just recorded as arrived.
//   node tests/regression/chad.mjs            (Chrome; BROWSERS=chromium,firefox,webkit for all)
import { chromium, firefox, webkit } from 'playwright'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const engines = { chromium: () => chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' }), firefox: () => firefox.launch(), webkit: () => webkit.launch() }
let checks = 0
const fails = []
const ok = (c, m) => { checks++; if (!c) { fails.push(m); console.log('  FAIL', m) } }

for (const name of (process.env.BROWSERS || 'chromium').split(',')) {
  const browser = await engines[name]()
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const tag = `${name} ${width}x${height}`
    const page = await (await browser.newContext({ viewport: { width, height } })).newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(3500) // after the arrival drop
    await page.evaluate(() => {
      window.__bad = []; window.__frames = 0; window.__step = 'start'
      const tick = () => {
        const hit = document.querySelector('.chad-hit'), wrap = document.querySelector('body > .chad')
        const r = hit.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2
        const top = document.querySelector('.topbar-in').getBoundingClientRect().bottom
        const bar = document.querySelector('.bottombar'), bottom = bar.offsetHeight ? bar.getBoundingClientRect().top : innerHeight
        window.__frames++
        // an excursion to a title is deliberate, and a resize may take a frame to be laid out
        if (wrap.dataset.trip !== '1' && window.__step !== 'resize' && (x < 0 || x > innerWidth || y < top - 4 || y > bottom) && window.__bad.length < 5) window.__bad.push(`${window.__step}: (${Math.round(x)},${Math.round(y)})`)
        requestAnimationFrame(tick)
      }
      tick()
    })
    const step = (s) => page.evaluate((s) => { window.__step = s }, s)
    await step('wheel')
    for (let k = 0; k < 24; k++) { await page.mouse.wheel(0, k < 14 ? 900 : -700); await page.waitForTimeout(60) }
    await step('smooth')
    for (const id of ['slate', 'rag', 'about', 'punctum', 'top']) { await page.evaluate((i) => document.getElementById(i).scrollIntoView({ behavior: 'smooth' }), id); await page.waitForTimeout(550) }
    await step('instant')
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
    for (const f of [0.6, 0.2, 0.95, 0.05, 1, 0, 0.4]) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), max * f); await page.waitForTimeout(90) }
    await step('dialog')
    await page.keyboard.press('/'); await page.waitForTimeout(400); await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    await step('resize')
    for (const [w, h] of [[height, width], [700, height], [320, height], [width, height]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(450) }
    await step('settled'); await page.waitForTimeout(800)
    const out = await page.evaluate(() => ({ bad: window.__bad, frames: window.__frames }))
    ok(out.frames > 30, `${tag}: only ${out.frames} frames watched`)
    ok(out.bad.length === 0, `${tag}: Chad left the sheet: ${out.bad.join('; ')}`)
    await page.evaluate(() => { for (let k = 0; k < 6; k++) document.querySelector('.chad-hit').click() })
    ok(/only paper/.test(await page.evaluate(() => document.querySelector('.chad-say').textContent)), `${tag}: six clicks did not reach the easter egg`)
    ok(errors.length === 0, `${tag}: page errors ${errors.join(' | ')}`)
    await page.context().close()
  }
  // reduced motion: the loop stops between events, so the frame that brings the prop has to draw it
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const page = await (await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })).newPage()
    await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(1200)
    const bare = []
    for (const id of ['rag', 'north', 'cortex', 'seo', 'aura', 'about']) { // Slate's hat and Punctum's ring sit on the disc itself
      await page.evaluate((i) => scrollTo({ top: document.getElementById(i).getBoundingClientRect().top + scrollY + 200, behavior: 'instant' }), id)
      // wait until Chad says the prop has arrived, then look at whether it really is on the canvas
      await page.waitForFunction((i) => document.querySelector('body > .chad').dataset.prop === i, id, { timeout: 5000 }).catch(() => {})
      await page.waitForTimeout(400)
      const spread = await page.evaluate(() => { // painted extent beyond the disc, in disc widths
        const cv = document.querySelector('body > .chad canvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data
        let l = 1e9, t = 1e9, r = -1, b = -1
        for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 130) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) }
        return Math.max((r - l) / (b - t), (b - t) / (r - l))
      })
      if (!(spread > 1.15)) bare.push(`${id} (${spread.toFixed(2)})`)
    }
    ok(bare.length === 0, `${name} ${width}x${height} reduced motion: no prop painted for ${bare.join(', ')}`)
    await page.context().close()
  }
  await browser.close()
}
console.log(`\nchad: ${checks - fails.length}/${checks} checks passed`)
process.exit(fails.length ? 1 : 0)
