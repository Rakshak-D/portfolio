// Every external link on the built page, fetched like a browser would. Reports status and final URL.
//   node tests/regression/links.mjs        (reads dist/index.html; needs network)
import fs from 'node:fs'
const html = fs.readFileSync(new URL('../../dist/index.html', import.meta.url), 'utf8')
const urls = [...new Set([...html.matchAll(/href="(https?:\/\/[^"#]+[^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&')))].filter((u) => !u.startsWith('http://127.0.0.1'))
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
const results = []
const once = async (u, ms) => {
  for (const method of ['HEAD', 'GET']) {
    try {
      const r = await fetch(u, { method, redirect: 'follow', headers: { 'user-agent': UA, accept: 'text/html,*/*' }, signal: AbortSignal.timeout(ms) })
      if (method === 'HEAD' && r.status >= 400) continue
      return { u, status: r.status, final: r.url === u ? '' : r.url.split('?')[0] }
    } catch (e) { if (method === 'GET') return { u, status: 0, final: String(e.cause?.code || e.message) } }
  }
}
// a free-tier host that is asleep answers 503 or times out on the first request and 200 on the second (SEO-Sensei's demo takes ~25s to wake)
const check = async (u) => { let r = await once(u, 25000); if (r.status >= 500 || r.status === 0) { await new Promise((ok) => setTimeout(ok, 5000)); r = await once(u, 70000) } return r }
const q = [...urls]
await Promise.all(Array.from({ length: 5 }, async () => { while (q.length) results.push(await check(q.shift())) }))
results.sort((a, b) => a.status - b.status || a.u.localeCompare(b.u))
for (const r of results) console.log(String(r.status).padStart(3), r.u, r.final ? '-> ' + r.final : '')
// These two answer scripted requests with an anti-bot status (403, 999) whatever the page; open them in a browser to confirm.
const blocksBots = (r) => /^https:\/\/(www\.)?(datacamp|linkedin)\.com\//.test(r.u) && (r.status === 403 || r.status === 999)
for (const r of results.filter(blocksBots)) console.log(`  unverifiable by script: ${r.u} (${r.status}, bot protection)`)
const bad = results.filter((r) => (r.status >= 400 || r.status === 0) && !blocksBots(r))
console.log(`\n${results.length} external links, ${bad.length} not OK`)
process.exit(bad.length ? 1 : 0)
