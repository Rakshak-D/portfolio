// Derives the public résumé from the master by removing the marked contact block (email and location).
//   node resume/build.mjs            writes resume/final/Rakshak-D-Public-Resume.tex
// Compile both with:  pdflatex -interaction=nonstopmode -output-directory resume/final <file>.tex  (run twice)
import fs from 'node:fs'
const dir = new URL('./final/', import.meta.url)
const src = fs.readFileSync(new URL('Rakshak-D-Master-Resume.tex', dir), 'utf8').replace(/\r\n/g, '\n')
const contacts = src.match(/%%CONTACT-BEGIN[\s\S]*?%%CONTACT-END\n/g)
if (contacts?.length !== 1 || !contacts[0].includes('mailto:')) throw new Error('Expected one private contact block')
const pub = src
  .replace(contacts[0], '')
  .replace('MASTER (private) version, includes direct contact.', 'PUBLIC version, no email or location line.')
if (/mailto:|tel:|[\w.+-]+@[\w.-]+\.[a-z]+|%%CONTACT|\+91[\d -]{10,}|Karnataka/i.test(pub)) throw new Error('public copy still contains private contact details')
fs.writeFileSync(new URL('Rakshak-D-Public-Resume.tex', dir), pub)
console.log('wrote Rakshak-D-Public-Resume.tex')
