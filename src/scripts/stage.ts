// The roll: scroll-linked track, the colour under the paper, chapter navigation, dialogs, sidenotes.
import { dpr, fit, punch, type Hole } from './holes'
import { awaitingAnchor, fragment, goto } from './nav'
import { S, explored, markerY, scrollOf, setKnots, visited, yOf } from './trail'

interface Chap { id: string; el: HTMLElement; color: string; name: string; n: string }

export function initStage() {
  const root = document.documentElement
  const body = document.body
  const chaps: Chap[] = [...document.querySelectorAll<HTMLElement>('[data-chapter]')].map((el, i) => ({
    id: el.id, el, color: el.dataset.color || '#0e1116', name: el.dataset.name || '', n: String(i).padStart(2, '0'),
  }))
  const track = document.getElementById('track') as HTMLElement
  const tcanvas = track.querySelector('canvas') as HTMLCanvasElement
  const tctx = tcanvas.getContext('2d')!
  const markers = [...track.querySelectorAll<HTMLAnchorElement>('[data-nav]')]
  const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('.topnav [data-nav]')]
  const nowN = document.querySelector('[data-now-n]')
  const nowName = document.querySelector('[data-now-name]')

  let active = 0
  let vh = innerHeight
  let docH = 0
  let tops: number[] = []
  let ticking = false

  const measure = () => {
    vh = innerHeight; docH = root.scrollHeight
    tops = chaps.map((c) => c.el.getBoundingClientRect().top + scrollY)
    setKnots(tops, docH - vh, vh)
    layoutMarkers()
  }


  function layoutMarkers() {
    markers.forEach((m) => {
      const i = chaps.findIndex((c) => c.id === m.dataset.nav)
      if (i < 0) return
      m.style.top = markerY[i] + 'px'
    })
  }

  let grain: [number, number] = [0, 0]
  let chad = false
  function drawTrack() {
    const { w, h } = fit(tcanvas)
    const k = w > 40 ? S() : 1
    const pitch = (w > 40 ? 22 : 20) * k
    const feedX = w > 40 ? w * 0.7 : w / 2
    const holes: Hole[] = []
    const off = scrollY % pitch
    for (let y = -off; y < h + pitch; y += pitch) holes.push({ x: feedX, y: y + pitch / 2, r: (w > 40 ? 3.3 : 3) * k })
    const wide = w > 40
    chad = root.classList.contains('has-chad')
    if (wide) {
      chaps.forEach((_, i) => holes.push({ x: w * 0.3, y: markerY[i], r: (i === active ? 8.5 : 6.5) * k }))
    }
    grain = [0, -(scrollY % 128)]
    punch(tctx, w, h, holes, { grainOffset: grain })
    if (wide) {
      const d = dpr()
      tctx.save(); tctx.setTransform(d, 0, 0, d, 0, 0)
      // active chapter: highlighter ring; progress notch
      tctx.strokeStyle = '#14151a'; tctx.lineWidth = 1.5
      tctx.beginPath(); tctx.arc(w * 0.3, markerY[active], 12 * k, 0, 6.2832); tctx.stroke()
      const y = yOf(scrollY)
      if (!chad) {
        tctx.fillStyle = '#d4f03a'; tctx.strokeStyle = '#14151a'; tctx.lineWidth = 1
        tctx.beginPath(); tctx.moveTo(1, y - 5); tctx.lineTo(10, y); tctx.lineTo(1, y + 5); tctx.closePath(); tctx.fill(); tctx.stroke()
      }
      // chapters the visitor has been to wear a lime ring; those whose demonstration they operated get a lime centre
      chaps.forEach((c, i) => {
        if (i === 0 || !visited.has(c.id)) return
        const my = markerY[i]
        tctx.strokeStyle = '#d4f03a'; tctx.lineWidth = 2; tctx.beginPath(); tctx.arc(w * 0.3, my, 9.6 * k, 0, 6.2832); tctx.stroke()
        if (explored.has(c.id)) { tctx.fillStyle = '#d4f03a'; tctx.beginPath(); tctx.arc(w * 0.3, my + 16.5 * k, 1.8 * k, 0, 6.2832); tctx.fill() }
      })
      tctx.fillStyle = '#5a5b62'; tctx.font = `500 ${9.5 * k}px "IBM Plex Mono", monospace`; tctx.textAlign = 'center'
      chaps.forEach((c, i) => { if (i > 0) tctx.fillText(c.n, w * 0.3, markerY[i] + 20 * k) })
      tctx.restore()
    } else {
      const d = dpr()
      tctx.save(); tctx.setTransform(d, 0, 0, d, 0, 0)
      const y = yOf(scrollY)
      if (!chad) {
        tctx.fillStyle = '#d4f03a'; tctx.strokeStyle = '#14151a'; tctx.lineWidth = 1
        tctx.beginPath(); tctx.moveTo(0, y - 6); tctx.lineTo(9, y); tctx.lineTo(0, y + 6); tctx.closePath(); tctx.fill(); tctx.stroke()
      }
      tctx.restore()
    }
  }

  function setActive(i: number) {
    if (i === active && body.dataset.active === chaps[i].id) return
    active = i
    const c = chaps[i]
    body.dataset.active = c.id
    root.style.setProperty('--sub', c.color)
    navLinks.forEach((a) => { if (a.dataset.nav !== c.id) a.removeAttribute('aria-current'); else a.setAttribute('aria-current', 'true') })
    if (nowN) nowN.textContent = c.id === 'top' ? '··' : c.n
    if (nowName) nowName.textContent = c.name
  }

  // The address follows the chapter on screen, so a link copied mid-page (or a refresh) means what the page shows.
  // It rewrites the current history entry once scrolling settles; it never adds entries of its own.
  let hashT = 0
  let hashY = -1, navTo = '', navUntil = 0
  let lastScrollY = -1
  document.addEventListener('hash:go', (e) => { navTo = (e as CustomEvent<string>).detail; navUntil = performance.now() + 3500 })
  // Once the reader takes over, there is no longer a target to wait for.
  const interrupt = () => { navTo = '' }
  addEventListener('wheel', interrupt, { passive: true })
  addEventListener('touchmove', interrupt, { passive: true })
  // Back or Forward: the entry just restored already holds the right address. A sync that was waiting from before the jump would write the
  // old chapter over it, so drop it and let the page settle first; the address is reconciled once the scroll has come to rest.
  addEventListener('popstate', () => { clearTimeout(hashT); hashY = -1; navTo = fragment() || 'top'; navUntil = performance.now() + 3500; hashT = window.setTimeout(() => syncHash(), 320) })
  function syncHash(now = false) {
    // During a slow deep link the browser may still be over an earlier
    // chapter. Keep the requested fragment until its layout has settled.
    if (!now && awaitingAnchor()) { hashT = window.setTimeout(() => syncHash(), 320); return }
    // still moving (a smooth scroll can pause between frames): wait for it to come to rest
    if (!now && Math.abs(scrollY - hashY) > 1) { hashY = scrollY; hashT = window.setTimeout(() => syncHash(), 320); return }
    hashY = -1
    // a link was followed: the address already names the target, so wait for the scroll to arrive there
    if (!now && navTo && performance.now() < navUntil && chaps[active].id !== navTo) { hashT = window.setTimeout(() => syncHash(), 320); return }
    navTo = ''
    const id = chaps[active].id
    const want = id === 'top' ? location.pathname + location.search : '#' + id
    const have = location.hash || (location.pathname + location.search)
    if (want !== have && (id !== 'top' || location.hash)) history.replaceState(history.state, '', want)
  }

  // a link is about to add a history entry: first make the entry being left say where the reader was
  document.addEventListener('hash:flush', () => { clearTimeout(hashT); onScrollActive(); syncHash(true) })
  // a plain in-page link (the browser adds the entry itself): flush before it, and expect the target
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const id = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]')?.getAttribute('href')?.slice(1)
    if (!id || location.hash === '#' + id || !document.getElementById(id)) return
    clearTimeout(hashT); onScrollActive(); syncHash(true)
    navTo = id; navUntil = performance.now() + 3500
  }, true)
  function onScrollActive() {
    const probe = scrollY + vh * 0.4
    let idx = 0
    for (let i = 0; i < tops.length; i++) if (tops[i] <= probe) idx = i
    setActive(idx)
  }

  function onScroll() {
    ticking = false
    const previous = active
    onScrollActive()
    // Trail visits, prop changes and resize observations also request a track
    // redraw. They must not postpone an otherwise settled URL indefinitely.
    if (lastScrollY !== scrollY || previous !== active) {
      clearTimeout(hashT)
      lastScrollY = hashY = scrollY
      hashT = window.setTimeout(() => syncHash(), 320)
    }
    root.classList.toggle('scrolled', scrollY > 6)
    drawTrack()
  }
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll) } }
  addEventListener('scroll', request, { passive: true })
  addEventListener('resize', () => { measure(); request() })
  document.addEventListener('trail:change', request)
  const sizes = new ResizeObserver(() => { measure(); request() })
  sizes.observe(body)
  chaps.forEach((c) => sizes.observe(c.el))
  document.fonts.ready.then(() => { measure(); request() })
  // Coalesce initial style changes before reading all chapter bounds.
  requestAnimationFrame(() => { measure(); request() })

  // scrub the roll by pulling the track
  let scrubbing = false
  track.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('a') || track.clientWidth < 40) return
    scrubbing = true; track.setPointerCapture(e.pointerId); scrub(e)
  })
  track.addEventListener('pointermove', (e) => { if (scrubbing) scrub(e) })
  track.addEventListener('pointerup', () => { scrubbing = false })
  track.addEventListener('pointercancel', () => { scrubbing = false })
  function scrub(e: PointerEvent) {
    const r = track.getBoundingClientRect()
    scrollTo({ top: scrollOf(e.clientY - r.top), behavior: 'instant' as ScrollBehavior })
  }

  // chapter stepper (bottom bar) and keyboard
  document.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((b) =>
    b.addEventListener('click', () => {
      const to = Math.min(chaps.length - 1, Math.max(0, active + Number(b.dataset.step)))
      if (to === active) return
      goto(chaps[to].id)
    }),
  )

  // dialogs
  document.querySelectorAll<HTMLElement>('[data-open]').forEach((b) =>
    b.addEventListener('click', () => {
      const d = document.getElementById(b.dataset.open!) as HTMLDialogElement | null
      if (d && !d.open) d.showModal()
    }),
  )
  document.querySelectorAll<HTMLDialogElement>('dialog').forEach((d) => {
    d.addEventListener('click', (e) => {
      if (e.target === d || (e.target as HTMLElement).closest('[data-close]') || (e.target as HTMLElement).closest('[data-close-nav]')) d.close()
    })
  })
  addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement
    if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !t.isContentEditable && !document.querySelector('dialog[open]')) {
      e.preventDefault()
      ;(document.getElementById('ask') as HTMLDialogElement).showModal()
    }
  })

  // Sidenotes hang in the right margin on wide screens and open as a small card in the text on narrow ones.
  // Two things are measured, not assumed, because the layout moves with fonts, images, zoom and the labs:
  //   • a note whose margin lane would run into a screenshot, a demonstration or another figure opens inline instead (.inl);
  //   • the same source repeated in one chapter is printed once in the margin; the repeats (.dup) point back at it.
  const wide = matchMedia('(min-width: 1100px)')
  const cites = [...document.querySelectorAll<HTMLElement>('.cite')]
  const inline = (c: HTMLElement) => !wide.matches || !!c.closest('[data-inline-notes]') || c.classList.contains('inl')
  const first = new Map<HTMLElement, HTMLElement>()
  const syncCites = () => cites.forEach((c) => {
    const b = c.querySelector('.cite-n')!, dup = c.classList.contains('dup')
    if (dup) { b.removeAttribute('aria-expanded'); b.removeAttribute('aria-controls'); b.setAttribute('title', 'The same source as the note above') } else {
      b.removeAttribute('title'); b.setAttribute('aria-controls', c.querySelector('.sn')!.id)
      b.setAttribute('aria-expanded', inline(c) ? String(c.classList.contains('open')) : 'true')
    }
  })
  const MEDIA = '.shot, .plate, .phones, .tape-frame, .rhythm, figure, .tcard, h2, h3, .tickets, .links'
  let notesBusy = false
  function layoutNotes() {
    if (notesBusy) return
    notesBusy = true
    cites.forEach((c) => c.classList.remove('inl', 'dup'))
    first.clear()
    if (wide.matches) {
      const seen = new Map<string, HTMLElement>()
      for (const c of cites) {
        if (c.closest('[data-inline-notes]')) continue
        const key = (c.closest('.chapter, .hero, footer, section')?.id || '') + '|' + c.dataset.src
        const f = seen.get(key)
        if (f) { c.classList.add('dup'); first.set(c, f) } else seen.set(key, c)
      }
      const media = [...document.querySelectorAll<HTMLElement>(MEDIA)]
      // Moving a float inline can move later figures. Read each pass before
      // writing classes, then measure the new positions on the next pass.
      for (let pass = 0; pass < cites.length; pass++) {
        const boxes = media.map((m) => m.getBoundingClientRect()).filter((b) => b.width && b.height)
        const move: HTMLElement[] = []
        for (const c of cites) {
          if (inline(c) || c.classList.contains('dup')) continue
          const sn = c.querySelector<HTMLElement>('.sn')
          if (!sn) continue
          const r = sn.getBoundingClientRect()
          if (boxes.some((b) => r.left < b.right + 6 && r.right > b.left - 6 && r.top < b.bottom + 6 && r.bottom > b.top - 6)) move.push(c)
          else boxes.push(r)
        }
        if (!move.length) break
        for (const c of move) c.classList.add('inl')
      }
    }
    syncCites()
    notesBusy = false
  }
  wide.addEventListener('change', layoutNotes)
  let noteFrame = 0
  const relayout = () => { cancelAnimationFrame(noteFrame); noteFrame = requestAnimationFrame(layoutNotes) }
  addEventListener('resize', relayout)
  document.fonts?.ready.then(relayout)
  addEventListener('load', relayout)
  // a lab that mounts late, or an image that arrives, moves everything below it
  const noteSizes = new ResizeObserver(relayout)
  noteSizes.observe(body)
  document.querySelectorAll('.shot, .plate, .phones, .rhythm, [data-stage]').forEach((el) => noteSizes.observe(el))
  cites.forEach((c) => {
    const btn = c.querySelector<HTMLButtonElement>('.cite-n')!
    btn.addEventListener('click', () => {
      const target = c.classList.contains('dup') ? first.get(c) || c : c
      if (!inline(target)) {
        target.classList.add('pulse'); setTimeout(() => target.classList.remove('pulse'), 1600)
        target.closest('.claim')?.classList.add('on'); setTimeout(() => target.closest('.claim')?.classList.remove('on'), 1600)
        c.closest('.claim')?.classList.add('on'); setTimeout(() => c.closest('.claim')?.classList.remove('on'), 1600)
      } else {
        target.classList.toggle('open')
        syncCites()
        if (c !== target && target.classList.contains('open')) target.scrollIntoView({ block: 'center' })
      }
    })
  })

  // images: if a capture is missing, keep a way through to the repository
  document.querySelectorAll<HTMLImageElement>('.shot img').forEach((img) => {
    img.addEventListener('error', () => {
      const a = img.closest('a') as HTMLAnchorElement
      a.href = a.dataset.fallback || '#'; a.classList.add('noimg')
      a.textContent = 'This capture did not load. Open the repository instead ↗'
    })
  })
}
