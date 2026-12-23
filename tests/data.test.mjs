// Commit-activity data: repository identity, aggregation, validation. No browser needed.
//   node --test tests/data.test.mjs
// Set REPOS_DIR to a folder of clones (see scripts/build-data.mjs) to also re-derive the committed data from Git history.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { REGISTRY, repoIndex, aggregate, validate, istSlot, readHistory, UnknownRepositoryError, IST_MS } from '../scripts/lib/commits.mjs'
import { machines } from '../src/data/content.ts'
import { PINS, sources } from '../src/data/sources.ts'

const data = JSON.parse(fs.readFileSync(new URL('../src/data/rhythm.json', import.meta.url), 'utf8'))
const clone = () => structuredClone(data)

const NAMES = ['RAG-PDF', 'NORTH POLE', 'CORTEX', 'SEO-Sensei', 'Punctum', 'AURA', 'Slate']
test('the repositories use the agreed display names, in chapter order', () => {
  assert.deepEqual(REGISTRY.map((r) => r.name), NAMES)
  assert.deepEqual(data.repos.map((r) => r.name), NAMES)
  assert.deepEqual(REGISTRY.map((r) => r.id), machines.map((c) => c.id), 'one repository per chapter, same order')
})

test('repository names and colours are the machines\u2019 own', () => {
  for (const [i, r] of data.repos.entries()) {
    const ch = machines.find((c) => c.id === r.id)
    assert.ok(ch, `no machine ${r.id}`)
    assert.equal(r.name, ch.name); assert.equal(r.color, REGISTRY[i].color); assert.equal(REGISTRY[i].id, r.id)
  }
  assert.equal(new Set(data.repos.map((r) => r.color)).size, data.repos.length, 'a distinct colour per repository')
})

test('Slate is the SixSeven repository, and every spelling resolves to one repository', () => {
  const slate = REGISTRY.findIndex((r) => r.id === 'slate')
  for (const k of ['SixSeven', 'sixseven', 'SIXSEVEN', 'Six-Seven', 'slate', 'Slate']) assert.equal(repoIndex(k), slate, k)
  assert.equal(data.repos[slate].github, 'SixSeven'); assert.equal(data.repos[slate].name, 'Slate')
  for (const [k, id] of [['rag-pdf', 'rag'], ['RAG-PDF', 'rag'], ['Rag', 'rag'], ['NORTH-POLE', 'north'], ['north pole'.replace(' ', '-'), 'north'], ['CORTEX', 'cortex'], ['seo-sensei', 'seo'], ['SEO-Sensei', 'seo'], ['Punctum', 'punctum'], ['AURA', 'aura'], ['aura', 'aura']]) {
    assert.equal(REGISTRY[repoIndex(k)].id, id, k)
  }
})

test('an unknown repository identifier is an error, never a guess', () => {
  for (const k of ['saltmarsh', 'Rakshak-D/other', '', undefined, null, 'aura-v2', 'sixsevens']) assert.throws(() => repoIndex(k), UnknownRepositoryError, String(k))
  assert.throws(() => aggregate([{ repo: 'mystery', sha: 'a1', iso: '2026-01-01T10:00:00Z' }], { generated: '2026-01-02' }), /unknown repository identifier "mystery"/)
})

test('the committed data is valid, and carries its own method', () => {
  assert.deepEqual(validate(data), [])
  assert.match(data.source.what, /snapshot, not live/i)
  assert.ok(data.source.what.includes(REGISTRY.length + ' repositories'))
  assert.match(data.source.timestamp, /India Standard Time/)
  assert.match(data.source.counted, /merge commits included/i)
  assert.match(data.source.generated, /^\d{4}-\d{2}-\d{2}$/)
  assert.ok(data.repos.every((r) => /^[0-9a-f]{9}$/.test(r.head)), 'each repository pins the commit the snapshot was read at')
})

test('validation catches the defects that reached the page before', () => {
  let d = clone(); const past = data.repos.length; d.cells[0][2] = past
  assert.ok(validate(d).some((m) => new RegExp('unknown repository index ' + past).test(m)), 'index past the last repository')
  d = clone(); d.cells.push([0, 0, -1, 1])
  assert.ok(validate(d).some((m) => /unknown repository index -1/.test(m)))
  d = clone(); d.repos.splice(2, 1)
  assert.ok(validate(d).length, 'a repository missing from the list (CORTEX dropped)')
  d = clone(); d.repos[5].name = 'Slate'
  assert.ok(validate(d).some((m) => /AURA|share a display name/.test(m)), 'AURA labelled Slate')
  d = clone(); delete d.repos[6].name
  assert.ok(validate(d).some((m) => /repos\[6\]\.name/.test(m)), 'a missing name would have shown as "undefined"')
  d = clone(); d.repos[3].color = d.repos[4].color
  assert.ok(validate(d).some((m) => /colour/.test(m)))
  d = clone(); d.total += 1
  assert.ok(validate(d).some((m) => /total/.test(m)))
  d = clone(); d.repos[0].commits += 1
  assert.ok(validate(d).some((m) => /RAG-PDF/.test(m)))
  d = clone(); d.cells.push([...d.cells[0]])
  assert.ok(validate(d).some((m) => /duplicate cell/.test(m)))
  d = clone(); d.cells[0][1] = 8
  assert.ok(validate(d).some((m) => /row outside/.test(m)))
})

test('India time: day and three-hour row boundaries', () => {
  // 18:29:59 UTC is 23:59:59 IST, 18:30:00 UTC is midnight IST the next day
  const a = istSlot('2026-03-01T18:29:59Z'), b = istSlot('2026-03-01T18:30:00Z')
  assert.equal(a.bin, 7); assert.equal(b.bin, 0); assert.equal(b.day, a.day + 1)
  // the author's own offset is irrelevant: the same instant gives the same slot
  assert.deepEqual(istSlot('2026-03-02T00:00:00+05:30'), istSlot('2026-03-01T18:30:00Z'))
  assert.deepEqual(istSlot('2026-03-01T13:30:00-05:00'), istSlot('2026-03-01T18:30:00Z'))
  // row edges: 02:59:59 is row 0, 03:00:00 is row 1; 20:59:59 row 6, 21:00:00 row 7
  assert.equal(istSlot('2026-03-02T02:59:59+05:30').bin, 0); assert.equal(istSlot('2026-03-02T03:00:00+05:30').bin, 1)
  assert.equal(istSlot('2026-03-02T20:59:59+05:30').bin, 6); assert.equal(istSlot('2026-03-02T21:00:00+05:30').bin, 7)
  assert.throws(() => istSlot('not a date'))
})

test('aggregation: several repositories in one bucket, duplicates, ordering', () => {
  const at = (repo, sha, iso) => ({ repo, sha, iso })
  const d = aggregate([
    at('SixSeven', 's1', '2026-03-02T21:10:00+05:30'),
    at('aura', 'a1', '2026-03-02T22:00:00+05:30'),
    at('AURA', 'a2', '2026-03-02T23:59:00+05:30'),
    at('aura', 'a1', '2026-03-02T22:00:00+05:30'), // the same commit twice: counted once
    at('seo-sensei', 'e1', '2026-03-04T00:30:00+05:30'),
  ], { generated: '2026-03-05' })
  assert.equal(d.total, 4)
  assert.equal(d.start, '2026-03-02'); assert.equal(d.end, '2026-03-04'); assert.equal(d.days, 3); assert.equal(d.activeDays, 2)
  const ix = (id) => REGISTRY.findIndex((r) => r.id === id)
  assert.deepEqual(d.cells, [[0, 7, ix('aura'), 2], [0, 7, ix('slate'), 1], [2, 0, ix('seo'), 1]].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]))
  assert.deepEqual(d.repos.map((r) => [r.name, r.commits]), NAMES.map((n) => [n, { 'SEO-Sensei': 1, AURA: 2, Slate: 1 }[n] ?? 0]))
  assert.deepEqual(validate(d), [])
  assert.throws(() => aggregate([at('aura', 'x', '2026-03-02T10:00:00Z'), at('slate', 'x', '2026-03-02T10:00:00Z')], { generated: '2026-03-05' }), /two repositories/)
})

test('the source note describes this snapshot, not live activity', () => {
  const s = sources.find((x) => x.id === 'activity')
  assert.ok(s)
  assert.match(s.detail, /snapshot of git history, not live/i)
  assert.ok(data.source.generated, 'the snapshot carries its date, which the page prints beside the source')
})

const localRepo = (name) => process.env.REPOS_DIR && [name + '.git', name]
  .map((n) => path.join(process.env.REPOS_DIR, n)).find((x) => fs.existsSync(x))
test('re-deriving from Git history reproduces the committed data (needs REPOS_DIR)', { skip: !process.env.REPOS_DIR }, () => {
  const commits = [], heads = {}
  for (const r of REGISTRY) {
    const p = localRepo(r.github)
    assert.ok(p, `no clone of ${r.github}`)
    const ref = PINS[r.id][1]
    for (const c of readHistory(p, ref)) commits.push({ repo: r.github, sha: c.sha, iso: c.iso, merge: c.merge })
    heads[r.id] = ref.slice(0, 9)
  }
  const again = aggregate(commits, { generated: data.source.generated, heads })
  assert.deepEqual(again.cells, data.cells)
  assert.deepEqual(again.repos.map((r) => [r.id, r.commits, r.merges, r.first, r.last]), data.repos.map((r) => [r.id, r.commits, r.merges, r.first, r.last]))
  assert.equal(again.total, data.total)
  assert.deepEqual(again, data)
})
test('disc times and titles match the two pinned Git histories (needs REPOS_DIR with deep-ml)', { skip: !localRepo('deep-ml') }, () => {
  const disc = JSON.parse(fs.readFileSync(new URL('../src/data/day.json', import.meta.url), 'utf8'))
  const expected = []
  for (const [name, ref] of Object.entries(disc.heads)) {
    assert.match(ref, /^[a-f0-9]{40}$/)
    const repo = localRepo(name)
    assert.ok(repo, 'no clone of ' + name)
    for (const { iso, sha } of readHistory(repo, ref)) {
      const d = new Date(Date.parse(iso) + IST_MS)
      if (d.toISOString().slice(0, 10) !== disc.date) continue
      const title = execFileSync('git', ['-C', repo, 'log', '-1', '--format=%s', sha], { encoding: 'utf8' }).trim()
      expected.push([d.getUTCHours() * 60 + d.getUTCMinutes(), name, title])
    }
  }
  assert.deepEqual(expected.sort((a, b) => a[0] - b[0]), disc.commits)
})
