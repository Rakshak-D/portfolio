// Run sequentially against the static preview. Verify actual selection and scroll,
// including the columns outside the initial mobile scrollport.
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const engines = { chromium, firefox, webkit }
for (const name of (process.env.BROWSERS || 'chromium,firefox,webkit').split(',')) {
  const browser = await engines[name].launch(name === 'chromium' ? { channel: 'chrome' } : {})
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: name !== 'firefox' })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(() => {
      window.punches = 0
      document.addEventListener('tape:punched', () => window.punches++)
    })
    await page.goto(url)
    await page.keyboard.press('Shift')
    const tape = page.locator('.decode-tape')
    await tape.scrollIntoViewIfNeeded()
    await page.waitForFunction(() => window.punches === 1, null, { timeout: 12000 })
    assert.match(await page.locator('.tape-hint').innerText(), /Tap.*arrow/)
    const check = async (i) => {
      const state = await tape.evaluate((t) => {
        const g = t.querySelector('.on')
        const r = g.getBoundingClientRect(), box = t.getBoundingClientRect()
        return [Number(g.dataset.i), r.left >= box.left - 1 && r.right <= box.right + 1]
      })
      assert.deepEqual(state, [i, true], name + ' at ' + i + ': ' + state)
      const code = 'SHOW YOUR SOURCE'.charCodeAt(i)
      assert.ok((await page.locator('.decode-read').innerText()).includes('0x' + code.toString(16).toUpperCase()))
    }
    for (let i = 0; i < 16; i++) {
      const col = tape.locator('.col').nth(i)
      await col.scrollIntoViewIfNeeded()
      await col.tap()
      await check(i)
    }
    await tape.focus()
    await page.keyboard.press('Home')
    for (let i = 0; i < 16; i++) {
      if (i) await page.keyboard.press('ArrowRight')
      await check(i)
    }
    await page.keyboard.press('ArrowLeft')
    await check(14)
    await page.keyboard.press('End')
    await check(15)
    if (name === 'chromium') {
      const cdp = await page.context().newCDPSession(page)
      await tape.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
      const box = await tape.boundingBox()
      const y = await page.evaluate(() => scrollY)
      const x = Math.round(box.x + 90), start = Math.round(box.y + 50)
      assert.equal(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.decode-tape'), [x, start]), true)
      const send = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x, y }] : [] })
      await send('touchStart', start)
      for (let i = 1; i <= 10; i++) {
        await send('touchMove', start + i * 14)
        await page.waitForTimeout(24)
      }
      await send('touchEnd')
      await page.waitForTimeout(450)
      assert.ok(await page.evaluate(() => scrollY) < y, 'vertical gesture on tape')
    }
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForTimeout(300)
    await tape.scrollIntoViewIfNeeded()
    await page.waitForTimeout(1500)
    assert.equal(await page.evaluate(() => window.punches), 1)
    assert.equal(await page.locator('.folded > .unfold[aria-description]').count(), 5)
    assert.equal(await page.locator('.folded :is(input,select,button,a):not(.unfold)').evaluateAll((all) => all.filter((e) => !e.closest('[inert]')).length), 0)
    await page.locator('.rag-lab > .unfold').focus()
    await page.keyboard.press('Enter')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'rag-q')
    await page.setViewportSize({ width: 844, height: 390 })
    await page.waitForTimeout(400)
    assert.equal(await page.locator('[data-fold] > [inert]').count(), 0)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(400)
    assert.equal(await page.locator('.folded').count(), 4)
    assert.deepEqual(errors, [])
    console.log(name, '16 taps, 16 keyboard selections, single punch, teaser focus and orientation passed')
  } finally { await browser.close() }
}
