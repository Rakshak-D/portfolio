// The little discs a punch removes. They fall under gravity, flip, bounce on the bottom edge and fade.
interface Chad { x: number; y: number; vx: number; vy: number; r: number; a: number; va: number; rest: number }

const chads: Chad[] = []
let canvas: HTMLCanvasElement | null = null
let ctx: CanvasRenderingContext2D | null = null
let raf = 0
let last = 0
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function setup() {
  canvas ??= document.getElementById('chads') as HTMLCanvasElement
  ctx ??= canvas.getContext('2d')
  const d = Math.min(devicePixelRatio || 1, 2)
  if (canvas.width !== innerWidth * d || canvas.height !== innerHeight * d) {
    canvas.width = innerWidth * d; canvas.height = innerHeight * d
  }
  ctx!.setTransform(d, 0, 0, d, 0, 0)
}

export function emitChad(x: number, y: number, r: number, vx = 0) {
  if (reduced()) return
  setup()
  chads.push({ x, y, vx: vx + (Math.random() - 0.5) * 70, vy: -60 - Math.random() * 90, r, a: Math.random() * 6, va: (Math.random() - 0.5) * 14, rest: 0 })
  if (chads.length > 80) chads.shift()
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) }
}

function tick(t: number) {
  const dt = Math.max(0, Math.min(0.033, (t - last) / 1000)); last = t
  setup()
  ctx!.clearRect(0, 0, innerWidth, innerHeight)
  const H = innerHeight - (document.querySelector<HTMLElement>('.bottombar')?.offsetHeight ?? 0) // on a phone they settle on top of the bar, not over its labels
  for (let i = chads.length - 1; i >= 0; i--) {
    const c = chads[i]
    c.vy += 2000 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt
    if (c.y > H - c.r) {
      c.y = H - c.r
      if (Math.abs(c.vy) > 160) { c.vy *= -0.3; c.vx *= 0.6; c.va *= 0.5 } else { c.vy = 0; c.vx *= 0.8; c.va *= 0.7; c.rest += dt }
    }
    const fade = c.rest > 1.4 ? 1 - (c.rest - 1.4) / 0.8 : 1
    if (fade <= 0) { chads.splice(i, 1); continue }
    const flip = Math.max(0.12, Math.abs(Math.cos(c.a)))
    ctx!.save(); ctx!.globalAlpha = fade; ctx!.translate(c.x, c.y)
    ctx!.beginPath(); ctx!.ellipse(0, 0, c.r, c.r * flip, 0, 0, 6.2832)
    ctx!.fillStyle = Math.cos(c.a) > 0 ? '#ecebe3' : '#cfccbf'; ctx!.fill()
    ctx!.lineWidth = 1; ctx!.strokeStyle = 'rgba(20,21,26,.35)'; ctx!.stroke()
    ctx!.restore()
  }
  raf = chads.length ? requestAnimationFrame(tick) : 0
}
