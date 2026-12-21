// The active chapter (body[data-active], the nav's aria-current, the address bar) must always match what is on screen,
// including right after a jump into a part of the page whose demonstrations have not loaded yet; and every in-page
// link must land with its target clear of the sticky bar.
//   node tests/regression/chapter-state.mjs        (needs the preview on :4322; Chrome)
import { chromium } from 'playwright'
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const fails = []; let checks = 0
const ok = (c, m) => { checks++; if (!c) { fails.push(m); console.log('  FAIL', m) } }

const truth = () => {
  // the chapter that contains the reading line (40% down the window), measured live
  const line = innerHeight * 0.4
  const secs = [...document.querySelectorAll('[data-chapter]')]
  let id = secs[0].id
  for (const s of secs) if (s.getBoundingClientRect().top <= line) id = s.id
  const cur = document.querySelector('.topnav [aria-current="true"]')?.dataset.nav
  return { truth: id, active: document.body.dataset.active, nav: cur ?? null, hash: location.hash.slice(1) || 'top' }
}

for (const [w, h, name] of [[1440, 900, 'desktop'], [390, 844, 'phone'], [844, 390, 'landscape']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 900, isMobile: w < 900 })
  const page = await ctx.newPage()
  await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(1200)
  // jump about WITHOUT walking the page first: the labs further down have not loaded, so chapter heights are still changing
  const H = await page.evaluate(() => document.documentElement.scrollHeight)
  const jumps = [0.9, 0.33, 0.62, 0.12, 0.99, 0.5, 0.2, 0.75, 0.05, 0.45].map((f) => Math.round(f * H))
  let bad = 0
  for (const y of jumps) {
    await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y)
    await page.waitForTimeout(1300) // labs load and the address settles
    const t = await page.evaluate(truth)
    const good = t.truth === t.active && (t.nav === t.active || (t.active === 'top' && !t.nav)) && t.hash === t.active
    if (!good) { bad++; ok(false, `${name}: at y=${y}: on screen ${t.truth}, body ${t.active}, nav ${t.nav}, address #${t.hash}`) }
  }
  // and the same when scrolled up in small steps through chapter boundaries
  for (let y = await page.evaluate(() => document.documentElement.scrollHeight); y > 0; y -= Math.round(h * 0.7)) {
    await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); await page.waitForTimeout(90)
  }
  await page.waitForTimeout(900)
  ok(bad === 0, `${name}: ${bad} stale states after jumping`)
  const after = await page.evaluate(truth)
  ok(after.truth === after.active, `${name}: after scrolling up, on screen ${after.truth} but body says ${after.active}`)

  // Watch for URL starvation when the track redraws without any scrolling.
  await page.evaluate(() => {
    document.querySelector('#seo').scrollIntoView({ behavior: 'instant' })
    window.trackTimer = setInterval(() => document.dispatchEvent(new Event('trail:change')), 100)
  })
  await page.waitForTimeout(1300)
  const during = await page.evaluate(truth)
  await page.evaluate(() => clearInterval(window.trackTimer))
  ok(during.truth === 'seo' && during.active === during.truth && during.hash === during.truth, `${name}: redraws postponed the URL ${JSON.stringify(during)}`)

  await page.evaluate(() => document.querySelector('a[href="#aura"]').click())
  await page.waitForTimeout(180)
  await page.mouse.wheel(0, -200)
  await page.evaluate(() => document.querySelector('#north').scrollIntoView({ behavior: 'instant' }))
  await page.waitForTimeout(1300)
  const stopped = await page.evaluate(truth)
  ok(stopped.truth === 'north' && stopped.active === stopped.truth && stopped.hash === stopped.truth, `${name}: interrupted jump ${JSON.stringify(stopped)}`)

  // in-page links: the target ends up clear of the sticky bar
  const links = await page.evaluate(() => [...new Set([...document.querySelectorAll('.topnav a[href^="#"], .hero a[href^="#"], .foot a[href="#top"]')].map((a) => a.getAttribute('href')))])
  for (const l of links) {
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(250)
    await page.evaluate((href) => { document.querySelector(`a[href="${href}"]`).click() }, l)
    await page.waitForTimeout(1900)
    const r = await page.evaluate((href) => { const el = document.querySelector(href); const bar = document.querySelector('.topbar-in')?.getBoundingClientRect().bottom ?? 0; const hd = el.querySelector('h1, h2, h3') || el; return { top: el.getBoundingClientRect().top, h: hd.getBoundingClientRect().top, bar, scroll: scrollY, max: document.documentElement.scrollHeight - innerHeight, vh: innerHeight } }, l)
    if (l !== '#top') ok(r.top >= -1 && r.h >= r.bar - 2 && (r.top < r.vh * 0.6 || r.scroll >= r.max - 2), `${name}: link ${l} lands with its heading at ${Math.round(r.h)}px, bar ends at ${Math.round(r.bar)}`)
  }
  // the numbered source list: following a citation shows the source below the bar
  const cite = page.locator('.cite-n').first()
  await cite.scrollIntoViewIfNeeded(); await page.waitForTimeout(200)
  await cite.click({ force: true }); await page.waitForTimeout(1600)
  const src = await page.evaluate(() => { const t = document.querySelector('.src-list li:target') || document.querySelector('.src-list li.pulse, .cite.pulse'); const bar = document.querySelector('.topbar-in')?.getBoundingClientRect().bottom ?? 0; if (!t) return null; const r = t.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, bar, vh: innerHeight } })
  ok(src === null || (src.top >= src.bar - 2 && src.bottom <= src.vh + 2), `${name}: a followed citation lands under the bar or off screen (${JSON.stringify(src)})`)
  await ctx.close()
}
await browser.close()
console.log(`\nchapter state: ${checks - fails.length}/${checks} checks passed`)
process.exit(fails.length ? 1 : 0)
