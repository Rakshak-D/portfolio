// AURA lab: authority decides what an agent may do. Illustrative; nothing here performs an action.
import { reduced } from './chads'

type Verdict = 'act' | 'hold'
interface Slip { id: string; quote: string; who: string; verdict: Verdict; head: string; why: string; label: string; confirm?: string }

const SLIPS: Slip[] = [
  { id: 'request', quote: '“Remind me to call at four.”', who: 'You, directly', verdict: 'act', head: 'The gate opens.',
    why: 'A clear, direct request can create a reminder when the time is unambiguous and automatic actions are enabled.', label: 'Reminder set for 16:00' },
  { id: 'document', quote: 'A PDF says: “add an event on Friday.”', who: 'A document, not you', verdict: 'hold', head: 'The gate holds.',
    why: 'The agent proposes the change and waits. The document cannot grant permission.', label: 'Proposed: add an event on Friday', confirm: 'Added after you confirmed' },
  { id: 'delete', quote: '“Delete my reminder.”', who: 'You, directly', verdict: 'hold', head: 'The gate holds, even for you.',
    why: 'Even an explicit deletion request pauses for confirmation.', label: 'Delete the reminder?', confirm: 'Deleted after you confirmed' },
]
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

export default function init(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-stage]')!
  stage.innerHTML = `
    <div class="au">
      <ul class="au-slips" aria-label="Instructions you can send through the gate">
        ${SLIPS.map((s) => `<li><button type="button" class="slip" data-id="${s.id}"><span class="sl-who">${esc(s.who)}</span><span class="sl-q">${esc(s.quote)}</span><span class="sl-hint" aria-hidden="true">drag to the hopper</span></button></li>`).join('')}
      </ul>
      <div class="au-machine" data-gate="idle">
        <div class="hopper" aria-hidden="true"><span>policy check</span></div>
        <svg class="gate" viewBox="0 0 280 150" aria-hidden="true">
          <path class="chute" d="M70 0 L210 0 L174 52 L106 52 Z"/>
          <g class="doors"><rect class="door dl" x="96" y="52" width="46" height="14" rx="2"/><rect class="door dr" x="138" y="52" width="46" height="14" rx="2"/></g>
          <g class="lock"><rect x="125" y="86" width="30" height="22" rx="3"/><path d="M131 86 v-8 a9 9 0 0 1 18 0 v8" fill="none"/></g>
          <circle class="lamp" cx="232" cy="26" r="9"/>
          <path class="drop" d="M140 66 v70" />
        </svg>
        <p class="au-verdict" data-verdict aria-live="polite">Send an instruction. The gate decides who has the authority.</p>
      </div>
      <div class="au-tray">
        <h4>Outcomes <button type="button" class="au-reset" hidden>Reset</button></h4>
        <ol data-tray aria-live="polite"><li class="empty">Nothing sent yet.</li></ol>
      </div>
    </div>`

  const machine = stage.querySelector<HTMLElement>('.au-machine')!
  const hopper = stage.querySelector<HTMLElement>('.hopper')!
  const verdict = stage.querySelector<HTMLElement>('[data-verdict]')!
  const tray = stage.querySelector<HTMLOListElement>('[data-tray]')!
  const reset = stage.querySelector<HTMLButtonElement>('.au-reset')!
  const slipEls = [...stage.querySelectorAll<HTMLButtonElement>('.slip')]

  let busy = false

  function send(s: Slip, el: HTMLButtonElement) {
    if (busy || el.disabled) return
    busy = true
    const keep = el.style.transform
    el.style.transition = 'none'; el.style.transform = ''
    const r = el.getBoundingClientRect()
    el.style.transform = keep; void el.offsetWidth
    const hr = hopper.getBoundingClientRect()
    el.style.transition = reduced() ? 'none' : 'transform .38s cubic-bezier(.5,0,.2,1), opacity .38s'
    el.style.transform = `translate(${hr.left + hr.width / 2 - (r.left + r.width / 2)}px, ${hr.top + hr.height / 2 - (r.top + r.height / 2)}px) scale(.55)`
    el.style.opacity = '0'
    el.disabled = true
    setTimeout(() => { el.closest('li')?.classList.add('spent'); decide(s) }, reduced() ? 0 : 400)
  }

  function decide(s: Slip) {
    machine.dataset.gate = s.verdict === 'act' ? 'open' : 'closed'
    verdict.innerHTML = `<b>${esc(s.head)}</b> ${esc(s.why)}`
    tray.querySelector('.empty')?.remove()
    reset.hidden = false
    const li = document.createElement('li')
    li.className = `card ${s.verdict}`
    li.innerHTML = s.verdict === 'act'
      ? `<span class="tag">Acted</span><span class="ct">${esc(s.label)}</span><button type="button" class="undo">Undo</button>`
      : `<span class="tag">Waiting for you</span><span class="ct">${esc(s.label)}</span><span class="cb"><button type="button" class="ok">Confirm</button><button type="button" class="no">Dismiss</button></span>`
    const set = (tag: string, text: string, cls: string) => { li.className = `card ${cls}`; li.innerHTML = `<span class="tag">${tag}</span><span class="ct">${esc(text)}</span>` }
    li.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button'); if (!b) return
      if (b.classList.contains('undo')) set('Undone', `${s.label}. Removed again.`, 'done')
      if (b.classList.contains('ok')) set('Confirmed by you', s.confirm || 'Done', 'done')
      if (b.classList.contains('no')) set('Dismissed', `${s.label}. Nothing happened.`, 'done')
    })
    tray.prepend(li)
    busy = false
  }

  slipEls.forEach((el, i) => {
    const s = SLIPS[i]
    let sx = 0, sy = 0, dragging = false, moved = false
    el.addEventListener('pointerdown', (e) => {
      if (el.disabled) return
      sx = e.clientX; sy = e.clientY; dragging = true; moved = false
      el.setPointerCapture(e.pointerId); el.style.transition = 'none'; el.classList.add('lift')
    })
    el.addEventListener('pointermove', (e) => {
      if (!dragging) return
      const dx = e.clientX - sx, dy = e.clientY - sy
      if (Math.hypot(dx, dy) > 6) moved = true
      if (moved) el.style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.max(-6, Math.min(6, dx / 30))}deg)`
    })
    const end = (e: PointerEvent) => {
      if (!dragging) return
      dragging = false; el.classList.remove('lift')
      if (!moved) return
      const hr = hopper.getBoundingClientRect(), r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2
      const hit = cx > hr.left - 30 && cx < hr.right + 30 && cy > hr.top - 40 && cy < hr.bottom + 40
      if (hit && e.type === 'pointerup') { suppress = true; send(s, el) }
      else { el.style.transition = reduced() ? 'none' : 'transform .3s cubic-bezier(.3,1.4,.5,1)'; el.style.transform = '' }
    }
    let suppress = false
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end)
    el.addEventListener('click', (e) => { if (moved || suppress) { suppress = false; moved = false; e.preventDefault(); return } send(s, el) })
  })

  reset.addEventListener('click', () => {
    slipEls.forEach((el) => { el.closest('li')?.classList.remove('spent'); el.disabled = false; el.style.transition = 'none'; el.style.transform = ''; el.style.opacity = '' })
    tray.innerHTML = '<li class="empty">Nothing sent yet.</li>'
    machine.dataset.gate = 'idle'; verdict.textContent = 'Send an instruction. The gate decides who has the authority.'
    reset.hidden = true
  })
}
