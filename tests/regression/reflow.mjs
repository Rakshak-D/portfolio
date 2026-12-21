// Static fallbacks and live source lanes across the responsive cutovers.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { detect } from '../visual/layout-checks.mjs'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  for (const javaScriptEnabled of [false, true]) {
    const page = await browser.newPage({
      javaScriptEnabled, forcedColors: javaScriptEnabled ? 'active' : 'none', reducedMotion: 'reduce',
    })
    await page.goto(url)
    for (const width of [320, 390, 820, 1100, 1440]) {
      await page.setViewportSize({ width, height: 850 })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(500)
      const issues = await page.evaluate(() => {
        const result = []
        const names = [...document.querySelectorAll('.name-text, .tcard-text')]
        if (names.length !== 8) result.push('missing names')
        for (const el of names) {
          const style = getComputedStyle(el)
          if (+style.opacity < 0.95 || style.visibility === 'hidden' || el.scrollWidth > el.clientWidth + 1)
            result.push(el.textContent.trim() + ' ' + el.scrollWidth + '/' + el.clientWidth)
        }
        return result
      })
      if (issues.length) errors.push([javaScriptEnabled ? 'forced colors' : 'no JS', width, issues])
    }
    await page.close()
  }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (e) => errors.push(e.message))
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 94000,
  })
  await page.route(/\.woff2$/, async (r) => {
    await new Promise((resolve) => setTimeout(resolve, 1400))
    await r.continue()
  })
  await page.goto(url + '#slate', { waitUntil: 'domcontentloaded' })
  const check = async (label) => {
    const found = await page.evaluate(detect)
    for (const key of ['note-collision', 'duplicate-note', 'text-over-image', 'page-overflow'])
      if (found[key]?.length) errors.push([label, key, found[key].slice(0, 3)])
  }
  await check('before fonts')
  await page.evaluate(() => document.fonts.ready)
  await page.waitForSelector('.slate-stage .sl-sheet', { state: 'attached' })
  await page.waitForTimeout(1600)
  await check('settled')
  assert.equal(await page.evaluate(() => document.body.dataset.active), 'slate')
  assert.equal(await page.evaluate(() => location.hash), '#slate')
  await page.locator('.slate-lab [data-fix="3"]').click()
  await page.waitForTimeout(400)
  await check('dynamic ledger')
  for (const width of [1099, 1100, 1101, 1138, 821, 820, 819, 641, 640, 639, 390, 844, 1440]) {
    await page.setViewportSize({ width, height: width === 844 ? 390 : 844 })
    await page.waitForTimeout(500)
    await check(width)
    if (width === 390) {
      const leak = await page.addStyleTag({ content: '.rag-lab.folded { overflow: visible !important }' })
      const broken = await page.evaluate(detect)
      assert.ok(broken['text-over-image']?.length, 'failed to catch text escaping a broken teaser')
      await leak.evaluate((el) => el.remove())
      await check('restored clipping')
    }
  }
  await page.close()
  assert.deepEqual(errors, [])
  console.log('Static names, forced colors, 150 ms latency, delayed fonts, deep link, ledger and source reflow passed')
} finally { await browser.close() }
