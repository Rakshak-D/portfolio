// Page profile in Chrome: load, payload, idle and interaction CPU, memory growth, hidden-tab activity.
//   PORTFOLIO_URL=http://127.0.0.1:4322/ node tests/perf/profile.mjs [runs=3]
// Run it on two builds one after the other for a before/after (never at the same time: they would compete for the CPU).
// Every number is the median of `runs` fresh browser contexts. "Main" is the page's main-thread busy time as a share
// of one core (CDP Performance.TaskDuration); "CPU" is every browser process's CPU time as a share of one core.
import { chromium } from 'playwright'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const runs = +(process.argv[2] || 3)
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN }
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu-vsync'] })
const cdp = await browser.newBrowserCDPSession()
const cpu = async () => (await cdp.send('SystemInfo.getProcessInfo')).processInfo.reduce((a, p) => a + p.cpuTime, 0)
const R = {}
const put = (k, v) => (R[k] ||= []).push(v)

for (let run = 0; run < runs; run++) {
  for (const warm of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    const pc = await ctx.newCDPSession(page)
    await pc.send('Performance.enable'); await pc.send('Network.enable')
    if (warm) { await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(800) }   // fills the HTTP cache of this context
    await page.addInitScript(() => {
      window.__perf = { lcp: 0, cls: 0, long: 0, tbt: 0 }
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__perf.lcp = e.startTime }).observe({ type: 'largest-contentful-paint', buffered: true })
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__perf.cls += e.value }).observe({ type: 'layout-shift', buffered: true })
      new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__perf.long++; window.__perf.tbt += Math.max(0, e.duration - 50) } }).observe({ type: 'longtask', buffered: true })
    })
    const sizes = []
    pc.on('Network.loadingFinished', (e) => sizes.push(e))
    const types = new Map(); pc.on('Network.responseReceived', (e) => types.set(e.requestId, { type: e.type, url: e.response.url, fromCache: e.response.fromDiskCache || e.response.fromServiceWorker }))
    const t0 = Date.now()
    await page.goto(url, { waitUntil: 'load' })
    const loadMs = Date.now() - t0
    await page.waitForTimeout(2500)
    const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd } })
    const pf = await page.evaluate(() => window.__perf)
    const tag = warm ? 'warm' : 'cold'
    put(`${tag} DOMContentLoaded ms`, nav.dcl); put(`${tag} load ms`, nav.load); put(`${tag} LCP ms`, pf.lcp); put(`${tag} CLS`, pf.cls); put(`${tag} long tasks`, pf.long); put(`${tag} TBT ms`, pf.tbt)
    if (!warm) {
      let js = 0, css = 0, img = 0, font = 0, all = 0, jsRaw = 0
      const res = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => ({ n: e.name, t: e.transferSize, d: e.decodedBodySize, i: e.initiatorType })))
      for (const e of res) { all += e.t; if (/\.js(\?|$)/.test(e.n)) { js += e.t; jsRaw += e.d } else if (/\.css/.test(e.n)) css += e.t; else if (/\.(png|jpe?g|webp|svg)/.test(e.n)) img += e.t; else if (/\.woff/.test(e.n)) font += e.t }
      put('transfer total KB', all / 1024); put('JS transferred KB (first paint to idle, lazy chunks load on scroll)', js / 1024); put('JS decoded KB', jsRaw / 1024); put('CSS transferred KB', css / 1024); put('fonts KB', font / 1024); put('images KB', img / 1024)
    }
    if (warm) {                                   // the behaviour numbers are taken once per run, on the warm page
      const task = async () => (await pc.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value
      const measure = async (ms, action) => { const c0 = await cpu(), k0 = await task(), t = Date.now(); await action(ms); const dt = (Date.now() - t) / 1000; return { cpu: ((await cpu()) - c0) / dt * 100, main: ((await task()) - k0) / dt * 100 } }
      const H = await page.evaluate(() => document.documentElement.scrollHeight)
      const heap0 = await page.evaluate(() => performance.memory?.usedJSHeapSize || 0)
      // a full scroll sweep also mounts every lab; count the dropped frames while it runs
      await page.evaluate(() => { window.__f = []; let l = performance.now(); const t = (n) => { window.__f.push(n - l); l = n; requestAnimationFrame(t) }; requestAnimationFrame(t) })
      for (let y = 0; y < H; y += 500) { await page.mouse.wheel(0, 500); await page.waitForTimeout(40) }
      await page.waitForTimeout(600)
      const fr = await page.evaluate(() => window.__f.slice(5))
      put('scroll sweep: frames over 33 ms (of all)', fr.filter((d) => d > 33).length / fr.length * 100)
      put('scroll sweep: worst frame ms', Math.max(...fr))
      for (let k = 0; k < 2; k++) { await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300); for (let y = 0; y < H; y += 900) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(25) } }
      await page.evaluate(() => { const t = (document.querySelector('#north .tcard') || document.querySelector('#rag .tcard')); scrollTo(0, t.getBoundingClientRect().top + scrollY - 40) }); await page.waitForTimeout(1500)
      const box = await page.evaluate(() => { const r = (document.querySelector('#north .tcard') || document.querySelector('#rag .tcard')).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } })
      await page.mouse.move(box.x + 300, Math.max(120, box.y + box.h / 2)); await page.waitForTimeout(600)
      const rest = await measure(4000, (ms) => page.waitForTimeout(ms))
      put('pointer at rest on a title: main %', rest.main); put('pointer at rest on a title: CPU %', rest.cpu)
      const mv = await measure(4000, async (ms) => { const e = Date.now() + ms; let i = 0; while (Date.now() < e) { await page.mouse.move(box.x + 120 + ((i * 37) % (box.w - 240)), Math.max(120, box.y + box.h * (0.3 + 0.4 * Math.abs(Math.sin(i / 9))))); i++; await page.waitForTimeout(8) } })
      put('pointer moving over a title: main %', mv.main); put('pointer moving over a title: CPU %', mv.cpu)
      await page.mouse.move(10, 10)
      await page.evaluate(() => { scrollTo(0, 3000) }); await page.waitForTimeout(1500)
      const still = await measure(4000, (ms) => page.waitForTimeout(ms))
      put('idle, pointer outside the roll: main %', still.main)
      const heap1 = await page.evaluate(() => performance.memory?.usedJSHeapSize || 0)
      put('JS heap growth after 3 sweeps MB', (heap1 - heap0) / 1048576)
      // a hidden tab must stop drawing
      const bg = await ctx.newPage(); await bg.goto('about:blank'); await bg.bringToFront(); await page.waitForTimeout(500)
      await page.evaluate(() => { window.__r = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => { window.__r++; f(t) }) })
      await page.waitForTimeout(2500)
      put('hidden tab: rAF callbacks in 2.5 s', await page.evaluate(() => window.__r || 0))
      await bg.close()
    }
    await ctx.close()
  }
}
await browser.close()
if (process.env.RAW) console.log(JSON.stringify(R))
console.log(`profile of ${url} (median of ${runs})`)
for (const [k, v] of Object.entries(R)) console.log(`  ${k.padEnd(78)} ${med(v).toFixed(k.includes('CLS') ? 4 : 1)}`)
