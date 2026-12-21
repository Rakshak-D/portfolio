// Records the transitions that a still screenshot cannot show, and saves the intermediate states of every title card.
//   OUT=output/review node tests/visual/transitions.mjs
// Videos (Chrome): a slow continuous scroll, a fast scroll with reversals, and a resize while a card is mid-transition,
// on desktop and on a phone. Stills: eight states of each title card between "just entering" and "fully open".
import { chromium } from 'playwright'
import { mkdir, readdir, rename, rm } from 'node:fs/promises'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const out = process.env.OUT || 'output/review'
await mkdir(out + '/video', { recursive: true })
await mkdir(out + '/title-states', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })

const scrollTo = (p, y) => p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y)

async function run(name, viewport, mobile) {
  const tmp = `${out}/video/tmp-${name}`
  const ctx = await browser.newContext({ viewport, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 1, recordVideo: { dir: tmp, size: viewport } })
  const p = await ctx.newPage()
  await p.goto(url); await p.waitForTimeout(2200)
  const total = await p.evaluate(() => document.documentElement.scrollHeight)
  const tops = await p.evaluate(() => [...document.querySelectorAll('.tcard')].map((c) => ({ title: c.dataset.title, top: c.getBoundingClientRect().top + scrollY, h: c.getBoundingClientRect().height })))

  // 1. title-card states: eight scroll positions per card, from entering at the bottom edge to settled at 38%
  for (const t of tops) {
    const mid = t.top + t.h / 2
    for (let k = 0; k < 8; k++) {
      const prog = k / 7                                     // matches progress() in titles.ts
      const y = mid - (viewport.height - prog * viewport.height * 0.62)
      await scrollTo(p, Math.max(0, y)); await p.waitForTimeout(220)
      await p.screenshot({ path: `${out}/title-states/${name}-${t.title}-${k}.png` })
    }
  }

  // 2. slow continuous scroll through the whole page (this is what the video shows first)
  await scrollTo(p, 0); await p.waitForTimeout(500)
  const step = mobile ? 14 : 18
  for (let y = 0; y < total - viewport.height; y += step) { await scrollTo(p, y); await p.waitForTimeout(16) }
  await p.waitForTimeout(400)

  // 3. fast scroll with reversal across every title card
  for (const t of tops) {
    const base = Math.max(0, t.top - viewport.height * 0.9)
    for (let i = 0; i <= 12; i++) { await scrollTo(p, base + i * viewport.height * 0.09); await p.waitForTimeout(12) }
    for (let i = 12; i >= 4; i--) { await scrollTo(p, base + i * viewport.height * 0.09); await p.waitForTimeout(12) }
    for (let i = 4; i <= 10; i++) { await scrollTo(p, base + i * viewport.height * 0.09); await p.waitForTimeout(12) }
    await p.waitForTimeout(250)
  }

  // 4. stop mid-transition and resize
  const mid = tops[2]
  await scrollTo(p, mid.top - viewport.height * 0.45); await p.waitForTimeout(300)
  await p.setViewportSize({ width: viewport.width + 70, height: viewport.height - 60 }); await p.waitForTimeout(700)
  await p.setViewportSize(viewport); await p.waitForTimeout(700)

  // 5. direct navigation between chapters
  for (const id of ['cortex', 'slate', 'rag', 'punctum', 'seo']) { await p.evaluate((id) => { location.hash = id }, id); await p.waitForTimeout(1900) }
  await p.goBack(); await p.waitForTimeout(900)

  const v = p.video()
  await ctx.close()
  const file = await v.path()
  await rename(file, `${out}/video/transitions-${name}.webm`)
  await rm(tmp, { recursive: true, force: true })
  console.log(`recorded transitions-${name}.webm, ${tops.length * 8} title states`)
}

await run('desktop', { width: 1280, height: 800 }, false)
await run('phone', { width: 390, height: 844 }, true)
await browser.close()
