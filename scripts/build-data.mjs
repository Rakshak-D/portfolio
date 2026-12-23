// Derives the two real datasets the site visualises. Run manually; outputs are committed.
//   node scripts/build-data.mjs --repos <dir> [--crawl <saltmarsh.json>] [--generated YYYY-MM-DD]
//
// --repos   a folder holding one clone of each repository, named as on GitHub (rag-pdf, NORTH-POLE, CORTEX, SEO-Sensei,
//           Punctum, AURA, SixSeven), plain or bare. Blobless bare clones are enough:
//             git clone --bare --filter=blob:none https://github.com/Rakshak-D/<name>.git <dir>/<name>.git
// --crawl   the SEO-Sensei fixture the crawl demonstration is built from (optional; crawl.json is left alone without it).
//
// Commits come from the same pins as the source links. The repository is identified by the folder it came
// from, never by a position in a list, and an unknown repository stops the run. Only counts per (day, three-hour
// row, repository) and one revision per repository are kept. The method is written into rhythm.json itself.
import fs from 'node:fs'
import nodePath from 'node:path'
import { REGISTRY, aggregate, readHistory, validate } from './lib/commits.mjs'
import { PINS } from '../src/data/sources.ts'

const arg = (k) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : undefined }
const reposDir = arg('repos'), fixture = arg('crawl')
if (!reposDir) { console.error('usage: node scripts/build-data.mjs --repos <dir> [--crawl <saltmarsh.json>]'); process.exit(2) }

const find = (name) => [`${name}.git`, name].map((n) => nodePath.join(reposDir, n)).find((p) => fs.existsSync(p))
const commits = [], heads = {}
for (const r of REGISTRY) {
  const dir = find(r.github)
  if (!dir) { console.error(`no clone of ${r.github} in ${reposDir}`); process.exit(1) }
  const ref = PINS[r.id][1]
  const mine = readHistory(dir, ref)
  for (const c of mine) commits.push({ repo: r.id, sha: c.sha, iso: c.iso, merge: c.merge })
  heads[r.id] = ref.slice(0, 9)
  console.log(`${r.id.padEnd(8)} ${r.github.padEnd(11)} ${String(mine.length).padStart(4)} commits  head ${heads[r.id]}`)
}
const generated = arg('generated') || new Date().toISOString().slice(0, 10)
const rhythm = aggregate(commits, { generated, heads })
const bad = validate(rhythm)
if (bad.length) { console.error('generated data is not valid:\n - ' + bad.join('\n - ')); process.exit(1) }
fs.writeFileSync('src/data/rhythm.json', JSON.stringify(rhythm))
console.log({ commits: rhythm.total, activeDays: rhythm.activeDays, start: rhythm.start, end: rhythm.end })

if (!fixture) process.exit(0)
const crawl = JSON.parse(fs.readFileSync(fixture, 'utf8')).crawls.find((c) => c.id === 'example')
const path = (u) => new URL(u).pathname
const pages = crawl.events.filter((e) => e.type === 'page').map((e) => e.page)
const report = crawl.events.find((e) => e.type === 'report')
const tiles = pages
  .filter((p) => p.state === 'ok' || p.state === 'redirect')
  .map((p) => ({ u: path(p.url), s: p.page_score, st: p.state, f: (p.checks || []).map((c) => c.id) }))
const jobs = report.jobs.map((j) => ({
  id: j.id,
  title: j.title,
  reason: j.reason,
  fix: j.fix,
  impact: j.impact,
  effort: j.effort,
  snippet: j.snippet,
  template: j.template,
  items: j.items.map((i) => ({ u: path(i.url), d: i.detail, to: i.target ? path(i.target) : null, from: (i.sources || []).map((x) => path(x.url)) })),
}))
fs.writeFileSync(
  'src/data/crawl.json',
  JSON.stringify({ at: crawl.at, total: report.total, indexable: report.indexable, verdict: report.verdict, tiles, jobs }),
)
console.log({ tiles: tiles.length, jobs: jobs.length })
