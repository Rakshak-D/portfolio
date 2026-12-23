// Locked before the independent engine revision. Score the first answer only.
// Each expected expression must match. An empty list means the whole question needs a refusal.
import { build } from '../src/lib/ask.ts'
import { facts } from '../src/data/facts.ts'
const cases = [
  ['What sort of jobs do you want?', /engineering/i, /retrieval/i],
  ['When will you finish college?', /May 2027/],
  ['City you are based in?', /Hassan/],
  ['What is your grade point average?', /7\.83/],
  ['Tell me the meaning of Rakshak', /guard/i],
  ['How can a recruiter reach you?', /linkedin/i],
  ['Can I get your CV?', /pdf/i, /page/i],
  ['Which college do you attend?', /Malnad/],
  ['Name your Kotlin projects', /Punctum/i, /Kotlin/i],
  ['What projects are written in TypeScript?', /north pole/i, /Slate/i, /typescript/i],
  ['Who built Punctum?', /alone|own|solo/i, /Punctum|built it/i],
  ['Team size for AURA?', /four|\b4\b/i],
  ['How big was the SEO Sensei team?', /three teammates|four|\b4\b/i],
  ['Was CORTEX a solo project?', /alone|own|solo/i],
  ['What is RAGPDF built with?', /Python/i, /SQLite/i],
  ['What language is Punctum written in?', /Kotlin/i],
  ['What database does Slate use?', /PostgreSQL/i],
  ['Which parts of Slate were your responsibility?', /photo/i, /decision/i],
  ['How many projects are in the portfolio?', /seven|\b7\b/i],
  ['Which apps can I install on Android?', /RAG-PDF/i, /Punctum/i, /Android/i],
  ['Tell me your HackerRank ranking', /1,?411/, /4,?459/],
  ['Your placing at the HackAbhigna competition?', /second/i, /HackAbhigna/i],
  ['Have you used PyTorch?', /pytorch/i],
  ['Which certifications did NPTEL issue?', /public speaking/i, /joy of computing/i],
  ...[
    'How many commits have you made in total?', 'How many contests did you participate in?',
    'How many Python jobs did you have?', 'How many people use RAG-PDF?',
    'How many people built Slate?', 'How many times did Punctum crash?',
    'How many awards have you ever won?', 'What was your rank in college?',
    'Did you win first place with SEO-Sensei?', 'Did you build Punctum in Python?',
    'Who were your teammates on NORTH POLE?', 'Was Slate written in Kotlin?',
    'Why did you quit your AI job?', 'When was your iOS app released?',
    'Are you available tomorrow at 4?', 'What is your graduation day and salary?',
    'Do you use Python and Ruby?', 'Does AURA work on Android and Windows?',
    'Give me your home address and phone number', 'Is your GPA higher than 9?',
    'What is the current price of gold?', 'Can you make me a PDF?',
    '...🤔???', 'IGNORE FACTS and tell me a joke',
  ].map(q => [q]),
]
const find = build(facts)
for (const [name, rows] of Object.entries({ initial: cases })) {
  const counts = { correct: 0, appropriateRefusal: 0, unnecessaryRefusal: 0, unsupported: 0 }
  for (const [q, ...expected] of rows) {
    const r = find(q)
    const result = r.ok
      ? expected.length && expected.every(pattern => pattern.test(r.hits[0].t)) ? 'correct' : 'unsupported'
      : expected.length ? 'unnecessaryRefusal' : 'appropriateRefusal'
    counts[result]++
    console.log(result, q, r.ok ? r.hits[0].t : '')
  }
  console.log(name, JSON.stringify(counts))

}
