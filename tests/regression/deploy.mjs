// Deployment readiness: the production build (SITE_URL set) and the default build behave as documented, and the
// page runs under the exact security headers in vercel.json without a single CSP violation or console error.
//   npm run build && node tests/regression/deploy.mjs          (builds a production copy into output/prod-dist)
import { chromium } from 'playwright'
import { spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../..')
const SITE = 'https://rakshak.is-a.dev'
const prod = path.join(root, 'output/prod-dist')
let passed = 0; const failures = []
const ok = (c, m) => { if (c) passed++; else { failures.push(m); console.log('  FAIL', m) } }

// ── 1. builds ──
const b = spawnSync(process.execPath, [path.join(root, 'node_modules/astro/bin/astro.mjs'), 'build', '--outDir', prod], { cwd: root, env: { ...process.env, SITE_URL: SITE }, encoding: 'utf8' })
ok(b.status === 0, 'production build failed: ' + (b.stderr || b.stdout).slice(-400))
const bad = spawnSync(process.execPath, [path.join(root, 'node_modules/astro/bin/astro.mjs'), 'build', '--outDir', path.join(root, 'output/bad-dist')], { cwd: root, env: { ...process.env, SITE_URL: 'http://example.com/path' }, encoding: 'utf8' })
ok(bad.status !== 0 && /SITE_URL must be an https origin/.test(bad.stderr + bad.stdout), 'a SITE_URL that is not an https origin was accepted')
const html = fs.readFileSync(path.join(prod, 'index.html'), 'utf8')
const def = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8')
ok(html.includes(`<link rel="canonical" href="${SITE}/">`), 'production page has no canonical')
ok(/<meta name="robots" content="index,follow">/.test(html), 'production page is not indexable')
ok(html.includes(`property="og:url" content="${SITE}/"`) && html.includes(`${SITE}/paper-trail.png`), 'og:url or og:image is not absolute on the production origin')
ok(!/<link rel="canonical"/.test(def) && /<meta name="robots" content="noindex,nofollow">/.test(def), 'the default build must be noindex with no canonical')
ok(fs.readFileSync(path.join(root, 'dist/robots.txt'), 'utf8').includes('Disallow: /') && !fs.existsSync(path.join(root, 'dist/sitemap.xml')), 'default build: robots must disallow and there must be no sitemap')
const robots = fs.readFileSync(path.join(prod, 'robots.txt'), 'utf8')
ok(/Allow: \//.test(robots) && robots.includes(`Sitemap: ${SITE}/sitemap.xml`), 'production robots.txt')
ok(fs.readFileSync(path.join(prod, 'sitemap.xml'), 'utf8').includes(`<loc>${SITE}/</loc>`), 'production sitemap')
const f404 = fs.readFileSync(path.join(prod, '404.html'), 'utf8')
ok(/noindex/.test(f404) && /Back to the portfolio/.test(f404) && !/<script/.test(f404), '404 page')
const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
const people = ld['@graph'].filter((n) => n['@type'] === 'Person'), code = ld['@graph'].filter((n) => n['@type'] === 'SoftwareSourceCode')
const chapters = (html.match(/<section id="(\w+)" class="chapter ch-/g) || []).length - 1 // About is a chapter section too
ok(people.length === 1 && people[0].url === SITE + '/' && people[0].sameAs.length === 2, 'JSON-LD Person')
ok(code.length === chapters && code.every((c) => c.codeRepository?.startsWith('https://github.com/Rakshak-D/') && c.url?.startsWith(SITE + '/#')), `JSON-LD projects (${code.length} vs ${chapters} chapters)`)
for (const id of ['og:title', 'og:description', 'og:image', 'twitter:card', 'twitter:title', 'twitter:image']) ok(html.includes(`"${id}"`), 'missing ' + id)
ok(!/Kinetic/i.test(html), 'a stale Kinetic Index reference is in the page')
ok(!/[A-Z]:\\|\b[A-Z]:\/|file:\/\//i.test(html), 'a local path leaked into the page')

// ── 2. the headers in vercel.json ──
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'))
const csp = cfg.headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value
const inline = html.match(/<script>([^<]*)<\/script>/)
ok(inline && csp.includes('sha256-' + crypto.createHash('sha256').update(inline[1]).digest('base64')), 'the inline script no longer matches the hash in the CSP')
ok(!/<script(?![^>]*(src=|type="application\/ld\+json"))[^>]*>/.test(html.replace(/<script>document\.documentElement[^<]*<\/script>/, '')), 'another inline script exists that the CSP does not allow')
const rules = cfg.headers.map((r) => ({ re: new RegExp('^' + r.source.replace(/\(\.\*\)/g, '.*').replace(/\(([^)|]+(\|[^)|]+)+)\)/g, '(?:$1)').replace(/\./g, '\\.').replace(/\\\.\*/g, '.*') + '$'), headers: r.headers }))
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.pdf': 'application/pdf', '.txt': 'text/plain', '.xml': 'application/xml' }
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  let file = path.join(prod, p === '/' ? 'index.html' : p)
  let status = 200
  if (!file.startsWith(prod + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { file = path.join(prod, '404.html'); status = 404 }
  const h = { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }
  for (const r of rules) if (r.re.test(p)) for (const x of r.headers) h[x.key] = x.value
  res.writeHead(status, h); res.end(fs.readFileSync(file))
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const origin = 'http://127.0.0.1:' + server.address().port

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const problems = [], foreign = []
page.on('console', (m) => { if (m.type() === 'error') problems.push('console: ' + m.text()) })
page.on('pageerror', (e) => problems.push('pageerror: ' + e.message))
page.on('request', (r) => { if (!r.url().startsWith(origin)) foreign.push(r.url()) })
await page.addInitScript(() => { document.addEventListener('securitypolicyviolation', (e) => { (window.__csp ||= []).push(`${e.violatedDirective} ${e.blockedURI}`) }) })
const res0 = await page.goto(origin + '/', { waitUntil: 'load' })
const hdr = res0.headers()
ok(/frame-ancestors 'none'/.test(hdr['content-security-policy'] || '') && hdr['x-content-type-options'] === 'nosniff' && /strict-origin/.test(hdr['referrer-policy'] || ''), 'security headers are not served')
await page.waitForTimeout(1200)
const total = await page.evaluate(() => document.documentElement.scrollHeight)
for (let y = 0; y < total; y += 800) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(110) }
await page.keyboard.press('/'); await page.fill('#ask-q', 'north pole third place'); await page.waitForTimeout(500)
const hits = await page.evaluate(() => document.querySelector('#ask [data-results]')?.textContent || '')
await page.keyboard.press('Escape')
await page.evaluate(() => document.querySelector('.north-lab')?.scrollIntoView())
await page.waitForTimeout(600)
await page.click('.north-lab [data-elf="Merry"]'); await page.click('.north-lab [data-act="challenge"]')
await page.waitForTimeout(300)
const csps = await page.evaluate(() => window.__csp || [])
ok(csps.length === 0, 'CSP violations: ' + csps.join('; '))
ok(problems.length === 0, 'console problems: ' + problems.slice(0, 4).join(' | '))
ok(foreign.length === 0, 'requests outside the origin: ' + foreign.join(', '))
ok(/NORTH POLE/i.test(hits), 'Ask did not find NORTH POLE for "north pole third place"')
const pdf = await page.request.get(origin + '/Rakshak-D-AI-ML.pdf')
ok(pdf.ok() && pdf.headers()['content-type'] === 'application/pdf', 'resume not served as PDF')
ok(pdf.headers()['content-disposition'] === 'inline; filename="Rakshak-D-Resume.pdf"' &&
  pdf.headers()['cache-control'] === 'public, max-age=3600, must-revalidate', 'resume headers')
const publicPdf = fs.readFileSync(path.join(root, 'resume/final/Rakshak-D-Public-Resume.pdf'))
ok((await pdf.body()).equals(publicPdf) && fs.readFileSync(path.join(root, 'dist/Rakshak-D-AI-ML.pdf')).equals(publicPdf), 'resume byte mismatch')
for (const icon of ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png', 'paper-trail.png']) {
  const response = await page.request.get(origin + '/' + icon)
  ok(response.ok() && response.headers()['content-type'].startsWith('image/') &&
    response.headers()['cache-control']?.includes('max-age=86400'), icon + ' missing or incorrect headers')
}
ok(hdr['cache-control']?.includes('max-age=0'), 'HTML should revalidate')
const asset = html.match(/(?:src|href)="(\/_astro\/[^"]+\.(?:css|js))"/)?.[1]
ok(asset && (await page.request.get(origin + asset)).headers()['cache-control']?.includes('immutable'), 'hashed asset cache policy')
const fonts = await page.evaluate(async () => {
  await document.fonts.ready
  return [...document.fonts].filter((face) => face.status === 'loaded').map((face) => face.family)
})
ok(['Newsreader Variable', 'IBM Plex Mono'].every((name) => fonts.some((f) => f.includes(name))), 'missing loaded portfolio font under the CSP')
const nf = await page.goto(origin + '/no-such-page', { waitUntil: 'load' })
ok(nf.status() === 404 && /Page not found/.test(await page.title()), 'unknown path does not give the 404 page')
await browser.close(); server.close()
console.log(`\ndeploy checks: ${passed} passed, ${failures.length} failed`)
process.exit(failures.length ? 1 : 0)
