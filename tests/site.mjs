// The site in a real browser, one engine per run so runs can go side by side:
//   npm run build && node tests/site.mjs chromium | firefox | webkit  [layout|buttons|hands|moving|touch|resize|cards|quiet|access]
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'astro'
import fs from 'node:fs'
const engine = process.argv[2] || 'chromium', part = process.argv[3], port = { chromium: 4351, firefox: 4352, webkit: 4353 }[engine] + (part ? 10 : 0), U = process.env.TEST_ORIGIN || `http://127.0.0.1:${port}`
const server = process.env.TEST_ORIGIN ? null : await preview({ root: process.cwd(), server: { host: '127.0.0.1', port }, logLevel: 'error' })
const browser = engine === 'chromium' ? await chromium.launch({ channel: 'chrome' }) : await { firefox, webkit }[engine].launch()
const axe = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8')
let passed = 0; const failed = []
const ok = (c, m) => { if (c) passed++; else { failed.push(m); console.log('  FAIL', m) } }
const IDS = ['cover', 'rag', 'north', 'cortex', 'seo', 'punctum', 'aura', 'slate', 'ask', 'on'], TOYS = IDS.slice(1, -1)

async function open(w, h, hash = '', opt = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 900 && engine !== 'firefox', ...opt }), p = await ctx.newPage()
  p.on('pageerror', (e) => ok(false, `${w}x${h} page error: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') ok(false, `${w}x${h} console: ${m.text()}`) })
  p.on('request', (r) => { if (!r.url().startsWith(U) && !/^(data|blob):/.test(r.url())) ok(false, 'outside request ' + r.url()) })
  // Everything a test waits for is counted inside the page. On a busy computer a slow drag can outlast the 1.9 seconds a NO stays up.
  await p.addInitScript(() => { window.noes = 0; addEventListener('DOMContentLoaded', () => { const app = document.getElementById('app'); if (!app) return; let was = false; new MutationObserver(() => { const is = app.classList.contains('no'); if (is && !was) window.noes++; was = is }).observe(app, { attributes: true, attributeFilter: ['class'] }) }) })
  await p.goto(U + '/' + hash); await p.waitForFunction(() => document.querySelector('#stage [data-s=a]').hasAttribute('d')); await p.waitForTimeout(hash ? 150 : 1300)
  p.seen = 0
  return p
}
const now = (p) => p.evaluate(() => document.getElementById('app').dataset.scene)
const act = (p, id, key) => p.click(`#${id} .chips [data-act="${key}"]`)
const say = (p, id) => p.textContent(`#${id} .say`)
const refusing = (p) => p.evaluate(() => document.getElementById('app').classList.contains('no'))
const isNo = (p) => p.waitForFunction((n) => window.noes > n, p.seen, { timeout: 5000 }).then(() => true, () => false)
const calm = async (p) => { await p.waitForFunction(() => !document.getElementById('app').classList.contains('no'), null, { timeout: 6000 }); p.seen = await p.evaluate(() => window.noes) }
const until = (p, fn, arg, ms = 5000) => p.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false)
/** The shapes have stopped moving: the same drawing three looks in a row. */
const rested = async (p, s = 'a') => { let last = '', same = 0; for (let i = 0; i < 80 && same < 3; i++) { const d = await p.getAttribute(`#stage [data-s=${s}]`, 'd'); same = d === last ? same + 1 : 0; last = d; await p.waitForTimeout(90) } ok(same >= 3, 'the shapes never came to rest'); return last }
const at = async (p, sel) => { const b = await p.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2] }
async function pull(p, from, to, steps = 14) { await p.mouse.move(...from); await p.mouse.down(); await p.mouse.move(...to, { steps }) }

// ── layout: nothing cut off, nothing on top of anything else ──
async function layout(w, h) {
  const p = await open(w, h, '#rag'), phone = w <= 760 || h <= 480
  for (const id of IDS) {
    await p.evaluate((i) => { location.hash = i === 'cover' ? '' : i }, id); await p.waitForTimeout(80)
    const bad = await p.evaluate(([id]) => {
      const out = [], app = document.getElementById('app').getBoundingClientRect(), s = document.getElementById(id), R = (e) => { const g = document.createRange(); g.selectNodeContents(e); const s = e.querySelector(':scope > .sr'); if (s) g.setEndBefore(s); return g.getBoundingClientRect() }
      if (document.getElementById('app').dataset.scene !== id) out.push('not shown')
      if (document.documentElement.scrollWidth > innerWidth + 1) out.push('page wider than the window')
      const vis = [...s.querySelectorAll('h1,h2,p,.chip,.link,.elf span,.elf b,.spot,.entry > *,.page mark,.num,input')].filter((e) => e.getClientRects().length && (e.textContent.trim() || e.matches('input')) && getComputedStyle(e).opacity !== '0' && !e.classList.contains('done') && !e.matches('.sr'))
      for (const e of vis) { const r = R(e); if (r.width && (r.left < -1 || r.right > app.width + 1 || r.top < app.top - 1 || r.bottom > app.bottom + 1)) out.push('outside: ' + e.textContent.trim().slice(0, 30)) }
      const hit = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2
      const menus = ['nav', 'bar'].map((i) => document.getElementById(i)).filter((e) => e.getClientRects().length); if (menus.length !== 1) out.push(menus.length + ' menus shown')
      const nav = menus[0].getBoundingClientRect(), top = document.getElementById('top').getBoundingClientRect(), play = s.querySelector('.play').getBoundingClientRect(), copy = s.querySelector('.copy')
      for (const e of [...document.querySelectorAll('#top a:not(.skip)'), ...menus[0].querySelectorAll('a,button')]) { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > innerWidth + 1 || e.scrollWidth > e.clientWidth + 1 && e.matches('button'))) out.push('menu item cut off: ' + e.textContent.trim()) }
      for (const e of s.querySelectorAll('.spot,.hub,.slip > div,.page p,.card')) if (e.clientWidth && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2)) out.push(`clipped label ${e.className}: ${e.textContent.trim().slice(0, 24)}`)
      if (hit(play, nav)) out.push('controls under the menu')
      if (hit(R(copy), play)) out.push('copy over controls'); if (hit(R(copy), top)) out.push('copy under the header')
      for (const e of s.querySelectorAll('.marks > :not(.dish, .template, .knob, .coin, .rubber, .turner, .ball, .done)')) { const r = R(e); if (!r.width) continue; if (hit(r, R(copy.querySelector('h2')))) out.push('label over heading: ' + e.className); if (hit(r, play)) out.push('label over controls: ' + e.className + ' ' + e.textContent.slice(0, 20)) }
      for (const e of [...s.querySelectorAll('a,button:not([tabindex="-1"]),input'), ...menus[0].querySelectorAll('a,button'), ...document.querySelectorAll('#top a:not(.skip)')]) { const r = e.getBoundingClientRect(); if (r.width && (r.width < 24 || r.height < 24)) out.push(`small target ${e.textContent.trim()} ${r.width | 0}x${r.height | 0}`) }
      for (const e of [...vis, ...menus[0].querySelectorAll('span:not(.sr)'), ...document.querySelectorAll('#top a:not(.skip)')]) { const z = parseFloat(getComputedStyle(e).fontSize); if (z < 11) out.push(`${z}px type: ${e.textContent.trim().slice(0, 20)}`) }
      return [...new Set(out)]
    }, [id])
    ok(!bad.length, `${w}x${h} ${id}: ${bad.join('; ')}`)
  }
  const scroll = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight)
  ok(scroll <= 1, `${w}x${h} needs ${scroll}px of scrolling (${await p.evaluate(() => [...document.querySelectorAll('.scene')].map((s) => { s.style.alignSelf = 'start'; const h = s.offsetHeight; s.style.alignSelf = ''; return s.id + ' ' + h }).join(', '))})`)
  ok((await p.isVisible('#bar')) === phone, `${w}x${h}: the wrong menu`)
  await p.context().close()
}

// ── every machine: it says no when it should, says why, and recovers ──
async function notes() {
  const p = await open(360, 740, '#rag', { deviceScaleFactor: 2, reducedMotion: 'reduce' })
  for (const id of [...TOYS, 'on']) {
    await p.click('#bar [data-index]')
    await p.click('#index a[href="#' + id + '"]')
    await p.click('#' + id + ' [data-more]')
    const article = p.locator('#sheet article:visible')
    ok(await article.getAttribute('data-d') === (id === 'on' ? 'me' : id), id + ' notes')
    ok(await p.evaluate(() => sheet.scrollWidth <= sheet.clientWidth + 1), id + ' notes overflow')
    if (!['ask', 'on'].includes(id)) ok(/\/blob\/[\da-f]{40}\/.+#L\d+/.test(await article.locator('.code a').getAttribute('href')), id + ' code link')
    for (const img of await article.locator('img').all()) {
      await img.scrollIntoViewIfNeeded()
      ok(await img.evaluate(async e => { try { await e.decode(); return e.naturalWidth > 0 } catch { return false } }), id + ' screenshot')
    }
    await p.click('#sheet [data-close]')
    ok(await p.evaluate(() => document.activeElement.hasAttribute('data-more')), id + ' focus after closing')
  }
  await p.goBack()
  ok(await until(p, () => app.dataset.scene === 'ask'), 'mobile back')
  await p.goForward()
  ok(await until(p, () => app.dataset.scene === 'on'), 'mobile forward')
  await p.context().close()
}

async function interrupt() {
  const p = await open(1280, 800, '#rag', { deviceScaleFactor: 1.25 })
  const go = async id => { await p.evaluate(i => { location.hash = i }, id); await p.waitForFunction(i => app.dataset.scene === i, id) }
  await act(p, 'rag', 'lie'); await act(p, 'rag', 'truth'); await p.waitForTimeout(950)
  ok(!(await refusing(p)) && await p.textContent('#rag .num') === '184', 'latest RAG answer wins')
  await go('slate'); await act(p, 'slate', 'rub'); await act(p, 'slate', 'fix'); await p.waitForTimeout(1250)
  ok(!(await refusing(p)) && await p.isVisible('#slate .fix'), 'correction interrupts eraser')
  await go('ask'); await act(p, 'ask', 'shipped'); await p.waitForSelector('#ask [data-act=turn]:visible')
  await p.evaluate(() => {
    const input = document.querySelector('#q')
    input.value = 'Do you know Kubernetes?'; input.form.requestSubmit()
    setTimeout(() => { const b = document.querySelector('#ask [data-act=turn]'); if (!b.hidden) b.click() }, 40)
  })
  await p.waitForTimeout(600)
  ok(await refusing(p), 'an old Next control cannot break a new question')
  await go('on'); await go('ask')
  await p.evaluate(() => {
    const q = document.querySelector('#q')
    for (const s of ['Do you know Kubernetes?', 'Which projects use Python?']) {
      q.value = s; q.form.requestSubmit()
    }
  })
  await p.waitForTimeout(700)
  ok(!(await refusing(p)) && /Python/i.test(await p.textContent('#ask .a')), 'only latest form submission commits')
  ok(await p.evaluate(() => !new FormData(document.querySelector('#ask form')).has('q')), 'native form cannot send the question')
  await p.fill('#q', 'x'.repeat(120)); await p.press('#q', 'Enter'); await p.waitForTimeout(500)
  ok(await p.evaluate(() => document.querySelector('#why').scrollWidth <= innerWidth), 'a long unknown word fits')
  await go('rag'); await p.waitForTimeout(600)
  const k = await at(p, '#rag .num')
  await p.evaluate(() => document.addEventListener('pointerdown', e => { window.dragId = e.pointerId }, { once: true }))
  await pull(p, k, [k[0] + 85, k[1]])
  await p.evaluate(() => document.querySelector('#rag .num').dispatchEvent(new PointerEvent('pointercancel', { pointerId: window.dragId, bubbles: true })))
  ok(await p.evaluate(() => !document.querySelector('#rag .num').classList.contains('held')), 'pointer cancellation releases the slider')
  await p.mouse.up(); await p.waitForTimeout(500)
  ok(!(await refusing(p)) && await p.textContent('#rag .num') === '184', 'cancelled drag does not submit')
  await go('punctum'); await act(p, 'punctum', 'play')
  await p.waitForFunction(() => document.querySelector('#punctum [data-act=play]').textContent === 'Stop')
  await p.evaluate(() => dispatchEvent(new Event('pagehide')))
  ok(await p.textContent('#punctum [data-act=play]') !== 'Stop', 'pagehide stops playback')
  await p.evaluate(() => { sessionStorage.setItem('no', '["constructor","__proto__","north"]'); location.hash = 'constructor' })
  await p.reload(); await p.waitForTimeout(450)
  ok(await now(p) === 'cover' && await p.locator('#nav i:not([hidden])').count() === 1, 'unknown fragments and stale storage are ignored')
  await p.context().close()
}

async function buttons() {
  const p = await open(1280, 800, '#rag'), go = (id) => p.click(`#nav a[href="#${id}"]`)
  const no = async (id, key, re, after) => { await act(p, id, key); ok(await isNo(p), `${id}/${key} did not refuse`); ok(re.test(await p.textContent('#why')), `${id}/${key} reason: ${await p.textContent('#why')}`); await calm(p); if (after) ok(after.test(await say(p, id)), `${id}/${key} afterwards: ${await say(p, id)}`) }
  const yes = async (id, key, re) => { await act(p, id, key); ok(await until(p, ([i, r]) => new RegExp(r).test(document.querySelector(`#${i} .say`).textContent), [id, re.source]), `${id}/${key} said: ${await say(p, id)}`); ok(!(await refusing(p)), `${id}/${key} refused`) }
  await yes('rag', 'truth', /page 1\. The reader gets/); ok(await p.isVisible('#rag .draft') && !(await p.isVisible('#rag .held')), 'the true answer is shown')
  await no('rag', 'lie', /184, not 205/, /got this instead/); ok(await p.isVisible('#rag .held') && !(await p.isVisible('#rag .draft')), 'the reader sees the abstention'); await p.click('#rag [data-act=again]'); ok(await p.isVisible('#rag .draft'), 'try again')
  await no('rag', 'cite', /page 2 doesn’t say it/)
  await go('north'); await yes('north', 'ask', /Merry/); await no('north', 'fake', /isn’t in the letter/)
  await go('cortex'); await yes('cortex', 'radio', /93 of 100 are proven/); await no('cortex', 'board', /42 of 100/); await yes('cortex', 'podcast', /84 of 100 are proven/)
  await go('seo'); await act(p, 'seo', 'nag'); await act(p, 'seo', 'nag'); await no('seo', 'nag', /Fifty pages/, /file it once/); await yes('seo', 'file', /one job/)
  await go('punctum'); await yes('punctum', 'mark', /^Marked/); ok(/yellow|point/.test(await p.locator('#x-punctum .point').first().getAttribute('class')), 'the point is marked'); await no('punctum', 'mark', /one point\. Not two/, /moved here/); ok(await p.locator('#x-punctum .point').count() === 1, 'still one point')
  await act(p, 'punctum', 'play'); ok(await until(p, () => document.querySelector('#punctum [data-act=play]').textContent === 'Stop'), 'the day plays'); ok(await until(p, () => document.querySelectorAll('#x-punctum circle.on').length === 1), 'a hole lights while it plays'); await act(p, 'punctum', 'play'); ok(/Stopped/.test(await say(p, 'punctum')), 'and stops: ' + await say(p, 'punctum'))
  await go('aura'); await yes('aura', 'you', /Done/); await no('aura', 'pdf', /the PDF talking/); await no('aura', 'delete', /second question/, /Are you sure/); await yes('aura', 'delete', /said it twice/)
  await go('slate'); await no('slate', 'rub', /stays written/, /correction/); await yes('slate', 'fix', /Both lines stay/); ok(await p.isVisible('#slate .fix'), 'the correction is not shown')
  await go('ask'); await yes('ask', 'shipped', /on file/); ok(/RAG-PDF.*Punctum/.test(await p.textContent('#ask .card .a')), 'what shipped: ' + await p.textContent('#ask .card .a')); ok(/^From: /.test(await p.textContent('#ask .card .s')), 'a source is named'); await p.click('#ask [data-act=turn]'); ok(/3 of 3|1 of/.test(await p.textContent('#ask [data-act=turn]')), 'next card')
  await no('ask', 'kubernetes', /“Kubernetes”/); await p.fill('#q', 'What is your home address?'); await p.press('#q', 'Enter'); ok(await isNo(p), 'an address is refused'); await calm(p)
  await p.fill('#q', '<img src=x onerror=alert(1)>'); await p.press('#q', 'Enter'); await isNo(p); await calm(p); ok(await p.locator('#ask .card img, #why img').count() === 0, 'a question is never treated as HTML'); await p.fill('#q', '   '); await p.press('#q', 'Enter'); ok(/Type a question/.test(await say(p, 'ask')), 'an empty question')
  await p.fill('#q', 'pytorch'); await p.press('#q', 'ArrowLeft'); ok(await now(p) === 'ask', 'arrow keys stay in the text box')
  await go('on'); await p.waitForTimeout(1500); ok(/All 8/.test(await p.textContent('#tally')), 'tally: ' + await p.textContent('#tally')); ok(await p.locator('#nav i:not([hidden])').count() === 8, 'who said no'); ok(await p.getByRole('link', { name: 'RAG-PDF said no' }).count() === 1, 'the menu says so in words')
  await p.context().close()
}
async function hands() {
  const p = await open(1280, 800, '#rag'), go = async (id) => { await p.click(`#nav a[href="#${id}"]`); await p.waitForTimeout(900) }
  await p.waitForTimeout(500)
  let k = await at(p, '#rag .num'); await pull(p, k, [k[0] + 70, k[1]]); ok(await p.textContent('#rag .num') !== '184', 'the number follows the hand'); await p.mouse.up(); ok(await isNo(p), 'a dragged lie is refused'); await calm(p)
  await go('north'); k = await at(p, '#north .knob >> nth=2'); await pull(p, k, [k[0], k[1] - 60]); await p.mouse.up(); ok(/Pip asks for \$\d+/.test(await say(p, 'north')), 'a fair price: ' + await say(p, 'north'))
  k = await at(p, '#north .knob >> nth=1'); await pull(p, k, [k[0], k[1] - 160]); ok(await isNo(p), 'over budget by dragging'); await p.mouse.up(); await calm(p); ok(await p.textContent('#north .elf >> nth=1 >> b') === '$35', 'price is restored')
  await go('cortex'); await pull(p, await at(p, '#cortex .coin'), await at(p, '#cortex .spot >> nth=0')); await p.mouse.up(); ok(await until(p, () => /Funded/.test(document.querySelector('#cortex .say').textContent)), 'coin on the radio')
  await pull(p, await at(p, '#cortex .coin'), await at(p, '#cortex .spot >> nth=1')); await p.mouse.up(); ok(await isNo(p), 'coin on the billboard'); await calm(p)
  await go('seo'); for (const i of [0, 1, 2]) { const b = await p.locator('#x-seo .dot:not(.fine)').nth(i * 9).boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(80) } ok(await isNo(p), 'three dots'); await calm(p)
  await p.locator('#seo .template').click(); ok(/one job/.test(await say(p, 'seo')), 'pressing the template')
  await go('punctum'); { const c = await at(p, '#punctum .turner'), R = (await p.locator('#punctum .turner').boundingBox()).width * 0.38, was = await p.getAttribute('#punctum .turner', 'aria-valuenow'); await p.mouse.move(c[0] + R, c[1]); await p.mouse.down(); for (let a = 0; a >= -120; a -= 8) await p.mouse.move(c[0] + Math.cos((a * Math.PI) / 180) * R, c[1] + Math.sin((a * Math.PI) / 180) * R); await p.mouse.up(); ok(await until(p, () => document.querySelector('#x-punctum circle.on') && /^“/.test(document.querySelector('#punctum .say').textContent)), 'the disc stops on a commit: ' + await say(p, 'punctum')); ok(await p.getAttribute('#punctum .turner', 'aria-valuenow') !== was, 'the disc turned'); ok(/\d:\d\d [ap]m/.test(await p.textContent('#punctum .hub b')), 'its time is in the middle') }
  await go('aura'); { const b = await at(p, '#aura .ball'); await pull(p, b, [b[0] + 30, b[1]]); await p.mouse.up(); ok(/Push harder/.test(await say(p, 'aura')), 'a gentle push'); await p.waitForTimeout(500); await pull(p, await at(p, '#aura .ball'), [b[0] + 420, b[1]], 20); ok(await isNo(p), 'the PDF pushed through the door'); await p.mouse.up(); await calm(p) }
  await go('slate'); { const r = await at(p, '#slate .entry >> nth=0'); await p.mouse.move(...(await at(p, '#slate .rubber'))); await p.mouse.down(); let said = false; for (let i = 0; i < 40 && !said; i++) { await p.mouse.move(r[0] + (i % 2 ? 130 : -130), r[1], { steps: 3 }); said = await p.evaluate((n) => window.noes > n, p.seen) } ok(said, 'rubbing'); await p.mouse.up(); await calm(p) }
  await go('cover'); const rest = await rested(p); { const g = await at(p, '#cover .zone'); await pull(p, [g[0] - 300, g[1]], [g[0] - 180, g[1] + 60]); ok(await until(p, (d) => document.querySelector('#stage [data-s=a]').getAttribute('d') !== d, rest), 'the letter stretches'); await p.mouse.up(); await p.mouse.move(5, 5); ok(await rested(p) === rest, 'the letter springs back') }
  await go('on'); await p.waitForTimeout(700); const on = await rested(p, 'o'); { const g = await at(p, '#on .zone'); await pull(p, [g[0] - 150, g[1]], [g[0], g[1] - 150]); await p.mouse.up(); await p.mouse.move(5, 5); await p.waitForTimeout(900); const back = await rested(p, 'o'), x = (d) => parseFloat(d.slice(1)); ok(Math.abs(x(back) - x(on)) < 2, 'ON always comes back') }
  await p.context().close()
}
async function moving() {
  const p = await open(1280, 800)
  await p.keyboard.press('ArrowRight'); ok(await now(p) === 'rag', 'arrow right'); await p.keyboard.press('ArrowLeft'); ok(await now(p) === 'cover', 'arrow left')
  await p.mouse.move(640, 300); await p.mouse.wheel(0, 120); ok(await until(p, () => app.dataset.scene === 'rag'), 'wheel: ' + await now(p)); await p.waitForTimeout(950); await p.mouse.wheel(0, 120); ok(await until(p, () => app.dataset.scene === 'north'), 'second wheel: ' + await now(p))
  await p.click('#nav a[href="#slate"]'); ok(p.url().endsWith('#slate'), 'address'); ok(/^Slate/.test(await p.title()), 'title'); await p.goBack(); ok(await until(p, () => app.dataset.scene === 'north'), 'back: ' + await now(p))
  ok(await p.evaluate(() => [...document.querySelectorAll('.scene')].filter((s) => !s.inert).length) === 1, 'only one poster is reachable')
  await p.click('#north [data-more]'); await p.waitForTimeout(450); ok(await p.isVisible('#sheet article[data-d=north] h2'), 'notes open'); ok(await p.locator('#sheet article:visible').count() === 1, 'one set of notes'); ok(/Over budget/.test(await p.textContent('#sheet article[data-d=north] pre')), 'the lines that say no'); await p.keyboard.press('ArrowRight'); ok(await now(p) === 'north', 'arrows rest while notes are open'); await p.keyboard.press('Escape'); ok(!(await p.isVisible('#sheet')), 'Escape closes'); ok(await p.evaluate(() => document.activeElement?.dataset.more) === 'north', 'focus returns')
  await p.focus('#north .knob >> nth=1'); for (let i = 0; i < 6; i++) await p.keyboard.press('ArrowUp'); ok(await isNo(p), 'price by keyboard'); ok(await now(p) === 'north', 'slider keys do not turn the page'); await calm(p)
  await p.click('#nav a[href="#rag"]'); await p.focus('#rag .num'); for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowUp'); await p.keyboard.press('Enter'); ok(await isNo(p), 'the number by keyboard'); ok(/187/.test(await p.textContent('#why')), 'and it is the number typed'); await calm(p)
  await p.click('#nav a[href="#punctum"]'); await p.focus('#punctum .turner'); await p.keyboard.press('ArrowRight'); ok(await until(p, () => document.querySelector('#x-punctum circle.on')), 'the disc by keyboard'); ok(/\d:\d\d [ap]m/.test(await p.getAttribute('#punctum .turner', 'aria-valuetext')), 'the disc says the time: ' + await p.getAttribute('#punctum .turner', 'aria-valuetext'))
  await p.waitForTimeout(700); await act(p, 'punctum', 'mark'); await until(p, () => /^Marked/.test(document.querySelector('#punctum .say').textContent)); await act(p, 'punctum', 'mark'); ok(await isNo(p), 'a second point'); await p.evaluate(() => document.querySelector('#nav a[href="#on"]').click()); ok(await now(p) === 'on', 'leaving in the middle of a no'); ok(!(await refusing(p)), 'the no is over after leaving')
  await p.goto(U + '/#about'); await p.reload(); ok(await until(p, () => app.dataset.scene === 'on'), 'old #about link'); await p.context().close()
}

// ── on a phone: one bar, one index, and fingers ──
async function touch() {
  const t = await open(390, 844), named = (role, name) => t.getByRole(role, { name, exact: true })
  ok(await named('button', 'Next: RAG-PDF').count() === 1, 'the next button says where it goes'); ok(await t.getAttribute('#bar [data-step="-1"]', 'aria-disabled') === 'true', 'nothing before the first poster')
  await named('button', 'Next: RAG-PDF').click(); ok(await now(t) === 'rag', 'the next button'); ok(/RAG-PDF 2 of 10/.test(await t.textContent('#bar')), 'the bar names the poster: ' + await t.textContent('#bar'))
  // say no everywhere, then look at the index: every poster still has its own picture and its own name
  await t.evaluate((ids) => sessionStorage.setItem('no', JSON.stringify(ids)), TOYS); await t.reload(); await t.waitForTimeout(500); await t.click('#bar [data-index]'); await t.waitForTimeout(250)
  const names = await t.getByRole('dialog').getByRole('link').evaluateAll((l) => l.filter((a) => a.hash.length > 1).map((a) => [a.textContent, a.querySelector('use').getAttribute('href')]))
  ok(names.length === 10 && new Set(names.map((n) => n[0])).size === 10 && new Set(names.map((n) => n[1])).size === 10, 'ten different names and pictures after every no'); ok(await t.evaluate((l) => new Set(l.map((id) => document.querySelector(id).innerHTML)).size, names.map((n) => n[1])) === 10, 'the pictures really differ')
  const fits = await t.evaluate(() => { const d = document.getElementById('index'); return d.scrollHeight - d.clientHeight }); ok(fits <= 1, `the index scrolls by ${fits}px`); ok(await t.getByRole('dialog').getByRole('link', { name: 'Just the facts' }).isVisible(), 'the facts page is in the index')
  await t.click('#index a[href="#punctum"]'); ok(await now(t) === 'punctum' && !(await t.isVisible('#index')), 'choosing from the index'); await t.click('#bar [data-index]'); await t.click('#index [data-close]'); ok(!(await t.isVisible('#index')), 'closing the index')
  if (engine === 'chromium') {        // real fingers, through the browser's own gesture handling
    const c = await t.context().newCDPSession(t), turn = async (i) => { await t.evaluate((i) => { location.hash = i === 'cover' ? '' : i }, i); await t.waitForTimeout(700) }
    const swipe = async (x, y, dx, dy, ms = 120) => { const pt = (k) => [{ x: x + dx * k, y: y + dy * k }]; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(0) }); for (let i = 1; i <= 8; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(i / 8) }); await t.waitForTimeout(ms / 8) } await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await t.waitForTimeout(350) }
    await turn('cover'); await swipe(300, 420, -180, 8); ok(await now(t) === 'rag', 'defect 1: a flick on the first poster: ' + await now(t))
    await turn('cover'); await swipe(300, 420, -120, 40, 900); ok(await now(t) === 'cover', 'a slow pull stretches the letters and stays: ' + await now(t))
    await turn('on'); await swipe(90, 400, 200, 8); ok(await now(t) === 'ask', 'defect 1: a flick on the last poster: ' + await now(t))
    await turn('slate'); const before = await t.evaluate(() => history.length); await swipe(20, 200, 260, 6); ok(await now(t) === 'aura' && t.url().endsWith('#aura'), 'defect 2: swiping back moves one poster: ' + await now(t)); ok(await t.evaluate(() => history.length) === before, 'and leaves the history alone')
    const d = await open(390, 844, '#slate'), dc = await d.context().newCDPSession(d); for (let n = 0; n < 5; n++) { await d.evaluate(() => { location.hash = 'slate' }); await d.waitForTimeout(400); await dc.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 15, y: 200 }] }); for (let i = 1; i <= 8; i++) { await dc.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 15 + i * 34, y: 200 }] }); await d.waitForTimeout(12) } await dc.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await d.waitForTimeout(500); ok(d.url().startsWith(U) && await now(d) === 'aura', `defect 2: from a direct link, try ${n + 1}: ${d.url()}`) } await d.context().close()
    await turn('rag'); await swipe(200, 150, 4, -160); ok(await now(t) === 'north', 'swipe up'); await swipe(200, 150, -14, 4); ok(await now(t) === 'north', 'a tap is not a swipe')
    { const k = await at(t, '#north .knob >> nth=0'); await swipe(k[0], k[1], 0, -260, 500); ok(await isNo(t), 'a price dragged with a finger'); ok(await now(t) === 'north', 'dragging does not turn the page'); await calm(t) }
    ok(await t.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorX) === 'none', 'the browser’s own back swipe is off')
  } else if (engine === 'webkit') {
    const swipe = (dx, dy) => t.evaluate(([dx, dy]) => { const go = (type, x, y) => { const e = new Event(type, { bubbles: true }), pt = [{ clientX: x, clientY: y }]; Object.assign(e, { touches: type === 'touchend' ? [] : pt, changedTouches: pt }); document.querySelector('.here .copy').dispatchEvent(e) }; go('touchstart', 200, 300); go('touchend', 200 + dx, 300 + dy) }, [dx, dy])
    await t.evaluate(() => { location.hash = '' }); await t.waitForTimeout(100); await swipe(-90, 10); ok(await now(t) === 'rag', 'swipe left'); await swipe(90, 10); ok(await now(t) === 'cover', 'swipe right')
  }
  await t.context().close()
}

// ── every kind of answer fits its card, on the smallest phone and on a sideways one ──
async function cards() {
  const { questions } = await import('./questions.mjs'), list = questions.filter((q) => q.length > 1).filter((_, i) => i % 9 === 0).map((q) => (typeof q[0] === 'string' ? q[0] : String(q[0])))
  for (const [w, h] of [[320, 568], [667, 375]]) { const p = await open(w, h, '#ask', { reducedMotion: 'reduce' }); await p.waitForTimeout(300)
    for (const q of [...list, 'Anything shipped?', 'What did you win?', 'What are the limits of RAG-PDF?']) { await p.fill('#q', q); await p.press('#q', 'Enter'); await p.waitForTimeout(60); if (await refusing(p)) { await p.waitForTimeout(460); await p.keyboard.press('Shift') } await calm(p); await p.waitForTimeout(90); const o = await p.evaluate(() => { const c = document.querySelector('#ask .card'); return [c.scrollHeight - c.clientHeight, parseFloat(getComputedStyle(c.querySelector('.a')).fontSize), c.querySelector('.a').textContent] }); ok(o[0] <= 2 && o[1] >= 10.4, `${w}x${h}: the card for “${q}” overflows by ${o[0]}px at ${o[1]}px: ${o[2]}`) }
    await p.context().close() }
}

// ── defect 3: a NO keeps its time and its fit when the window changes under it ──
async function resize() {
  const p = await open(1280, 800, '#aura'); await p.waitForTimeout(300)
  await act(p, 'aura', 'pdf'); ok(await isNo(p), 'no'); const t0 = Date.now(); await p.waitForTimeout(250); await p.setViewportSize({ width: 700, height: 760 }); await p.waitForTimeout(150)
  const r = await p.evaluate(() => { const b = document.querySelector('#stage [data-s=o]').getBoundingClientRect(), n = document.querySelector('#stage [data-s=a]').getBoundingClientRect(), y = document.getElementById('why').getBoundingClientRect(); return { up: app.classList.contains('no'), right: Math.max(b.right, n.right), left: Math.min(b.left, n.left), low: Math.max(b.bottom, n.bottom), why: y.top, w: innerWidth } })
  if (Date.now() - t0 < 1500) ok(r.up, 'defect 3: the NO is still up after a resize')
  ok(r.left > -2 && r.right < r.w + 2 && r.low < r.why + 2, 'the NO fits the new window ' + JSON.stringify(r)); await calm(p); ok(Date.now() - t0 > 1500, `the NO lasted ${Date.now() - t0} ms`)
  await rested(p); const b = await p.evaluate(() => { const o = document.querySelector('#stage [data-s=o]').getBoundingClientRect(), z = document.querySelector('#aura .zone').getBoundingClientRect(); return o.left >= z.left - 12 && o.right <= z.right + 12 && o.top >= z.top - 12 && o.bottom <= z.bottom + 12 }); ok(b, 'and the toy is laid out for the new window')
  await p.context().close()
  // the font arrives late, in the middle of a NO
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), q = await ctx.newPage(); let let_ = () => {}; const hold = new Promise((r) => (let_ = r)); await q.route('**/*.woff2', async (r) => { await hold; await r.continue().catch(() => {}) })
  await q.goto(U + '/#aura', { waitUntil: 'commit' }); await q.waitForFunction(() => document.querySelector('#stage [data-s=a]')?.hasAttribute('d')); await q.waitForTimeout(200); await q.evaluate(() => document.querySelector('#aura [data-act=pdf]').click()); ok(await until(q, () => app.classList.contains('no')), 'a no before the font'); let_(); await q.waitForTimeout(400); ok(await refusing(q), 'defect 3: a late font does not end the NO'); await ctx.close()
}
async function quiet() {
  const p = await open(1280, 800, '#aura', { reducedMotion: 'reduce' })
  await act(p, 'aura', 'pdf'); ok(await isNo(p), 'reduced motion still refuses')
  const a = await p.getAttribute('#stage [data-s=a]', 'd'); await p.waitForTimeout(200); ok(a === await p.getAttribute('#stage [data-s=a]', 'd'), 'reduced motion: the word stands still'); await calm(p)
  await p.click('#nav a[href="#punctum"]'); await act(p, 'punctum', 'mark'); ok(/^Marked/.test(await say(p, 'punctum')), 'reduced motion: the disc is simply there'); await p.context().close()
  const n = await open(1280, 800); await rested(n)
  for (const id of ['cover', 'punctum', 'ask']) { await n.click(`#nav a[href="#${id}"]`).catch(() => {}); await rested(n, 'o'); await n.waitForTimeout(500); const c = await n.evaluate(() => new Promise((r) => { let c = 0; new MutationObserver((l) => (c += l.length)).observe(document.getElementById('stage'), { subtree: true, attributes: true }); setTimeout(() => r(c), 800) })); ok(c === 0, `${id}: a still page redraws ${c} times`) }
  await n.context().close()
  const c = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1000, height: 800 } }), q = await c.newPage(); await q.goto(U + '/'); ok(await q.locator('.scene:visible').count() === 10, 'no script: ten posters'); ok(await q.locator('.zone svg:visible').count() === 10, 'no script: drawn posters'); await c.close()
  if (engine === 'chromium') { const c = await browser.newContext(), q = await c.newPage(); await q.goto(U + '/plain'); await q.evaluate(() => document.fonts.ready); const pages = (await q.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g).length; ok(pages <= 2, `the facts page prints on ${pages} pages`); await c.close() }
}
async function access() {
  const p = await open(1280, 800, '#rag')
  const run = async (p, name) => { await p.evaluate(axe); const v = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] }).then((r) => r.violations.map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message ?? '')).join(' | ')}`))); ok(!v.length, `axe ${name}: ${v.join('\n      ')}`) }
  for (const id of IDS) { await p.evaluate((i) => { location.hash = i === 'cover' ? 'top' : i }, id); await p.waitForTimeout(950); await run(p, id) }
  await p.click('#on [data-more]'); await p.waitForTimeout(450); await run(p, 'notes'); await p.goto(U + '/plain'); await run(p, 'plain'); await p.context().close()
  const t = await open(390, 844, '#rag'); await t.waitForTimeout(700); await run(t, 'phone'); await t.click('#bar [data-index]'); await t.waitForTimeout(350); await run(t, 'phone index'); await t.click('#index a[href="#ask"]'); await t.waitForTimeout(900); await run(t, 'phone ask'); await t.goto(U + '/plain'); await run(t, 'phone plain'); await t.context().close()
}

const t0 = Date.now(), sizes = [[1440, 900], [1920, 1080], [1024, 768], [1280, 640], [820, 1180], [430, 932], [390, 844], [390, 664], [360, 740], [360, 640], [375, 667], [320, 568], [844, 390], [667, 375], [2560, 1440], [1093, 614], [768, 1024], [1024, 512], [640, 512], [568, 320], [812, 520], [1366, 768]]
const jobs = { notes, interrupt, buttons, hands, moving, touch, resize, cards, quiet, access }
for (let i = 0; i < 2; i++) jobs['layout ' + (i + 1)] = async () => { for (const [k, s] of sizes.entries()) if (k % 2 === i) await layout(...s) }
// Two pages at a time. Firefox shares one compositor between its windows, and with more than two the springs run late.
const queue = Object.entries(jobs).filter(([name]) => !part || name.startsWith(part))
await Promise.all(Array.from({ length: 2 }, async () => { for (let j; (j = queue.shift()); ) { const t = Date.now(); try { await j[1]() } catch (e) { ok(false, `${j[0]} stopped: ${e.message.split('\n')[0]} ${e.stack.match(/site\.mjs:\d+/g)?.pop() ?? ''}`) } if (process.env.TIMES) console.log(`  ${j[0]} ${Math.round((Date.now() - t) / 1000)}s`) } }))
console.log(`${engine}: ${passed} passed, ${failed.length} failed in ${Math.round((Date.now() - t0) / 1000)}s`)
await browser.close(); await server?.stop?.(); process.exit(failed.length ? 1 : 0)
