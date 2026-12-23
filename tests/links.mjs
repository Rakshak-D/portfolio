// Goes online. Every link still opens, every quoted line of code is where the site says it is, and the downloads are the
// published files.      node tests/links.mjs
import crypto from 'node:crypto'
import { machines, certs } from '../src/data/content.ts'
import { sources, github, linkedin, ragApk, ragExe, punctumApk } from '../src/data/sources.ts'
let passed = 0, blocked = 0; const failed = [], ok = (c, m) => { if (c) passed++; else { failed.push(m); console.log('  FAIL', m) } }
const get = (u, o = {}) => fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(75000), headers: { 'user-agent': 'Mozilla/5.0 (link check)' }, ...o })
const LOCKED = /datacamp\.com|devpost\.com|linkedin\.com/        // a challenge is inconclusive, never a verified link
const links = new Set([github, linkedin, ...machines.flatMap((m) => [m.main[1], m.code.href, ...m.links.map((l) => l[1])]), ...certs.map((c) => c[2]), ...sources.map((s) => s.href)].filter((u) => u?.startsWith('http') && !/\/releases\/download\//.test(u)))
// The SEO-Sensei demo sleeps on a free server and needs a knock and a minute. The site says so beside the link.
const queue = [...links]
const walk = async () => { for (let u; (u = queue.shift()); ) { try { let r = await get(u); if (r.status >= 502 && /onrender\.com/.test(u)) { await new Promise((w) => setTimeout(w, 45000)); r = await get(u) } await r.body?.cancel(); if (LOCKED.test(u) && [401,403,429,999].includes(r.status)) { blocked++; console.log('  gated', r.status, u); continue } ok(r.ok, `${r.status} ${u}`); if (!r.ok) console.log('  note', r.status, u) } catch (e) { ok(false, `${e.message} ${u}`) } } }
const quotes = machines.map(async (m) => {
  const [, repo, file, from, to] = m.code.href.match(/github\.com\/(.+?)\/blob\/(.+?)#L(\d+)(?:-L(\d+))?$/), text = await (await get(`https://raw.githubusercontent.com/${repo}/${file}`)).text()
  const flat = (s) => s.replace(/\s+/g, ' ').trim(), part = flat(text.split('\n').slice(+from - 1, +(to ?? from)).join('\n'))
  for (const l of m.code.text.split('\n').map(flat)) if (l && l !== '…') ok(part.includes(l), `${m.name}: “${l}” is not in ${file} lines ${from} to ${to}`)
})
const file = async (u, size, type, sha) => {
  const r = await get(u); ok(r.ok, `${r.status} ${u}`); const b = Buffer.from(await r.arrayBuffer()), name = u.split('/').pop()
  ok(b.length === size, `${name} is ${b.length} bytes`); ok(/attachment/.test(r.headers.get('content-disposition') ?? ''), name + ' does not download'); ok(b.subarray(0, 2).toString() === type, name + ' is not the right kind of file')
  const got = crypto.createHash('sha256').update(b).digest('hex'); if (sha) ok(got === sha, `${name} checksum ${got}`); console.log(`  ${name}: ${(b.length / 1e6).toFixed(1)} MB, sha256 ${got.slice(0, 16)}…`)
}
await Promise.all([...Array.from({ length: 4 }, walk), ...quotes])
await file(punctumApk, 1717257, 'PK', '52ef7f90894e2738483e62aacd5210e7b32f759a0c2b62cb18833b26b75d4967')
await file(ragApk, 33758546, 'PK', 'b5572d77ed6584d5003637ba9e3c4daa6a8d90d4ac432feb103512d5739f4725')
await file(ragExe, 42326559, 'MZ', '29a3052884621fc6da2548c2b98881dbe5cb9bf7a8c97977fe035c85ce8146e2')
console.log(`links: ${passed} passed, ${blocked} gated, ${failed.length} failed`); process.exit(failed.length ? 1 : 0)
