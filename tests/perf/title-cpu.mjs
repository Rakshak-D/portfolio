// CPU cost of the title animations, measured in Chrome with the browser's own per-process CPU time.
//   node tests/perf/title-cpu.mjs [id=rag,aura,punctum]       (needs the preview on :4322)
// Scenarios per title: a mouse path across the title, the pointer resting on it, and no pointer at all.
// Reports two numbers per scenario: all browser processes' CPU as a share of ONE core, and the page's main-thread
// busy time (CDP Performance.TaskDuration), which is far less sensitive to what else the machine is doing.
import { chromium } from 'playwright'
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const ids = (process.argv[2] || 'rag,cortex,seo,punctum,aura,slate').split(',')
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu-vsync'] })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage()
const cdp = await browser.newBrowserCDPSession()
const pc = await ctx.newCDPSession(page)
await pc.send('Performance.enable')
const task = async () => (await pc.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value
await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(1500)
const H = await page.evaluate(() => document.documentElement.scrollHeight)
for (let y = 0; y < H; y += 700) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(40) }
const cpu = async () => (await cdp.send('SystemInfo.getProcessInfo')).processInfo.reduce((a, p) => a + p.cpuTime, 0)
const measure = async (ms, action) => {
  const c0 = await cpu(), k0 = await task(), t0 = Date.now()
  await action(ms)
  const dt = (Date.now() - t0) / 1000
  return { cpu: ((await cpu()) - c0) / dt * 100, main: ((await task()) - k0) / dt * 100 }
}
const rows = []
for (const id of ids) {
  await page.evaluate((i) => { const r = document.querySelector(`#${i} .tcard`).getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - 0.25 * innerHeight, behavior: 'instant' }) }, id)
  await page.waitForTimeout(800)
  const box = await page.evaluate((i) => { const r = document.querySelector(`#${i} .tcard`).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } }, id)
  await page.mouse.move(5, 5); await page.waitForTimeout(1200)
  const none = await measure(4000, (ms) => page.waitForTimeout(ms))
  const path = await measure(5000, async (ms) => {
    const t0 = Date.now()
    while (Date.now() - t0 < ms) { const k = (Date.now() - t0) / 700; await page.mouse.move(box.x + box.w * (0.2 + 0.3 * (0.5 + 0.5 * Math.sin(k))), box.y + box.h * (0.5 + 0.3 * Math.cos(k * 1.3))); await page.waitForTimeout(8) }
  })
  await page.mouse.move(box.x + box.w * 0.35, box.y + box.h * 0.5); await page.waitForTimeout(600)
  const rest = await measure(4000, (ms) => page.waitForTimeout(ms))
  await page.mouse.move(5, 5); await page.waitForTimeout(600)
  rows.push({ id, none, path, rest })
  console.log(id.padEnd(8), `idle ${none.main.toFixed(1)}%  path ${path.main.toFixed(1)}%  rest ${rest.main.toFixed(1)}%   (main thread)   cpu: idle ${none.cpu.toFixed(0)} path ${path.cpu.toFixed(0)} rest ${rest.cpu.toFixed(0)}`)
}
const avg = (k, f) => (rows.reduce((a, r) => a + r[k][f], 0) / rows.length).toFixed(1)
console.log(`MEAN main thread %: no pointer ${avg('none', 'main')}, mouse path ${avg('path', 'main')}, pointer at rest ${avg('rest', 'main')}`)
console.log(`MEAN browser CPU % of one core: no pointer ${avg('none', 'cpu')}, mouse path ${avg('path', 'cpu')}, pointer at rest ${avg('rest', 'cpu')}`)
await browser.close()
