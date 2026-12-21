import { initStage } from './stage'
import { initHero } from './hero'
import { initNav, register, mount } from './nav'
import { initTitles } from './titles'
import { initFold } from './fold'
import { initCompanion } from './companion'

initStage()
initHero()
initTitles()
initFold()
initCompanion()

// Each demonstration loads only when its section is near the viewport.
const labs: [string, () => Promise<{ default: (el: HTMLElement) => void }>][] = [
  ['[data-rag]', () => import('./rag')],
  ['[data-north]', () => import('./north')],
  ['[data-cortex]', () => import('./cortex')],
  ['[data-seo]', () => import('./seo')],
  ['[data-punctum]', () => import('./punctum')],
  ['[data-aura]', () => import('./aura')],
  ['[data-slate]', () => import('./slate')],
  ['[data-rhythm]', () => import('./rhythm')],
  ['[data-decode]', () => import('./decode')],
]
const io = new IntersectionObserver(
  (entries) => { for (const e of entries) if (e.isIntersecting) { io.unobserve(e.target); void mount(e.target as HTMLElement) } },
  { rootMargin: '900px 0px' },
)
for (const [sel, load] of labs) {
  const el = document.querySelector<HTMLElement>(sel)
  if (el) { register(el, load); io.observe(el) }
}
initNav()
// The ask dialog and the in-page lab share one engine, loaded on first use.
const askDialog = document.getElementById('ask') as HTMLDialogElement | null
if (askDialog) {
  const show = askDialog.showModal.bind(askDialog)
  askDialog.showModal = () => { import('./ask').then((m) => m.default()); show() }
}
