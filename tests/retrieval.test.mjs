// Unit tests for the in-page retrieval engine (BM25 + trigram + reciprocal rank fusion),
// run against the claims actually present in the built page. Needs `npm run build` first.
// Node 24 strips the TypeScript types on import, so no extra tooling is involved.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Index, tokenize, stem } from '../src/scripts/retrieval.ts'

const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8')
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim()

// Rebuild the same passages the browser builds: each [data-p] claim, prefixed by its chapter name.
const docs = []
let chapter = ''
const re = /data-name="([^"]*)"|<span[^>]*\bdata-p\b[^>]*>([\s\S]*?)(?=<span class="cite">|<\/span>)/g
for (let m; (m = re.exec(html)); ) {
  if (m[1] !== undefined) chapter = m[1]
  else {
    const text = strip(m[2])
    if (text.length > 12) docs.push({ id: docs.length, text: `${chapter} ${text}`, raw: text, chapter })
  }
}
const index = new Index(docs)
const top = (q) => docs[index.search(q).fused[0].id]

test('the built page exposes a usable set of claims', () => {
  assert.ok(docs.length >= 25, `only ${docs.length} claims`)
  for (const c of ['RAG-PDF', 'SEO-Sensei', 'Punctum', 'AURA', 'Slate', 'About']) {
    assert.ok(docs.some((d) => d.chapter === c), `no claims under ${c}`)
  }
})

test('tokenizer lowercases, drops stop words and stems plurals', () => {
  assert.deepEqual(tokenize('The Retrieval of PDFs'), tokenize('retrieval pdf'))
  assert.equal(stem('projects'), stem('project'))
  assert.equal(stem('confirmation'), stem('confirms'))
  assert.equal(stem('deleting'), stem('deletions'))
})

test('exact tool names find the right project', () => {
  assert.match(top('ChromaDB').chapter, /AURA|About/) // the skills line names it too
  assert.match(top('llama.cpp').chapter, /AURA|About/)
  assert.match(top('FastAPI').chapter, /SEO-Sensei|About/)
})

test('the achievement question lands on the hackathon claim', () => {
  const t = top('Which project placed second?').raw
  assert.match(t, /second/i)
  assert.match(t, /HackAbhigna/)
})

test('a natural-language question about deletion finds the confirmation policy', () => {
  assert.match(top('who confirms before deleting').chapter, /AURA/)
})

test('trigram matching forgives a misspelling that BM25 cannot see', () => {
  const r = index.search('chromadbb')
  assert.equal(r.bm25.length, 0, 'bm25 should not match a misspelt token')
  assert.ok(r.tri.length > 0, 'trigram should still return candidates')
  assert.match(docs[r.fused[0].id].chapter, /AURA|About/) // the About timeline repeats the ChromaDB sentence
})

test('fusion returns ranks from both lists and scores fall monotonically', () => {
  const r = index.search('Punctum sync')
  assert.ok(r.fused.length >= 3)
  for (let i = 1; i < r.fused.length; i++) assert.ok(r.fused[i - 1].score >= r.fused[i].score)
  assert.ok(r.fused[0].from.bm25 !== undefined || r.fused[0].from.tri !== undefined)
  assert.match(docs[r.fused[0].id].chapter, /Punctum/)
})

test('empty or stop-word-only queries return nothing instead of throwing', () => {
  assert.equal(index.search('').fused.length, 0)
  assert.equal(index.search('the of and').fused.length, 0)
})

test('CORTEX is in the corpus and its questions land in its chapter', () => {
  assert.ok(docs.some((d) => d.chapter === 'CORTEX'), 'no CORTEX claims')
  assert.match(top('worst case failure rate').chapter, /CORTEX/)
  assert.match(top('does it buy advertising').chapter, /CORTEX/)
  assert.match(top('Gemma 4 E2B').chapter, /CORTEX|RAG-PDF|About/)
})

test('the competition score is never described as accuracy', () => {
  const claims = docs.filter((d) => /24\.6/.test(d.raw))
  assert.ok(claims.length >= 1)
  for (const c of claims) assert.match(c.raw, /not|does not/i, 'the 24.6 claim must carry its caveat')
  assert.ok(!docs.some((d) => /24\.6/.test(d.raw) && /accuracy of|accurate/i.test(d.raw)))
})

test('results contain no near-duplicate passages', () => {
  const words = (s) => new Set(tokenize(s))
  for (const q of ['ChromaDB', 'llama.cpp', 'confirmation deletion', 'retrieval', 'Punctum', 'Gemini']) {
    const ids = index.search(q).fused.map((h) => h.id)
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++) {
        const a = words(docs[ids[i]].raw), b = words(docs[ids[j]].raw)
        let both = 0
        for (const w of a) if (b.has(w)) both++
        assert.ok(both / (a.size + b.size - both) < 0.6, `"${q}": passages ${ids[i]} and ${ids[j]} repeat each other`)
      }
  }
})

test('a question the page cannot answer returns nothing instead of weak matches', () => {
  for (const q of ['kubernetes helm chart', 'quantum entanglement', 'banana']) assert.equal(index.search(q).fused.length, 0, q)
})
