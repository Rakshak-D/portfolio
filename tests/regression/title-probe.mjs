// Title interaction probe: a title must answer a real pointer wherever it is visible, whichever chapter is "active".
//   node tests/regression/title-probe.mjs            (Chrome; BROWSERS=chromium,firefox,webkit for all)
// For every project title and several viewport positions it moves the real mouse over a letter, checks the
// element the browser hit-tests there, and checks that the canvas pixels change while the pointer is on it.
import { chromium, firefox, webkit } from 'playwright'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const engines = { chromium: () => chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' }), firefox: () => firefox.launch(), webkit: () => webkit.launch() }
const wanted = (process.env.BROWSERS || 'chromium').split(',')
const IDS = ['rag', 'north', 'cortex', 'seo', 'punctum', 'aura', 'slate']
// where the title's vertical centre sits in the viewport, as a fraction of its height
const SPOTS = [
  ['top', 0.2], ['upper-middle', 0.38], ['middle', 0.55], ['lower', 0.75], ['near-bottom', 0.88], ['partly-below', 1.0], ['partly-above', 0.04],
]
const fails = []
let checks = 0
const ok = (c, m) => { checks++; if (!c) { fails.push(m); console.log('  FAIL', m) } }

const settle = async (page) => { let last = -1; for (let k = 0; k < 40; k++) { const y = await page.evaluate(() => scrollY); if (Math.abs(y - last) < 0.5) return; last = y; await page.waitForTimeout(120) } } // smooth wheel scrolling may still be in flight
const sum = (page, id) => page.evaluate((i) => {
  const cv = document.querySelector(`#${i} .tcard canvas`); const g = cv.getContext('2d')
  const d = g.getImageData(0, 0, cv.width, cv.height).data; let h = 0
  for (let k = 0; k < d.length; k += 37) h = (h * 31 + d[k]) | 0
  return h
}, id)

for (const name of wanted) {
  const browser = await engines[name]()
  const vp = { width: 1440, height: 900 }
  const innerHeight_ = vp.height
  const ctx = await browser.newContext({ viewport: vp })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(1500)
  // walk the page once so lazy labs and fonts are ready
  const H = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < H; y += 700) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(40) }
  for (const id of IDS) {
    for (const [label, frac] of SPOTS) {
      const tag = `${name} ${id} @${label}`
      // place the title's centre at frac * innerHeight (clamped so the document can actually scroll there)
      await page.evaluate(([i, f]) => {
        const r = document.querySelector(`#${i} .tcard`).getBoundingClientRect()
        scrollTo({ top: scrollY + r.top + r.height / 2 - f * innerHeight, behavior: 'instant' })
      }, [id, frac])
      await page.waitForTimeout(450)
      const info = await page.evaluate((i) => {
        const el = document.querySelector(`#${i} .tcard`); const r = el.getBoundingClientRect()
        const cv = el.querySelector('canvas')
        const bar = document.querySelector('.topbar-in')?.getBoundingClientRect().bottom ?? 0
        const vis = { t: Math.max(bar, r.top), b: Math.min(innerHeight, r.bottom) }
        return { r: { left: r.left, top: r.top, width: r.width, height: r.height }, visH: Math.max(0, vis.b - vis.t), vis, ready: el.classList.contains('ready') }
      }, id)
      if (info.visH < 24) { console.log(`  skip ${tag}: only ${Math.round(info.visH)}px visible`); continue }
      // pick a spot on a letter inside the visible part: sample the canvas for the dark/coloured holes row
      const pt = await page.evaluate(([i, vt, vb]) => {
        const el = document.querySelector(`#${i} .tcard`); const r = el.getBoundingClientRect()
        // aim at 40% of the card width and the middle of its visible band
        return { x: r.left + r.width * 0.34, y: (vt + vb) / 2 }
      }, [id, info.vis.t, info.vis.b])
      // nine points across the visible band must all reach the title canvas (nothing invisible may sit on top of it)
      const blockers = await page.evaluate(([i, vt, vb]) => {
        const el = document.querySelector(`#${i} .tcard`); const r = el.getBoundingClientRect(); const bad = []
        for (const fx of [0.08, 0.3, 0.5, 0.7, 0.92]) for (const fy of [0.25, 0.75]) {
          const x = r.left + r.width * fx, y = vt + (vb - vt) * fy
          const e = document.elementFromPoint(x, y)
          if (!e || !el.contains(e)) bad.push(`${Math.round(x)},${Math.round(y)}→${e ? e.tagName + '.' + (e.className?.baseVal ?? e.className) : 'null'}`)
        }
        return bad
      }, [id, info.vis.t, info.vis.b])
      ok(blockers.length === 0, `${tag}: points not reaching the title: ${blockers.join(' ')}`)
      await page.mouse.move(5, 5); await page.waitForTimeout(500)
      const rest = await sum(page, id)
      await page.mouse.move(pt.x - 30, pt.y); await page.mouse.move(pt.x, pt.y, { steps: 6 }); await page.waitForTimeout(450)
      const hover = await sum(page, id)
      ok(rest !== hover, `${tag}: canvas did not change while the pointer was on it`)
      await page.mouse.move(5, 5); await page.waitForTimeout(300)
    }
  }
  // arriving from either scroll direction, and a tap, with another chapter active
  for (const id of IDS) {
    for (const dir of ['down', 'up']) {
      const tag = `${name} ${id} arrive-${dir}`
      await page.evaluate(([i, d]) => {
        const r = document.querySelector(`#${i} .tcard`).getBoundingClientRect(); const mid = scrollY + r.top + r.height / 2
        scrollTo({ top: d === 'down' ? mid - innerHeight * 1.2 : mid - innerHeight * (-0.2), behavior: 'instant' })
      }, [id, dir])
      await page.waitForTimeout(150)
      // scroll by wheel until the title sits at 70% of the viewport, then play with it
      for (let k = 0; k < 40; k++) {
        const y = await page.evaluate((i) => { const r = document.querySelector(`#${i} .tcard`).getBoundingClientRect(); return r.top + r.height / 2 }, id)
        const want = innerHeight_ * 0.7
        if (Math.abs(y - want) < 40) break
        await page.mouse.wheel(0, Math.max(-300, Math.min(300, y - want))); await page.waitForTimeout(60); await settle(page) // Firefox queues smooth wheel scrolling: let each step land before the next
      }
      // Firefox's wheel can fall short of the target; finish the positioning exactly (the probe tests the title, not the wheel)
      await settle(page)
      {
        const y = await page.evaluate((i) => { const r = document.querySelector(`#${i} .tcard`).getBoundingClientRect(); return r.top + r.height / 2 }, id)
        if (Math.abs(y - innerHeight_ * 0.7) >= 40) await page.evaluate((d) => scrollBy({ top: d, behavior: 'instant' }), y - innerHeight_ * 0.7)
      }
      await settle(page); await page.waitForTimeout(400); await settle(page)
      const act = await page.evaluate(() => document.body.dataset.active)
      const box = await page.evaluate((i) => { const r = document.querySelector(`#${i} .tcard`).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } }, id)
      await page.mouse.move(5, 5); await page.waitForTimeout(400)
      const rest = await sum(page, id)
      await page.mouse.move(box.x + box.w * 0.3, box.y + box.h * 0.5, { steps: 5 }); await page.waitForTimeout(450)
      ok(rest !== (await sum(page, id)), `${tag}: no response (active chapter was "${act}")`)
      // a click punches a hole: pulses and a pop change the picture again
      const before = await sum(page, id)
      await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(120)
      ok(before !== (await sum(page, id)), `${tag}: click did not punch a hole`)
      await page.mouse.move(5, 5); await page.waitForTimeout(250)
    }
  }
  ok(errors.length === 0, `${name}: page errors ${errors.join(' | ')}`)
  await browser.close()
}
console.log(`\ntitle probe: ${checks - fails.length}/${checks} checks passed`)
process.exit(fails.length ? 1 : 0)
