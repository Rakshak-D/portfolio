// Single source of truth for copy, links and sources. Chapter numbers and source numbers are derived from
// the order of the lists below, so adding a project or a source never needs a renumbering pass.
export const github = 'https://github.com/Rakshak-D'
export const linkedin = 'https://linkedin.com/in/rakshak-d'
export const resume = '/Rakshak-D-AI-ML.pdf'

const rag = github + '/rag-pdf'
const ragDownload = rag + '/releases/download/v1.1.0/'
const north = github + '/NORTH-POLE'
const northLive = 'https://north-pole-gift-foundry.vercel.app/'
const northSubmission = 'https://devpost.com/software/north-pole-7928tg'
const seo = github + '/SEO-Sensei'
const punctum = github + '/Punctum'
const aura = github + '/AURA'
const slate = github + '/SixSeven'
const cortex = github + '/CORTEX'

export interface Source { id: string; label: string; detail: string; meta?: string; href: string }

/** Numbered sources shown beside claims. A claim names its source by id; the number printed on the page is the
 *  position in this list plus one. */
export const sources: Source[] = [
  {
    id: 'resume',
    label: 'Rakshak D — Résumé',
    detail: 'Education, projects, achievements and skills.',
    meta: 'PDF',
    href: resume,
  },
  {
    id: 'rag-source',
    label: 'RAG-PDF — Source Code',
    detail: 'The reader capture, the retrieval code and the sample PDF used on this page.',
    meta: 'Commit 4ebacc1 · examples/demo/reader.png, backend/product/retrieval.py, Orbit_Field_Notes.pdf',
    href: rag + '/tree/4ebacc1980c17bc880bf45e11693b632bea72c0c',
  },
  {
    id: 'rag-v1',
    label: 'RAG-PDF — Windows and Android',
    detail: 'Windows installer, portable ZIP, Android APKs and checksums.',
    meta: 'GitHub release · v1.1.0',
    href: rag + '/releases/tag/v1.1.0',
  },
  {
    id: 'north-live',
    label: 'NORTH POLE — Live Application',
    detail: 'The deployed app. When live inference is unavailable it replays a recorded debate and says so.',
    meta: 'north-pole-gift-foundry.vercel.app',
    href: northLive,
  },
  {
    id: 'north-source',
    label: 'NORTH POLE — Source Code',
    detail: 'The council logic, the recorded debate used in the lab above and the project README.',
    meta: 'Commit 96ad743 · lib/workshop.ts, public/recorded.json, README.md',
    href: north + '/tree/96ad7434513bf73a847e1eec39fbfb31a2b3d566',
  },
  {
    id: 'north-submission',
    label: 'NORTH POLE — Hackathon Submission',
    detail: 'The Devpost entry for the AI Sprouts Winter Hackathon, where the project placed third.',
    meta: 'Devpost',
    href: northSubmission,
  },
  {
    id: 'cortex-source',
    label: 'CORTEX — Source & Engineering',
    detail: 'The README, the engineering notes and the optimiser and metrics code. A source-only release, not the original competition submission.',
    meta: 'Commit e5c01a4 · docs/ENGINEERING.md, code/cortex/optimizer.py, code/cortex/metrics.py',
    href: cortex + '/tree/e5c01a4',
  },
  {
    id: 'hackerrank-challenge',
    label: 'HackerRank Orchestrate — Challenge',
    detail: 'The December 2026 challenge I built CORTEX for. HackerRank is not affiliated with this site and does not endorse it.',
    href: 'https://www.hackerrank.com/hackerrank-orchestrate-december26',
  },
  {
    id: 'hackerrank-cert',
    label: 'HackerRank Orchestrate — Certificate',
    detail: 'The certificate of participation as issued to me. It gives the final rank of 1,411 among 4,459 participants.',
    meta: 'Image of the certificate',
    href: '/screens/hackerrank-orchestrate-certificate.png',
  },
  {
    id: 'seo-source',
    label: 'SEO-Sensei — Source Code',
    detail: 'The rules engine and the recorded Saltmarsh Ferries crawl behind the lab above.',
    meta: 'Commit fe779ac · backend/app/seo/rules.py, web/public/fixtures/saltmarsh.json',
    href: seo + '/tree/fe779ac0200f6b5cf1e6d8a2ef372fa1c9e57b16',
  },
  {
    id: 'seo-release',
    label: 'SEO-Sensei — Release',
    detail: 'The web release. The Chrome extension ships separately as v2.0.1.',
    meta: 'Release v2.0.2',
    href: seo + '/releases/tag/v2.0.2',
  },
  {
    id: 'punctum-source',
    label: 'Punctum — Architecture & Source',
    detail: 'The architecture notes, the sync engine and screenshots from the app’s example account.',
    meta: 'Commit ece1247 · docs/ARCHITECTURE.md, SyncEngine.kt, docs/screenshots',
    href: punctum + '/tree/ece12472eefb9109deb0a823d65f7b2594fa8580',
  },
  {
    id: 'punctum-release',
    label: 'Punctum — Android Release',
    detail: 'The Android app, with the installable APK and its checksums.',
    meta: 'Release v1.0.1',
    href: punctum + '/releases/tag/v1.0.1',
  },
  {
    id: 'aura-source',
    label: 'AURA — Source Code',
    detail: 'The README, the confirmation policy and the day-view capture.',
    meta: 'Commit 45f666f · backend/app/agent/policy.py, docs/images/day.png',
    href: aura + '/tree/45f666f977860b7340e9988ce21c69299fee179e',
  },
  {
    id: 'aura-archive',
    label: 'AURA — Archived Release',
    detail: 'The final edition, now archived.',
    meta: 'Release v1.0.0-archive',
    href: aura + '/releases/tag/v1.0.0-archive',
  },
  {
    id: 'slate-source',
    label: 'Slate — Team SixSeven',
    detail: 'The SixSeven repository, with its README and handbook. It has no Slate screenshot, so the layout on this page is illustrative.',
    meta: 'Commit d977f8d',
    href: slate + '/tree/d977f8dc31eda028a3e4cef2fbc77192ad67d782',
  },
  {
    id: 'slate-photo',
    label: 'Slate — Photo Capture Timestamps',
    detail: 'Keeps the original capture time of a photo on every submission.',
    meta: 'Commit 00015c3',
    href: slate + '/commit/00015c30b7aa3bf277e1bb1454d891bac5148ae9',
  },
  {
    id: 'slate-decision',
    label: 'Slate — Decision History',
    detail: 'Connects the owner’s decision notes to the shared validation.',
    meta: 'Commit b974b5a',
    href: slate + '/commit/b974b5a7a41e22a14b9a2a2512fe65ff8631a57a',
  },
  {
    id: 'slate-roles',
    label: 'Slate — Role-Based Access',
    detail: 'Role checks across contractor, engineer and owner.',
    meta: 'Commit d68c759',
    href: slate + '/commit/d68c759',
  },
  {
    id: 'activity',
    label: 'Commit Activity',
    detail: 'Author dates of the commits I made on the default branch of the project repositories above, reduced to a count per day, three-hour row (IST) and repository. A snapshot of Git history, not live GitHub activity.',
    meta: 'Git history snapshot',  // the page appends the snapshot date from rhythm.json
    href: github,
  },
]

const sourceIndex = new Map(sources.map((s, i) => [s.id, i + 1]))
if (sourceIndex.size !== sources.length) throw new Error('duplicate source id in content.ts')
/** The number printed for a source. Throws on an unknown id, so a typo fails the build instead of printing nothing. */
export const sourceNo = (id: string): number => {
  const n = sourceIndex.get(id)
  if (!n) throw new Error(`unknown source id "${id}"`)
  return n
}

export type Chapter = {
  id: string
  n: string
  name: string
  color: string // plate and substrate colour
  kicker: string
  stamp?: string
  stack: string
  links: [string, string][]
}

type ChapterSeed = Omit<Chapter, 'n'>
const seeds: ChapterSeed[] = [
  {
    id: 'rag', name: 'RAG-PDF', color: '#234877',
    kicker: 'Document intelligence', stamp: 'V1 · Windows and Android',
    stack: 'Python · PyMuPDF · SQLite FTS5 · Ollama',
    links: [
      ['Android APK (ARM64)', ragDownload + 'RAG-PDF-arm64.apk'],
      ['Windows installer (x64)', ragDownload + 'RAG-PDF-Windows-x64-Setup.exe'],
      ['Web reader (local engine required)', 'https://rag-pdf-rakshak.vercel.app/'],
      ['Source code', rag],
    ],
  },
  {
    id: 'north', name: 'NORTH POLE', color: '#9a1f2e',
    kicker: 'Three agents, one verdict', stamp: 'Third place · AI Sprouts Winter Hackathon',
    stack: 'Next.js · React · TypeScript · Zod · Vercel AI Gateway · Groq · Ollama',
    links: [
      ['Try it live', northLive],
      ['Source code', north],
      ['Hackathon submission', northSubmission],
    ],
  },
  {
    id: 'cortex', name: 'CORTEX', color: '#603562',
    kicker: 'Campaign allocation under evidence', stamp: 'Source-only release',
    stack: 'Python · SQLite · Pydantic · exact fractions · Ollama',
    links: [
      ['Source code', cortex],
      ['Engineering notes', cortex + '/blob/main/docs/ENGINEERING.md'],
    ],
  },
  {
    id: 'seo', name: 'SEO-Sensei', color: '#614100',
    kicker: 'Evidence-driven SEO analysis', stamp: 'Second place · HackAbhigna',
    stack: 'JavaScript · Chrome extension · FastAPI · Gemini',
    links: [
      ['Recorded report (may take a moment to load)', 'https://seo-sensei-rd.onrender.com/?crawl=example'],
      ['Source code', seo],
      ['Release v2.0.2', seo + '/releases/tag/v2.0.2'],
      ['Chrome extension v2.0.1', seo + '/releases/tag/v2.0.1'],
    ],
  },
  {
    id: 'punctum', name: 'Punctum', color: '#703324',
    kicker: 'Android widgets', stack: 'Kotlin · Jetpack Compose · RemoteViews · WorkManager',
    links: [
      ['Source code', punctum],
      ['Download APK v1.0.1', punctum + '/releases/download/v1.0.1/Punctum-1.0.1.apk'],
      ['Release notes', punctum + '/releases/tag/v1.0.1'],
    ],
  },
  {
    id: 'aura', name: 'AURA', color: '#00555f',
    kicker: 'Local AI assistant', stamp: 'Archived',
    stack: 'Python · FastAPI · SQLite · Ollama',
    links: [
      ['Source code', aura],
      ['Archive v1.0.0-archive', aura + '/releases/tag/v1.0.0-archive'],
    ],
  },
  {
    id: 'slate', name: 'Slate', color: '#1b552c',
    kicker: 'Construction management · Team SixSeven', stamp: 'Team prototype',
    stack: 'Next.js · TypeScript · Hono · Drizzle · PostgreSQL',
    links: [['Source code (SixSeven)', slate]],
  },
]
const pad = (n: number) => String(n).padStart(2, '0')
export const chapters: Chapter[] = seeds.map((c, i) => ({ ...c, n: pad(i + 1) }))
/** The About chapter follows the projects; its number is whatever comes next. */
export const aboutN = pad(chapters.length + 1)
export const projectCount = chapters.length
export const chapterById = Object.fromEntries(chapters.map((c) => [c.id, c])) as Record<string, Chapter>

export const timeline: [string, string, string][] = [
  ['Aug–Dec 2025', 'aura', 'I connected llama.cpp and document retrieval to our team’s assistant, AURA. Running a model locally made me think harder about what the assistant should remember.'],
  // TODO(owner): put the HackAbhigna date here once it is read from the original certificate. It is deliberately not inferred from repository commit dates.
  ['HackAbhigna', 'seo', 'We had 24 hours to build SEO-Sensei. I co-built the Chrome extension and FastAPI service, then integrated Gemini. We placed second out of 50+ teams.'],
  ['Jan 2026 – present', 'rag', 'I built parts of our team’s retrieval and language-model pipeline and compared six configurations on ten queries.'],
  ['Nov 2026', 'slate', 'With SixSeven, I worked on photo timestamps and owner decision notes for Slate.'],
  ['Dec 2026', 'cortex', 'I built CORTEX on my own, directing the design and using Codex and Claude Code to implement and review it, for a 24-hour campaign-allocation challenge. It taught me that good output is not enough: you have to be able to explain the failure modes.'],
  ['Dec 2026', 'north', 'I built NORTH POLE on my own for the AI Sprouts Winter Hackathon: three agents argue for different gifts and the letter they quote has to check out. It placed third.'],
  ['Dec 2026', 'punctum', 'I turned GitHub commit times into a punched-paper Android widget.'],
]

/** Podium finishes first, then participation. Each names its chapter and its source. */
export interface Achievement { id: string; kind: 'podium' | 'participation'; place?: string; title: string; context: string; body: string; chapter: string; src: string }
export const achievements: Achievement[] = [
  {
    id: 'seo', kind: 'podium', place: '2', title: 'HackAbhigna', context: 'National hackathon · AIT Chikkamagaluru',
    body: 'SEO-Sensei, built by a team of four in 24 hours. Second of 50+ teams.', chapter: 'seo', src: 'resume',
  },
  {
    id: 'north', kind: 'podium', place: '3', title: 'AI Sprouts Winter Hackathon', context: 'December 2026',
    body: 'NORTH POLE, built on my own: three agents argue for different gifts and Santa decides.', chapter: 'north', src: 'north-submission',
  },
  {
    id: 'orchestrate', kind: 'participation', title: 'HackerRank Orchestrate', context: 'December 2026 · certificate of participation',
    body: 'Built and deployed CORTEX, an AI agent, in 24 hours. Final rank 1,411 of 4,459 participants.', chapter: 'cortex', src: 'hackerrank-cert',
  },
]

export const skills: [string, string][] = [
  ['Machine learning', 'PyTorch, Hugging Face Transformers, FLAN-T5 fine-tuning and evaluation'],
  ['Retrieval & agents', 'BM25, BGE, OpenCLIP, reranking, ChromaDB, Ollama, LangGraph and multi-agent debate with checked outputs'],
  ['Software', 'Python, TypeScript, JavaScript, SQL, FastAPI, Next.js, PostgreSQL and Git'],
  ['Exposure', 'React, Vite, Zod and GitHub Actions'],
  ['Foundations', 'MCP, TensorFlow and Docker'],
]

export const certs: [string, string, string][] = [
  ['DataCamp', 'AI Engineer for Data Scientists Associate', 'https://www.datacamp.com/certificate/AEDS0015352311411'],
  ['IBM SkillsBuild', 'Getting Started with Artificial Intelligence', 'https://www.credly.com/badges/fb66b259-778c-4902-acd5-0aaf5c979461'],
  ['NPTEL', 'The Joy of Computing using Python', 'https://nptel.ac.in/noc/E_Certificate/NPTEL25CS103S95800038710760312'],
  ['NPTEL', 'Public Speaking', 'https://nptel.ac.in/noc/E_Certificate/NPTEL25HS160S15800016010760312'],
]

export const education =
  'B.E. in Artificial Intelligence & Machine Learning, Malnad College of Engineering, Hassan. Expected May 2027.'
