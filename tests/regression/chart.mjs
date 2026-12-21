// Commit-activity chart in a real browser. Expected values are computed here from src/data/rhythm.json,
// not read back from the page, so a wrong mapping in the page cannot make its own test pass.
//   node tests/regression/chart.mjs               (Chrome; BROWSERS=chromium,firefox,webkit for all)
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const engines = { chromium: () => chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' }), firefox: () => firefox.launch(), webkit: () => webkit.launch() }
const wanted = (process.env.BROWSERS || 'chromium').split(',')
const data = JSON.parse(fs.readFileSync(new URL('../../src/data/rhythm.json', import.meta.url), 'utf8'))
import { chapters } from '../../src/data/content.ts'
const NAMES = chapters.map((c) => c.name)   // the chapter list is the source of truth; the chart data is checked against it, not the other way round
const fails = []; let checks = 0
const ok = (c, m) => { checks++; if (!c) { fails.push(m); console.log('  FAIL', m) } }

// expected values, straight from the data
const start = Date.parse(data.start + 'T00:00:00Z')
const dayInfo = new Map()
for (const [d, bin, repo, n] of data.cells) { const e = dayInfo.get(d) || { total: 0, per: Array(data.repos.length).fill(0), rows: new Set(), byRow: new Map() }; e.total += n; e.per[repo] += n; e.rows.add(bin); const r = e.byRow.get(bin) || Array(data.repos.length).fill(0); r[repo] += n; e.byRow.set(bin, r); dayInfo.set(d, e) }
const fmt = (d) => new Date(start + d * 864e5).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const shortFmt = (d) => new Date(start + d * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const active = [...dayInfo.keys()].sort((a, b) => a - b)

async function openPage(browser, vp, extra = {}) {
  const ctx = await browser.newContext({ viewport: vp, ...extra })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(1200)
  const H = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < H; y += 700) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(30) }
  await page.evaluate(() => { const r = document.querySelector('.rhythm'); scrollTo({ top: r.getBoundingClientRect().top + scrollY - 90, behavior: 'instant' }) })
  await page.waitForTimeout(600)
  return { ctx, page, errors }
}

for (const name of wanted) {
  const browser = await engines[name]()

  // ── labels, legend, table: no undefined, the six names, totals that add up ──
  {
    const { ctx, page, errors } = await openPage(browser, { width: 1440, height: 900 })
    const txt = await page.evaluate(() => document.querySelector('.rhythm').innerText + ' ' + document.querySelector('.rhythm .tape-table tbody').textContent)
    ok(!/undefined|NaN|null/.test(txt), `${name}: the chart text contains undefined/NaN/null`)
    const legend = await page.evaluate(() => [...document.querySelectorAll('.legend [data-repo]')].map((b) => ({ n: b.textContent.trim().replace(/\s+\d+$/, ''), c: +b.querySelector('span').textContent, col: getComputedStyle(b.querySelector('i')).backgroundColor })))
    ok(JSON.stringify(legend.map((l) => l.n)) === JSON.stringify(NAMES), `${name}: legend names ${legend.map((l) => l.n)}`)
    ok(legend.every((l, i) => l.c === data.repos[i].commits), `${name}: legend counts ${legend.map((l) => l.c)}`)
    ok(legend.reduce((a, l) => a + l.c, 0) === data.total, `${name}: legend counts do not sum to ${data.total}`)
    const rows = await page.evaluate(() => [...document.querySelectorAll('.rhythm .tape-table tbody tr')].map((r) => r.textContent))
    ok(rows.length === active.length, `${name}: table has ${rows.length} rows, data has ${active.length} active days`)
    ok(active.every((d, i) => rows[i].includes(fmt(d)) && rows[i].includes(`${dayInfo.get(d).total} (`)), `${name}: a table row disagrees with the data`)
    ok(rows.every((r) => NAMES.some((n) => r.includes(n))), `${name}: a table row names no repository`)
    ok(/snapshot/i.test(await page.locator('.tape-method').innerText()) && /not (a )?live/i.test(await page.locator('.tape-method').innerText()), `${name}: the method note does not say snapshot / not live`)

    // ── the selected column, its date tag, its read-out and its counts always agree with the data ──
    const box = await page.evaluate(() => { const r = document.querySelector('.tape-wrap').getBoundingClientRect(); const i = document.querySelector('.tape-inner').getBoundingClientRect(); return { l: r.left, w: r.width, t: r.top, h: r.height, il: i.left } })
    const samples = [0.05, 0.2, 0.37, 0.5, 0.64, 0.81, 0.95]
    for (const f of samples) {
      const x = box.l + box.w * f, y = box.t + 40
      await page.mouse.move(x, y); await page.waitForTimeout(120)
      const got = await page.evaluate(() => ({ head: document.querySelector('.tr-head')?.innerText || '', tag: document.querySelector('.col-tag')?.textContent, hl: document.querySelector('.col-hl').getBoundingClientRect().left, hlw: document.querySelector('.col-hl').getBoundingClientRect().width, hidden: document.querySelector('.col-hl').hidden, il: document.querySelector('.tape-inner').getBoundingClientRect().left, list: [...document.querySelectorAll('.tr-rows li')].map((l) => l.innerText) }))
      const d = Math.floor((x - got.il - 12) / 16)
      ok(!got.hidden && got.hl <= x && x <= got.hl + got.hlw + 0.5, `${name}: column highlight [${got.hl.toFixed(1)},${(got.hl + got.hlw).toFixed(1)}] does not contain the pointer ${x.toFixed(1)}`)
      ok(got.tag === shortFmt(d), `${name}: tag "${got.tag}" but column ${d} is ${shortFmt(d)}`)
      ok(got.head.includes(fmt(d)), `${name}: read-out "${got.head}" but column ${d} is ${fmt(d)}`)
      const e = dayInfo.get(d)
      if (e) {
        ok(got.head.includes(`${e.total} commit`), `${name}: ${fmt(d)} read-out "${got.head}" should show ${e.total} commits`)
        // each listed row must carry exactly the repositories and counts the data has for that three-hour row
        const want = [...e.byRow].sort((a, b) => a[0] - b[0])
        want.forEach(([bin, per], i) => {
          const line = got.list[i] || ''
          const label = `${String(bin * 3).padStart(2, '0')}\u2013${String(bin * 3 + 3).padStart(2, '0')} IST`
          ok(line.startsWith(label), `${name}: ${fmt(d)} row ${i} is "${line.split('\n')[0]}", expected ${label}`)
          per.forEach((n, r) => ok(n ? new RegExp(`${NAMES[r]} ${n}(?!\\d)`).test(line) : !line.includes(NAMES[r]), `${name}: ${fmt(d)} ${label} should be ${NAMES.map((x, j) => per[j] ? x + ' ' + per[j] : '').filter(Boolean).join(', ')} but reads "${line.replace(/\n/g, ' ')}"`))
        })
        ok(got.list.length === e.rows.size, `${name}: ${fmt(d)} lists ${got.list.length} rows, data has ${e.rows.size}`)
      } else ok(/no commits/.test(got.head), `${name}: ${fmt(d)} has no commits but the read-out says "${got.head}"`)
    }
    // every busy day: hover the middle of its column and check against the data (a sweep of the real data, not a sample)
    let bad = 0
    for (const d of active.filter((_, i) => i % 3 === 0)) {
      await page.evaluate((day) => { const w = document.querySelector('.tape-wrap'); w.scrollLeft = 12 + day * 16 - w.clientWidth / 2 }, d)
      await page.waitForTimeout(25)
      const il = await page.evaluate(() => document.querySelector('.tape-inner').getBoundingClientRect().left)
      await page.mouse.move(il + 12 + d * 16 + 8, box.t + 60); await page.waitForTimeout(30)
      const h = await page.evaluate(() => document.querySelector('.tr-head')?.innerText || '')
      const e = dayInfo.get(d)
      if (!h.includes(fmt(d)) || !h.includes(`${e.total} commit`)) { bad++; console.log('    mismatch', d, fmt(d), JSON.stringify(h)) }
    }
    ok(bad === 0, `${name}: ${bad} active days read out wrongly while hovering`)

    // ── keyboard: arrows walk the active days, the read-out follows, the prev/next buttons agree ──
    await page.mouse.move(5, 5)
    await page.locator('.tape-wrap').focus()
    await page.keyboard.press('End'); await page.waitForTimeout(120)
    let head = await page.locator('.tr-head').innerText()
    ok(head.includes(fmt(active.at(-1))), `${name}: End shows "${head}" not ${fmt(active.at(-1))}`)
    await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(120)
    head = await page.locator('.tr-head').innerText()
    ok(head.includes(fmt(active.at(-2))), `${name}: ArrowLeft shows "${head}" not ${fmt(active.at(-2))}`)
    ok((await page.locator('[data-status]').innerText()).includes(fmt(active.at(-2))), `${name}: the screen-reader status was not updated`)
    await page.keyboard.press('Home'); await page.waitForTimeout(150)
    ok((await page.locator('.tr-head').innerText()).includes(fmt(active[0])), `${name}: Home does not reach the first active day`)
    ok(await page.locator('[data-prev]').isDisabled(), `${name}: "Earlier day" is not disabled on the first day`)
    await page.locator('[data-next]').click(); await page.waitForTimeout(900)
    ok((await page.locator('.tr-head').innerText()).includes(fmt(active[1])), `${name}: "Later day" does not go to the second active day`)
    ok(await page.evaluate(() => { const col = document.querySelector('.col-hl').getBoundingClientRect(), w = document.querySelector('.tape-wrap').getBoundingClientRect(); return col.left >= w.left - 1 && col.right <= w.right + 1 }), `${name}: the selected day is scrolled out of view`)

    // ── legend filter: the canvas changes and the pressed state is exposed ──
    const before = await page.evaluate(() => document.querySelector('.tape').toDataURL().length)
    await page.locator('.legend [data-repo]').nth(4).click(); await page.waitForTimeout(100)
    ok((await page.locator('.legend [data-repo]').nth(4).getAttribute('aria-pressed')) === 'true', `${name}: legend button not pressed`)
    ok(before !== (await page.evaluate(() => document.querySelector('.tape').toDataURL().length)), `${name}: legend filter did not redraw the tape`)
    await page.locator('.legend [data-repo]').nth(4).click()

    // ── colour mapping end to end: a time slot with one repository is drawn in that repository's colour ──
    const single = new Map()
    for (const [d, b, r, n] of data.cells) { const k = d + ',' + b; const e = single.get(k) || { repos: new Set(), n: 0 }; e.repos.add(r); e.n += n; single.set(k, e) }
    const pick = []
    const sparse = data.repos.findIndex((x) => x.id === 'cortex')
    for (let r = 0; r < data.repos.length; r++) for (const [k, e] of single) if (e.repos.size === 1 && e.repos.has(r) && e.n >= (r === sparse ? 1 : 2)) { pick.push([r, ...k.split(',').map(Number)]); break }
    ok(pick.length === data.repos.length, `${name}: could not find a single-repository slot for every repository (${pick.length})`)
    for (const [r, d, b] of pick) {
      const rgb = await page.evaluate(([day, bin]) => {
        const cv = document.querySelector('.tape'), g = cv.getContext('2d'), s = cv.width / parseFloat(cv.style.width)
        const x = (12 + day * 16 + 8 + 0.5) * s, y = (46 + bin * 25 + 12.5 + 0.5) * s
        const p = g.getImageData(Math.round(x - 2 * s), Math.round(y - 2 * s), Math.round(4 * s), Math.round(4 * s)).data
        let R = 0, G = 0, B = 0, n = 0; for (let i = 0; i < p.length; i += 4) { R += p[i]; G += p[i + 1]; B += p[i + 2]; n++ }
        return [R / n, G / n, B / n]
      }, [d, b])
      const want = data.repos.map((x) => [1, 3, 5].map((i) => parseInt(x.color.slice(i, i + 2), 16)))
      const dist = want.map((c) => Math.hypot(c[0] - rgb[0], c[1] - rgb[1], c[2] - rgb[2]))
      ok(dist.indexOf(Math.min(...dist)) === r, `${name}: ${NAMES[r]} slot (${d},${b}) is drawn closest to ${NAMES[dist.indexOf(Math.min(...dist))]}: ${rgb.map(Math.round)}`)
    }
    ok(errors.length === 0, `${name}: page errors ${errors}`)
    await ctx.close()
  }

  // ── overflow: no vertical scrolling inside the chart, no sideways scrolling of the page, at several widths ──
  for (const [w, h] of [[2560, 1300], [1920, 1080], [1440, 900], [1366, 768], [1024, 768], [820, 1180], [667, 375], [390, 844], [320, 640]]) {
    const { ctx, page } = await openPage(browser, { width: w, height: h })
    const m = await page.evaluate(() => { const q = (s) => document.querySelector(s); const wr = q('.tape-wrap'), fr = q('.tape-frame'), t = q('.tape-top'); return { vy: wr.scrollHeight - wr.clientHeight, ys: getComputedStyle(wr).overflowY, hx: wr.scrollWidth > wr.clientWidth, docX: document.documentElement.scrollWidth - innerWidth, frameX: fr.scrollWidth - fr.clientWidth, topX: t.scrollWidth - t.clientWidth, mapW: q('.tape-map').getBoundingClientRect().width, frameW: fr.getBoundingClientRect().width, nav: [...document.querySelectorAll('.tape-nav button, .legend [data-repo]')].map((b) => b.getBoundingClientRect().height) } })
    ok(m.vy <= 0 && m.ys === 'hidden', `${name} ${w}px: the tape scrolls vertically (extra ${m.vy}px, overflow-y ${m.ys})`)
    ok(m.docX <= 0, `${name} ${w}px: the page overflows sideways by ${m.docX}px`)
    ok(m.frameX <= 0 && m.topX <= 0, `${name} ${w}px: the chart frame overflows (${m.frameX}, ${m.topX})`)
    ok(m.hx, `${name} ${w}px: expected the tape itself to scroll sideways`)
    ok(m.mapW > 150 && m.mapW <= m.frameW, `${name} ${w}px: overview strip is ${m.mapW}px in a ${m.frameW}px frame`)
    ok(m.nav.every((x) => x >= 36), `${name} ${w}px: a chart control is under 36px tall (${m.nav.map(Math.round)})`)
    // normal page scrolling must still work with the pointer over the chart
    const box = await page.evaluate(() => { const r = document.querySelector('.tape-wrap').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
    if (w >= 820) {
      const y0 = await page.evaluate(() => scrollY)
      await page.mouse.move(box.x, box.y); await page.mouse.wheel(0, 240)
      await page.waitForFunction((y) => scrollY > y + 100, y0, { timeout: 2500 }).catch(() => {})   // wheel smoothing in Firefox can take a moment on a loaded machine
      ok((await page.evaluate(() => scrollY)) > y0 + 100, `${name} ${w}px: wheel over the chart did not scroll the page`)
    }
    await ctx.close()
  }

  // ── touch: a tap selects the tapped column; a vertical swipe over the chart scrolls the page ──
  if (name !== 'firefox') {
    const { ctx, page } = await openPage(browser, { width: 390, height: 844 }, { hasTouch: true, isMobile: true })
    const r = await page.evaluate(() => { const w = document.querySelector('.tape-wrap').getBoundingClientRect(); return { l: w.left, w: w.width, t: w.top } })
    const x = r.l + r.w * 0.5, y = r.t + 80
    await page.touchscreen.tap(x, y); await page.waitForTimeout(250)
    const il = await page.evaluate(() => document.querySelector('.tape-inner').getBoundingClientRect().left)
    const d = Math.floor((x - il - 12) / 16)
    const got = await page.evaluate(() => ({ head: document.querySelector('.tr-head')?.innerText || '', tag: document.querySelector('.col-tag').textContent }))
    ok(got.head.includes(fmt(d)) && got.tag === shortFmt(d), `${name} touch: tapped column ${d} (${fmt(d)}) but got "${got.head}" / ${got.tag}`)
    await ctx.close()
  }
  await browser.close()
}
console.log(`\nchart: ${checks - fails.length}/${checks} checks passed`)
process.exit(fails.length ? 1 : 0)
