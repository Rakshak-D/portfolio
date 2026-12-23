// What the eighth machine knows. Built from the same words as the rest of the site, so it can’t say anything the site
// doesn’t. `k` holds other words people use for the same thing; it helps to find a fact and is never shown.
import { awards, certs, education, lead, machines, seeking, skills } from './content.ts'
import { source } from './sources.ts'
/** `m` is set when a fact is about one project only. */
export interface Fact {
  t: string
  k: string
  s: string
  m?: string
  /** Quantities the card actually measures. A date or rank isn't a count. */
  measures?: string
  /** The declared stack only, so a technology in a project description doesn't imply use. */
  stack?: string
  /** Portfolio-wide summaries can't establish a relationship for one named project. */
  aggregate?: boolean
}
// Includes the author. Slate names the team but doesn't document its size here.
const teamSize: Record<string, number> = { rag: 4, north: 1, cortex: 1, seo: 4, punctum: 1, aura: 4 }
function authorship(id: string, name: string): Fact[] {
  const count = teamSize[id]
  if (!count) return id === 'slate' ? [{
    t: 'I built Slate with Team SixSeven for Avishkar 2K26.', k: 'team name people project alone', s: name, m: name,
  }] : []
  const what = id === 'rag' ? 'the research version of RAG-PDF' : name
  const t = count === 1 ? `I built ${what} alone. That’s 1 person and 0 teammates.`
    : `A team of ${count} built ${what}, including me and ${count - 1} teammates.`
  return [{ t, k: 'team size people developer member contributor builder engineer build project alone', s: name, m: name, measures: 'team' }]
}
const extra: Record<string, string> = {
  rag: 'pdf rag retrieval augmented generation search llm language model citation document reader app windows android',
  north: 'multi agent agents llm santa elf gift hackathon debate live demo deployed',
  cortex: 'optimization optimiser solver budget money advertising ads campaign sql hackerrank orchestrate',
  seo: 'seo website audit crawl chrome extension gemini hackathon hackabhigna',
  punctum: 'android app mobile widget kotlin github commits music sound apk',
  aura: 'assistant personal calendar chatbot local llm agent safety prompt injection',
  slate: 'construction building site ledger database web full stack team avishkar',
}
const split = (t: string) => t.split(/(?<=[.!?])\s+(?=[A-Z“])/)
/** Two sentences at a time read as an answer, and a last one left over joins the pair before it. */
const pairs = (t: string) => {
  const sentences = split(t), out: string[] = []
  for (let i = 0; i < sentences.length; i += 2) out.push(sentences.slice(i, i + 2).join(' '))
  if (sentences.length > 2 && sentences.length % 2 && out.slice(-2).join(' ').length <= 260) {
    out.push(out.splice(-2).join(' '))
  }
  return out
}
export const facts: Fact[] = [
  { t: seeking, k: 'job role preference available availability open looking seeking pursue targeting interested applying graduate year full-time start join llm rag ai ml engineer', s: 'Résumé' },
  { t: lead, k: 'who about introduce yourself live located location based city country where from student profile', s: 'Résumé' },
  { t: `${education.degree} at ${education.school}, ${education.when}. CGPA 7.83 out of 10.`, k: 'education university bachelor bachelors engineering ai ml gpa cgpa grade grades marks score year graduate', s: 'Résumé' },
  { t: 'The best way to reach me is LinkedIn, at linkedin.com/in/rakshak-d.', k: 'contact reach message talk hello touch interview schedule recruiter', s: 'LinkedIn' },
  { t: 'My résumé is a two-page PDF. It is linked at the top of every page here.', k: 'resume cv curriculum vitae pdf download', s: 'Résumé', measures: 'page' },
  { t: 'My name is Rakshak D. Rakshak means guard in Kannada.', k: 'name mean meaning', s: 'This site' },
  { t: 'Seven projects are on this site: ' + machines.map((m) => m.name).join(', ') + '. The code of every one is public.', k: 'project portfolio built list open source github code repository featured showcase', s: 'GitHub', measures: 'project' },
  { t: 'Two of my apps have releases you can install. RAG-PDF runs on Windows and Android, and Punctum runs on Android.', k: 'release download install production app project product live', s: 'GitHub releases', measures: 'app project', aggregate: true },
  { t: 'Four of these projects were team work: RAG-PDF, SEO-Sensei, AURA and Slate. I built three on my own: NORTH POLE, CORTEX and Punctum.', k: 'team together others alone people project build', s: 'Project notes', measures: 'project', aggregate: true },
  { t: 'I used Codex and Claude Code to help write and test NORTH POLE and CORTEX. I directed the design and checked the results.', k: 'ai assistants assistant tools generated codex claude help vibe project', s: 'Project notes' },
  ...skills.map(([k, v]) => ({ t: `${k}: ${v}.`, k: 'skill skills know knows experience experienced used use using tools stack technologies familiar framework frameworks library libraries ' + ({ 'Retrieval and agents': 'llm rag vector database embedding embeddings search nlp', 'Machine learning': 'data science ml ai model models training train trained deep neural fine tuning tuned nlp', Software: 'programming language languages code backend frontend web database databases api devops' } as Record<string, string>)[k], s: 'Résumé' })),
  ...awards.map((a) => ({ t: `${a.place} place at the ${a.title}, with ${machines.find((m) => m.id === a.machine)!.name}. ${a.note}`, k: 'win achievement hackathon competition rank project participate', s: a.src === 'linkedin' ? 'LinkedIn' : a.src === 'resume' ? 'Résumé' : 'Devpost', measures: a.machine === 'seo' ? 'team' : undefined })),
  { t: 'I ranked 1,411 of 4,459 in HackerRank Orchestrate, December 2026, with CORTEX.', k: 'hackerrank ranking competition participant', s: 'Certificate', measures: 'participant' },
  { t: `${certs.length} certificates: ` + certs.map(([by, n]) => `${n} (${by})`).join(', ') + '.', k: 'certificate course issuer issue issued', s: 'Résumé', measures: 'certificate' },
  ...machines.flatMap((m) => [
    { t: `${m.name}: ${m.gist}`, k: `${extra[m.id]} project app`, s: m.name, m: m.name, measures: m.id === 'north' ? 'agent' : m.id === 'punctum' ? 'widget' : undefined },
    { t: `${m.name} ${m.what}`, k: `${extra[m.id]} how rule`, s: m.name, m: m.name },
    ...authorship(m.id, m.name),
    ...(['rag', 'punctum'].includes(m.id) ? [{
      t: `${m.name} runs on ${m.id === 'rag' ? 'Windows and Android' : 'Android'}. ${source(m.id + '-release').meta}. ${source(m.id + '-release').detail}`,
      k: 'release version latest download apk', s: 'GitHub releases', m: m.name,
    }] : []),
    { t: `${m.name}, ${m.when}.`, k: 'date year build timeline', s: m.name, m: m.name },
    ...pairs(m.part!).map((t) => ({ t, k: 'part role team build', s: m.name, m: m.name, measures: m.id === 'cortex' || m.id === 'seo' ? 'hour' : undefined })),
    ...pairs(m.rule).map((t) => ({ t, k: `how rule trust safe${m.id === 'cortex' ? ' money' : ''}`, s: m.name, m: m.name })),
    ...pairs(m.limit).map((t, i) => ({ t, k: m.id === 'rag'
      ? (i === 0 ? 'limit rule hallucination hallucinate lie wrong' : 'requirement')
      : 'limit requirement', s: m.name, m: m.name })),
    ...(m.proof ? pairs(m.proof).map((t) => ({ t, k: `result evidence test performance score proof ${m.id === 'rag' ? 'retrieval' : ''}`, s: m.name, m: m.name,
      measures: ({ rag: 'question pdf answer', punctum: 'test version', cortex: 'point problem' } as Record<string, string>)[m.id] })) : []),
    { t: `${m.name} is built with ${m.stack}.`, k: 'stack tech built tools language framework' + (/\b(?:SQLite|PostgreSQL)\b/.test(m.stack) ? ' database' : ''), s: m.name, m: m.name, stack: m.stack },
  ]),
]
