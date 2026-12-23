// The words on the site against the records they came from. No browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { machines, site } from '../src/data/content.ts'
import { PINS, source } from '../src/data/sources.ts'
import { INKS, ORDER } from '../src/lib/scenes.ts'
import { POSES } from '../src/lib/poses.ts'
import { K, KEYS, no, spin } from '../src/lib/shapes.ts'
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const page = read('src/pages/index.astro'), toys = read('src/scripts/machines.ts'), crawl = JSON.parse(read('src/data/crawl.json')), tex = read('resume/final/Rakshak-D-Public-Resume.tex')

test('SEO-Sensei: 53 pages, 50 sharing one fault, 17 jobs', () => {
  assert.equal(crawl.total, 53); assert.equal(crawl.jobs.length, 17)
  assert.equal(crawl.jobs.find((j) => j.id.startsWith('visible_text')).items.length, 50)
  assert.match(toys, /new Set\(\[7, 24, 41\]\)/)            // 53 - 50 pages without it
})
test('competition results match the résumé', () => {
  assert.match(tex, /Second place\}\\sep HackAbhigna/); assert.match(tex, /Third place\}\\sep AI Sprouts/); assert.match(tex, /1,411 of 4,459/); assert.match(tex, /24\.6\/30/)
  const c = machines.find((m) => m.id === 'cortex')
  assert.match(c.proof, /1,411 of 4,459/); assert.match(c.proof, /24\.6 of 30/); assert.equal(c.badge, undefined, 'taking part is not a placing')
})
test('CORTEX toy: the rule decides, with the numbers printed on the bars', () => {
  assert.match(toys, /NEED = 80/); assert.ok(page.includes('80 must be proven'))
  for (const [name, known, bad, ok] of [['Radio', 96, 3, true], ['Billboard', 58, 2, false], ['Podcast', 88, 4, true]]) {
    assert.ok(toys.includes(`name: '${name}', known: ${known}, bad: ${bad}`)); assert.ok(page.includes(`['${name}', ${known - bad}]`)); assert.equal(known - bad >= 80, ok)
  }
})
test('RAG-PDF: the numbers agree wherever they are written', () => {
  const m = machines.find((x) => x.id === 'rag')
  assert.match(tex, /32 of 36 test questions, up from 29/); assert.match(m.proof, /36 questions over six PDFs.*32 times/); assert.match(m.proof, /refused all 10 .* kept the other 5/)
  assert.match(toys, /TRUE = 184/); assert.ok(page.includes('<mark>184 watts</mark>'))
})
test('the RAG-PDF demo and summaries describe the supported measurement check', () => {
  const m = machines.find((x) => x.id === 'rag')
  for (const copy of [m.what, m.gist, m.rule, m.limit, m.code.says]) {
    assert.match(copy, /some units|supported units|selected units|(?:recognised|supported) measurements?/i, copy)
  }
  assert.match(m.limit, /litres/)
  assert.match(m.honest, /150 to 220.*184 watts on page 1/)
  assert.match(m.code.text, /values - supported/)
  assert.match(m.links.find(([, href]) => href.endsWith('.exe'))[0], /unsigned/)
})
test('each refusal links to its stated lines in a fixed source revision', () => {
  for (const { id, code } of machines) {
    const [repo, sha] = PINS[id]
    assert.match(sha, /^[0-9a-f]{40}$/)
    assert.ok(code.href.startsWith(repo + '/blob/' + sha + '/'))
    const [, file, from, to] = code.href.match(/\/blob\/[a-f0-9]+\/(.+)#L(\d+)-L(\d+)$/)
    assert.ok(file.endsWith(code.file))
    for (const n of code.lines.match(/\d+/g)) assert.ok(+n >= +from && +n <= +to, id + ' line ' + n)
  }
})
test('the sleeping SEO demo also has a local example linked on the facts page', () => {
  const m = machines.find((x) => x.id === 'seo')
  assert.ok(m.links.some(([, href]) => href === m.shots[0].src))
  assert.ok(fs.existsSync(new URL('../public' + m.shots[0].src, import.meta.url)))
})
test('Punctum: version 3 everywhere, with real commits on the disc', () => {
  const m = machines.find((x) => x.id === 'punctum'), day = JSON.parse(read('src/data/day.json')).commits
  assert.equal(day.length, 24); assert.ok(day.every(([t], i) => t >= 0 && t < 1440 && (!i || t >= day[i - 1][0])), 'in order, inside one day'); assert.match(m.honest, /24 holes .* 17 December 2026/); assert.ok(page.includes('<b>24 commits</b><span>17 December</span>'))
  assert.equal(m.main[1], 'https://github.com/Rakshak-D/Punctum/releases/download/v3.0.0/Punctum-3.0.0.apk')
  for (const f of ['src/data/content.ts', 'src/data/sources.ts', 'src/data/facts.ts', 'resume/final/Rakshak-D-Public-Resume.tex']) assert.doesNotMatch(read(f), /Punctum[^\n]{0,80}v?[12]\.\d\.\d(?!:)/, f + ' still names an old Punctum')
})
test('the site quotes its own code word for word', () => { const code = read('src/lib/ask.ts'); for (const l of site.code.text.split('\n')) assert.ok(code.includes(l.trim()), l) })
test('the search evidence points to the exact quoted lines', () => {
  const [first, last] = site.code.lines.split('–').map(Number)
  assert.ok(site.code.href.endsWith(`/src/lib/ask.ts#L${first}-L${last}`))
  assert.equal(read('src/lib/ask.ts').split('\n').slice(first - 1, last).map(l => l.trim()).join('\n'), site.code.text)
})
test('the résumé on the site is the one in resume/final', () => { const pdf = (f) => fs.readFileSync(new URL('../' + f, import.meta.url)); assert.ok(pdf('public/Rakshak-D-AI-ML.pdf').equals(pdf('resume/final/Rakshak-D-Public-Resume.pdf'))); assert.doesNotMatch(tex, /mailto:|@[a-z]+\.com|\+91/) })
test('every machine names known sources and has a refusal', () => { for (const m of [...machines, site]) { m.src.forEach(source); assert.match(m.no.join(' '), /^No /) } })

const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
test('type is at least 4.5:1 on every ground, and on every shape that carries a label', () => {
  for (const id of ORDER) assert.ok(ratio(INKS[id].ink, INKS[id].ground) >= 4.5, id + ' ' + ratio(INKS[id].ink, INKS[id].ground).toFixed(2))
  const pairs = [['#10204f', INKS.rag.b], ['#10204f', INKS.rag.x2], ['#15281a', INKS.north.a], ['#15281a', INKS.north.b], ['#15281a', INKS.north.c], ['#ffffff', INKS.cortex.a], ['#ffffff', INKS.seo.b], ['#1a2130', INKS.slate.a], ['#1a2130', INKS.slate.x2], ['#35091e', INKS.ask.b], ['#ffe3d3', INKS.punctum.o], ['#ffffff', '#10204f'], [INKS.punctum.ink, INKS.punctum.ground]]
  for (const [a, b] of pairs) assert.ok(ratio(a, b) >= 4.5, `${a} on ${b}: ${ratio(a, b).toFixed(2)}`)
})
test('every pose has the same points, and NO turned over is ON', () => {
  for (const id of ORDER) for (const k of KEYS) { const l = POSES[id]({ x: 0, y: 0, w: 700, h: 500 })[k]; assert.equal(l.length, K * 2); assert.ok(l.every(Number.isFinite)) }
  const box = { x: 0, y: 0, w: 900, h: 400 }, p = no(box), q = spin(p, 450, 200, Math.PI), mid = (l) => l.filter((_, i) => !(i % 2)).reduce((a, b) => a + b) / K
  assert.ok(mid(p.b) < mid(p.o)); assert.ok(mid(q.b) > mid(q.o))
})
