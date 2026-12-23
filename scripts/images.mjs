// Draws the icons and the social card from the same shapes as the site. Run after changing the word or its colours:
//   node scripts/images.mjs   (needs Node 24, which reads the TypeScript files directly)
import fs from 'node:fs'
import sharp from 'sharp'
import { no, still } from '../src/lib/shapes.ts'
import { INKS } from '../src/lib/scenes.ts'
const k = INKS.cover
const art = (w, h, box) => {
  const p = still(no(box, 'side'))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${k.ground}"/><clipPath id="c"><path d="${p.a}"/><path d="${p.c}"/></clipPath><path d="${p.a}${p.c}" fill="${k.a}"/><path d="${p.b}" fill="${k.b}"/><path d="${p.b}" fill="${k.x}" clip-path="url(#c)"/><path d="${p.o}" fill="${k.o}" fill-rule="evenodd"/></svg>`
}
fs.writeFileSync('public/favicon.svg', art(64, 64, { x: 3, y: 16, w: 58, h: 32 }))
await sharp(Buffer.from(art(64, 64, { x: 2, y: 16, w: 60, h: 32 })), { density: 288 }).resize(32, 32).png().toFile('public/favicon-32.png')
await sharp(Buffer.from(art(180, 180, { x: 16, y: 40, w: 148, h: 100 }))).png().toFile('public/apple-touch-icon.png')
await sharp(Buffer.from(art(1200, 630, { x: 48, y: 48, w: 1104, h: 534 }))).png({ palette: true }).toFile('public/no.png')
// lighter copies of the screenshots for the notes panel; the originals stay as the link targets
const phones = ['punctum-day.png', 'punctum-roll.png', 'punctum-points.png', 'rag-android.png']
for (const f of ['reader.png', 'north-pole.jpg', 'report.png', 'day.png', 'hackerrank-orchestrate-certificate.png', 'punctum-widget-disc.png', 'punctum-widget-tape.png', ...phones])
  await sharp('public/screens/' + f).resize({ width: phones.includes(f) ? 480 : 1200, withoutEnlargement: true }).webp({ quality: 80 }).toFile('public/screens/' + f.replace(/\.\w+$/, '.webp'))
console.log('icons and social card written')
