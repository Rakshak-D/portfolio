// Browser QA for the Paper Trail portfolio. Run against a preview server:
//   npm run build && npm run preview -- --host 127.0.0.1 --port 4322
//   npm run test:qa                       (Chrome, Firefox and WebKit engines)
//   BROWSERS=chromium npm run test:qa     (one engine)
// It keeps the intent of the earlier Kinetic Index suite (console errors, no third-party requests,
// axe, overflow, reduced motion, keyboard and focus visibility, history, résumé and links, image fallback)
// and adds checks for what is new: the retrieval lab, the Ask dialog, the four other labs, the mobile bar.
import { chromium, firefox, webkit } from 'playwright'
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const origin = new URL(url).origin
const shots = process.env.QA_SHOTS || ''
const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const engines = { chromium: () => chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' }), firefox: () => firefox.launch(), webkit: () => webkit.launch() }
const wanted = (process.env.BROWSERS || 'chromium,firefox,webkit').split(',')
const viewports = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'tablet-820', width: 820, height: 800 },
  { name: 'phone-390', width: 390, height: 844, touch: true },
  { name: 'phone-320', width: 320, height: 640, touch: true },
  { name: 'phone-landscape', width: 667, height: 375, touch: true },
]

if (process.env.VP) { const keep = process.env.VP.split(','); for (let i = viewports.length - 1; i >= 0; i--) if (!keep.includes(viewports[i].name)) viewports.splice(i, 1) }   // VP=desktop-1440 runs one viewport
let passed = 0
const failures = []
const ok = (cond, msg, ctx) => { if (cond) passed++; else { failures.push(`${ctx} :: ${msg}`); console.log('  FAIL', ctx, '::', msg) } }

async function open(browser, vp, extra = {}) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, isMobile: !!vp.touch && browser.browserType().name() !== 'firefox',
    deviceScaleFactor: 1, ...extra,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(6000)
  const log = { errors: [], external: [], bad: [] }
  page.on('pageerror', (e) => log.errors.push('pageerror: ' + e.message))
  page.on('console', (m) => { if (m.type() === 'error') log.errors.push('console: ' + m.text()) })
  page.on('request', (r) => { if (!r.url().startsWith(origin) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) log.external.push(r.url()) })
  page.on('response', (r) => { if (r.status() >= 400) log.bad.push(r.status() + ' ' + r.url()) })
  await page.goto(url, { waitUntil: 'load' })
  await page.waitForTimeout(vp.touch ? 1800 : 1500)
  return { context, page, log }
}

// Walk the page so every lazy lab loads, then return to the top.
async function loadEverything(page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < h; y += 700) { await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); await page.waitForTimeout(70) }
  await page.waitForTimeout(500)
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(250)
}
const scrollToSel = async (page, sel, off = -90) => {
  await page.evaluate(([s, o]) => { const el = document.querySelector(s); scrollTo({ top: el.getBoundingClientRect().top + scrollY + o, behavior: 'instant' }) }, [sel, off])
  await page.waitForTimeout(350)
}

async function axeScan(page, ctx) {
  await page.addScriptTag({ path: axePath })
  const res = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] })).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, t: v.nodes.slice(0, 2).map((n) => n.target.join(' ')) })))
  ok(res.length === 0, 'axe: ' + JSON.stringify(res), ctx)
}

async function layoutChecks(page, vp, ctx) {
  await loadEverything(page)
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }))
  ok(m.sw <= m.iw, `horizontal overflow ${m.sw} > ${m.iw}`, ctx)
  const bar = await page.evaluate(() => { const b = document.querySelector('.bottombar'); return b && getComputedStyle(b).display !== 'none' ? Math.round(b.getBoundingClientRect().top) : null })
  if (vp.width <= 820) ok(bar !== null && bar >= vp.height - 90, `mobile bar missing or misplaced (${bar})`, ctx)
  else ok(bar === null, 'mobile bar should be hidden on wide screens', ctx)
  const small = await page.evaluate(() => [...document.querySelectorAll('a[href], button, input, select, summary, [tabindex="0"]')]
    .filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !e.closest('.sr') && !e.closest('[hidden]') && e.closest('dialog:not([open])') === null })
    .filter((e) => { const r = e.getBoundingClientRect(); return (r.width < 24 || r.height < 24) && !e.matches('.sr, .tile, .cite-n, .sn a, input[type=range]') && !e.closest('p, li, .sn, .sources-list, .tile-grid, .tiles') })
    .map((e) => (e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)).slice(0, 5))
  ok(small.length === 0, 'targets under 24px: ' + small.join('; '), ctx)
}

// Smooth scrolling is asynchronous and slower in some engines: wait until the page stops moving.
async function settle(page) {
  let last = -1, still = 0
  await page.waitForTimeout(250) // WebKit can take a moment to start a smooth scroll: a position that has not moved yet is not a position at rest
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(90)
    const y = await page.evaluate(() => Math.round(scrollY))
    if (y === last) { if (++still >= 2) return } else still = 0
    last = y
  }
}

async function keyboardChecks(page, ctx) {
  await page.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0) })
  await page.waitForTimeout(300)
  const seen = []
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab')
    await settle(page)
    const info = await page.evaluate(() => {
      const e = document.activeElement
      if (!e || e === document.body) return null
      const r = e.getBoundingClientRect(), cs = getComputedStyle(e)
      const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0
      const bb = document.querySelector('.bottombar'), bbTop = bb && getComputedStyle(bb).display !== 'none' ? bb.getBoundingClientRect().top : innerHeight
      const inBar = e.closest('.topbar, .bottombar, .skip') || e.matches('.skip')
      return { name: (e.className || e.tagName).toString().slice(0, 30), obscured: !inBar && r.height > 0 && (r.bottom <= top + 1 || r.top >= bbTop - 1) && !e.closest('dialog'), outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 }
    })
    if (info) seen.push(info)
  }
  ok(seen.length >= 20, `only ${seen.length} tab stops reached`, ctx)
  const hidden = seen.filter((s) => s.obscured).map((s) => s.name)
  ok(hidden.length === 0, 'focus hidden behind a fixed bar: ' + hidden.join(', '), ctx)
  const noOutline = seen.filter((s) => !s.outline).map((s) => s.name)
  ok(noOutline.length === 0, 'focused element without visible outline: ' + noOutline.slice(0, 4).join(', '), ctx)
}

async function foldChecks(page, vp, ctx) {
  await loadEverything(page)
  const st = await page.evaluate(() => [...document.querySelectorAll('[data-fold]')].map((e) => ({ folded: e.classList.contains('folded'), inert: [...e.children].filter((c) => !c.classList.contains('unfold')).every((c) => c.inert), h: Math.round(e.getBoundingClientRect().height), btn: !!e.querySelector(':scope > .unfold:not([hidden])'),
    // the two demos that open with a long paragraph get a taller teaser, and in return the paragraph must finish above the fade
    long: e.matches('.rag-lab, .punctum-lab'), clear: !e.matches('.rag-lab, .punctum-lab') || Math.round(e.getBoundingClientRect().bottom - e.querySelector('.lede, .lab-head p').getBoundingClientRect().bottom) })))
  if (vp.width <= 820) {
    ok(st.length >= 5 && st.every((x) => x.folded && x.inert && x.btn && x.h <= (x.long ? 560 : 460)), 'phone demos should start folded and inert: ' + JSON.stringify(st), ctx)
    ok(st.every((x) => x.clear === true || x.clear >= 130), 'a teaser cuts its intro paragraph: ' + JSON.stringify(st.filter((x) => x.long)), ctx)
    const b = page.locator('.rag-lab > .unfold')
    await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(250)
    ok(await page.evaluate(() => { const e = document.querySelector('.rag-lab'); return !e.classList.contains('folded') && [...e.children].every((c) => !c.inert) }), 'opening a demo left it folded or inert', ctx)
    await b.click(); await page.waitForTimeout(500)
    ok(await page.evaluate(() => document.querySelector('.rag-lab').classList.contains('folded')), 'folding did not fold', ctx)
  } else ok(st.every((x) => !x.folded && !x.inert && !x.btn), 'demos must be open on wide screens: ' + JSON.stringify(st), ctx)
}

async function navChecks(page, vp, ctx) {
  const hit = (sel) => (vp.touch ? page.tap(sel) : page.click(sel))
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForFunction(() => scrollY < 2); await page.waitForTimeout(400)
  if (vp.width > 820) {
    await page.click('.topbar a[href="#aura"]')
    await page.waitForFunction(() => Math.abs(document.getElementById('aura').getBoundingClientRect().top) < 140 || location.hash === '#aura')
    ok(new URL(page.url()).hash === '#aura', 'topbar link did not set the hash', ctx)
    await page.waitForFunction(() => Math.abs(document.getElementById('aura').getBoundingClientRect().top) < 160, null, { timeout: 8000 })
    await page.waitForTimeout(500)
    await page.waitForTimeout(200)
    const active = await page.evaluate(() => document.body.dataset.active)
    ok(active === 'aura', `active chapter is ${active}`, ctx)
    const trail = []; const t0 = Date.now()
    const onNav = (f) => { if (f === page.mainFrame()) trail.push(`${Date.now() - t0}ms NAVIGATED ${f.url()}`) }
    page.on('framenavigated', onNav); page.on('load', () => trail.push(`${Date.now() - t0}ms load`)); page.on('crash', () => trail.push('CRASH'))
    const sampler = setInterval(() => Promise.race([page.evaluate(() => `${location.hash || '-'}@${Math.round(scrollY)}`), new Promise((r) => setTimeout(() => r('(page.evaluate blocked >400ms)'), 400))]).then((v) => trail.push(`${Date.now() - t0}ms ${v}`)).catch((e) => trail.push('err ' + String(e).slice(0, 60))), 500)
    await page.goBack(); await page.waitForFunction(() => !location.hash, null, { timeout: 12000 }).catch(() => {}); await page.waitForTimeout(150)   // Firefox occasionally takes seconds to apply a history traversal on a loaded machine
    await page.waitForTimeout(700)   // the address must stay put: an early "/" that is rewritten to the old anchor a moment later is the defect this guards
    clearInterval(sampler)
    ok(!new URL(page.url()).hash, 'Back did not leave the anchor: ' + page.url() + ' after ' + trail.join(', '), ctx)
  } else {
    await hit('.bb-now')
    await page.waitForTimeout(400)
    ok(await page.evaluate(() => document.getElementById('index').open), 'Index dialog did not open', ctx)
    await hit('#index a[href="#slate"]')
    await page.waitForFunction(() => document.body.dataset.active === 'slate' && location.hash === '#slate', null, { timeout: 8000 })
    await settle(page)
    const top = await page.evaluate(() => Math.round(document.getElementById('slate').getBoundingClientRect().top))
    ok(Math.abs(top) < 160, `slate not scrolled into place (${top})`, ctx)
    ok(!(await page.evaluate(() => document.getElementById('index').open)), 'Index dialog stayed open after choosing', ctx)
    if (vp.width <= 820) {
      await hit('.bb-step[data-step="1"]')
      await page.waitForFunction(() => document.body.dataset.active === 'about', null, { timeout: 8000 })
      await settle(page)
      ok((await page.evaluate(() => document.body.dataset.active)) === 'about', 'Next did not reach About', ctx)
    }
  }
}

async function askChecks(page, vp, ctx) {
  await page.evaluate(() => scrollTo(0, 0))
  if (vp.touch) await page.evaluate(() => document.querySelector('[data-open="ask"]').click())
  else await page.keyboard.press('/')
  await page.waitForTimeout(500)
  ok(await page.evaluate(() => document.getElementById('ask').open), 'Ask dialog did not open', ctx)
  await page.fill('#ask-q', 'who placed second')
  await page.keyboard.press('Enter'); await page.waitForTimeout(400)
  const first = await page.evaluate(() => document.querySelector('#ask [data-results] li')?.textContent || '')
  ok(/second/i.test(first) && /HackAbhigna|50/.test(first), 'Ask returned: ' + first.slice(0, 80), ctx)
  await page.fill('#ask-q', 'worst case failure rate'); await page.waitForTimeout(300)
  ok(/CORTEX/.test(await page.evaluate(() => document.querySelector('#ask [data-results] li')?.textContent || '')), 'Ask did not find CORTEX for a worst-case question', ctx)
  await page.fill('#ask-q', 'kubernetes helm chart'); await page.waitForTimeout(300)
  ok(/Nothing on this page/.test(await page.evaluate(() => document.querySelector('#ask [data-results]').textContent)), 'Ask returned weak matches for an unrelated question', ctx)
  await page.keyboard.press('Escape'); await page.waitForTimeout(250)
  ok(!(await page.evaluate(() => document.getElementById('ask').open)), 'Esc did not close Ask', ctx)
}

// On phones the long demonstrations start folded and inert; open the one holding `sel`.
async function unfold(page, sel) {
  const btn = page.locator(`[data-fold]:has(${sel}) > .unfold, [data-fold]${sel} > .unfold`).first()
  if (await btn.count() && await btn.isVisible() && (await btn.getAttribute('aria-expanded')) === 'false') { await btn.click(); await page.waitForTimeout(250) }
}

async function labChecks(page, ctx) {
  // RAG lab: a query fills three ranked lists and an answer.
  await scrollToSel(page, '.rag-lab', -80); await unfold(page, '#rag-q'); await scrollToSel(page, '#rag-q', -200)
  await page.fill('#rag-q', 'ChromaDB'); await page.keyboard.press('Enter'); await page.waitForTimeout(500)
  const lanes = await page.evaluate(() => [...document.querySelectorAll('.rag-lab .lane')].map((l) => l.querySelectorAll('li').length))
  ok(lanes.length === 3 && lanes.every((n) => n > 0), 'RAG lanes: ' + JSON.stringify(lanes), ctx)
  // SEO lab: cause mode, pick a job, recheck.
  await scrollToSel(page, '.seo-lab')
  await page.click('.seo-lab [data-mode="cause"]'); await page.waitForTimeout(250)
  const jobs = await page.locator('.seo-lab .job').count()
  ok(jobs === 17, `expected 17 jobs, saw ${jobs}`, ctx)
  await page.locator('.seo-lab .job').nth(2).click(); await page.waitForTimeout(250)
  await page.click('.seo-lab .recheck'); await page.waitForTimeout(900)
  ok(/Re-read \d+ of \d+/.test(await page.evaluate(() => document.querySelector('.seo-lab').textContent)), 'SEO recheck did not report', ctx)
  // Punctum: shrinking the confirmed window changes the naive result but not the merge.
  await scrollToSel(page, '.punctum-lab', -80); await unfold(page, '#pl-win'); await scrollToSel(page, '#pl-win', -260)
  const before = await page.evaluate(() => document.querySelector('.punctum-lab').textContent.match(/(\d+) commits became (\d+)/g))
  await page.locator('#pl-win').focus(); for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300)
  const after = await page.evaluate(() => document.querySelector('.punctum-lab').textContent.match(/(\d+) commits became (\d+)/g))
  ok(before && after && JSON.stringify(before) !== JSON.stringify(after), 'Punctum slider did not change the comparison', ctx)
  // AURA: a document-sourced instruction is held, a direct one is acted on; Undo reverses.
  // NORTH POLE: the recorded debate. Hover lights the cited line and the budget; back a gift, break the seal.
  await scrollToSel(page, '.north-lab', -60); await unfold(page, '.north-lab')
  await page.locator('.north-lab [data-elf="Merry"]').focus(); await page.waitForTimeout(150)
  ok(await page.evaluate(() => !!document.querySelector('.north-lab .np-line.lit') && document.querySelectorAll('.north-lab .np-holes i.p').length === 35), 'NORTH POLE focus did not light the cited line and 35 budget holes', ctx)
  await page.keyboard.press('Enter'); await page.waitForTimeout(150)
  ok(await page.evaluate(() => document.querySelector('.north-lab [data-elf="Merry"]').getAttribute('aria-pressed') === 'true'), 'NORTH POLE did not register the backed gift', ctx)
  await page.click('.north-lab [data-act="challenge"]'); await page.waitForTimeout(200)
  await page.click('.north-lab [data-act="verdict"]'); await page.waitForTimeout(200)
  const npText = await page.evaluate(() => document.querySelector('.north-lab').textContent)
  ok(/Santa chose Merry/.test(npText) && /Recorded|recording/i.test(npText) && /calls no model/.test(npText), 'NORTH POLE verdict or its recorded-run label is missing', ctx)
  await scrollToSel(page, '.aura-lab')
  await page.locator('.aura-lab .slip').nth(1).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(600)
  await page.locator('.aura-lab .slip').first().focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(600)
  const tray = await page.evaluate(() => document.querySelector('.aura-lab').textContent)
  ok(/held|Held|Nothing happened|Not acted/i.test(tray) || /ask|Ask/.test(tray), 'AURA tray gave no outcome for the document instruction', ctx)
  ok(/Undo/i.test(tray), 'AURA direct instruction offered no Undo', ctx)
  // Slate: a correction appends a row and never edits the original.
  await scrollToSel(page, '.slate-lab', -60); await unfold(page, '.sl-sheet')
  const rowsBefore = await page.locator('.sl-sheet tbody tr').count()
  await page.click('.slate-lab [data-fix="3"]'); await page.click('.slate-lab [data-fixform] button[type=submit]'); await page.waitForTimeout(300)
  const rowsAfter = await page.locator('.sl-sheet tbody tr').count()
  ok(rowsAfter === rowsBefore + 1, `correction rows ${rowsBefore} → ${rowsAfter}`, ctx)
  ok(/Row 3 is unchanged/.test(await page.evaluate(() => document.querySelector('.slate-lab').textContent)), 'Slate did not state the original row stayed', ctx)
  await page.click('.slate-lab [data-role="engineer"]'); await page.waitForTimeout(250)
  const wages = await page.evaluate(() => document.querySelector('.sl-sheet').textContent.includes('5,400'))
  ok(!wages, 'engineer view leaked the wage amount', ctx)
  // CORTEX: the same synthetic problem under a stricter limit holds options out; the greedy plan breaks rules and the exact one does not.
  await scrollToSel(page, '.cx-lab', -80); await unfold(page, '#cx-week')
  await page.waitForSelector('.cx-lab .cx-row', { timeout: 5000 })
  const plans = async () => page.evaluate(() => ({ nv: document.querySelector('.cx-plan.nv')?.textContent || '', ex: document.querySelector('.cx-plan.ex')?.textContent || '', held: document.querySelectorAll('.cx-row.held').length }))
  let pl = await plans()
  ok(/Every rule holds/.test(pl.ex), 'CORTEX exact plan breaks a rule: ' + pl.ex.slice(0, 120), ctx)
  ok(!/Every rule holds/.test(pl.nv), 'CORTEX greedy plan should break a rule at the default setting', ctx)
  await page.locator('#cx-limit').focus(); for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(250)
  const pl2 = await plans()
  ok(pl2.held >= pl.held && /Every rule holds/.test(pl2.ex), 'CORTEX tightening the limit broke the exact plan', ctx)
  await page.locator('#cx-week').focus(); for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(250)
  ok(/Every rule holds/.test((await plans()).ex), 'CORTEX exact plan broke after moving the decision date', ctx)
  await page.locator('.cx-row button').nth(2).click(); await page.waitForTimeout(150)
  ok(/Worst case/.test(await page.evaluate(() => document.querySelector('.cx-math').textContent)), 'CORTEX arithmetic panel missing', ctx)
  // CORTEX evidence classes: five buttons, each marks only its own lines.
  const kinds = await page.evaluate(() => [...document.querySelectorAll('.cx-evbtns [data-ev]')].map((b) => b.dataset.ev))
  ok(kinds.length === 5, 'expected five evidence kinds, saw ' + kinds.length, ctx)
  await scrollToSel(page, '.cx-evbtns', -120)
  await page.click('.cx-evbtns [data-ev="excluded"]'); await page.waitForTimeout(150)
  const on = await page.evaluate(() => [...document.querySelectorAll('.cx-ledger li.on')].map((l) => l.dataset.k))
  ok(on.length >= 1 && on.every((k) => k === 'excluded'), 'evidence filter marked ' + JSON.stringify(on), ctx)
  const img = await page.evaluate(() => { const i = document.querySelector('.cx-cert img'); return i && { w: i.naturalWidth, href: i.closest('a').getAttribute('href') } })
  ok(img && img.w === 1440 && /certificate/.test(img.href), 'HackerRank certificate not available at full size: ' + JSON.stringify(img), ctx)
  ok(!/win|won|winner/i.test(await page.evaluate(() => document.querySelector('.cx-result').textContent)), 'certificate block implies a win', ctx)
  // Title cards: each chapter's name is cut into paper, so some pixels are transparent.
  const cards = await page.evaluate(() => [...document.querySelectorAll('.tcard')].map((c) => c.classList.contains('ready')))
  const chapterCount = await page.evaluate(() => document.querySelectorAll('.tcard').length)
  ok(chapterCount >= 7 && cards.length === chapterCount && cards.every(Boolean), 'title cards ready: ' + JSON.stringify(cards), ctx)
  await scrollToSel(page, '#cortex', 40); await page.waitForTimeout(500)
  const holes = await page.evaluate(() => { const cv = document.querySelector('#cortex .tcard canvas'); const g = cv.getContext('2d'); const d = g.getImageData(0, 0, cv.width, cv.height).data; let t = 0; for (let i = 3; i < d.length; i += 4) if (d[i] === 0) t++; return t / (d.length / 4) })
  ok(holes > 0.05, `CORTEX title card has too few punched pixels (${holes.toFixed(3)})`, ctx)
  // Rhythm tape is keyboard-readable and has a table twin.
  await scrollToSel(page, '.rhythm')
  await page.locator('.rhythm .tape-wrap').focus()
  const day0 = await page.locator('.rhythm .tr-head').innerText()
  await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(250)
  const day1 = await page.locator('.rhythm .tr-head').innerText()
  ok(day0 !== day1 && /commit/.test(day1) && !/undefined/.test(day1), `Rhythm tape read-out did not move to the previous active day: "${day0}" -> "${day1}"`, ctx)
  ok((await page.locator('.rhythm table tbody tr').count()) > 10, 'Rhythm data table missing', ctx)
}

async function linkChecks(page, ctx) {
  const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => ({ href: a.getAttribute('href'), abs: a.href, ext: a.origin !== location.origin, target: a.target, rel: a.rel })))
  const bad = links.filter((l) => l.ext && (!/^https:/.test(l.abs) || (l.target === '_blank' && !/noopener/.test(l.rel)))).map((l) => l.abs)
  ok(bad.length === 0, 'external links that are not https, or open a new tab without noopener: ' + bad.slice(0, 3).join(' '), ctx)
  const dead = links.filter((l) => l.href === '#' || l.href === '').length
  ok(dead === 0, `${dead} empty anchors`, ctx)
  const pdf = await page.request.get(new URL('/Rakshak-D-AI-ML.pdf', url).href)
  ok(pdf.ok() && /pdf/.test(pdf.headers()['content-type'] || ''), 'résumé PDF not served as PDF', ctx)
  ok(links.some((l) => /github\.com\//.test(l.abs)) && links.some((l) => /linkedin\.com\//.test(l.abs)) && links.some((l) => /\.pdf$/.test(l.abs)), 'GitHub, LinkedIn or résumé link missing', ctx)
  const noScheme = await page.evaluate(() => /mailto:|tel:/.test(document.documentElement.outerHTML))
  ok(!noScheme, 'page exposes a mailto/tel contact (the public résumé deliberately has none)', ctx)
  ok(!(await page.evaluate(() => /rakshakmce|@gmail|@outlook|@yahoo/i.test(document.documentElement.outerHTML))), 'page contains an email address', ctx)
}

async function reducedMotionChecks(browser, ctx) {
  const { context, page, log } = await open(browser, viewports[0], { reducedMotion: 'reduce' })
  await page.waitForTimeout(400)
  const state = await page.evaluate(() => ({ punched: document.querySelector('.hero').classList.contains('punched'), animList: document.getAnimations().filter((a) => a.playState === 'running' && !(a.effect?.target?.closest?.('dialog'))).map((a) => `${a.effect?.target?.className || a.effect?.target?.nodeName}:${a.animationName || a.transitionProperty || '?'}@${Math.round(a.currentTime)}ms`), chads: document.querySelectorAll('#chads').length }))
  ok(state.punched, 'hero not punched immediately under reduced motion', ctx)
  ok(state.animList.length === 0, `${state.animList.length} CSS animations still running under reduced motion: ${state.animList.join(', ')}`, ctx)
  const t0 = await page.evaluate(() => scrollY)
  await page.keyboard.press('/'); await page.waitForTimeout(100)
  ok(await page.evaluate(() => document.getElementById('ask').open), 'Ask not reachable under reduced motion', ctx)
  ok(log.errors.length === 0, 'errors under reduced motion: ' + log.errors.join(' | '), ctx)
  void t0
  await context.close()
}

async function imageFallbackChecks(browser, ctx) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  await context.route(/\/screens\/.*\.(png|jpg|webp)$/, (r) => r.abort())
  const page = await context.newPage(); const errs = []
  page.on('pageerror', (e) => errs.push(e.message))
  await page.goto(url); await page.waitForTimeout(600); await loadEverything(page)
  const n = await page.evaluate(() => document.querySelectorAll('.shot a.noimg').length)
  ok(n >= 3, `only ${n} screenshots fell back to a repository link`, ctx)
  ok(errs.length === 0, 'script errors when captures are missing: ' + errs.join(' | '), ctx)
  await context.close()
}

for (const name of wanted) {
  let browser
  try { browser = await engines[name]() } catch (e) { console.log(`skip ${name}: ${e.message.split('\n')[0]}`); failures.push(`${name} :: could not launch`); continue }
  console.log(`\n== ${name} ${browser.version()}`)
  for (const vp of viewports) {
    const ctx = `${name}/${vp.name}`
    const { context, page, log } = await open(browser, vp)
    await layoutChecks(page, vp, ctx)
    if (shots) { await mkdir(shots, { recursive: true }); await page.screenshot({ path: `${shots}/${name}-${vp.name}.png` }) }
    if (vp.name === 'desktop-1440' || vp.name === 'tablet-820') await keyboardChecks(page, ctx)
    await foldChecks(page, vp, ctx)
    await navChecks(page, vp, ctx)
    if (vp.name === 'desktop-1440' || vp.name === 'phone-390') {
      await askChecks(page, vp, ctx)
      await labChecks(page, ctx)
      await linkChecks(page, ctx)
      await axeScan(page, ctx)
    }
    ok(log.errors.length === 0, 'console/page errors: ' + log.errors.slice(0, 3).join(' | '), ctx)
    ok(log.external.length === 0, 'external requests: ' + log.external.slice(0, 3).join(' '), ctx)
    ok(log.bad.length === 0, 'failed responses: ' + log.bad.slice(0, 3).join(' '), ctx)
    await context.close()
    console.log('  done', vp.name)
  }
  await reducedMotionChecks(browser, `${name}/reduced-motion`)
  await imageFallbackChecks(browser, `${name}/image-fallback`)
  await browser.close()
}

console.log(`\n${passed} checks passed, ${failures.length} failed`)
if (failures.length) { console.log('\n' + failures.map((f) => ' - ' + f).join('\n')); process.exit(1) }
