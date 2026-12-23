// Optional, local-only public PDF refresh. Never read or derive content from the private master.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const name = 'Rakshak-D-Public-Resume'
const dir = new URL('./final/', import.meta.url)
const source = new URL(name + '.tex', dir)
const checkPublic = text => {
  if (/mailto:|tel:|[\w.+-]+@[\w.-]+\.[a-z]+|%%CONTACT|\+91[\d -]{10,}|Karnataka|\bPRIVATE\b/i.test(text))
    throw new Error('Check the public résumé for private contact details.')
}
checkPublic(readFileSync(source, 'utf8'))
const output = new URL('../output/', import.meta.url)
mkdirSync(output, { recursive: true })
const work = mkdtempSync(new URL('resume-', output))
try {
  copyFileSync(source, join(work, name + '.tex'))
  const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: work, encoding: 'utf8', windowsHide: true })
  for (let pass = 1; pass <= 2; pass++) {
    const log = run('pdflatex', '-no-shell-escape', '-halt-on-error', '-interaction=nonstopmode', name + '.tex')
    if (log.includes('Overfull')) throw new Error('Check the résumé layout for overflowing text.')
  }
  const pdf = name + '.pdf'
  const info = run('pdfinfo', '-f', '1', '-l', '2', pdf)
  if (!/^Pages:\s+2\s*$/m.test(info) || info.match(/\(A4\)/g)?.length !== 2)
    throw new Error('Expected two A4 pages.')
  const text = run('pdftotext', '-layout', pdf, '-')
  if (!/RAKSHAK D[\s\S]+Education[\s\S]+Projects[\s\S]+Certifications/.test(text))
    throw new Error('Check the extracted text and section order.')
  checkPublic(text)
  checkPublic(run('pdfinfo', '-url', pdf))
  copyFileSync(join(work, pdf), new URL(pdf, dir))
  copyFileSync(join(work, pdf), new URL('../public/Rakshak-D-AI-ML.pdf', import.meta.url))
  console.log('Updated both copies of the public PDF. Inspect both pages before committing.')
} finally {
  rmSync(work, { recursive: true, force: true })
}
