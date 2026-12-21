// Captures the same places on two builds and puts them side by side: the reviewed build (left) and the current one (right).
//   PORTFOLIO_BEFORE=http://127.0.0.1:4390/ PORTFOLIO_AFTER=http://127.0.0.1:4322/ OUT=output/review/before-after node tests/visual/compare.mjs
// The "before" build is the preserved branch `paper-trail-v2` (commit 7ec3ed7), built in a separate worktree.
import { chromium } from 'playwright'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const before = process.env.PORTFOLIO_BEFORE || 'http://127.0.0.1:4390/'
const after = process.env.PORTFOLIO_AFTER || 'http://127.0.0.1:4322/'
const out = process.env.OUT || 'output/review/before-after'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })

const places = [
  { id: 'footer-heading', vp: [1440, 900], at: '.foot', off: -30, note: 'Footer heading: ink text on a paper-coloured block, nearly invisible' },
  { id: 'footer-heading-phone', vp: [390, 844], at: '.foot', off: -30, touch: true, note: 'Same, on a phone' },
  { id: 'seo-top', vp: [1440, 900], at: '#seo', off: -60, note: 'SEO-Sensei chapter opening: title card pushed below the grid, flat yellow slab above' },
  { id: 'seo-lab', vp: [1440, 900], at: '#seo', off: 520, note: 'SEO lab: squeezed into a narrow column, saturated yellow ground' },
  { id: 'punctum-title', vp: [1440, 900], at: '#punctum .tcard', off: -420, note: 'Punctum title card entering: fragmented, previous chapter colour behind it' },
  { id: 'punctum-title-phone', vp: [390, 844], at: '#punctum .tcard', off: -380, touch: true, note: 'Punctum title card on a phone' },
  { id: 'hero-phone', vp: [390, 844], at: 'body', off: 0, touch: true, note: 'Mobile hero: the D wrapped onto its own line' },
  { id: 'title-mid-transition', vp: [1440, 900], at: '#cortex .tcard', off: -560, note: 'A title card just entering the screen (progress near 0)' },
  { id: 'header-ghost', vp: [1440, 900], at: '#rag', off: 1500, clip: { x: 0, y: 0, width: 1440, height: 130 }, note: 'Header: scrolled text shows through the translucent bar' },
  { id: 'aura-lab-phone', vp: [390, 844], at: '.aura-lab', off: -90, touch: true, aura: true, note: 'AURA on a phone after two slips are sent: empty gaps, content wider than the plate' },
  { id: 'cortex-lab', vp: [1440, 900], at: '.cx-lab', off: 120, note: 'CORTEX board: dense rows' },
  { id: 'slate-hint-phone', vp: [390, 844], at: '.slate-lab', off: 360, touch: true, slate: true, note: 'Slate engineer view: hint text dark grey on green' },
]

async function shot(url, pl, file) {
  const ctx = await browser.newContext({ viewport: { width: pl.vp[0], height: pl.vp[1] }, hasTouch: !!pl.touch, isMobile: !!pl.touch })
  const p = await ctx.newPage()
  await p.goto(url); await p.waitForTimeout(1800)
  if (pl.aura || pl.slate) {
    await p.evaluate((s) => document.querySelector(s).scrollIntoView(), pl.at); await p.waitForTimeout(500)
    const unf = p.locator(`${pl.at} > .unfold`)
    if ((await unf.count()) && (await unf.first().isVisible()) && (await unf.first().getAttribute('aria-expanded')) === 'false') { await unf.first().click(); await p.waitForTimeout(500) }
    if (pl.aura) for (let i = 0; i < 2; i++) { const s = p.locator('.slip:not([disabled])').first(); await s.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(1300) }
    if (pl.slate) { await p.evaluate(() => document.querySelectorAll('.slate-lab .seg button')[1].click()); await p.waitForTimeout(600) }
  }
  await p.evaluate(([s, o]) => { const e = document.querySelector(s); scrollTo({ top: e.getBoundingClientRect().top + scrollY + o, behavior: 'instant' }) }, [pl.at, pl.off])
  await p.waitForTimeout(900)
  await p.screenshot({ path: file, clip: pl.clip })
  await ctx.close()
}

const cells = []
for (const pl of places) {
  const a = `${out}/${pl.id}-before.png`, b = `${out}/${pl.id}-after.png`
  await shot(before, pl, a); await shot(after, pl, b)
  cells.push({ ...pl, a: path.basename(a), b: path.basename(b) })
  console.log('captured', pl.id)
}
const html = `<meta charset=utf8><body style="margin:0;background:#222;font:14px monospace;color:#eee">${cells.map((c) => `<section style="padding:16px 20px"><div style="margin:0 0 8px"><b>${c.id}</b> · ${c.note}</div><div style="display:flex;gap:16px;align-items:flex-start"><figure style="margin:0"><figcaption>before (paper-trail-v2)</figcaption><img src="${c.a}" style="max-width:${c.vp[0] > 600 ? 880 : 300}px;border:1px solid #666"></figure><figure style="margin:0"><figcaption>after</figcaption><img src="${c.b}" style="max-width:${c.vp[0] > 600 ? 880 : 300}px;border:1px solid #666"></figure></div></section>`).join('')}</body>`
await writeFile(`${out}/index.html`, html)
// one image per place, before | after
const page = await (await browser.newContext({ viewport: { width: 1860, height: 1000 } })).newPage()
await page.goto(pathToFileURL(path.resolve(out, 'index.html')).href); await page.waitForTimeout(800)
const secs = await page.locator('section').all()
for (let i = 0; i < secs.length; i++) await secs[i].screenshot({ path: `${out}/compare-${cells[i].id}.png` })
await browser.close()
console.log('wrote', secs.length, 'comparisons to', out)
