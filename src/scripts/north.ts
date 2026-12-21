// NORTH POLE lab: a recorded run of the project's council, replayed in the browser.
// Every word below is from the repository's public/recorded.json ("Recorded live, 13 December 2026"). Nothing here calls a model.
// What it shows is the part of the design that can be checked: each elf must cite a numbered line of the letter and
// stay inside the budget, the elves challenge each other, and Santa decides without seeing the visitor's guess.

const LETTER = ['My neighbour Sef feeds everyone on our street.', 'He never sits down to eat himself.', 'He has too many pans.']
const BUDGET = 40

interface Elf { name: string; gift: string; price: number; cite: number; why: string }
const ELVES: Elf[] = [
  { name: 'Bramble', gift: 'Stainless steel lunch pail', price: 25, cite: 2, why: 'Too many pans means he cooks too much. A pail keeps his own meal warm while he feeds the street. Practical and durable.' },
  { name: 'Merry', gift: 'Personalized dining stool', price: 35, cite: 2, why: 'He feeds the whole street but forgets himself. Give him a chair to claim his place. It’s not just wood; it’s permission to stay.' },
  { name: 'Pip', gift: 'Clip on cup holder', price: 12, cite: 2, why: 'He feeds the whole street, so his hands are always full. Clip a drink to his shirt and he can sip while he serves. Genius.' },
]

interface Challenge { from: string; to: string; line: number; question: string; answer: string; outcome: 'concede' | 'hold' }
const CHALLENGES: Challenge[] = [
  { from: 'Merry', to: 'Bramble', line: 2, outcome: 'concede',
    question: 'It is a box, Bramble. He has plates. He has bowls. He has no seat. It is a cold metal coffin for soup.',
    answer: 'You are right. He needs to sit, not just carry. A pail does not make him stay. It is hopeless.' },
  { from: 'Pip', to: 'Merry', line: 3, outcome: 'hold',
    question: 'He has too many pans! He is juggling cast iron. This stool is so heavy he cannot move it to the table!',
    answer: 'Then he eats standing up? No. He must sit. If he cannot move it, he will move his eating to it.' },
  { from: 'Bramble', to: 'Pip', line: 3, outcome: 'concede',
    question: 'He has too many pans. His hands are full of heat. A cup will tip. You have invented a soup explosion.',
    answer: 'Fair point. I will fill it with water and test it. If it spills, I am buying you a mop. Sorry Sef.' },
]

const VERDICT = {
  pick: 'Merry',
  reason: 'You say he feeds the street but never sits. The stool is the only thing that forces him to stop.',
  tradeoff: 'The cup holder was clever, but a spill would have been a mess. The stool is safer for his pride.',
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
type Phase = 'pitch' | 'challenge' | 'verdict'

export default function init(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-stage]')!
  let phase: Phase = 'pitch'
  let backed = ''
  let peek = ''   // the elf whose slip is hovered or focused
  let focusKey = ''

  const conceded = () => (phase === 'pitch' ? new Set<string>() : new Set(CHALLENGES.filter((c) => c.outcome === 'concede').map((c) => c.to)))
  const shownElf = () => peek || backed
  const spentOf = (n: string) => ELVES.find((e) => e.name === n)?.price ?? 0

  function view() {
    const lit = (n: number) => ELVES.filter((e) => e.cite === n && (!shownElf() || e.name === shownElf())).map((e) => e.name)
    const lc = conceded()
    const who = shownElf()
    const spent = spentOf(who)
    stage.innerHTML = `
      <div class="np">
        <div class="np-letter" role="group" aria-label="The letter, with its lines numbered">
          <p class="np-dear">Dear Santa,</p>
          <ol class="np-lines">
            ${LETTER.map((t, i) => {
              const by = lit(i + 1)
              return `<li class="np-line${by.length ? ' lit' : ''}" data-line="${i + 1}"><b>L${i + 1}</b><span>${esc(t)}</span>${by.length ? `<em class="np-by">cited by ${by.join(', ')}</em>` : ''}</li>`
            }).join('')}
          </ol>
          <p class="np-budget">Budget <b>$${BUDGET}</b></p>
          <div class="np-ruler" role="img" aria-label="${who ? `${who}'s gift costs $${spent} of the $${BUDGET} budget` : `A $${BUDGET} budget, one hole per dollar`}">
            <span class="np-holes">${Array.from({ length: BUDGET }, (_, i) => `<i class="${i < spent ? 'p' : ''}"></i>`).join('')}</span>
            <span class="np-scale" aria-hidden="true"><span>$0</span><span>${who ? `$${spent} spent` : 'one hole per dollar'}</span><span>$${BUDGET}</span></span>
          </div>
        </div>
        <div class="np-board">
          <ul class="np-slips" aria-label="${phase === 'pitch' ? 'The three pitches' : 'Back a gift'}">
            ${ELVES.map((e) => {
              const out = lc.has(e.name)
              const stamp = phase === 'pitch' ? '' : out ? 'Conceded' : CHALLENGES.some((c) => c.to === e.name && c.outcome === 'hold') ? 'Held' : ''
              const won = phase === 'verdict' && e.name === VERDICT.pick
              return `<li><button type="button" class="np-slip${out ? ' out' : ''}${won ? ' won' : ''}" data-elf="${e.name}" aria-pressed="${backed === e.name}" aria-describedby="np-why-${e.name}">
                <span class="np-head"><span class="np-name">${e.name}</span><span class="np-price">$${e.price}</span></span>
                <span class="np-gift">${esc(e.gift)}</span>
                <span class="np-why" id="np-why-${e.name}">${esc(e.why)}</span>
                <span class="np-foot"><span>cites L${e.cite}</span>${backed === e.name ? '<span class="np-backed">your pick</span>' : ''}${stamp ? `<span class="np-stamp">${stamp}</span>` : ''}${won ? '<span class="np-stamp np-chosen">Santa’s pick</span>' : ''}</span>
              </button></li>`
            }).join('')}
          </ul>
          ${phase === 'pitch' ? `
            <p class="np-hint">Each elf has to cite a numbered line of the letter and stay under $${BUDGET}. Hover or focus a slip to see the line and the price. Press one to back it.</p>
            <div class="np-actions"><button type="button" class="np-go" data-act="challenge">Let them challenge each other</button></div>` : ''}
          ${phase !== 'pitch' ? `
            <ol class="np-talk" aria-label="The challenges">
              ${CHALLENGES.map((c) => `<li class="np-ex ${c.outcome}"><p class="np-q"><b>${c.from}</b> to <b>${c.to}</b>, on L${c.line}: “${esc(c.question)}”</p><p class="np-a"><b>${c.to}</b>: “${esc(c.answer)}” <span class="np-out">${c.outcome === 'concede' ? 'concedes' : 'holds'}</span></p></li>`).join('')}
            </ol>` : ''}
          ${phase === 'challenge' ? `
            <div class="np-actions">
              <button type="button" class="np-go" data-act="verdict" ${backed ? '' : 'aria-disabled="true"'}>Break the seal</button>
              <p class="np-hint" data-need>${backed ? 'Santa decides without seeing your pick.' : 'Back one gift first. Press its slip.'}</p>
            </div>` : ''}
          ${phase === 'verdict' ? `
            <div class="np-verdict" role="status">
              <p class="np-santa"><b>Santa chose ${VERDICT.pick}’s ${esc(ELVES.find((e) => e.name === VERDICT.pick)!.gift.toLowerCase())}.</b></p>
              <p>${esc(VERDICT.reason)} ${esc(VERDICT.tradeoff)}</p>
              <p class="np-match">${backed === VERDICT.pick ? `You backed ${backed} too.` : `You backed ${backed}. Santa weighed the debate and chose differently.`} Santa decides independently of the visitor’s prediction.</p>
            </div>
            <div class="np-actions"><button type="button" class="np-go quiet" data-act="again">Read the letter again</button></div>` : ''}
        </div>
      </div>
      <p class="np-note">A replay of one real run from 13 December 2026. This page calls no model; the live app does, so its runs differ.</p>`
    if (focusKey) { stage.querySelector<HTMLElement>(`[data-elf="${focusKey}"], [data-act="${focusKey}"]`)?.focus({ preventScroll: true }); focusKey = '' }
  }

  stage.addEventListener('click', (e) => {
    const t = e.target as HTMLElement
    const slip = t.closest<HTMLElement>('[data-elf]')
    const act = t.closest<HTMLElement>('[data-act]')
    if (slip) { backed = backed === slip.dataset.elf ? '' : slip.dataset.elf!; focusKey = slip.dataset.elf!; view(); return }
    if (!act) return
    const a = act.dataset.act
    if (a === 'challenge') { phase = 'challenge'; focusKey = 'verdict'; view() }
    else if (a === 'verdict') { if (!backed) { stage.querySelector<HTMLElement>('.np-slip')?.focus(); return } phase = 'verdict'; focusKey = 'again'; view() }
    else if (a === 'again') { phase = 'pitch'; backed = ''; peek = ''; focusKey = 'Bramble'; view() }
  })
  // the slip under the pointer or focus lights the line it cites and fills the budget ruler; nothing else is re-rendered
  const setPeek = (n: string) => {
    if (n === peek) return
    peek = n
    updateOnly()
  }
  stage.addEventListener('pointerover', (e) => {
    const pe = e as PointerEvent
    if (pe.pointerType !== 'mouse') return
    // a layout change under a resting pointer makes some browsers fire pointerover without any movement; while a slip has keyboard focus, that is not a choice
    if (pe.movementX === 0 && pe.movementY === 0 && document.activeElement?.closest('[data-elf]')) return
    setPeek((e.target as HTMLElement).closest<HTMLElement>('[data-elf]')?.dataset.elf || '')
  })
  stage.addEventListener('pointerleave', () => { if (peek) setPeek('') })
  stage.addEventListener('focusin', (e) => { const n = (e.target as HTMLElement).closest<HTMLElement>('[data-elf]')?.dataset.elf; if (n && n !== peek) { peek = n; focusKey = ''; updateOnly() } })
  stage.addEventListener('focusout', (e) => { const rel = (e as FocusEvent).relatedTarget as HTMLElement | null; if (!rel || !stage.contains(rel)) { peek = ''; updateOnly() } })

  /** Light the cited lines and the ruler without replacing the focused slip. */
  function updateOnly() {
    const who = shownElf(), spent = spentOf(who)
    stage.querySelectorAll<HTMLElement>('.np-line').forEach((li) => {
      const n = Number(li.dataset.line)
      const by = ELVES.filter((e) => e.cite === n && (!who || e.name === who)).map((e) => e.name)
      li.classList.toggle('lit', by.length > 0)
      let em = li.querySelector('.np-by')
      if (by.length) { if (!em) { em = document.createElement('em'); em.className = 'np-by'; li.append(em) } em.textContent = 'cited by ' + by.join(', ') } else em?.remove()
    })
    stage.querySelectorAll('.np-holes i').forEach((h, i) => h.classList.toggle('p', i < spent))
    const scale = stage.querySelector('.np-scale span:nth-child(2)'); if (scale) scale.textContent = who ? `$${spent} spent` : 'one hole per dollar'
    stage.querySelector('.np-ruler')?.setAttribute('aria-label', who ? `${who}'s gift costs $${spent} of the $${BUDGET} budget` : `A $${BUDGET} budget, one hole per dollar`)
  }

  view()
}
