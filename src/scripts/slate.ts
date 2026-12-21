// Slate lab: one ledger, three roles, append-only corrections. Example data, invented for illustration.
type Role = 'contractor' | 'engineer' | 'owner'
interface Row { id: number; t: string; kind: string; what: string; qty?: number; amount?: number; note?: string; by: string; fix?: number; corrects?: number; reason?: string }

const ROLES: [Role, string][] = [['contractor', 'Contractor'], ['engineer', 'Engineer'], ['owner', 'Owner']]
const inr = new Intl.NumberFormat('en-IN')
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const BUDGET = 240000, SPENT = 112000

export default function init(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-stage]')!
  let role: Role = 'contractor'
  let seq = 5
  let rows: Row[] = [
    { id: 1, t: '08:10', kind: 'Delivery', what: 'Cement, 50 kg bags', qty: 40, by: 'Contractor' },
    { id: 2, t: '09:00', kind: 'Attendance', what: 'Crew on site', note: '6 workers', by: 'Contractor' },
    { id: 3, t: '11:05', kind: 'Use', what: 'Cement, slab pour', qty: -12, by: 'Contractor' },
    { id: 4, t: '11:40', kind: 'Wages', what: 'Day wages, 6 workers', amount: 5400, by: 'Contractor' },
  ]
  let task: 'open' | 'submitted' | 'accepted' | 'returned' = 'open'
  let change: { status: 'proposed' | 'approved' | 'declined'; note: string } = { status: 'proposed', note: '' }
  let fixing: number | null = null
  let say = ''

  const bal = () => rows.reduce((n, r) => n + (r.qty || 0), 0)
  const spent = () => SPENT + 5400 + (change.status === 'approved' ? 18000 : 0)
  const clock = () => { const d = new Date(2026, 0, 1, 11, 40 + (seq - 4) * 7); return d.toTimeString().slice(0, 5) }

  function view() {
    const wagesOK = role !== 'engineer'
    const corrected = new Map(rows.filter((r) => r.corrects).map((r) => [r.corrects!, r.id]))
    stage.innerHTML = `
      <div class="sl">
        <div class="sl-roles seg" role="radiogroup" aria-label="View this job as">
          ${ROLES.map(([k, n]) => `<button type="button" role="radio" aria-checked="${k === role}" data-role="${k}">${n}</button>`).join('')}
        </div>
        <div class="sl-sheet" tabindex="0" role="region" aria-label="Example job ledger, scrolls sideways on small screens">
          <header><p class="sl-job">Example job · Level 2 slab</p><p class="sl-bal">Cement on site <b>${bal()}</b> bags</p></header>
          <table>
            <caption class="sr">Ledger for the example job, as seen by the ${role}</caption>
            <thead><tr><th scope="col">#</th><th scope="col">Time</th><th scope="col">Entry</th><th scope="col" class="n">Qty</th><th scope="col" class="n">Amount</th><th scope="col">By</th><th scope="col"><span class="sr">Actions</span></th></tr></thead>
            <tbody>
              ${rows.map((r) => `<tr class="${r.corrects ? 'fix' : ''}">
                <td>${r.id}</td><td>${r.t}</td>
                <td><b>${esc(r.kind)}</b> ${esc(r.what)}${r.note ? ` · ${esc(r.note)}` : ''}${r.reason ? ` <em>Reason: ${esc(r.reason)}</em>` : ''}${r.corrects ? ` <em>Corrects #${r.corrects}</em>` : ''}${corrected.has(r.id) ? ` <em class="was">Corrected by #${corrected.get(r.id)}</em>` : ''}</td>
                <td class="n">${r.qty !== undefined ? (r.qty > 0 ? '+' : '−') + Math.abs(r.qty) : ''}</td>
                <td class="n">${r.amount !== undefined ? (wagesOK ? '₹ ' + inr.format(r.amount) : '<span class="redact" role="img" aria-label="Hidden from the engineer"></span>') : ''}</td>
                <td>${r.by}</td>
                <td>${role === 'contractor' && r.qty !== undefined && !r.corrects && fixing !== r.id ? `<button type="button" class="mini-btn" data-fix="${r.id}">Correct</button>` : ''}</td>
              </tr>${fixing === r.id ? `<tr class="fixform"><td colspan="7"><form data-fixform="${r.id}"><label>Change by <input type="number" name="d" value="-2" step="1" required /></label><label>Reason <select name="why"><option>Miscounted</option><option>Wrong bag code</option><option>Entered twice</option></select></label><button type="submit" class="mini-btn on">Append correction</button><button type="button" class="mini-btn" data-cancel>Cancel</button></form><p>The original row stays exactly as it was.</p></td></tr>` : ''}`).join('')}
              <tr class="task"><td colspan="3"><b>Task</b> Slab pour, level 2 · photo taken 09:41${task !== 'open' ? ', submitted 11:02' : ''}</td><td colspan="3" class="st">${{ open: 'Not submitted', submitted: 'Submitted, waiting for the engineer', accepted: 'Accepted by the engineer', returned: 'Sent back by the engineer' }[task]}</td><td></td></tr>
              <tr class="task"><td colspan="3"><b>Proposed change</b> One extra lift of shuttering · ₹ ${inr.format(18000)}</td><td colspan="3" class="st">${{ proposed: 'Waiting for the owner', approved: 'Approved by the owner', declined: 'Declined by the owner' }[change.status]}${change.note ? ` · “${esc(change.note)}”` : ''}</td><td></td></tr>
            </tbody>
          </table>
          <p class="sl-slide" aria-hidden="true">Slide the ledger sideways for quantity, amount and Correct →</p>
        </div>
        <div class="sl-act">${actions()}</div>
        <p class="sl-say" aria-live="polite">${esc(say)}</p>
        ${role === 'owner' ? `<div class="sl-budget"><p>Spend against budget <b>₹ ${inr.format(spent())}</b> of ₹ ${inr.format(BUDGET)}</p><div class="bar" role="img" aria-label="${Math.round((spent() / BUDGET) * 100)} percent of the example budget spent"><i style="width:${(spent() / BUDGET) * 100}%"></i></div><p class="sl-fine">Example figures.</p></div>` : ''}
        <p class="sl-fine">Only the rule that the engineer never sees wage amounts is stated in the handbook. The rest of this layout is illustrative.</p>
      </div>`
    wire()
  }

  function actions() {
    if (role === 'contractor') return `
      <button type="button" data-a="deliver">Log a delivery · +10 bags</button>
      <button type="button" data-a="use">Log use · −4 bags</button>
      <button type="button" data-a="submit" ${task !== 'open' && task !== 'returned' ? 'disabled' : ''}>Submit the task with its photo</button>`
    if (role === 'engineer') return `
      <button type="button" data-a="accept" ${task !== 'submitted' ? 'disabled' : ''}>Accept the work</button>
      <button type="button" data-a="return" ${task !== 'submitted' ? 'disabled' : ''}>Send it back</button>
      <p class="sl-hint">${task === 'submitted' ? 'Check deliveries and bag codes before deciding. Wage amounts stay hidden.' : 'Nothing waiting. Switch to the contractor to submit the task.'}</p>`
    return `
      <label class="sl-note">Decision note <input type="text" id="sl-note" maxlength="80" placeholder="Why this decision?" value="" /></label>
      <button type="button" data-a="approve" ${change.status !== 'proposed' ? 'disabled' : ''}>Approve the change</button>
      <button type="button" data-a="decline" ${change.status !== 'proposed' ? 'disabled' : ''}>Decline it</button>`
  }

  function add(r: Omit<Row, 'id' | 't'>) { rows.push({ id: seq++, t: clock(), ...r }) }

  function wire() {
    stage.querySelectorAll<HTMLButtonElement>('[data-role]').forEach((b, i, all) => {
      b.addEventListener('click', () => { role = b.dataset.role as Role; fixing = null; say = ''; view(); stage.querySelector<HTMLButtonElement>(`[data-role="${role}"]`)!.focus() })
      b.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = all[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3]; n.focus(); n.click(); e.preventDefault() }
      })
    })
    stage.querySelectorAll<HTMLButtonElement>('[data-a]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.a
      if (a === 'deliver') { add({ kind: 'Delivery', what: 'Cement, 50 kg bags', qty: 10, by: 'Contractor' }); say = 'A delivery row was appended.' }
      if (a === 'use') { add({ kind: 'Use', what: 'Cement, slab pour', qty: -4, by: 'Contractor' }); say = 'A use row was appended.' }
      if (a === 'submit') { task = 'submitted'; say = 'Submitted. The photo keeps the time it was taken (09:41), not the upload time (11:02).' }
      if (a === 'accept') { task = 'accepted'; say = 'Accepted. The contractor sees the result on the same record.' }
      if (a === 'return') { task = 'returned'; say = 'Sent back to the contractor with the same photo evidence attached.' }
      if (a === 'approve' || a === 'decline') {
        const note = (stage.querySelector<HTMLInputElement>('#sl-note')!.value || '').trim()
        if (!note) { say = 'A decision needs a note. Say why.'; view(); stage.querySelector<HTMLInputElement>('#sl-note')!.focus(); return }
        change = { status: a === 'approve' ? 'approved' : 'declined', note }
        say = 'Decision recorded with its note.'
      }
      view()
    }))
    stage.querySelectorAll<HTMLButtonElement>('[data-fix]').forEach((b) => b.addEventListener('click', () => { fixing = Number(b.dataset.fix); view(); stage.querySelector<HTMLInputElement>('[data-fixform] input')!.focus() }))
    stage.querySelector('[data-cancel]')?.addEventListener('click', () => { fixing = null; view() })
    stage.querySelector<HTMLFormElement>('[data-fixform]')?.addEventListener('submit', (e) => {
      e.preventDefault()
      const f = e.target as HTMLFormElement
      const target = rows.find((r) => r.id === Number(f.dataset.fixform))!
      const d = Number((f.elements.namedItem('d') as HTMLInputElement).value)
      add({ kind: 'Correction', what: target.what, qty: d, by: 'Contractor', corrects: target.id, reason: (f.elements.namedItem('why') as HTMLSelectElement).value })
      say = `Row ${seq - 1} was appended. Row ${target.id} is unchanged, and the balance now reads ${bal()} bags.`
      fixing = null; view()
    })
  }
  view()
}
