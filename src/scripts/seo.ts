// SEO-Sensei lab: the same recorded crawl seen two ways, by page and by cause.
import crawl from '../data/crawl.json'
import { reduced } from './chads'

type Job = (typeof crawl.jobs)[number]
const CHECK: Record<string, string> = {
  visible_text: 'Very little text on the page',
  title: 'Page title is too short or too long',
  meta_description: 'No page description, or a very short one',
  canonical: 'Preferred address not stated',
  robots_directives: 'Page asks search engines to stay away (noindex)',
  image_alt: 'Image without a description',
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const EFFORT: Record<string, string> = { quick: 'quick fix', moderate: 'moderate effort', larger_job: 'larger job' }

export default function init(root: HTMLElement) {
  const tilesEl = root.querySelector<HTMLElement>('.tiles')!
  const tiles = [...tilesEl.querySelectorAll<HTMLButtonElement>('.tile')]
  const detail = root.querySelector<HTMLElement>('[data-detail]')!
  const sum = root.querySelector<HTMLElement>('[data-sum]')!
  const jobsEl = root.querySelector<HTMLElement>('[data-jobs]')!
  const jobBtns = [...jobsEl.querySelectorAll<HTMLButtonElement>('.job')]
  const seg = [...root.querySelectorAll<HTMLButtonElement>('[data-mode]')]
  const byU = new Map(crawl.tiles.map((t) => [t.u, t]))
  const failedTotal = crawl.tiles.reduce((a, t) => a + t.f.length, 0)
  const failedPages = crawl.tiles.filter((t) => t.f.length).length

  let mode: 'page' | 'cause' = 'page'
  let job: Job | null = null
  let timers: number[] = []

  tiles.forEach((t, i) => {
    const s = Number(t.dataset.s)
    t.style.setProperty('--k', String(t.dataset.st === 'redirect' ? 0 : Math.max(0, Math.min(1, (96 - s) / 22))))
    t.tabIndex = i === 0 ? 0 : -1
  })

  const tileOf = (u: string) => tiles.find((t) => t.dataset.u === u)

  function setMode(m: 'page' | 'cause') {
    mode = m; root.dataset.mode = m
    seg.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === m)))
    clearRecheck()
    if (m === 'page') { job = null; markJobs(); focusTiles([]); showPage(tiles[0]); sum.textContent = `${failedTotal} failed checks across ${failedPages} of ${crawl.total} pages. ${matchMedia('(hover: none)').matches ? 'Tap' : 'Hover or focus'} a square.` }
    else { sum.textContent = `${crawl.jobs.length} jobs. Repeated failures share a cause, so one broken template is one job. Pick one.`; pick(jobBtns[0].dataset.job!) }
  }

  function showPage(t: HTMLButtonElement) {
    const rec = byU.get(t.dataset.u!)!
    tiles.forEach((x) => x.classList.toggle('cur', x === t))
    detail.innerHTML = `<p class="d-k">Page</p><p class="d-u">${esc(rec.u)}</p><p class="d-s"><b>${rec.s}</b><span> page score${rec.st === 'redirect' ? ' · redirects to /tickets/fares/' : ''}</span></p>` +
      (rec.f.length ? `<ul class="d-list">${[...new Set(rec.f)].map((f) => `<li>${esc(CHECK[f] || f)}${rec.f.filter((x) => x === f).length > 1 ? ` ×${rec.f.filter((x) => x === f).length}` : ''}</li>`).join('')}</ul>` : '<p class="d-ok">No failed checks.</p>')
  }

  function focusTiles(urls: string[]) {
    tilesEl.dataset.focus = urls.length ? '1' : ''
    tiles.forEach((t) => t.classList.toggle('on', urls.includes(t.dataset.u!)))
  }
  function markJobs() { jobBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.job === job?.id))) }

  const affectedTiles = (j: Job) => {
    const out = new Set<string>()
    for (const it of j.items) {
      if (j.id === 'broken_links' || j.id === 'redirect_links') it.from.forEach((u) => out.add(u))
      else if (byU.has(it.u)) out.add(it.u)
      else it.from.forEach((u) => out.add(u))
    }
    return [...out].filter((u) => byU.has(u))
  }

  function pick(id: string) {
    job = crawl.jobs.find((j) => j.id === id)!
    markJobs(); clearRecheck()
    const aff = affectedTiles(job)
    focusTiles(job.items.map((i) => i.u).filter((u) => byU.has(u)).concat(aff))
    detail.innerHTML = `<p class="d-k"><span class="imp imp-${job.impact}">${job.impact}</span> ${EFFORT[job.effort] || job.effort}${job.template ? ` · template: ${esc(job.template.section)} (${job.template.affected} of ${job.template.total} pages)` : ''}</p>
      <h4 class="d-t">${esc(job.title)}</h4>
      <p>${esc(job.reason)}</p>
      <p><b>Fix.</b> ${esc(job.fix)}</p>
      ${job.snippet ? `<pre class="d-code"><code>${esc(job.snippet)}</code></pre>` : ''}
      <details class="d-items"><summary>${job.items.length} item${job.items.length > 1 ? 's' : ''} affected</summary><ul>${job.items.slice(0, 40).map((i) => `<li><code>${esc(i.u)}</code> ${esc(i.d)}${i.to ? ` Suggested: <code>${esc(i.to)}</code>` : ''}</li>`).join('')}${job.items.length > 40 ? `<li>…and ${job.items.length - 40} more</li>` : ''}</ul></details>
      <div class="d-act"><button type="button" class="recheck">Fix it, then recheck only these pages</button><p class="d-note" data-note>${aff.length} of ${crawl.total} pages would be re-read.</p></div>`
    detail.querySelector('.recheck')!.addEventListener('click', () => recheck(aff))
  }

  function clearRecheck() { timers.forEach(clearTimeout); timers = []; tiles.forEach((t) => t.classList.remove('rc', 'done')) }
  function recheck(aff: string[]) {
    clearRecheck()
    const note = detail.querySelector<HTMLElement>('[data-note]')!
    const step = reduced() ? 0 : 70
    aff.forEach((u, i) => {
      const t = tileOf(u)!
      timers.push(window.setTimeout(() => { t.classList.add('rc') }, i * step))
      timers.push(window.setTimeout(() => { t.classList.remove('rc'); t.classList.add('done'); note.textContent = `Re-read ${Math.min(i + 1, aff.length)} of ${aff.length} affected pages. ${crawl.total - aff.length} pages untouched.` }, i * step + (reduced() ? 0 : 420)))
    })
    if (!aff.length) note.textContent = 'These addresses are not pages in the crawl. Nothing to re-read.'
  }

  seg.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode as 'page' | 'cause')))
  seg.forEach((b, i) => b.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = seg[(i + 1) % 2]; n.focus(); n.click(); e.preventDefault() }
  }))
  jobBtns.forEach((b) => b.addEventListener('click', () => pick(b.dataset.job!)))
  tiles.forEach((t) => {
    t.addEventListener('pointerenter', () => { if (mode === 'page') showPage(t) })
    t.addEventListener('focus', () => { if (mode === 'page') showPage(t) })
    t.addEventListener('click', () => { if (mode === 'page') showPage(t) })
  })
  // roving tabindex and arrow keys over the grid
  tilesEl.addEventListener('keydown', (e) => {
    const cur = document.activeElement as HTMLButtonElement
    const i = tiles.indexOf(cur)
    if (i < 0) return
    const cols = Math.max(1, getComputedStyle(tilesEl).gridTemplateColumns.split(' ').length)
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: tiles.length - 1 }[e.key as 'ArrowRight']
    if (to === undefined || to < 0 || to >= tiles.length) return
    e.preventDefault(); tiles.forEach((t) => (t.tabIndex = -1)); tiles[to].tabIndex = 0; tiles[to].focus()
  })
  setMode('page')
}
