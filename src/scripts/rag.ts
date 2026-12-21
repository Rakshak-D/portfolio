// RAG-PDF chapter lab: show both ranked lists and how reciprocal rank fusion merges them.
import { build, entry, highlight, jump, run, count } from './ask'

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const snip = (t: string, n = 120) => (t.length > n ? t.slice(0, t.lastIndexOf(' ', n)) + '…' : t)

export default function init(root: HTMLElement) {
  build()
  const form = root.querySelector<HTMLFormElement>('[data-form]')!
  const input = form.querySelector('input')!
  const answer = root.querySelector<HTMLElement>('[data-answer]')!
  const lanes = root.querySelector<HTMLElement>('[data-lanes]')!
  const stat = root.querySelector<HTMLElement>('[data-stat]')!
  const svg = root.querySelector<SVGSVGElement>('[data-ribbons]')!
  const ol = (k: string) => lanes.querySelector<HTMLOListElement>(`[data-lane="${k}"] ol`)!
  stat.textContent = `The index holds ${count()} claims from this page. Every result can be opened in place.`

  function li(kind: 'bm25' | 'tri' | 'fused', h: { id: number; score: number; rank: number; from?: { bm25?: number; tri?: number } }, terms: string[]) {
    const e = entry(h.id)
    const score = kind === 'fused' ? h.score.toFixed(4) : h.score.toFixed(2)
    const from = kind === 'fused' ? `<span class="fr">${[h.from?.bm25 ? `BM25 #${h.from.bm25}` : '', h.from?.tri ? `trigram #${h.from.tri}` : ''].filter(Boolean).join(' · ')}</span>` : ''
    return `<li data-id="${h.id}"><button type="button" class="res" data-i="${h.id}"><span class="rk">${h.rank}</span><span class="tx"><span class="ch">${esc(e.chapter)}</span>${highlight(snip(e.text), terms)}${from}</span><span class="sc" title="score">${score}</span></button></li>`
  }

  function render(q: string) {
    const r = run(q)
    if (!r.fused.length) {
      answer.innerHTML = `Nothing on this page matches “${esc(q)}”. Try a project name, a tool, or a verb like <em>deleting</em>.`
      ;(['bm25', 'tri', 'fused'] as const).forEach((k) => (ol(k).innerHTML = ''))
      svg.innerHTML = ''
      return
    }
    const top = entry(r.fused[0].id)
    const f0 = r.fused[0]
    const via = [f0.from.bm25 ? `exact words #${f0.from.bm25}` : '', f0.from.tri ? `spelling-tolerant #${f0.from.tri}` : ''].filter(Boolean).join(' · ')
    answer.innerHTML = `<span class="a-k">Best passage · ${esc(top.chapter)}${top.src ? ` · source ${esc(top.src)}` : ''}</span><span class="a-t">${highlight(top.text, r.terms)}</span><span class="a-f"><button type="button" class="open" data-i="${f0.id}">Show it on the page ↓</button><span class="a-via">ranked first by ${via}</span></span>`
    ol('bm25').innerHTML = r.bm25.slice(0, 5).map((h) => li('bm25', h, r.terms)).join('') || '<li class="none">No exact-word match.</li>'
    ol('tri').innerHTML = r.tri.slice(0, 5).map((h) => li('tri', h, r.terms)).join('') || '<li class="none">No fuzzy match.</li>'
    ol('fused').innerHTML = r.fused.slice(0, 5).map((h) => li('fused', h, r.terms)).join('')
    requestAnimationFrame(ribbons)
  }

  function ribbons() {
    svg.innerHTML = ''
    if (getComputedStyle(svg).display === 'none') return
    const box = lanes.getBoundingClientRect()
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`)
    const mid = ol('fused')
    mid.querySelectorAll<HTMLElement>('li[data-id]').forEach((f) => {
      const id = f.dataset.id!
      const fb = f.getBoundingClientRect()
      const fy = fb.top + Math.min(26, fb.height / 2) - box.top
      ;(['bm25', 'tri'] as const).forEach((k) => {
        const s = ol(k).querySelector<HTMLElement>(`li[data-id="${id}"]`)
        if (!s) return
        const sb = s.getBoundingClientRect()
        const sy = sb.top + Math.min(26, sb.height / 2) - box.top
        const left = k === 'bm25'
        const x1 = (left ? sb.right : sb.left) - box.left
        const x2 = (left ? fb.left : fb.right) - box.left
        const c = (x2 - x1) / 2
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        p.setAttribute('d', `M${x1} ${sy} C${x1 + c} ${sy} ${x2 - c} ${fy} ${x2} ${fy}`)
        p.setAttribute('class', k)
        svg.appendChild(p)
      })
    })
  }
  new ResizeObserver(() => { if (ol('fused').children.length) ribbons() }).observe(lanes)

  const ask = (q: string) => { input.value = q; render(q) }
  form.addEventListener('submit', (e) => { e.preventDefault(); if (input.value.trim()) render(input.value.trim()) })
  root.querySelectorAll<HTMLButtonElement>('.chips [data-q]').forEach((b) => b.addEventListener('click', () => ask(b.dataset.q!)))
  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-i]')
    if (b) jump(Number(b.dataset.i))
  })
  ask('Which project placed second?')
}
