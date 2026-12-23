// Cuts the two shipped fonts from the full files. Run once after a font update: node scripts/fonts.mjs
import fs from 'node:fs'
import subset from 'subset-font'
const src = 'node_modules/@fontsource-variable/'
const latin = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') + '‘’“”–—…·×−₹éÉ\u00a0'
fs.mkdirSync('src/fonts', { recursive: true })
const jobs = [
  ['anek-latin/files/anek-latin-latin-wdth-normal.woff2', latin, 'anek.woff2', { wdth: { min: 75, max: 125 }, wght: { min: 400, max: 800 } }],
  ['anek-kannada/files/anek-kannada-kannada-wght-normal.woff2', 'ರಕ್ಷಕ', 'anek-kannada.woff2', { wght: 700 }],
]
for (const [from, text, to, variationAxes] of jobs) {
  const out = await subset(fs.readFileSync(src + from), text, { targetFormat: 'woff2', variationAxes })
  fs.writeFileSync('src/fonts/' + to, out)
  console.log(to, out.length)
}
fs.copyFileSync(src + 'anek-latin/LICENSE', 'public/anek-license.txt')
