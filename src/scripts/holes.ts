// Shared "punched paper" renderer. Holes are really cut (destination-out), so whatever is
// painted behind the canvas, the fixed substrate, shows through them.

export const dpr = () => Math.min(window.devicePixelRatio || 1, 2)

export interface Hole { x: number; y: number; r: number }

/** Match the backing store to the CSS box. Returns CSS-pixel size. */
export function fit(c: HTMLCanvasElement) {
  const r = c.getBoundingClientRect()
  const d = dpr()
  const w = Math.max(1, Math.round(r.width * d))
  const h = Math.max(1, Math.round(r.height * d))
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
  return { w: r.width, h: r.height, d }
}

const shadeCache = new Map<number, HTMLCanvasElement>()
/** Pre-rendered inner shadow (paper thickness) for a hole of radius r. */
export function shade(r: number, d: number) {
  const key = Math.round(r * 4) * 1000 + Math.round(d * 100) // a number, not a string: this runs once per hole per frame
  let s = shadeCache.get(key)
  if (s) return s
  const size = Math.ceil((r * 2 + 2) * d)
  s = document.createElement('canvas')
  s.width = s.height = size
  const g = s.getContext('2d')!
  g.scale(d, d)
  const c = r + 1
  g.beginPath(); g.arc(c, c, r, 0, 6.2832); g.clip()
  const gr = g.createLinearGradient(c - r, c - r, c + r * 0.55, c + r * 0.55)
  gr.addColorStop(0, 'rgba(0,0,0,.68)'); gr.addColorStop(0.62, 'rgba(0,0,0,0)')
  g.fillStyle = gr; g.fillRect(0, 0, c * 2, c * 2)
  const lit = g.createLinearGradient(c + r, c + r, c, c)
  lit.addColorStop(0, 'rgba(255,255,255,.32)'); lit.addColorStop(0.2, 'rgba(255,255,255,0)')
  g.fillStyle = lit; g.fillRect(0, 0, c * 2, c * 2)
  shadeCache.set(key, s)
  return s
}

const guidePaths = new WeakMap<NonNullable<PaperOpts["guides"]>, Path2D>()
let grain: HTMLCanvasElement | null = null
function grainTile() {
  if (grain) return grain
  grain = document.createElement('canvas'); grain.width = grain.height = 128
  const g = grain.getContext('2d')!
  const im = g.createImageData(128, 128)
  for (let i = 0; i < im.data.length; i += 4) {
    const v = Math.random()
    im.data[i] = 70; im.data[i + 1] = 60; im.data[i + 2] = 40; im.data[i + 3] = v < 0.5 ? 0 : v * 14
  }
  g.putImageData(im, 0, 0)
  return grain
}

export interface PaperOpts {
  paper?: string
  guides?: { x: number; y: number }[]
  grainOffset?: [number, number]
  /** Direction the lit rim of each hole faces (away from the light). Default: lit from the upper left. */
  light?: [number, number]
}

/** Draw a sheet of paper with the given holes cut through it. ctx must be scaled by dpr. */
export function punch(ctx: CanvasRenderingContext2D, w: number, h: number, holes: Hole[], o: PaperOpts = {}) {
  const d = dpr()
  ctx.save()
  ctx.setTransform(d, 0, 0, d, 0, 0)
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = o.paper ?? '#e9e7de'
  ctx.fillRect(0, 0, w, h)
  const pat = ctx.createPattern(grainTile(), 'repeat')
  if (pat) {
    ctx.save(); ctx.translate(o.grainOffset?.[0] ?? 0, o.grainOffset?.[1] ?? 0)
    ctx.fillStyle = pat; ctx.fillRect(-256, -256, w + 512, h + 512); ctx.restore()
  }
  if (o.guides?.length) {
    ctx.fillStyle = 'rgba(20,21,26,.2)'
    let path = guidePaths.get(o.guides)
    if (!path) {
      path = new Path2D()
      for (const g of o.guides) { path.moveTo(g.x + 0.9, g.y); path.arc(g.x, g.y, 0.9, 0, 6.2832) }
      guidePaths.set(o.guides, path)
    }
    ctx.fill(path)
  }
  const live = holes.length && holes.every((q) => q.r > 0.35) ? holes : holes.filter((q) => q.r > 0.35)
  // 1 · rims on the paper (lit on the side away from the light, shaded on the side toward it)
  const lx = o.light ? o.light[0] : 0.61, ly = o.light ? o.light[1] : 0.79
  ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.beginPath()
  for (const q of live) { const r = q.r + 0.5; ctx.moveTo(q.x + lx + r, q.y + ly); ctx.arc(q.x + lx, q.y + ly, r, 0, 6.2832) }
  ctx.fill()
  ctx.fillStyle = 'rgba(70,55,30,.2)'; ctx.beginPath()
  for (const q of live) { const r = q.r + 0.6; ctx.moveTo(q.x - lx * 0.86 + r, q.y - ly * 0.89); ctx.arc(q.x - lx * 0.86, q.y - ly * 0.89, r, 0, 6.2832) }
  ctx.fill()
  // 2 · cut
  ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.beginPath()
  for (const q of live) { ctx.moveTo(q.x + q.r, q.y); ctx.arc(q.x, q.y, q.r, 0, 6.2832) }
  ctx.fill()
  ctx.globalCompositeOperation = 'source-over'
  // 3 · wall shadow inside each hole
  for (const q of live) if (q.r > 1.4) ctx.drawImage(shade(q.r, d), q.x - q.r - 1, q.y - q.r - 1, q.r * 2 + 2, q.r * 2 + 2)
  ctx.restore()
}

/** Hex-staggered grid cell centres covering w×h. */
export function hexGrid(w: number, h: number, pitch: number) {
  const dy = pitch * 0.866
  const cols = Math.floor(w / pitch)
  const rows = Math.floor(h / dy)
  const pts: { x: number; y: number; i: number; j: number }[] = []
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      pts.push({ x: pitch / 2 + i * pitch + (j % 2 ? pitch / 2 : 0), y: dy / 2 + j * dy, i, j })
  return { pts, cols, rows, dy }
}
