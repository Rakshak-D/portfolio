// Renders public/paper-trail.png (1200×630) from the real hero, so the preview is the page itself.
//   npm run build && npm run preview -- --host 127.0.0.1 --port 4322 && node scripts/og.mjs
import { chromium } from 'playwright'
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await page.goto(url)
await page.waitForTimeout(3200)
await page.addStyleTag({ content: `
  .chad, .topbar, .bottombar, .track, .trackcol, .hero .down, .hero-facts, .seeking, .actions, .eyebrow { display: none !important }
  .roll { grid-template-columns: 1fr !important; box-shadow: none !important }
  html { scroll-behavior: auto }
  .hero { min-height: 630px !important; padding: 0 64px !important; justify-content: center !important }
  .hero-grid { margin-top: 36px !important } .lead { font-size: 2.4rem !important }
  .hero-grid { grid-template-columns: 1fr !important }
` })
await page.waitForTimeout(700)
await page.screenshot({ path: 'public/paper-trail.png', clip: { x: 0, y: 0, width: 1200, height: 630 } })
await browser.close()
console.log('public/paper-trail.png written')
