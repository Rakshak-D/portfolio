// Labs are separate chunks that mount lazily. They change the page's height, so before any jump
// across the page (anchor, stepper, deep link) every lab is mounted first; otherwise the target
// moves while the browser is still scrolling toward it and the jump lands short.
type Loader = () => Promise<{ default: (el: HTMLElement) => void }>
const pending = new Map<HTMLElement, Loader>()
let everything: Promise<void> | null = null
let finished = false
let navigation = 0
let anchorTicket = -1
export const awaitingAnchor = () => anchorTicket === navigation
const loading = new Map<HTMLElement, Promise<void>>()

export function fragment() {
  try { return decodeURIComponent(location.hash.slice(1)) }
  catch { return '' }
}

export function register(el: HTMLElement, load: Loader) { pending.set(el, load) }

export async function mount(el: HTMLElement): Promise<void> {
  const load = pending.get(el)
  if (!load) return loading.get(el)
  pending.delete(el)
  const job = load().then((m) => m.default(el)).finally(() => loading.delete(el))
  loading.set(el, job)
  return job
}

export function mountAll(): Promise<void> {
  if (finished) return Promise.resolve()
  // Include imports the proximity observer has already started. Font metrics
  // and both layout frames must settle before a long-distance jump.
  return (everything ??= Promise.all([...loading.values(), ...[...pending.keys()].map(mount), document.fonts.ready])
    .then(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
    .then(() => { finished = true }))
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function goto(id: string, push = true) {
  const target = document.getElementById(id)
  if (!target) return
  const ticket = ++navigation
  const go = () => {
    if (ticket !== navigation) return
    if (push && location.hash !== '#' + id) { document.dispatchEvent(new Event('hash:flush')); history.pushState(null, '', '#' + id) }
    document.dispatchEvent(new CustomEvent('hash:go', { detail: id }))
    target.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' })
    target.dispatchEvent(new CustomEvent('nav:arrived', { bubbles: true }))
  }
  if (finished) go(); else mountAll().then(go)
}

export function initNav() {
  // A user scroll cancels a queued jump before the dynamic imports finish.
  for (const type of ['wheel', 'touchstart']) addEventListener(type, () => { navigation++ }, { passive: true })
  addEventListener('keydown', (e) => {
    if (['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' '].includes(e.key) && !e.defaultPrevented) navigation++
  })
  const early = () => { void mountAll() }
  for (const t of ['pointerdown', 'keydown', 'touchstart', 'wheel'] as const) addEventListener(t, early, { once: true, passive: true, capture: true })
  const idle = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback
  const next = () => {
    const el = pending.keys().next().value
    if (el) void mount(el).then(schedule)
  }
  const schedule = () => { if (pending.size) idle ? idle(next, { timeout: 500 }) : setTimeout(next, 80) }
  addEventListener('load', schedule, { once: true })

  document.addEventListener('click', (e) => {
    if (finished || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]')
    const id = a?.getAttribute('href')?.slice(1)
    if (!a || !id || !document.getElementById(id)) return
    e.preventDefault()
    goto(id)
  })

  // a link with a hash, a refresh at #seo, or Back to an anchor: wait for the labs, then settle on the target
  const settle = () => {
    const ticket = ++navigation
    const id = fragment()
    if (!id || !document.getElementById(id)) return
    anchorTicket = ticket
    mountAll().then(() => {
      if (anchorTicket === ticket) anchorTicket = -1
      if (ticket !== navigation || fragment() !== id) return
      const el = document.getElementById(id)!
      // a refresh partway down the chapter the address names already shows that chapter: leave the reading position alone
      const r = el.getBoundingClientRect(), probe = innerHeight * 0.4
      if (scrollY > 0 && r.top <= probe && r.bottom > probe) return
      el.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' })
    })
  }
  if (location.hash) settle()
  addEventListener('popstate', () => { navigation++; if (!finished) settle() })
}
