// Composes a folder of screenshots into numbered contact sheets for review.
//   node tests/visual/sheet.mjs <indir> <outprefix> [perSheet=8] [cols=4] [cellW=420]
import { chromium } from 'playwright'
import { readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
const [, , dir, prefix, per = '8', cols = '4', cellW = '420'] = process.argv
const files = (await readdir(dir)).filter((f) => f.endsWith('.png')).sort()
const b = await chromium.launch({ channel: 'chrome' })
const abs = path.resolve(dir).replace(/\\/g, '/')
for (let s = 0; s * +per < files.length; s++) {
  const part = files.slice(s * +per, (s + 1) * +per)
  const p = await b.newPage({ viewport: { width: +cols * (+cellW + 10) + 10, height: 400 } })
  const htmlFile = path.resolve(`${prefix}-${s}.html`)
  await writeFile(htmlFile, `<body style="margin:0;background:#333;font:11px monospace;color:#fff"><div style="display:grid;grid-template-columns:repeat(${cols},${cellW}px);gap:10px;padding:10px">${part.map((f) => `<div><div>${f}</div><img style="width:${cellW}px;display:block;border:1px solid #888" src="file:///${abs}/${f}"></div>`).join('')}</div></body>`)
  await p.goto('file:///' + htmlFile.replace(/\\/g, '/'))
  await p.waitForTimeout(600)
  await p.screenshot({ path: `${prefix}-${String(s).padStart(2, '0')}.png`, fullPage: true })
  await p.close()
}
await b.close()
console.log(files.length, 'images →', Math.ceil(files.length / +per), 'sheets')
