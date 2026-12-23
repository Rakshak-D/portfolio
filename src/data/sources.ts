// The evidence. Every fact on the site can be followed to one of these; /plain prints the list.
export const github = 'https://github.com/Rakshak-D'
export const linkedin = 'https://linkedin.com/in/rakshak-d'
export const resume = '/Rakshak-D-AI-ML.pdf'

const rag = github + '/rag-pdf'
const north = github + '/NORTH-POLE'
const northLive = 'https://north-pole-gift-foundry.vercel.app/'
const northSubmission = 'https://devpost.com/software/north-pole-7928tg'
const seo = github + '/SEO-Sensei'
const punctum = github + '/Punctum'
const aura = github + '/AURA'
const slate = github + '/SixSeven'
const cortex = github + '/CORTEX'
/** Direct downloads. tests/links.mjs fetches these and compares them with the published checksums. */
const punctumApk = punctum + '/releases/download/v3.0.0/Punctum-3.0.0.apk'
const ragApk = rag + '/releases/download/v1.1.0/RAG-PDF-arm64.apk', ragExe = rag + '/releases/download/v1.1.0/RAG-PDF-Windows-x64-Setup.exe'

/** The commit each project was read at. Line numbers quoted on the site are only true at these. */
export const PINS = {
  rag: [rag, '64ddce3c316ae2d6081dec46fc7c1609cb1a82ef'], north: [north, '96ad7434513bf73a847e1eec39fbfb31a2b3d566'], cortex: [cortex, 'e5c01a453ac58613d2aa4058a957190542e0fbba'],
  seo: [seo, '0ede1f447b29045c4d0cd2abf75160586b63e48e'], punctum: [punctum, '92d3707033497a6ba5fb9c53f6f20faecfdf81d7'], aura: [aura, '78ad0d6c4f4571fe4ae404c4aa3649d0ba1302e3'], slate: [slate, '182a9651d1aee91e7bf46d91563bd3c1ee4f5455'],
} as const
export const at = (id: keyof typeof PINS, file: string) => `${PINS[id][0]}/blob/${PINS[id][1]}/${file}`
const tree = (id: keyof typeof PINS) => `${PINS[id][0]}/tree/${PINS[id][1]}`, short = (id: keyof typeof PINS) => 'Commit ' + PINS[id][1].slice(0, 7)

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
    detail: 'The answer check, the retrieval code, the reader capture and the sample PDF used in the RAG-PDF machine.',
    meta: short('rag') + ' · backend/product/chat.py, backend/product/retrieval.py, examples/demo',
    href: tree('rag'),
  },
  {
    id: 'rag-release',
    label: 'RAG-PDF — V1 for Windows and Android',
    detail: 'The installers with their checksums. The Android app is signed. The Windows builds are not, so Windows may show a warning.',
    meta: 'Release v1.1.0, 22 December 2026 IST',
    href: rag + '/releases/tag/v1.1.0',
  },
  {
    id: 'rag-eval',
    label: 'RAG-PDF — Retrieval and Evidence Evaluation',
    detail: '36 answerable questions over six PDFs, and 15 fixed answers for the check that runs after the model.',
    meta: 'docs/operations/evaluation.md',
    href: at('rag', 'docs/operations/evaluation.md'),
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
    detail: 'The council logic, the recorded debate used in the NORTH POLE machine and the project README.',
    meta: short('north') + ' · lib/workshop.ts, public/recorded.json, README.md',
    href: tree('north'),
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
    meta: short('cortex') + ' · docs/ENGINEERING.md, code/cortex/optimizer.py, code/cortex/metrics.py',
    href: tree('cortex'),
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
    detail: 'The rules engine, the grouping and the recorded Saltmarsh Ferries crawl behind the SEO-Sensei machine.',
    meta: short('seo') + ' · backend/app/seo/rules.py, backend/app/site/analysis.py, web/public/fixtures/saltmarsh.json',
    href: tree('seo'),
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
    label: 'Punctum — Source & Design',
    detail: 'The design notes, the point store, the sound, the sync engine and screenshots from the app’s example account.',
    meta: short('punctum') + ' · DESIGN.md, data/Store.kt, sound/Tine.kt, data/SyncEngine.kt, docs/screenshots',
    href: tree('punctum'),
  },
  {
    id: 'punctum-release',
    label: 'Punctum — Android Release',
    detail: 'The signed Android app with its checksum, its signing certificate and what was tested.',
    meta: 'Release v3.0.0, 23 December 2026',
    href: punctum + '/releases/tag/v3.0.0',
  },
  {
    id: 'aura-source',
    label: 'AURA — Source Code',
    detail: 'The README, the confirmation policy and the day-view capture.',
    meta: short('aura') + ' · backend/app/agent/policy.py, docs/images/day.png',
    href: tree('aura'),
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
    detail: 'The SixSeven repository, with its README and handbook. It has no Slate screenshot, so the entries on this site are invented.',
    meta: short('slate') + ' · src/db/migrations/0002_stock_ledger_guards.sql',
    href: tree('slate'),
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
    label: 'Slate — Cross-role Tests',
    detail: 'End-to-end checks across contractor, engineer and owner.',
    meta: 'Commit d68c759',
    href: slate + '/commit/d68c759d0f039aa17695dbd3a81798bd5c002653',
  },
  {
    id: 'linkedin',
    label: 'HackAbhigna — LinkedIn profile',
    detail: 'My account of the placing and field size under Honors & Awards.',
    href: linkedin,
  },
  {
    id: 'activity',
    label: 'Commit Activity',
    detail: 'Author dates of the commits I made on the default branch of the project repositories above, reduced to counts. A snapshot of Git history, not live GitHub activity.',
    meta: 'Git history snapshot',
    href: github,
  },
]

export { rag, ragApk, ragExe, north, northLive, northSubmission, seo, punctum, punctumApk, aura, slate, cortex }
export const source = (id: string): Source => {
  const s = sources.find((x) => x.id === id)
  if (!s) throw new Error(`unknown source id "${id}"`)   // a typo fails the build
  return s
}
