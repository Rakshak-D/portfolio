// CORTEX lab: a synthetic budget-allocation problem that exercises the same ideas as the solver.
// Everything here is invented. What it borrows from CORTEX is the model of the problem:
//  · only records published by the decision date exist, and an unresolved outcome is unknown, not zero;
//  · a quality limit is tested against the worst case (failures + unresolved) / fixed cohort;
//  · overlapping bookings cannot both be bought, and shared caps are in whole cents;
//  · a budget is a maximum, and the exact search may leave money unspent.
// All arithmetic is on integers (cents and cohort counts); fractions are shown reduced.

interface Opt {
  id: string; name: string; cents: number; slots: number[]; blurb: string
  divisible?: boolean
  n: number                       // fixed cohort size (a comparable earlier booking)
  r: number[]                     // outcomes resolved in week 1..8
  q: number[]                     // of those, qualifying
  f: number[]                     // of those, quality failures
}

const WEEKS = 6
const OPTS: Opt[] = [
  { id: 'radio', name: 'Morning radio', cents: 320000, slots: [1, 2], blurb: 'Weeks 1 and 2', n: 120, r: [10, 18, 22, 20, 16, 12, 8, 4], q: [3, 5, 7, 7, 5, 4, 3, 1], f: [1, 1, 2, 2, 1, 1, 1, 0] },
  { id: 'shelter', name: 'Transit shelters', cents: 540000, slots: [2, 3, 4], blurb: 'Weeks 2 to 4', n: 90, r: [6, 10, 14, 14, 12, 10, 8, 6], q: [1, 2, 4, 5, 5, 4, 3, 3], f: [0, 1, 1, 2, 2, 2, 2, 1] },
  { id: 'podcast', name: 'Podcast read', cents: 180000, slots: [3], blurb: 'Week 3', n: 60, r: [8, 12, 12, 10, 8, 4, 2, 1], q: [2, 4, 5, 4, 3, 2, 1, 0], f: [0, 0, 1, 0, 1, 0, 0, 0] },
  { id: 'news', name: 'Local newsletter', cents: 120000, slots: [4, 5], blurb: 'Weeks 4 and 5', n: 50, r: [10, 12, 10, 6, 4, 2, 1, 0], q: [3, 4, 3, 2, 1, 1, 0, 0], f: [1, 1, 0, 1, 0, 0, 0, 0] },
  { id: 'board', name: 'Billboard', cents: 600000, slots: [5, 6], blurb: 'Weeks 5 and 6', n: 150, r: [5, 8, 12, 18, 22, 24, 20, 14], q: [1, 2, 3, 5, 7, 8, 7, 5], f: [0, 1, 1, 2, 3, 3, 2, 2] },
  { id: 'search', name: 'Search ads', cents: 250000, slots: [], blurb: 'Any amount up to $2,500', divisible: true, n: 100, r: [20, 30, 20, 12, 8, 5, 3, 1], q: [8, 14, 10, 6, 4, 3, 1, 0], f: [1, 1, 1, 1, 0, 0, 0, 0] },
]
const CAP_MEMBERS = new Set(['shelter', 'news', 'board'])
const CAP_CENTS = 900000          // shared ceiling on outdoor and print
const VALUE = 12000, INCENTIVE = 1500   // cents per qualifying outcome
const STEP = 5000                 // the lab steps search spend in $50; CORTEX works in single cents

const sum = (a: number[], to: number) => a.slice(0, to).reduce((x, y) => x + y, 0)
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
const frac = (n: number, d: number) => { const g = gcd(Math.abs(n), d) || 1; return d / g === 1 ? `${n / g}` : `${n / g}/${d / g}` }
const usd = (c: number) => (c < 0 ? '−' : '') + '$' + (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

interface Known { q: number; f: number; u: number; n: number }
const known = (o: Opt, week: number): Known => ({ q: sum(o.q, week), f: sum(o.f, week), u: o.n - sum(o.r, week), n: o.n })
const worstPassed = (k: Known, limit: number) => (k.f + k.u) * 100 <= limit * k.n

interface Pick { id: string; cents: number }
interface Plan { picks: Pick[]; spend: number; outcomesScaled: number; net: number; broken: string[] }

export default function init(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-stage]')!
  let week = 8, budget = 1500000, limit = 20, goal: 'volume' | 'net' = 'volume', sel = 'radio'
  const lanes = OPTS.map((o) => o.id)

  stage.innerHTML = `
    <div class="cx-controls">
      <label class="cx-ctl"><span>Decision date <b data-o="week"></b></span><input type="range" id="cx-week" min="3" max="8" step="1" /></label>
      <label class="cx-ctl"><span>Budget ceiling <b data-o="budget"></b></span><input type="range" id="cx-budget" min="400000" max="2000000" step="50000" /></label>
      <label class="cx-ctl"><span>Worst-case failure limit <b data-o="limit"></b></span><input type="range" id="cx-limit" min="10" max="35" step="1" /></label>
      <div class="cx-ctl"><span>Goal</span>
        <div class="seg" role="radiogroup" aria-label="Goal">
          <button type="button" role="radio" aria-checked="true" data-goal="volume">Most outcomes</button>
          <button type="button" role="radio" aria-checked="false" data-goal="net">Net value</button>
        </div>
      </div>
    </div>
    <p class="cx-say" data-say aria-live="polite"></p>
    <ol class="cx-rows" data-rows aria-label="Placements. Choose one to see its arithmetic."></ol>
    <div class="cx-plans" data-plans></div>
    <div class="cx-math" data-math aria-live="polite"></div>`

  const $ = <T extends HTMLElement>(s: string) => stage.querySelector<T>(s)!
  const week$ = $<HTMLInputElement>('#cx-week'), budget$ = $<HTMLInputElement>('#cx-budget'), limit$ = $<HTMLInputElement>('#cx-limit')
  week$.value = String(week); budget$.value = String(budget); limit$.value = String(limit)

  /** Exact search: every subset of the five fixed bookings, then the search spend in steps. */
  function solve(w: number): { plan: Plan; why: Map<string, string> } {
    const why = new Map<string, string>()
    const eligible = OPTS.filter((o) => {
      const ok = worstPassed(known(o, w), limit)
      if (!ok) { const k = known(o, w); why.set(o.id, `Held: worst case ${frac(k.f + k.u, k.n)} = ${(((k.f + k.u) / k.n) * 100).toFixed(1)}% is above ${limit}%`) }
      return ok
    })
    const fixed = eligible.filter((o) => !o.divisible)
    const search = eligible.find((o) => o.divisible)
    let best: { picks: Pick[]; obj: number; spend: number } | null = null
    const per = (o: Opt) => { const k = known(o, w); return k.q * (goal === 'volume' ? 1 : VALUE - INCENTIVE) }
    for (let mask = 0; mask < 1 << fixed.length; mask++) {
      const chosen = fixed.filter((_, i) => mask & (1 << i))
      const slots = chosen.flatMap((o) => o.slots)
      if (new Set(slots).size !== slots.length) continue
      const cap = chosen.filter((o) => CAP_MEMBERS.has(o.id)).reduce((a, o) => a + o.cents, 0)
      if (cap > CAP_CENTS) continue
      const spend = chosen.reduce((a, o) => a + o.cents, 0)
      if (spend > budget) continue
      // objective is scaled by the search cohort's price so everything stays an integer
      const base = chosen.reduce((a, o) => a + per(o) * 250000 - (goal === 'net' ? o.cents * 250000 : 0), 0)
      let bestQ = 0, bestVal = base
      if (search) {
        const k = known(search, w)
        for (let c = STEP; c <= Math.min(search.cents, budget - spend); c += STEP) {
          const gain = c * k.q * (goal === 'volume' ? 1 : VALUE - INCENTIVE) - (goal === 'net' ? c * 250000 : 0)
          if (base + gain > bestVal) { bestVal = base + gain; bestQ = c }
        }
      }
      const picks = chosen.map((o) => ({ id: o.id, cents: o.cents }))
      if (bestQ) picks.push({ id: 'search', cents: bestQ })
      const tot = spend + bestQ
      if (!best || bestVal > best.obj || (bestVal === best.obj && tot < best.spend)) best = { picks, obj: bestVal, spend: tot }
    }
    const plan = score(best ? best.picks : [], w)
    // say why each option that is not in the plan is not there
    for (const o of OPTS) {
      if (why.has(o.id) || plan.picks.some((p) => p.id === o.id)) continue
      const clash = plan.picks.map((p) => OPTS.find((x) => x.id === p.id)!).find((c) => c.slots.some((s) => o.slots.includes(s)))
      if (clash) why.set(o.id, `Left out: shares a week with ${clash.name}`)
      else if (CAP_MEMBERS.has(o.id) && plan.picks.filter((p) => CAP_MEMBERS.has(p.id)).reduce((a, p) => a + p.cents, 0) + o.cents > CAP_CENTS) why.set(o.id, 'Left out: would pass the $9,000 outdoor and print ceiling')
      else if (plan.spend + (o.divisible ? STEP : o.cents) > budget) why.set(o.id, 'Left out: would pass the budget ceiling')
      else why.set(o.id, goal === 'net' ? 'Left out: its confirmed outcomes do not repay its cost' : 'Left out: a better combination exists')
    }
    return { plan, why }
  }

  /** Greedy by confirmed outcomes per dollar, the way a spreadsheet would do it. Looks at nothing else. */
  function naive(w: number): Plan {
    const ranked = [...OPTS].sort((a, b) => known(b, w).q * a.cents - known(a, w).q * b.cents)
    const picks: Pick[] = []
    let spend = 0
    for (const o of ranked) {
      const k = known(o, w)
      if (goal === 'net' && k.q * (VALUE - INCENTIVE) <= o.cents) continue
      const c = o.divisible ? Math.min(o.cents, Math.floor((budget - spend) / STEP) * STEP) : o.cents
      if (c <= 0 || spend + c > budget) continue
      picks.push({ id: o.id, cents: c }); spend += c
    }
    return score(picks, w)
  }

  /** Score a plan and list every rule it breaks, judged by the rules the exact search obeys. */
  function score(picks: Pick[], w: number): Plan {
    let outcomesScaled = 0, spend = 0
    const broken: string[] = []
    for (const p of picks) {
      const o = OPTS.find((x) => x.id === p.id)!
      const k = known(o, w)
      spend += p.cents
      outcomesScaled += o.divisible ? p.cents * k.q : k.q * 250000
      if (!worstPassed(k, limit)) broken.push(`${o.name}: worst case ${(((k.f + k.u) / k.n) * 100).toFixed(1)}% is above ${limit}%`)
    }
    const used = new Map<number, string>()
    for (const p of picks) for (const s of OPTS.find((x) => x.id === p.id)!.slots) {
      if (used.has(s)) broken.push(`Week ${s} is sold twice: ${used.get(s)} and ${OPTS.find((x) => x.id === p.id)!.name}`)
      else used.set(s, OPTS.find((x) => x.id === p.id)!.name)
    }
    const cap = picks.filter((p) => CAP_MEMBERS.has(p.id)).reduce((a, p) => a + p.cents, 0)
    if (cap > CAP_CENTS) broken.push(`Outdoor and print total ${usd(cap)} passes the ${usd(CAP_CENTS)} ceiling`)
    if (spend > budget) broken.push(`Spend ${usd(spend)} passes the ${usd(budget)} budget`)
    return { picks, spend, outcomesScaled, net: 0, broken }
  }

  const outcomesOf = (p: Plan) => p.outcomesScaled / 250000
  const netOf = (p: Plan) => Math.round(p.outcomesScaled * (VALUE - INCENTIVE) / 250000) - p.spend

  function render() {
    $('[data-o="week"]').textContent = `end of week ${week}`
    $('[data-o="budget"]').textContent = usd(budget)
    $('[data-o="limit"]').textContent = `${limit}%`
    const { plan, why } = solve(week)
    const nv = naive(week)
    const inExact = new Set(plan.picks.map((p) => p.id)), inNaive = new Set(nv.picks.map((p) => p.id))
    const rows = $('[data-rows]')
    rows.innerHTML = OPTS.map((o) => {
      const k = known(o, week)
      const wpct = ((k.f + k.u) / k.n) * 100
      const status = inExact.has(o.id) ? `In the plan: ${usd(plan.picks.find((p) => p.id === o.id)!.cents)}` : why.get(o.id) || ''
      const cells = Array.from({ length: WEEKS }, (_, i) => `<i class="${o.slots.includes(i + 1) ? 'on' : ''}"><span class="sr">${o.slots.includes(i + 1) ? `week ${i + 1} booked` : ''}</span></i>`).join('')
      return `<li class="cx-row ${inExact.has(o.id) ? 'in' : ''} ${why.get(o.id)?.startsWith('Held') ? 'held' : ''}">
        <button type="button" data-id="${o.id}" aria-pressed="${sel === o.id}">
          <span class="nm">${o.name}<small>${o.blurb}${o.divisible ? '' : ' · ' + usd(o.cents)}</small></span>
          <span class="wk" aria-hidden="true">${cells}</span>
          <span class="bar" role="img" aria-label="${o.name}: ${k.f} confirmed failures, ${k.u} unresolved, of a cohort of ${k.n}. Worst case ${wpct.toFixed(1)} percent, limit ${limit} percent.">
            <i class="f" style="width:${(k.f / k.n) * 100}%"></i><i class="u" style="width:${(k.u / k.n) * 100}%"></i><i class="lim" style="left:${limit}%"></i>
          </span>
          <span class="st">${status}<span class="tag" aria-hidden="true">${inNaive.has(o.id) ? '<em class="nv">greedy</em>' : ''}${inExact.has(o.id) ? '<em class="ex">exact</em>' : ''}</span></span>
        </button></li>`
    }).join('')
    const card = (title: string, p: Plan, cls: string) => `<section class="cx-plan ${cls}"><h4>${title}</h4>
      <p class="num">${usd(p.spend)} <small>spent</small> · ${(outcomesOf(p)).toFixed(1)} <small>confirmed outcomes</small> · ${usd(netOf(p))} <small>net</small></p>
      ${p.broken.length ? `<ul class="bad">${p.broken.map((b) => `<li>${b}</li>`).join('')}</ul>` : '<p class="good">Every rule holds.</p>'}</section>`
    $('[data-plans]').innerHTML = card('Greedy by outcomes per dollar', nv, 'nv') + card('Exact search under the rules', plan, 'ex')
    const unspent = budget - plan.spend
    $('[data-say]').textContent = `On the evidence known at the end of week ${week}, the exact plan spends ${usd(plan.spend)} of ${usd(budget)}${unspent > 0 ? ` and leaves ${usd(unspent)} unspent because nothing else is allowed or worth buying` : ''}. The greedy plan breaks ${nv.broken.length} rule${nv.broken.length === 1 ? '' : 's'}.`
    mathFor(sel)
  }

  function mathFor(id: string) {
    const o = OPTS.find((x) => x.id === id)!
    const k = known(o, week)
    const cents = o.divisible ? 250000 : o.cents
    $('[data-math]').innerHTML = `<h4>${o.name}: the arithmetic</h4>
      <dl>
        <dt>Cohort</dt><dd>${k.n} fixed · ${k.f} failed · ${k.u} unresolved · ${k.n - k.f - k.u} resolved without failing</dd>
        <dt>Worst case</dt><dd>(${k.f} + ${k.u}) / ${k.n} = ${frac(k.f + k.u, k.n)} = ${(((k.f + k.u) / k.n) * 100).toFixed(2)}% ${worstPassed(k, limit) ? 'passes' : 'fails'} ${limit}%. Observed alone it would be ${frac(k.f, k.n)} = ${((k.f / k.n) * 100).toFixed(2)}%.</dd>
        <dt>Cost per outcome</dt><dd>${k.q ? `${usd(cents)} / ${k.q} = ${frac(cents, k.q)} cents ≈ ${usd(Math.round(cents / k.q))}` : 'no confirmed outcome yet, so unavailable (not zero)'}</dd>
        <dt>Net value</dt><dd>${k.q} × (${usd(VALUE)} − ${usd(INCENTIVE)}) − ${usd(cents)} = ${usd(k.q * (VALUE - INCENTIVE) - cents)}</dd>
      </dl>`
  }

  week$.addEventListener('input', () => { week = Number(week$.value); render() })
  budget$.addEventListener('input', () => { budget = Number(budget$.value); render() })
  limit$.addEventListener('input', () => { limit = Number(limit$.value); render() })
  stage.querySelectorAll<HTMLButtonElement>('[data-goal]').forEach((b) => b.addEventListener('click', () => {
    goal = b.dataset.goal as 'volume' | 'net'
    stage.querySelectorAll('[data-goal]').forEach((x) => x.setAttribute('aria-checked', String(x === b)))
    render()
  }))
  $('[data-rows]').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-id]')
    if (!b) return
    sel = b.dataset.id!
    stage.querySelectorAll('.cx-row button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
    mathFor(sel)
  })
  void lanes
  render()
  evidence(root.closest<HTMLElement>('.chapter'))
}

/** The five evidence kinds: choosing one dims every ledger line that is not that kind. */
function evidence(ch: HTMLElement | null) {
  const box = ch?.querySelector<HTMLElement>('[data-evidence]')
  if (!box) return
  const btns = [...box.querySelectorAll<HTMLButtonElement>('[data-ev]')]
  const rows = [...box.querySelectorAll<HTMLElement>('.cx-ledger li')]
  btns.forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true'
    btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b && on)))
    if (on) box.setAttribute('data-on', b.dataset.ev!); else box.removeAttribute('data-on')
    rows.forEach((r) => r.classList.toggle('on', on && r.dataset.k === b.dataset.ev))
  }))
}
