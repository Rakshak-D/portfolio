// The commit-activity pipeline: repository registry, aggregation and validation.
// No I/O except reading `git log`; the same functions are used by scripts/build-data.mjs, by the build-time
// guard (scripts/validate-data.mjs) and by the tests, so a mismatch can only be fixed in one place.
import { execFileSync } from 'node:child_process'
import { machines } from '../../src/data/content.ts'

/** The project repositories, in site order. `id` is the machine id and `name` comes from it; `color` is a stable label in the data file only.
 *  `aliases` are the other spellings a repository has gone by (matched case-insensitively). */
export const REGISTRY = [
  { id: 'rag', color: '#234877', github: 'rag-pdf', aliases: ['rag-pdf', 'ragpdf', 'rag'] },
  { id: 'north', color: '#9a1f2e', github: 'NORTH-POLE', aliases: ['north-pole', 'northpole', 'north_pole', 'north'] },
  { id: 'cortex', color: '#603562', github: 'CORTEX', aliases: ['cortex'] },
  { id: 'seo', color: '#614100', github: 'SEO-Sensei', aliases: ['seo-sensei', 'seosensei', 'seo'] },
  { id: 'punctum', color: '#703324', github: 'Punctum', aliases: ['punctum'] },
  { id: 'aura', color: '#00555f', github: 'AURA', aliases: ['aura'] },
  // The project is shown as Slate; the repository (a team repository) is named SixSeven.
  { id: 'slate', color: '#1b552c', github: 'SixSeven', aliases: ['sixseven', 'six-seven', 'six_seven', 'slate'] },
].map((r) => {
  const ch = machines.find((c) => c.id === r.id)
  if (!ch) throw new Error(`registry: no machine "${r.id}" in content.ts`)
  return { ...r, name: ch.name }
})

/** Commits count as Rakshak's when the author name is one of these, or the e-mail is his GitHub no-reply address. */
export const IDENTITY = { names: ['Rakshak D', 'Rakshak-D'], emails: ['187289130+rakshak-d@users.noreply.github.com'] }
/** India has no daylight saving, so a fixed +05:30 offset is exact for the whole period. */
export const IST_MS = 5.5 * 3600e3
export const BINS = 8 // three hours each

export class UnknownRepositoryError extends Error {
  constructor(identifier) { super(`unknown repository identifier ${JSON.stringify(identifier)}; known: ${REGISTRY.map((r) => r.aliases.join('|')).join(', ')}`); this.identifier = identifier }
}
/** Index into REGISTRY for any spelling of a repository. Throws on anything unknown: never guesses. */
export function repoIndex(identifier) {
  const k = String(identifier ?? '').trim().toLowerCase()
  const i = REGISTRY.findIndex((r) => r.id === k || r.github.toLowerCase() === k || r.aliases.includes(k))
  if (i < 0) throw new UnknownRepositoryError(identifier)
  return i
}

const isMine = (name, email) => IDENTITY.names.includes(name) || IDENTITY.emails.includes(String(email).toLowerCase())

/** Read one repository's default-branch history. Returns commits by Rakshak with SHA, author date and merge flag. */
export function readHistory(dir, ref = 'HEAD') {
  const out = execFileSync('git', ['-C', dir, 'log', ref, '--format=%H%x09%an%x09%ae%x09%aI%x09%P'], { encoding: 'utf8', maxBuffer: 1 << 28 }).trim()
  return out.split('\n').filter(Boolean).map((l) => {
    const [sha, name, email, iso, parents = ''] = l.split('\t')
    return { sha, name, email, iso, merge: parents.trim().split(/\s+/).filter(Boolean).length > 1 }
  }).filter((c) => isMine(c.name, c.email))
}

/** A commit's IST calendar day (days since the Unix epoch) and three-hour row. */
export function istSlot(iso) {
  const t = Date.parse(iso)
  if (Number.isNaN(t)) throw new Error(`unparseable author date ${JSON.stringify(iso)}`)
  const s = t + IST_MS
  return { day: Math.floor(s / 864e5), bin: Math.floor(new Date(s).getUTCHours() / 3) }
}

/** Aggregate commits ({repo: identifier, sha, iso, merge?}) into the dataset the page draws. */
export function aggregate(commits, { generated, heads = {} } = {}) {
  const seen = new Map()
  const rows = []
  for (const c of commits) {
    const ri = repoIndex(c.repo) // throws for an unknown repository
    if (seen.has(c.sha)) { if (seen.get(c.sha) !== ri) throw new Error(`commit ${c.sha.slice(0, 9)} appears in two repositories`); continue }
    seen.set(c.sha, ri)
    rows.push({ ri, ...istSlot(c.iso), merge: !!c.merge })
  }
  if (!rows.length) throw new Error('no commits')
  const day0 = Math.min(...rows.map((r) => r.day)), dayN = Math.max(...rows.map((r) => r.day))
  const cells = new Map()
  const byBin = Array(BINS).fill(0)
  const per = REGISTRY.map(() => ({ commits: 0, merges: 0, first: Infinity, last: -Infinity }))
  for (const r of rows) {
    const k = `${r.day - day0},${r.bin},${r.ri}`
    cells.set(k, (cells.get(k) || 0) + 1)
    byBin[r.bin]++
    const p = per[r.ri]; p.commits++; if (r.merge) p.merges++; p.first = Math.min(p.first, r.day); p.last = Math.max(p.last, r.day)
  }
  const date = (d) => new Date(d * 864e5).toISOString().slice(0, 10)
  return {
    schema: 2,
    source: {
      kind: 'snapshot',
      generated,
      what: `Default-branch Git history of ${REGISTRY.length} repositories, read with git log at the listed revisions. This is a snapshot, not live GitHub activity.`,
      counted: 'Every commit on the default branch whose author is Rakshak (author name "Rakshak D" or "Rakshak-D", or his GitHub no-reply address), merge commits included, other contributors excluded, each commit SHA counted once.',
      timestamp: 'Author date, converted to India Standard Time (UTC+05:30, no daylight saving), then placed in a calendar day and a three-hour row (00-03, 03-06, ... 21-24).',
      notCounted: 'Commits on other branches, commits by other people, forks, and any history not pushed to GitHub.',
    },
    start: date(day0), end: date(dayN), days: dayN - day0 + 1,
    total: rows.length,
    activeDays: new Set(rows.map((r) => r.day)).size,
    byBin,
    repos: REGISTRY.map((r, i) => ({
      id: r.id, name: r.name, github: r.github, color: r.color,
      commits: per[i].commits, merges: per[i].merges,
      first: per[i].commits ? date(per[i].first) : null, last: per[i].commits ? date(per[i].last) : null,
      head: heads[r.id] || null,
    })),
    cells: [...cells].map(([k, n]) => [...k.split(',').map(Number), n]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]),
  }
}

/** Everything the page relies on. Returns a list of problems (empty when the data is sound). */
export function validate(d) {
  const bad = []
  const fail = (m) => bad.push(m)
  if (d.schema !== 2) fail(`schema ${d.schema}, expected 2`)
  if (!Array.isArray(d.repos) || d.repos.length !== REGISTRY.length) return [...bad, `repos has ${d.repos?.length} entries, expected ${REGISTRY.length}`]
  REGISTRY.forEach((r, i) => {
    const x = d.repos[i]
    if (x.id !== r.id) fail(`repos[${i}].id is "${x.id}", expected "${r.id}"`)
    if (x.name !== r.name) fail(`repos[${i}].name is "${x.name}", expected "${r.name}"`)
    if (x.color !== r.color) fail(`repos[${i}].color is "${x.color}", expected the chapter colour ${r.color}`)
    if (x.github !== r.github) fail(`repos[${i}].github is "${x.github}", expected "${r.github}"`)
  })
  if (new Set(d.repos.map((r) => r.name)).size !== d.repos.length) fail('two repositories share a display name')
  if (new Set(d.repos.map((r) => r.color)).size !== d.repos.length) fail('two repositories share a colour')
  const sums = d.repos.map(() => 0), bins = Array(BINS).fill(0), days = new Set(); let total = 0
  const seen = new Set()
  for (const c of d.cells) {
    if (!Array.isArray(c) || c.length !== 4 || !c.every(Number.isInteger)) { fail(`malformed cell ${JSON.stringify(c)}`); continue }
    const [day, bin, repo, n] = c
    if (!(repo >= 0 && repo < d.repos.length)) { fail(`cell ${JSON.stringify(c)} has unknown repository index ${repo}`); continue }
    if (day < 0 || day >= d.days) fail(`cell ${JSON.stringify(c)}: day outside 0..${d.days - 1}`)
    if (bin < 0 || bin >= BINS) fail(`cell ${JSON.stringify(c)}: row outside 0..${BINS - 1}`)
    if (n < 1) fail(`cell ${JSON.stringify(c)}: non-positive count`)
    const k = `${day},${bin},${repo}`
    if (seen.has(k)) fail(`duplicate cell ${k}`); seen.add(k)
    sums[repo] += n; bins[bin] += n; days.add(day); total += n
  }
  d.repos.forEach((r, i) => { if (r.commits !== sums[i]) fail(`${r.name}: repos[].commits ${r.commits} but cells sum to ${sums[i]}`) })
  if (d.total !== total) fail(`total ${d.total} but cells sum to ${total}`)
  if (d.activeDays !== days.size) fail(`activeDays ${d.activeDays} but cells cover ${days.size}`)
  if (JSON.stringify(d.byBin) !== JSON.stringify(bins)) fail('byBin does not match the cells')
  const span = (Date.parse(d.end + 'T00:00:00Z') - Date.parse(d.start + 'T00:00:00Z')) / 864e5 + 1
  if (span !== d.days) fail(`days ${d.days} but ${d.start}..${d.end} is ${span}`)
  if (!d.source?.generated || !d.source?.counted || !d.source?.timestamp) fail('source description is incomplete')
  return bad
}
