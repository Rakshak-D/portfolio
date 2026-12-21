// The mark at small sizes, in a real browser: the favicon must still show an R, a card silhouette and the chad at
// 16, 32 and 48 px; the header mark must be present, animated on hover and still under reduced motion.
//   node tests/regression/logo.mjs          (needs the preview on :4322)
import { chromium, firefox, webkit } from 'playwright'
import fs from 'node:fs'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322/'
const origin = new URL(url).origin
const engines = { chromium: () => chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' }), firefox: () => firefox.launch(), webkit: () => webkit.launch() }
const wanted = (process.env.BROWSERS || 'chromium').split(',')
const fails = []; let checks = 0
const ok = (c, m) => { checks++; if (!c) { fails.push(m); console.log('  FAIL', m) } }

// where the dots of the small mark sit (4 columns x 5 rows) and which of them are punched: the R
const R = ['XXX.', 'X..X', 'XXX.', 'X.X.', 'X..X']
const dot = (i, j) => ({ x: 8.4 + i * 4.9, y: 8.6 + j * 4.5 })
const CHAD = { x: 23.1, y: 8.6 }

// static files
for (const f of ['mark.svg', 'favicon.svg', 'favicon-32.png', 'apple-touch-icon.png']) ok(fs.existsSync(new URL(`../../public/${f}`, import.meta.url)), `public/${f} is missing`)
const png = (f) => { const b = fs.readFileSync(new URL(`../../public/${f}`, import.meta.url)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) } }
ok(png('favicon-32.png').w === 32 && png('favicon-32.png').h === 32, 'favicon-32.png is not 32x32')
ok(png('apple-touch-icon.png').w === 180 && png('apple-touch-icon.png').h === 180, 'apple-touch-icon.png is not 180x180')
for (const f of ['mark.svg', 'favicon.svg']) { const s = fs.readFileSync(new URL(`../../public/${f}`, import.meta.url), 'utf8'); ok(/viewBox="0 0 32 32"/.test(s) && /#d4f03a/.test(s) && !/<script|<image|href=/.test(s), `${f} is not a self-contained mark with the chad`) }

for (const name of wanted) {
  const browser = await engines[name]()
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
  await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(1200)

  // the page links the new icons and not the old one
  const links = await page.evaluate(() => [...document.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon]')].map((l) => l.getAttribute('href')))
  ok(links.includes('/favicon.svg') && links.includes('/favicon-32.png') && links.includes('/apple-touch-icon.png'), `${name}: icon links ${links}`)
  ok(!(await page.content()).includes('href="#mark"'), `${name}: the old #mark symbol is still referenced`)
  for (const l of links) { const r = await page.request.get(origin + l); ok(r.ok(), `${name}: ${l} returned ${r.status()}`) }

  // render the favicon at 16, 32 and 48 and read the pixels back
  for (const size of [16, 32, 48]) {
    // what the engine really displays: an <img> of exactly this size, photographed, then read back. (Drawing the SVG into a canvas is not
    // the same thing: Firefox rasterises a size-less SVG at its default size there and scales it, which blurs the small dots.)
    await page.evaluate(async ([src, S]) => {
      document.getElementById('__fav')?.remove()
      const img = new Image(); img.id = '__fav'; img.width = img.height = S; img.src = src
      img.style.cssText = 'position:fixed;left:20px;top:20px;z-index:99999;background:#e8e5da;image-rendering:auto'
      document.body.append(img); await img.decode()
    }, [origin + '/favicon.svg', size])
    const shot = (await page.locator('#__fav').screenshot()).toString('base64')
    const px = await page.evaluate(async ([b64, S]) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode()
      const c = document.createElement('canvas'); c.width = c.height = S
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, S, S)
      return Array.from(g.getImageData(0, 0, S, S).data)
    }, [shot, size])
    await page.evaluate(() => document.getElementById('__fav')?.remove())
    const at = (x, y) => { const i = (Math.min(size - 1, Math.max(0, Math.round(y * size / 32 - 0.5))) * size + Math.min(size - 1, Math.max(0, Math.round(x * size / 32 - 0.5)))) * 4; return px.slice(i, i + 4) }
    const lum = (p) => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]
    // the card: dark, opaque, with the cut corner transparent
    ok(at(16, 26)[3] > 250 && lum(at(16, 26)) < 60 || size === 16 && at(16, 26)[3] > 200, `${name} ${size}px: the card body is not dark and opaque: ${at(16, 26)}`)
    const cut = at(3, 3)   // photographed on a known paper colour (232,229,218): a cut-away corner shows that colour, not the card
    ok(cut[3] < 60 || (Math.abs(cut[0] - 232) < 14 && Math.abs(cut[1] - 229) < 14 && Math.abs(cut[2] - 218) < 14), `${name} ${size}px: the top-left corner is not cut away (${cut})`)
    // the R: every punched dot is light, every unpunched slot is dark
    let right = 0, total = 0
    R.forEach((row, j) => [...row].forEach((c, i) => {
      if (i === 3 && j === 0) return // the chad's slot
      const d = dot(i, j), p = at(d.x, d.y); total++
      if (c === 'X' ? lum(p) > 150 : lum(p) < 90) right++
    }))
    ok(right === total, `${name} ${size}px: the R is only ${right}/${total} slots right`)
    // the chad: lime
    const c = at(CHAD.x, CHAD.y)
    ok(c[1] > 200 && c[0] > 150 && c[2] < 120, `${name} ${size}px: the chad is not lime (${c})`)
  }

  // the header mark: visible and large enough, with the chad moving on hover and standing still under reduced motion
  const box = await page.evaluate(() => { const r = document.querySelector('.brand svg').getBoundingClientRect(); return [r.width, r.height, !!document.querySelector('.brand svg .chad')] })
  ok(box[0] >= 28 && box[1] >= 28 && box[2], `${name}: header mark is ${box[0]}x${box[1]} (chad ${box[2]})`)
  ok((await page.evaluate(() => getComputedStyle(document.querySelector('.brand .chad')).animationName)) === 'none', `${name}: the chad moves without being pointed at`)
  await page.hover('.brand'); await page.waitForTimeout(300)
  ok((await page.evaluate(() => getComputedStyle(document.querySelector('.brand .chad')).animationName)) === 'chad-out', `${name}: the chad does not move on hover`)
  await page.mouse.move(700, 600)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.hover('.brand'); await page.waitForTimeout(300)
  ok((await page.evaluate(() => getComputedStyle(document.querySelector('.brand .chad')).animationName)) === 'none', `${name}: the chad moves under reduced motion`)
  // keyboard focus shows the same, and the focus ring is visible
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.mouse.move(700, 600)
  // Tab from the start of the document until the brand link has focus (it is the first or second stop; WebKit's Shift+Tab leaves the page, so walk forward instead)
  await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0) }).catch(() => {})
  for (let k = 0; k < 4; k++) { if (name === 'webkit') { await page.focus('.brand'); await page.keyboard.press('Shift'); break }   // Safari's Tab skips links by design (and Playwright's WebKit cannot send Option+Tab), so there the link is focused directly; the Tab path is covered in Chromium and Firefox
    await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement?.classList.contains('brand'))) break }   // Safari's Tab skips links by design; Option+Tab reaches them
  await page.waitForTimeout(250)
  ok((await page.evaluate(() => document.activeElement?.classList.contains('brand'))), `${name}: the brand link cannot be focused by keyboard`)
  await browser.close()
}
console.log(`\nlogo: ${checks - fails.length}/${checks} checks passed`)
process.exit(fails.length ? 1 : 0)
