// One index over the page's own claims, shared by the Ask dialog and the RAG-PDF lab.
import { revealClaim } from './fold'
import { mountAll } from './nav'
import { Index, stem, type Result } from './retrieval'

interface Entry { id: number; el: HTMLElement; text: string; chapter: string; chapterId: string; src: string }
let entries: Entry[] = []
let index: Index | null = null
let ready = false

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

export function build() {
  if (index) return index
  const els = [...document.querySelectorAll<HTMLElement>('[data-p]:not([data-echo])')]
  entries = els.map((el, id) => {
    const clone = el.cloneNode(true) as HTMLElement
    clone.querySelectorAll('.cite, .sr').forEach((n) => n.remove())
    const text = clone.textContent!.replace(/\s+/g, ' ').trim()
    const ch = el.closest<HTMLElement>('[data-chapter]')
    return {
      id, el, text, chapter: ch?.dataset.name || '', chapterId: ch?.id || '',
      src: el.querySelector('.cite-n')?.textContent || '',
    }
  }).filter((e) => e.text.length > 12)
  index = new Index(entries.map((e, i) => ({ id: i, text: `${e.chapter} ${e.text}` })))
  ready = true
  return index
}
export const entry = (i: number) => entries[i]
export const isReady = () => ready
export const count = () => entries.length

export function highlight(text: string, terms: string[]) {
  const set = new Set(terms)
  return esc(text).replace(/[A-Za-z0-9]+(?:[-.][A-Za-z0-9]+)*/g, (w) => {
    const lw = w.toLowerCase()
    const parts = lw.split(/[-.]/)
    return set.has(stem(lw)) || parts.some((p) => set.has(stem(p))) ? `<mark>${w}</mark>` : w
  })
}

export async function jump(i: number) {
  const e = entries[i]
  if (!e) return
  document.querySelectorAll('dialog[open]').forEach((d) => (d as HTMLDialogElement).close())
  await mountAll()
  revealClaim(e.el)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  e.el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
  e.el.classList.remove('hit'); void e.el.offsetWidth; e.el.classList.add('hit')
  setTimeout(() => e.el.classList.remove('hit'), 2600)
}

export function run(q: string): Result { return build().search(q) }

const snippet = (t: string, n = 150) => (t.length > n ? t.slice(0, t.lastIndexOf(' ', n)) + '…' : t)

export default function init() {
  const dlg = document.getElementById('ask') as HTMLDialogElement
  if (dlg.dataset.ready) return
  dlg.dataset.ready = '1'
  build()
  const form = dlg.querySelector<HTMLFormElement>('[data-form]')!
  const input = form.querySelector('input')!
  const out = dlg.querySelector<HTMLOListElement>('[data-results]')!
  const go = () => {
    const q = input.value.trim()
    if (!q) { out.innerHTML = ''; return }
    const r = run(q)
    if (!r.fused.length) { out.innerHTML = `<li class="none">Nothing on this page matches “${esc(q)}”. Try a project name or a tool.</li>`; return }
    out.innerHTML = r.fused.slice(0, 6).map((h, n) => {
      const e = entry(h.id)
      const from = [h.from.bm25 ? `BM25 #${h.from.bm25}` : '', h.from.tri ? `trigram #${h.from.tri}` : ''].filter(Boolean).join(' · ')
      return `<li><button type="button" data-i="${h.id}"><span class="rk">${n + 1}</span><span class="tx"><span class="ch">${esc(e.chapter)}${e.src ? ` · source ${e.src}` : ''}</span>${highlight(snippet(e.text, 190), r.terms)}<span class="fr">${from}</span></span></button></li>`
    }).join('')
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); go() })
  input.addEventListener('input', go)
  // type=search clears itself on the first Escape; here one press should simply close the dialog
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); dlg.close() } })
  out.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-i]'); if (b) jump(Number(b.dataset.i)) })
  dlg.addEventListener('close', () => { input.value = ''; out.innerHTML = '' })
}
