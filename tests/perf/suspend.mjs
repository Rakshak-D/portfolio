// Do the animations stop when nothing is looking at them? Counts requestAnimationFrame callbacks and timer ticks per
// second in four situations, and the page's main-thread busy time.
//   node tests/perf/suspend.mjs        (needs the preview on :4322; Chrome)
import { chromium } from 'playwright'
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const browser = await chromium.launch({ channel: 'chrome' })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage()
await page.addInitScript(() => {
  window.__n = { raf: 0, timer: 0 }
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (f) => raf((t) => { window.__n.raf++; f(t) })
  const si = window.setInterval.bind(window), st = window.setTimeout.bind(window)
  window.setInterval = (f, ...a) => si((...x) => { window.__n.timer++; return f(...x) }, ...a)
  window.setTimeout = (f, ...a) => st((...x) => { window.__n.timer++; return f(...x) }, ...a)
})
await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(1500)
const H = await page.evaluate(() => document.documentElement.scrollHeight)
for (let y = 0; y < H; y += 700) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(40) }
const pc = await ctx.newCDPSession(page); await pc.send('Performance.enable')
const task = async () => (await pc.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value
const probe = async (label, ms = 5000) => {
  await page.evaluate(() => { window.__n.raf = 0; window.__n.timer = 0 })
  const k0 = await task(), t0 = Date.now()
  await page.waitForTimeout(ms)
  const dt = (Date.now() - t0) / 1000
  const n = await page.evaluate(() => ({ ...window.__n, hidden: document.hidden }))
  console.log(label.padEnd(54), `raf ${(n.raf / dt).toFixed(1)}/s  timers ${(n.timer / dt).toFixed(1)}/s  main thread ${(((await task()) - k0) / dt * 100).toFixed(1)}%  document.hidden=${n.hidden}`)
}
const goto = async (sel, off = 0) => { await page.evaluate(([s, o]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollTo({ top: scrollY + r.top - o, behavior: 'instant' }) }, [sel, off]); await page.waitForTimeout(3500) }
await page.mouse.move(5, 5)
await goto('#top', 0); await probe('hero in view, nothing moving')
await goto('#rag .tcard', 200); await probe('a title in view, left alone (idle moments allowed)')
await goto('#seo .ch-body', 0); await probe('inside a chapter, no title, no lab in view')
await goto('.rhythm', 80); await probe('About chart in view')
// a hovered title, then the tab goes to the background
await goto('#aura .tcard', 200)
const b = await page.evaluate(() => { const r = document.querySelector('#aura .tcard').getBoundingClientRect(); return { x: r.left + r.width * 0.3, y: r.top + r.height / 2 } })
await page.mouse.move(b.x, b.y); await page.waitForTimeout(800)
await probe('pointer resting on a title', 4000)
// the document goes hidden (forced: headless Chrome does not flip document.hidden for a background tab)
await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
await page.mouse.move(b.x + 40, b.y + 10); await page.waitForTimeout(500)
await probe('document hidden, pointer moved over the title', 4000)
await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')) })
await page.waitForTimeout(500)
await goto('#seo .ch-body', 0)
await page.mouse.move(700, 500); await page.waitForTimeout(500)
await probe('title scrolled out of view, pointer where it was', 4000)
await browser.close()
