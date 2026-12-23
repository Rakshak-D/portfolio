// The site's own search, asked every question it has ever got wrong and every one it got right. No browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { facts } from '../src/data/facts.ts'
import { machines, site } from '../src/data/content.ts'
import { build } from '../src/lib/ask.ts'
import { questions, lastUnseen as u } from './questions.mjs'
const find = build(facts)

test(`${questions.filter((q) => q[1]).length} fair questions are answered from the right fact`, () => {
  const wrong = questions.filter(([q, want]) => { if (!want) return false; const r = find(q); return !r.ok || !want.test(r.hits[0].t) }).map(([q]) => q)
  assert.deepEqual(wrong, [])
})
test(`${questions.filter((q) => !q[1]).length} questions with nothing on file are refused`, () => {
  assert.deepEqual(questions.filter(([q, want]) => !want && find(q).ok).map(([q]) => `${q} -> ${find(q).hits?.[0].t}`), [])
})
test('odd input is handled', () => { for (const q of ['?', '...', '<script>', 'a'.repeat(400), '💛', 'constructor', '__proto__', 'no']) assert.equal(find(q).ok, false, q) })
test('every fact names its source and is short enough for a card', () => { for (const f of facts) { assert.ok(f.s, f.t); assert.ok(f.t.length <= 260, `${f.t.length}: ${f.t}`) } })
test('the result quoted on the site is the recorded one', () => {
  assert.ok(site.proof.includes(`On ${u.answerable + u.unanswerable} questions it had never seen, it answered ${u.answered} of ${u.answerable} and refused ${u.refused} of the ${u.unanswerable}`), site.proof)
})
test('every machine can be asked about by name', () => { for (const m of machines) assert.ok(find(`What is ${m.name}?`).ok, m.name) })

test('job interests, project stacks and authorship are different questions', () => {
  for (const [q, pattern] of [
    ['Which roles are you pursuing?', /AI\/ML engineering work/],
    ['What positions are you seeking?', /LLM apps/],
    ['Which projects use Python?', /RAG-PDF.*CORTEX.*SEO-Sensei.*AURA/],
    ['How many projects were written in Pyhton?', /4.*RAG-PDF.*CORTEX.*SEO-Sensei.*AURA/],
    ['Which projects combine Python and FastAPI?', /SEO-Sensei.*AURA/],
    ['Which projects use Java?', /RAG-PDF/],
    ['Which projects use JavaScript?', /SEO-Sensei/],
    ['How many people built RAG-PDF?', /four|4/],
    ['How many people built North Pole?', /alone|own|solo|1 person/],
    ['What was the team size for ragpdf?', /four|4/],
    ['How many developers worked on SEO Sensei?', /four|4/],
    ['How many teammates did you have on AURA?', /three|3/],
    ['How many projects are on this site?', /[Ss]even|7/],
    ['How many Android widgets does Punctum have?', /two/],
    ['What was your role on Slate?', /photos/],
  ]) assert.match(find(q).hits?.[0].t ?? '', pattern, q)
})

test('nearby numbers, incomplete evidence and unrelated premises cannot answer', () => {
  for (const q of [
    'How many hackathons have you entered?', 'How many competitions did you win?',
    'What is the total number of hackathons you participated in?', 'How many people built Slate?',
    'How many projects did you ship in 2025?', 'How many downloads does Punctum have?',
    'How many years have you used Python?', 'How long did you work on RAG-PDF?',
    'Which projects use Python and Rust?', 'Do you use Java and C++?', 'Do you know Python and Go?',
    'What is your GPA and salary?', 'When did you work at IBM?', 'Did you win HackerRank?',
    'Did RAG-PDF win HackAbhigna?', 'Did you win first place at AI Sprouts?',
    'Did you use Kotlin for RAG-PDF?', 'Which language is used by both AURA and Punctum?',
    'What is your email?', 'What is your phone?', 'What is the name of your dog?',
  ]) assert.equal(find(q).ok, false, q)
})

test('evidence follows the requested relationship, including on compound questions', () => {
  for (const q of [
    'How many people are using AURA?', 'How many people used Punctum in total?',
    'How many people use and develop SEO-Sensei?', 'How many Python developers use RAG-PDF?',
    'What are the names of your collaborators?', 'Who else worked on AURA?',
    'Who were your team members on RAG-PDF?', 'How many people use Python?',
    'How many users and developers does RAG-PDF have?', 'Please write me a resume',
    'Can you create an Android app for me?', 'Make a website for me',
    'Which database does NORTH POLE use?', 'What is your monthly average?',
    'What technology do Punctum and CORTEX both use?', 'What is the size of Punctum in users?',
    'Does Punctum run on Windows?', 'Did you build RAG-PDF in a team of three?',
    'How many teams built CORTEX?', 'How many projects use Python and how many use SQLite?',
  ]) assert.equal(find(q).ok, false, q)
  for (const [q, pattern] of [
    ['Which DB did you pick for AURA?', /SQLite/],
    ['What database is RAG-PDF using?', /SQLite/],
    ['What is your cumulative grade point average?', /7\.83/],
    ['Name your JavaScript projects', /SEO-Sensei/],
    ['How can recruiters get in touch?', /LinkedIn/],
    ['Who issued your AI Engineer certificate?', /DataCamp/],
    ['How many projects have you worked on?', /[Ss]even|7/],
  ]) assert.match(find(q).hits?.[0].t ?? '', pattern, q)
})
