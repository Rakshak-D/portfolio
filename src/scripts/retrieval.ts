// A small hybrid retriever, the same idea RAG-PDF uses: rank by exact words (BM25), rank by
// fuzzy spelling (character trigrams), then merge the two ranked lists by rank (RRF).
// It returns passages. It does not generate text and uses no embeddings or network.

export interface Passage { id: number; text: string }
export interface Hit { id: number; score: number; rank: number }
export interface Result { bm25: Hit[]; tri: Hit[]; fused: (Hit & { from: { bm25?: number; tri?: number } })[]; terms: string[] }

const STOP = new Set('a an and are as at be by did do does for from has have how i in is it its me my of on or the this that to was were what when where which who whom why with you your about'.split(' '))

// A deliberately small suffix-stripper: enough for confirms / confirmation, delete / deleting / deletions.
export function stem(w: string) {
  if (w.length > 7 && w.endsWith('ations')) w = w.slice(0, -6)
  else if (w.length > 6 && w.endsWith('ation')) w = w.slice(0, -5)
  else if (w.length > 6 && w.endsWith('ions')) w = w.slice(0, -4)
  else if (w.length > 5 && w.endsWith('ion')) w = w.slice(0, -3)
  else if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3)
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2)
  else if (w.length > 4 && w.endsWith('es')) w = w.slice(0, -2)
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1)
  if (w.length > 4 && w.endsWith('e')) w = w.slice(0, -1)
  return w
}

/** Tokens: compound names (rag-pdf, llama.cpp) are kept whole and also split into parts. */
export function tokenize(text: string): string[] {
  const out: string[] = []
  const t = text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  for (const m of t.matchAll(/[a-z0-9]+(?:[-.][a-z0-9]+)*/g)) {
    const whole = m[0]
    const parts = whole.split(/[-.]/).filter(Boolean)
    if (parts.length > 1) out.push(stem(whole))
    for (const p of parts) if (!STOP.has(p)) out.push(stem(p))
  }
  return out
}

const grams = (w: string) => {
  const s = ` ${w} `
  const g: string[] = []
  for (let i = 0; i < s.length - 2; i++) g.push(s.slice(i, i + 3))
  return g
}

export class Index {
  docs: Passage[]
  private toks: string[][]
  private avg: number
  private df = new Map<string, number>()
  private tfs: Map<string, number>[]
  private gdf = new Map<string, number>()
  private gvec: Map<string, number>[] = []
  private gnorm: number[] = []
  /** Passages that repeat an earlier passage almost word for word. They are never returned. */
  private echo = new Set<number>()

  constructor(docs: Passage[]) {
    this.docs = docs
    this.toks = docs.map((d) => tokenize(d.text))
    this.avg = this.toks.reduce((a, t) => a + t.length, 0) / Math.max(1, docs.length)
    this.tfs = this.toks.map((t) => {
      const m = new Map<string, number>()
      for (const w of t) m.set(w, (m.get(w) || 0) + 1)
      for (const w of m.keys()) this.df.set(w, (this.df.get(w) || 0) + 1)
      return m
    })
    const raw = this.toks.map((t) => {
      const m = new Map<string, number>()
      for (const w of new Set(t)) for (const g of grams(w)) m.set(g, (m.get(g) || 0) + 1)
      for (const g of m.keys()) this.gdf.set(g, (this.gdf.get(g) || 0) + 1)
      return m
    })
    // near-duplicates: keep the earliest passage, drop later ones that mostly repeat it
    const sets = this.toks.map((t) => new Set(t))
    for (let j = 1; j < sets.length; j++)
      for (let i = 0; i < j; i++) {
        if (this.echo.has(i) || sets[i].size < 6 || sets[j].size < 6) continue
        let both = 0
        for (const w of sets[j]) if (sets[i].has(w)) both++
        if (both / (sets[i].size + sets[j].size - both) >= 0.6 || both / Math.min(sets[i].size, sets[j].size) >= 0.85) { this.echo.add(j); break }
      }
    raw.forEach((m) => {
      const v = new Map<string, number>()
      let n = 0
      for (const [g, c] of m) { const w = (1 + Math.log(c)) * this.gidf(g); v.set(g, w); n += w * w }
      this.gvec.push(v); this.gnorm.push(Math.sqrt(n) || 1)
    })
  }

  private idf(w: string) { const n = this.df.get(w) || 0; return Math.log(1 + (this.docs.length - n + 0.5) / (n + 0.5)) }
  private gidf(g: string) { return Math.log(1 + this.docs.length / (1 + (this.gdf.get(g) || 0))) }

  bm25(q: string[], k1 = 1.2, b = 0.75): Hit[] {
    const hits: Hit[] = []
    this.docs.forEach((d, i) => {
      let s = 0
      const len = this.toks[i].length
      for (const w of new Set(q)) {
        const f = this.tfs[i].get(w) || 0
        if (!f) continue
        s += this.idf(w) * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * len) / this.avg)))
      }
      if (s > 0 && !this.echo.has(i)) hits.push({ id: d.id, score: s, rank: 0 })
    })
    return rank(hits)
  }

  trigram(q: string[]): Hit[] {
    const qv = new Map<string, number>()
    for (const w of new Set(q)) for (const g of grams(w)) qv.set(g, (qv.get(g) || 0) + 1)
    const qw = new Map<string, number>()
    let qn = 0
    for (const [g, c] of qv) { const w = (1 + Math.log(c)) * this.gidf(g); qw.set(g, w); qn += w * w }
    qn = Math.sqrt(qn) || 1
    const hits: Hit[] = []
    this.docs.forEach((d, i) => {
      let dot = 0
      for (const [g, w] of qw) { const dv = this.gvec[i].get(g); if (dv) dot += w * dv }
      const s = dot / (qn * this.gnorm[i])
      if (s > 0.12 && !this.echo.has(i)) hits.push({ id: d.id, score: s, rank: 0 })
    })
    return rank(hits)
  }

  search(query: string, k = 60, top = 8): Result {
    const q = tokenize(query)
    if (!q.length) return { bm25: [], tri: [], fused: [], terms: [] }
    const bm25 = this.bm25(q)
    const tri = this.trigram(q)
    const acc = new Map<number, { score: number; from: { bm25?: number; tri?: number } }>()
    const add = (hits: Hit[], key: 'bm25' | 'tri') => hits.forEach((h) => {
      const e = acc.get(h.id) || { score: 0, from: {} }
      e.score += 1 / (k + h.rank); e.from[key] = h.rank
      acc.set(h.id, e)
    })
    add(bm25, 'bm25'); add(tri, 'tri')
    // a passage found only by a weak trigram resemblance is noise, not an answer
    const strong = new Set(tri.filter((h) => h.score >= 0.24).map((h) => h.id))
    for (const [id, e] of acc) if (e.from.bm25 === undefined && !strong.has(id)) acc.delete(id)
    const fused = rank([...acc].map(([id, e]) => ({ id, score: e.score, rank: 0, from: e.from })))
    return { bm25: bm25.slice(0, top), tri: tri.slice(0, top), fused: fused.slice(0, top), terms: [...new Set(q)] }
  }
}

function rank<T extends Hit>(hits: T[]): T[] {
  hits.sort((a, b) => b.score - a.score || a.id - b.id)
  hits.forEach((h, i) => (h.rank = i + 1))
  return hits
}
