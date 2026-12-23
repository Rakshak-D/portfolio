import type { Box, Pose } from '../lib/shapes.ts'
import type { Feel, Stage } from './stage.ts'

/** What a machine is given to work with. */
export interface Ctx {
  el: HTMLElement                              // its section
  marks: HTMLElement                           // absolutely positioned labels and handles, in stage pixels
  extra: SVGGElement                           // its own drawing, above the ring and below the overlap
  stage: Stage
  zone(): Box                                  // the area the layout left free
  here(): boolean                              // its poster is showing and no NO is up
  size(): { w: number; h: number; top: number; bottom: number }
  reduced(): boolean
  /** One line under the headline of the controls; announced politely. */
  say(text: string): void
  /** The whole point. The shapes slam into the word, the reason appears, and then `after` runs. */
  refuse(why: string, after?: () => void): void
  pose(feel?: Feel): void                      // ask the machine for its pose again and go there
  interrupt(): void                         // discard pending results when a new interaction starts
  later(ms: number, fn: () => void): void      // a timer that dies when the visitor leaves
}
export interface Toy {
  pose(): Pose
  layout?(): void                              // place labels and extras; runs on entry, on resize and after changes
  act(key: string): void                       // a button with data-act was pressed
  reset(): void                                // the visitor left: forget everything
}

export const svgEl = <T extends SVGElement>(tag: string, attrs: Record<string, string | number>, into?: Element) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag) as T
  for (const k in attrs) e.setAttribute(k, String(attrs[k]))
  into?.append(e)
  return e
}
export const put = (e: HTMLElement, x: number, y: number, w?: number, h?: number, rot = 0) => {
  e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` + (rot ? ` rotate(${rot}rad)` : '')
  if (w !== undefined) e.style.width = `${w.toFixed(1)}px`
  if (h !== undefined) e.style.height = `${h.toFixed(1)}px`
}
export interface Drag { cancel?(): void; start?(x: number, y: number): void; move(x: number, y: number): void; end(x: number, y: number, moved: boolean): void }
let active: (() => void) | undefined
export const cancelDrag = () => active?.()
/** Pointer dragging in stage pixels. Returns a function that lets go. */
export function drag(el: HTMLElement, on: Drag) {
  let id = -1, x0 = 0, y0 = 0, moved = false
  const at = (e: PointerEvent) => { const r = document.getElementById('app')!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const }
  el.addEventListener('pointerdown', (e) => {
    if (e.button || active || !e.isPrimary || el.closest(".no, [inert]")) return
    active = cancel
    id = e.pointerId; el.setPointerCapture(id); moved = false
    const [x, y] = at(e); x0 = x; y0 = y; el.classList.add('held'); on.start?.(x, y)
  })
  el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const [x, y] = at(e); if (Math.hypot(x - x0, y - y0) > 5) moved = true; if (moved) on.move(x, y) })
  function drop() {
    if (id === -1) return
    const pointer = id
    id = -1; active = undefined; el.classList.remove('held')
    if (el.hasPointerCapture(pointer)) el.releasePointerCapture(pointer)
  }
  function cancel() { drop(); on.cancel?.() }
  el.addEventListener('pointerup', (e) => {
    if (e.pointerId !== id) return
    drop()
    const [x, y] = at(e); on.end(x, y, moved)
  })
  for (const event of ['pointercancel', 'lostpointercapture'] as const) {
    el.addEventListener(event, (e) => { if (e.pointerId === id) cancel() })
  }
  return drop
}
