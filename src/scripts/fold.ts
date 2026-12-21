// On a phone the longer demonstrations start folded to a teaser, so the page keeps moving.
// Everything inside stays mounted (canvases keep their size) but is inert until it is opened,
// so a keyboard or screen reader never lands on a control the sighted reader cannot see.
const q = matchMedia('(max-width: 820px)')
let seq = 0

export function initFold() {
  document.querySelectorAll<HTMLElement>('[data-fold]').forEach((el) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'unfold'
    el.id ||= 'fold-' + ++seq
    btn.setAttribute('aria-controls', el.id)
    const chapter = el.closest<HTMLElement>('[data-chapter]')?.dataset.name
    // Inert hides the whole preview from assistive technology. Expose its
    // introduction through the disclosure without exposing clipped controls.
    const intro = el.querySelector('.lab-head, .pl-intro .lede')?.cloneNode(true) as HTMLElement | undefined
    intro?.querySelectorAll('.cite, .sr').forEach((n) => n.remove())
    const description = intro?.textContent?.replace(/\s+/g, ' ').trim() || 'Explore the example ledger by role.'
    el.append(btn)
    let open = false
    const guard = (n: Element) => { if (n !== btn) (n as HTMLElement).inert = !open && q.matches }
    const apply = () => {
      const on = q.matches
      el.classList.toggle('folded', on && !open)
      el.classList.toggle('foldable', on)
      btn.hidden = !on
      btn.setAttribute('aria-expanded', String(!on || open))
      btn.textContent = open ? 'Fold the demonstration' : 'Open the demonstration'
      btn.setAttribute('aria-label', btn.textContent + ' for ' + chapter)
      if (on && !open) btn.setAttribute('aria-description', description)
      else btn.removeAttribute('aria-description')
      for (const c of el.children) guard(c)
    }
    btn.addEventListener('click', (e) => {
      open = !open
      apply()
      if (open && e.detail === 0 && document.activeElement === btn) {
        el.querySelector<HTMLElement>('input, [data-stage] button, .slate-stage button')?.focus()
      }
      if (!open) el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    })
    new MutationObserver((ms) => { for (const m of ms) m.addedNodes.forEach((n) => { if (n instanceof HTMLElement) guard(n) }) }).observe(el, { childList: true })
    q.addEventListener('change', apply)
    // a link or search jump into a folded demonstration opens it
    el.addEventListener('focusin', (e) => { if (e.target !== btn && !open && q.matches) { open = true; apply() } })
    apply()
  })
}

/** A search result inside a teaser must be readable and focusable. */
export function revealClaim(el: HTMLElement) {
  el.closest('.folded')?.querySelector<HTMLButtonElement>(':scope > .unfold')?.click()
}
