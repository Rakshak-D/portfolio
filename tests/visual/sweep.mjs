// Visual sweep: scrolls the real page in small steps and saves a screenshot at each position.
//   node tests/visual/sweep.mjs <outdir> <width> <height> [step=0.55] [engine=chromium] [touch=0]
// It deliberately captures intermediate animation positions, not only chapter tops.
import { chromium, firefox, webkit } from 'playwright'
import { mkdir } from 'node:fs/promises'
const [, , out, w = '1440', h = '900', step = '0.55', engine = 'chromium', touch = '0'] = process.argv
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const launcher = { chromium: () => chromium.launch({ channel: 'chrome' }), firefox: () => firefox.launch(), webkit: () => webkit.launch() }[engine]
await mkdir(out, { recursive: true })
const b = await launcher()
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: touch === '1', isMobile: touch === '1' && engine !== 'firefox' })
const p = await ctx.newPage()
const errs = []
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })
await p.goto(url); await p.waitForTimeout(2200)
const total = await p.evaluate(() => document.documentElement.scrollHeight)
let i = 0
for (let y = 0; y < total - +h * 0.3; y += Math.round(+h * +step)) {
  await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y)
  await p.waitForTimeout(260)
  await p.screenshot({ path: `${out}/${String(i).padStart(3, '0')}-y${y}.png` })
  i++
}
console.log(`${i} shots, page ${total}px, errors: ${errs.join(' | ') || 'none'}`)
await b.close()
