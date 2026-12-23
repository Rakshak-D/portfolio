// Compare the actual public alias with this checkout. Run after the Vercel deployment is Ready.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { machines, site } from '../src/data/content.ts'
import { github, linkedin, resume } from '../src/data/sources.ts'

const origin = 'https://rakshak-d-portfolio.vercel.app'
const get = async (path, status = 200) => {
  const res = await fetch(new URL(path, origin), { redirect: 'manual', signal: AbortSignal.timeout(30000) })
  assert.equal(res.status, status, path + ' returned ' + res.status)
  return res
}
const home = await get('/')
for (const {key, value} of JSON.parse(fs.readFileSync('vercel.json')).headers[0].headers)
  assert.equal(home.headers.get(key), value, key)
const html = await home.text()
const plain = await (await get('/plain')).text()
for (const [path, doc] of [['/', html], ['/plain', plain]]) {
  assert.ok(doc.includes('<link rel="canonical" href="' + origin + path + '">'))
  assert.ok(doc.includes('content="index,follow"'))
  for (const url of [origin + '/no.png', github, linkedin, resume]) assert.ok(doc.includes(url), url)
  for (const m of machines) for (const u of [m.code.href, ...m.links.map(l => l[1])]) {
    assert.ok(doc.includes(u.replaceAll('&', '&amp;')), path + ' missing ' + u)
  }
}
assert.ok(html.includes(site.code.href))
const excerpt = await (await fetch(site.code.href.replace('github.com', 'raw.githubusercontent.com').replace('/blob/', '/').split('#')[0])).text()
const [first, last] = site.code.lines.split('–').map(Number)
assert.equal(excerpt.split('\n').slice(first - 1, last).map(l => l.trim()).join('\n'), site.code.text)
assert.equal((html.match(/<section id=/g) ?? []).length, 10)
assert.ok(html.includes('id="stage"') && html.includes('id="ask"'))
assert.ok((await (await get('/robots.txt')).text()).includes('Sitemap: ' + origin + '/sitemap.xml'))
const xml = await (await get('/sitemap.xml')).text()
for (const path of ['/', '/plain']) assert.ok(xml.includes('<loc>' + origin + path + '</loc>'))
assert.match(await (await get('/missing-poster', 404)).text(), /noindex/)
for (const path of ['/resume/final/Rakshak-D-Master-Resume.pdf', '/.env', '/.git/config', '/src/data/content.ts']) {
  const r = await get(path, 404)
  await r.body?.cancel()
}
for (const path of ['/plain/', '/index.html', 'http://rakshak-d-portfolio.vercel.app/']) {
  const r = await fetch(new URL(path, origin), { redirect: 'manual', signal: AbortSignal.timeout(15000) })
  assert.ok([301,302,307,308].includes(r.status), path + ' ' + r.status)
  assert.equal(new URL(r.headers.get('location'), origin).href, origin + (path === '/plain/' ? '/plain' : '/'))
  await r.body?.cancel()
}
const paths = new Set([resume, '/no.png', '/favicon.svg', ...machines.flatMap(m => [
  ...m.shots.flatMap(s => [s.src, s.src.replace(/\.\w+$/, '.webp')]), ...m.links.map(l => l[1]).filter(u => u.startsWith('/'))
])])
for (const path of paths) {
  const r = await get(path)
  if (path === resume) assert.match(r.headers.get('content-type'), /application\/pdf/)
  assert.ok(Buffer.from(await r.arrayBuffer()).equals(fs.readFileSync('public' + path)), 'mismatch ' + path)
}
const scripts = [...html.matchAll(/<script[^>]+src="(\/_astro\/[^"]+\.js)"/g)].map(m => m[1])
assert.ok(scripts.length)
for (const path of scripts) {
  const r = await get(path)
  assert.match(r.headers.get('cache-control'), /immutable/)
  assert.ok(Buffer.from(await r.arrayBuffer()).equals(fs.readFileSync('dist' + path)), 'build mismatch ' + path)
}
console.log('Production metadata, headers, routes, all project links,', paths.size, 'assets and', scripts, 'verified.')
