// The production build (SITE_URL set) under the exact headers in vercel.json, plus the weight and speed of the first screen.
//   npm run build && node tests/deploy.mjs      (writes its own copy to output/prod-dist)
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import zlib from 'node:zlib'
const root = path.resolve(import.meta.dirname, '..'), SITE = 'https://rakshak-d-portfolio.vercel.app', prod = path.join(root, 'output/prod-dist')
let passed = 0; const failed = []
const ok = (c, m) => { if (c) passed++; else { failed.push(m); console.log('  FAIL', m) } }
const build = (url, out) => new Promise((done) => { let log = ''; const c = spawn(process.execPath, [path.join(root, 'node_modules/astro/bin/astro.mjs'), 'build', '--outDir', out], { cwd: root, env: { ...process.env, SITE_URL: url } }); c.stdout.on('data', (d) => (log += d)); c.stderr.on('data', (d) => (log += d)); c.on('close', (code) => done({ code, log })) })

const good = await build(SITE, prod), bad = await build('http://example.com/path', path.join(root, 'output/bad-dist'))
ok(good.code === 0, 'production build failed: ' + good.log.slice(-400)); ok(bad.code !== 0 && /SITE_URL must be an https origin/.test(bad.log), 'a bad SITE_URL was accepted')
const read = (d, f) => fs.readFileSync(path.join(root, d, f), 'utf8'), html = read('output/prod-dist', 'index.html'), plain = read('output/prod-dist', 'plain/index.html'), local = read('dist', 'index.html')
ok(html.includes(`<link rel="canonical" href="${SITE}/">`) && /name="robots" content="index,follow"/.test(html), 'production page: canonical and robots')
ok(plain.includes(`${SITE}/plain`) && /content="index,follow"/.test(plain), 'plain page: canonical and robots')
ok(!/rel="canonical"/.test(local) && /content="noindex,nofollow"/.test(local) && read('dist', 'robots.txt').includes('Disallow: /') && !fs.existsSync(path.join(root, 'dist/sitemap.xml')), 'a local build must stay out of search')
ok(html.includes(`${SITE}/no.png`), 'the social image is not absolute'); ok(/noindex/.test(read('output/prod-dist', '404.html')), '404 is indexable')
ok(read('output/prod-dist', 'sitemap.xml').includes(`<loc>${SITE}/plain</loc>`) && read('output/prod-dist', 'robots.txt').includes('Sitemap: '), 'crawl files')
const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]); ok(JSON.stringify(ld).includes('"Person"'), 'structured data')
for (const [n, t] of [['index', html], ['plain', plain]]) { ok(!/[A-Z]:\\|file:\/\/|localhost|127\.0\.0\.1/.test(t), n + ': a local address leaked'); ok(!/[\w.+-]+@(?!context|graph|type|id)[\w-]+\.[a-z]{2,}/i.test(t), n + ': an email address is in the page') }

const rules = JSON.parse(read('.', 'vercel.json')).headers.map((r) => ({ re: new RegExp('^' + r.source.replace(/\./g, '\\.').replace(/\(\\\.\*\)/g, '.*') + '$'), headers: r.headers }))
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.txt': 'text/plain' }
const server = http.createServer((q, s) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = path.join(prod, p), code = 200
  if (f.startsWith(prod) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
  if (!f.startsWith(prod) || !fs.existsSync(f)) { f = path.join(prod, '404.html'); code = 404 }
  const h = { 'Content-Type': types[path.extname(f)] ?? 'application/octet-stream' }; for (const r of rules) if (r.re.test(p)) for (const x of r.headers) h[x.key] = x.value
  let body = fs.readFileSync(f); if (/html|css|java|svg|text/.test(h['Content-Type'])) { h['Content-Encoding'] = 'gzip'; body = zlib.gzipSync(body) }
  s.writeHead(code, h); s.end(body)
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const U = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch({ channel: 'chrome' })
const open = async (url, view) => { const p = await b.newPage({ viewport: view }); p.on('console', (m) => { if (m.type() === 'error' && !/status of 404/.test(m.text())) ok(false, url + ' console: ' + m.text()) }); p.on('pageerror', (e) => ok(false, e.message)); await p.addInitScript(() => { window.v = { cls: 0, lcp: 0, long: 0 }; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.v.cls += e.value })).observe({ type: 'layout-shift', buffered: true }); new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.v.lcp = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.v.long = Math.max(window.v.long, e.duration)))).observe({ type: 'longtask', buffered: true }) }); return p }
for (const u of ['/plain', '/nowhere']) { const p = await open(u, { width: 1280, height: 800 }), r = await p.goto(U + u); ok(r.status() === (u === '/plain' ? 200 : 404), u + ' status ' + r.status()); await p.close() }
{ // a mid-range phone on slow 4G: 150 ms round trip, 1.6 Mbit/s, processor four times slower
  const p = await open('/', { width: 390, height: 844 }), c = await p.context().newCDPSession(p)
  await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 }); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  let bytes = 0; c.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength))
  await p.goto(U + '/'); await p.waitForTimeout(2500); const v = await p.evaluate(() => window.v)
  console.log(`first screen, slow phone: ${(bytes / 1024).toFixed(0)} KB, largest paint ${Math.round(v.lcp)} ms, layout shift ${v.cls.toFixed(3)}, longest task ${Math.round(v.long)} ms`)
  ok(bytes < 200 * 1024, 'over 200 KB'); ok(v.lcp < 2500, 'largest paint over 2.5 s'); ok(v.cls < 0.1, 'layout shift ' + v.cls)
  await p.evaluate(() => { window.f = []; let l = performance.now(); const t = (n) => { window.f.push(n - l); l = n; requestAnimationFrame(t) }; requestAnimationFrame(t) })
  for (let i = 0; i < 4; i++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(700) }
  const f = (await p.evaluate(() => window.f)).slice(2).sort((a, z) => a - z); ok(f[f.length >> 1] < 34 && f[Math.floor(f.length * 0.95)] < 110, 'turning pages is slow'); console.log(`turning pages, processor 4x slower: median frame ${f[f.length >> 1].toFixed(1)} ms, 95th percentile ${f[Math.floor(f.length * 0.95)].toFixed(1)} ms`)
}
await b.close(); server.close(); fs.rmSync(path.join(root, 'output/bad-dist'), { recursive: true, force: true })
console.log(`deploy: ${passed} passed, ${failed.length} failed`); process.exit(failed.length ? 1 : 0)
