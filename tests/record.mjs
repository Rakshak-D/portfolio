// Records short walkthroughs of the real page (desktop and phone) and saves a screenshot set.
//   npm run build && npm run preview -- --host 127.0.0.1 --port 4322
//   node tests/record.mjs            -> output/paper-trail/video/*.webm and output/paper-trail/final/*.png
import { chromium } from 'playwright'
import { mkdir, rename, readdir } from 'node:fs/promises'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const out = process.env.OUT || 'output/paper-trail'
await mkdir(out + '/video', { recursive: true })
await mkdir(out + '/final', { recursive: true })
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })

async function walk(mobile) {
  const name = mobile ? 'phone' : 'desktop'
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 }
  const context = await browser.newContext({ viewport, deviceScaleFactor: mobile ? 2 : 1, hasTouch: mobile, isMobile: mobile, recordVideo: { dir: out + '/video/tmp-' + name, size: viewport } })
  const p = await context.newPage()
  p.setDefaultTimeout(8000)
  const wait = (ms) => p.waitForTimeout(ms)
  const snap = (id) => p.screenshot({ path: `${out}/final/${name}-${id}.png` })
  const press = (sel) => (mobile ? p.tap(sel) : p.click(sel))
  const to = async (sel, off = -84, settle = 900) => {
    await p.evaluate(([s, o]) => { const el = document.querySelector(s); window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + o, behavior: 'smooth' }) }, [sel, off])
    await wait(settle + 900)
  }

  await p.goto(url); await wait(2600)
  await snap('hero')
  // punch the sheet: tap/click three times near the name
  const box = await p.locator('.hero-name').boundingBox()
  for (const f of [0.22, 0.5, 0.78]) { await p.mouse.click(box.x + box.width * f, box.y + box.height * 0.55); await wait(450) }
  if (!mobile) { await p.mouse.move(box.x + 120, box.y + 40, { steps: 8 }); await p.mouse.move(box.x + box.width - 120, box.y + 90, { steps: 40 }) }
  await wait(900)

  // Ask the page
  if (mobile) await p.tap('.bottombar [data-open="ask"]'); else await p.keyboard.press('/')
  await wait(500)
  await p.keyboard.type('who confirms before deleting', { delay: 55 }); await wait(1100)
  await snap('ask')
  await p.keyboard.press('Escape'); await wait(500)

  const open = async (lab) => { const b = p.locator(`${lab} > .unfold`); if (await b.count() && await b.isVisible() && (await b.getAttribute('aria-expanded')) === 'false') { await b.scrollIntoViewIfNeeded(); await b.tap(); await wait(500) } }
  // 01 RAG-PDF
  await to('#rag')
  await snap('rag')
  await open('.rag-lab')
  await to('#rag-q', -160)
  await p.fill('#rag-q', ''); await p.locator('#rag-q').pressSequentially('Which project placed second?', { delay: 40 }); await p.keyboard.press('Enter'); await wait(1400)
  await snap('rag-lab')
  // 02 CORTEX
  await to('#cortex')
  await snap('cortex')
  await to('.cx-lab', -20)
  await open('.cx-lab')
  await p.locator('#cx-limit').focus()
  for (let i = 0; i < 3; i++) { await p.keyboard.press('ArrowLeft'); await wait(260) }
  await p.locator('#cx-week').focus()
  for (let i = 0; i < 2; i++) { await p.keyboard.press('ArrowLeft'); await wait(450) }
  await snap('cortex-lab')
  await to('.cx-result', -90)
  await snap('cortex-certificate')
  await press('.cx-evbtns [data-ev="excluded"]'); await wait(800)
  await snap('cortex-evidence')
  // 03 SEO
  await to('#seo')
  await snap('seo')
  await to('.seo-lab')
  await press('.seo-lab [data-mode="cause"]'); await wait(700)
  await (mobile ? p.locator('.seo-lab .job').nth(3).tap() : p.locator('.seo-lab .job').nth(3).click()); await wait(700)
  await snap('seo-lab')
  await press('.seo-lab .recheck'); await wait(1400)
  // 03 Punctum
  await to('#punctum')
  await snap('punctum')
  await to('.punctum-lab', -20)
  await open('.punctum-lab')
  const win = p.locator('#pl-win'); await win.focus()
  for (let i = 0; i < 6; i++) { await p.keyboard.press('ArrowLeft'); await wait(220) }
  for (let i = 0; i < 8; i++) { await p.keyboard.press('ArrowRight'); await wait(220) }
  await snap('punctum-lab')
  // 04 AURA
  await to('#aura')
  await snap('aura')
  await to('.aura-lab')
  await p.locator('.aura-lab .slip').nth(1).focus(); await p.keyboard.press('Enter'); await wait(1200)
  await p.locator('.aura-lab .slip').first().focus(); await p.keyboard.press('Enter'); await wait(1200)
  await snap('aura-lab')
  // 05 Slate
  await to('#slate')
  await snap('slate')
  await to('.slate-lab', -50)
  await open('.slate-fold')
  await press('.slate-lab [data-fix="3"]'); await wait(700)
  await press('.slate-lab [data-fixform] button[type=submit]'); await wait(1000)
  await press('.slate-lab [data-role="engineer"]'); await wait(1100)
  await snap('slate-lab')
  // 06 About, rhythm tape, footer
  await to('#about')
  await snap('about')
  await to('.rhythm')
  await snap('rhythm')
  if (!mobile) {
    const tape = await p.locator('.rhythm .tape').first().boundingBox()
    await p.mouse.move(tape.x + 60, tape.y + 60)
    for (let i = 0; i < 28; i++) { await p.mouse.move(tape.x + 60 + i * (tape.width - 120) / 28, tape.y + 60 + (i % 5) * 28); await wait(60) }
  }
  await wait(800)
  await to('.foot', -200)
  await snap('footer')
  await wait(1200)
  await context.close()
  const dir = out + '/video/tmp-' + name
  const files = await readdir(dir)
  await rename(`${dir}/${files[0]}`, `${out}/video/portfolio-${name}.webm`)
}
const only = process.env.ONLY
if (only !== 'phone') await walk(false)
if (only !== 'desktop') await walk(true)
await browser.close()
console.log('recorded')
