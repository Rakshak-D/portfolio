// A strip of 8-level paper tape spelling the page's motto, then blank leader that runs off the right-hand edge.
// Hover or focus a column to decode it. The first time the reader reaches it, the end of the roll is punched
// in front of them, column by column, each one dropping its chads; with reduced motion it is simply there.
import { emitChad, reduced } from './chads'

const TEXT = 'SHOW YOUR SOURCE'
const PX = 28
const Y = [14, 30, 46, 80, 96, 112, 128, 144] // channels 1–8
const FEED = 63

const bits = (c: number) => {
  const b = [...Array(7).keys()].map((i) => (c >> i) & 1)
  const ones = b.reduce((a, v) => a + v, 0)
  return [...b, ones % 2] // channel 8 is even parity
}
const feed = (x: number) => `<circle cx="${x + 0.6}" cy="${FEED + 0.8}" r="4" fill="#fff" fill-opacity=".6"/><circle cx="${x}" cy="${FEED}" r="3.1" fill="#14151a"/>`

export default function init(fig: HTMLElement) {
  const tape = fig.querySelector<HTMLElement>('.decode-tape')!
  const read = fig.querySelector<HTMLElement>('[data-read]')!
  const hint = document.querySelector<HTMLElement>('.tape-hint')!
  const touch = matchMedia('(any-pointer: coarse)')
  const instruct = () => {
    hint.textContent = touch.matches
      ? 'Tap a column to read it. Swipe sideways or use the arrow keys to explore.'
      : 'Point to a column or use the left and right arrow keys.'
  }
  touch.addEventListener('change', instruct)
  instruct()
  let punched = 0
  let lead = -1
  let current = -1
  const show = (i: number) => {
    const c = TEXT.charCodeAt(i), b = bits(c)
    current = i
    tape.querySelectorAll<SVGGElement>('.col').forEach((g, k) => g.classList.toggle('on', k === i))
    read.textContent = `${TEXT[i] === ' ' ? 'space' : TEXT[i]} = 0x${c.toString(16).toUpperCase()} = ${b.slice(0, 7).reverse().join('')}, parity bit ${b[7]}`
  }
  /** Draw the tape with enough leader to fill the figure; redrawn only when the figure grows. */
  function draw() {
    const need = Math.max(3, Math.ceil(fig.clientWidth / PX) - TEXT.length + 2)
    if (need <= lead) return
    lead = need
    const W = (TEXT.length + lead) * PX + 20
    const parts: string[] = [`<svg viewBox="0 0 ${W} 164" width="${W}" height="164" aria-hidden="true"><rect x="0" y="0" width="${W}" height="164" fill="#e9e7de"/>`]
    ;[...TEXT].forEach((ch, i) => {
      const x = 20 + i * PX
      const b = bits(ch.charCodeAt(0))
      parts.push(`<g class="col${i < punched ? ' punched' : ''}" data-i="${i}"><rect x="${x - PX / 2 + 2}" y="0" width="${PX - 4}" height="164" fill="transparent"/>${feed(x)}`)
      b.forEach((v, k) => { if (v) parts.push(`<g class="d"><circle cx="${x + 0.8}" cy="${Y[k] + 1}" r="7.2" fill="#fff" fill-opacity=".6"/><circle cx="${x}" cy="${Y[k]}" r="6.2" fill="#14151a"/><circle cx="${x - 1.2}" cy="${Y[k] - 1.4}" r="4" fill="#000" fill-opacity=".5"/></g>`) })
      parts.push('</g>')
    })
    for (let i = 0; i < lead; i++) parts.push(feed(20 + (TEXT.length + i) * PX))
    parts.push('</svg>')
    tape.innerHTML = parts.join('')
    if (current >= 0) show(current)
  }
  draw()
  if (!reduced()) {
    tape.classList.add('unpunched')
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      tape.querySelectorAll<SVGGElement>('.col').forEach((col, i) => setTimeout(() => {
        // A resize may have replaced the SVG since the sequence started.
        punched = i + 1
        col = tape.querySelector<SVGGElement>('[data-i="' + i + '"]')!
        col.classList.add('punched')
        const holes = col.querySelectorAll('.d')
        const box = holes[holes.length - 1]?.getBoundingClientRect()
        if (box && box.right < innerWidth && box.bottom > 0 && box.top < innerHeight) emitChad(box.left + box.width / 2, box.top + box.height / 2, 5, (Math.random() - 0.5) * 70)
      }, i * 70))
      setTimeout(() => { tape.classList.remove('unpunched'); document.dispatchEvent(new Event('tape:punched')) }, TEXT.length * 70 + 150)
    }, { threshold: 0.8 })
    io.observe(tape)
  }
  // Scrolling the tape under a stationary pointer can itself fire pointerover.
  // Only physical pointer movement or a press should replace a key selection.
  let lastX = -1, lastY = -1
  tape.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || (lastX === e.clientX && lastY === e.clientY)) return
    lastX = e.clientX; lastY = e.clientY
    const g = (e.target as Element).closest<SVGGElement>('.col')
    if (g) show(Number(g.dataset.i))
  })
  tape.addEventListener('pointerdown', (e) => {
    lastX = e.clientX; lastY = e.clientY
    const g = (e.target as Element).closest<SVGGElement>('.col')
    if (g) select(Number(g.dataset.i))
  })
  tape.tabIndex = 0
  tape.setAttribute('aria-label', 'Paper tape spelling SHOW YOUR SOURCE. Use the arrow keys to decode a column.')
  tape.setAttribute('role', 'group')
  function select(k: number) {
    show(k)
    const x = 20 + k * PX
    if (x - PX / 2 < tape.scrollLeft) tape.scrollLeft = x - PX / 2
    else if (x + PX / 2 > tape.scrollLeft + tape.clientWidth) tape.scrollLeft = x + PX / 2 - tape.clientWidth
  }
  tape.addEventListener('keydown', (e) => {
    let k = Math.max(current, 0)
    if (e.key === 'ArrowRight') k = Math.min(TEXT.length - 1, k + 1)
    else if (e.key === 'ArrowLeft') k = Math.max(0, k - 1)
    else if (e.key === 'Home') k = 0
    else if (e.key === 'End') k = TEXT.length - 1
    else return
    e.preventDefault(); select(k)
  })
  tape.addEventListener('focus', () => select(Math.max(current, 0)))
  new ResizeObserver(() => {
    draw()
    if (document.activeElement === tape && current >= 0) select(current)
  }).observe(fig)
}
