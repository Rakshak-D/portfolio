// Every word a visitor can read about the projects. Facts come from the approved résumé, the project repositories
// and the certificates listed in sources.ts. Change a claim here only if its source changed.
import { rag, ragApk, ragExe, north, northLive, northSubmission, seo, punctum, punctumApk, aura, slate, cortex, linkedin, at } from './sources.ts'

export type Id = 'rag' | 'north' | 'cortex' | 'seo' | 'punctum' | 'aura' | 'slate' | 'ask'
export interface Machine {
  id: Id
  name: string
  no: string[]            // the refusal, one entry per line on a wide screen
  what: string            // follows the project name in the sentence on the poster
  prompt: string          // how to make it misbehave
  chips: [key: string, label: string][]
  honest: string          // what in the machine is real and what is staged
  gist: string            // one line for someone in a hurry (/plain and the site's own search)
  code: { file: string; lines: string; href?: string; text: string; says: string }   // the lines that say no, copied from the project
  badge?: string
  when: string
  part?: string
  rule: string
  limit: string
  proof?: string
  stack: string
  main: [label: string, href: string]
  links: [label: string, href: string][]
  shots: { src: string; w: number; h: number; alt: string; cap: string }[]
  src: string[]
}

export const machines: Machine[] = [
  {
    id: 'rag', name: 'RAG-PDF', when: 'January 2026 to now', badge: 'Version 1.1.0 for Windows and Android',
    no: ['No page,', 'no answer.'],
    what: 'answers questions about your PDFs. It checks some units, like watts. Make up a wattage the page can’t back and it says no.',
    prompt: 'You’re the language model. Drag the number and try to get a lie past the check.',
    chips: [['truth', 'Tell the truth'], ['lie', 'Make up a number'], ['cite', 'Cite the wrong page']],
    honest: 'You play the model. This poster replays the desktop check on a sample PDF. I tried every whole wattage from 150 to 220 against all three pages. Only 184 watts on page 1 got through.',
    gist: 'A PDF reader that opens cited passages and checks measurements in supported units, such as watts, against the text.',
    part: 'In a team of four, I built the retrieval and language-model parts of the research version, and compared six retrieval setups on ten questions. I then built it into a reader for Windows and Android.',
    rule: 'Keyword and meaning searches are ranked separately, then merged by rank. The model is asked to answer from the passages it gets. Code checks supported measurements against cited sentences and can withhold the answer. You can also chat without a PDF, and those answers are labelled as not from your documents.',
    limit: 'The check recognises selected units like watts, kg and %, and some claims about who made something. It misses other numbers, including litres, so read the cited page. For answers you need a model, such as Ollama on Windows or a cloud provider with your own key.',
    proof: 'On 36 questions over six PDFs, the right page was in the first five results 32 times with keywords and MiniLM. Of 15 fixed answers, the desktop check refused all 10 it should have and kept the other 5. Both are small tests I wrote myself.',
    code: { file: 'backend/product/chat.py', lines: '393–394', href: at('rag', 'backend/product/chat.py#L386-L396'),
      text: 'if values - supported or roles - supported_roles or ids - matched:\n    return abstain, []',
      says: 'If a recognised measurement has no support in the cited text, the check returns a refusal and no citations.' },
    stack: 'Python, PyMuPDF, SQLite FTS5, Ollama, React, Java for Android',
    main: ['Get the app', rag + '/releases/tag/v1.1.0'],
    links: [['Android 14+ (ARM64 APK, 34 MB)', ragApk], ['Windows x64 (unsigned, 42 MB)', ragExe], ['Source code', rag], ['How it was tested', at('rag', 'docs/operations/evaluation.md')], ['Sample PDF', '/screens/Orbit_Field_Notes.pdf'], ['Browser version, needs a local engine', 'https://rag-pdf-rakshak.vercel.app/']],
    shots: [
      { src: '/screens/reader.png', w: 1440, h: 900, alt: 'RAG-PDF reader: the answer “184 watts of electrical output” beside the source page with that passage highlighted', cap: 'A recorded run: a local Gemma 4 E2B answer with its cited page highlighted.' },
      { src: '/screens/rag-android.png', w: 1080, h: 2340, alt: 'RAG-PDF on Android: a citation opened as a sheet, with the sentence “At noon, the ridge array produced 184 watts” highlighted on the page', cap: 'The Android app. Tapping a citation opens its page.' },
    ],
    src: ['resume', 'rag-source', 'rag-release', 'rag-eval'],
  },
  {
    id: 'north', name: 'NORTH POLE', when: 'December 2026', badge: 'Third place, AI Sprouts Winter Hackathon',
    no: ['No cheating', 'Santa.'],
    what: 'has three elves pitch gifts from one letter. Each must quote the letter and spend at most $40.',
    prompt: 'Drag a price over the budget, or slip in a fake quote.',
    chips: [['ask', 'Ask Santa'], ['fake', 'Fake a quote']],
    honest: 'The gifts, starting prices and Santa’s verdict come from a run recorded on 13 December 2026. The fake quote is mine. Ask Santa replays that verdict at the original prices.',
    gist: 'Three AI agents pitch gifts from a letter. Code checks every quote and price before a judge picks one.',
    code: { file: 'lib/workshop.ts', lines: '195–202', href: at('north', 'lib/workshop.ts#L195-L202'),
      text: 'index < 0\n  ? "Unknown clause"\n  …\n  : cost > cents(input.budget)\n    ? "Over budget"',
      says: 'Each pitch gets a stamp. A line that isn’t in the letter, or a price over the budget, and it is out.' },
    part: 'I built it on my own for the hackathon, using ChatGPT, Codex and Claude Code for implementation, design and tests. It placed third.',
    rule: 'The elves pitch at the same time, then challenge each other. The server checks quoted lines against the letter and estimated prices against the budget. It can’t verify shop prices.',
    limit: 'Live runs send the letter to a model provider, so use invented details. When no model is available, the app replays a recorded debate and says so.',
    stack: 'Next.js, React, TypeScript, Zod, Vercel AI Gateway, Groq, Ollama',
    main: ['Try the live app', northLive],
    links: [['Live app', northLive], ['Source code', north], ['Hackathon submission', northSubmission]],
    shots: [{ src: '/screens/north-pole.jpg', w: 1440, h: 900, alt: 'The NORTH POLE app: an illustrated post office with three elves above a letter that begins Dear Santa', cap: 'The live app’s letter desk.' }],
    src: ['north-live', 'north-source', 'north-submission'],
  },
  {
    id: 'cortex', name: 'CORTEX', when: 'December 2026',
    no: ['No proof,', 'no money.'],
    what: 'plans an ad budget from what was known on the day. In the worst case, a missing result counts as a failure.',
    prompt: 'Drop the coin on a placement. Its proven results must reach the line.',
    chips: [['radio', 'Fund the radio'], ['board', 'Fund the billboard'], ['podcast', 'Fund the podcast']],
    honest: 'The placements, numbers and limit are invented. The poster uses the worst-case calculation from CORTEX, where unresolved outcomes count as failures.',
    gist: 'An ad-budget planner that uses only what was known on the day, exact arithmetic and a separate checker.',
    code: { file: 'code/cortex/metrics.py', lines: '106–108', href: at('cortex', 'code/cortex/metrics.py#L98-L122'),
      text: 'rate(\n    failures + unresolved,\n    total,',
      says: 'The worst case adds everything still unknown to the failures.' },
    part: 'I built it on my own in 24 hours for HackerRank Orchestrate. I directed the design and validation, and used Codex and Claude Code to implement and review it.',
    rule: 'A plain Python solver works in whole cents and exact fractions. A small local model may label an unfamiliar restriction, which can only tighten the plan. CORTEX recommends and never spends.',
    limit: 'The public repository is source only. The competition data isn’t in it, so the full run can’t be reproduced from there.',
    proof: 'Ranked 1,411 of 4,459, scoring 61.9 out of 100. The submitted plans earned 24.6 of 30 points. In my own recorded runs the optimiser matched exhaustive search on 450 small problems.',
    stack: 'Python, SQLite, Pydantic, Ollama',
    main: ['Source code', cortex],
    links: [['Source code', cortex], ['Engineering notes', at('cortex', 'docs/ENGINEERING.md')], ['Certificate', '/screens/hackerrank-orchestrate-certificate.png']],
    shots: [{ src: '/screens/hackerrank-orchestrate-certificate.png', w: 1440, h: 980, alt: 'HackerRank Orchestrate certificate for Rakshak D, December 2026. Final rank 1411 of 4,459.', cap: 'The certificate of participation, as issued.' }],
    src: ['cortex-source', 'hackerrank-challenge', 'hackerrank-cert'],
  },
  {
    id: 'seo', name: 'SEO-Sensei', when: 'October 2025, extended in 2026', badge: 'Second place, HackAbhigna national hackathon',
    no: ['No saying it', 'fifty times.'],
    what: 'audits a website and files one job for each cause, however many pages it touches.',
    prompt: 'Fifty of these 53 pages share one fault. Tap them and nag.',
    chips: [['nag', 'Nag about a page'], ['file', 'File it once']],
    honest: 'The counts come from a recorded crawl of a fictional 53-page ferry site. SEO-Sensei made 17 jobs. The dots show just one of them, and the three-tap limit is mine.',
    gist: 'A website auditor and Chrome extension that groups a repeated fault into one job, with Gemini drafting advice from measured facts.',
    code: { file: 'backend/app/site/analysis.py', lines: '470–472', href: at('seo', 'backend/app/site/analysis.py#L460-L472'),
      text: 'groups[check.issue].append((page, check))\n…\nfor issue, members in groups.items():',
      says: 'Pages are collected under the fault they share, and each fault becomes one job.' },
    part: 'With three teammates I built the Chrome extension and the FastAPI service in 24 hours, then connected Gemini. We placed second among at least 50 teams.',
    rule: 'Fixed rules measure the HTML and set the score. Gemini only drafts advice from what was measured, and any quote it uses must appear on the page.',
    limit: 'The public report replays the recorded crawl. The scanner doesn’t run JavaScript or measure search rankings.',
    stack: 'JavaScript, Chrome extension, Python, FastAPI, Gemini',
    main: ['Report (slow to wake)', 'https://seo-sensei-rd.onrender.com/?crawl=example'],
    links: [['Recorded report on Render', 'https://seo-sensei-rd.onrender.com/?crawl=example'], ['If it sleeps, see the summary', '/screens/report.png'], ['Source code', seo], ['Web release 2.0.2', seo + '/releases/tag/v2.0.2'], ['Chrome extension 2.0.1', seo + '/releases/tag/v2.0.1']],
    shots: [{ src: '/screens/report.png', w: 1440, h: 900, alt: 'SEO-Sensei’s sample audit summary with 17 issues and 3 of 53 pages blocked from search', cap: 'The recorded audit summary in the web app.' }],
    src: ['resume', 'linkedin', 'seo-source', 'seo-release'],
  },
  {
    id: 'punctum', name: 'Punctum', when: 'December 2026', badge: 'Version 3 is out for Android',
    no: ['No second', 'favourite.'],
    what: 'turns a day of GitHub commits into a disc you can play like a music box. Then it asks which one mattered, and you keep one.',
    prompt: 'Turn the disc to a commit and mark it. Then try to mark another.',
    chips: [['play', 'Hear the day'], ['mark', 'This one mattered']],
    honest: 'The 24 holes are my real commits from 17 December 2026, the day Punctum got its disc. The notes and scales are worked out the way the app does it. The real app moves the mark without the drama.',
    gist: 'An Android app that plays a day of GitHub commits as music. Its two home-screen widgets show the day as a disc or a tape.',
    part: 'I designed and built it alone: the GitHub sync, the drawing, the sound, the widgets and the signed releases.',
    rule: 'A day has room for one point. Marking another commit replaces it, but the old reason stays in memory while the app runs. Partial counts get a plus sign. An unknown day gets a dash.',
    limit: 'Android 8 and later, public commits only, and days follow India time. GitHub’s search can lag. Tested on emulators, not on a physical phone.',
    proof: 'Version 3 passed 95 unit tests, and 46 device tests on each of four Android versions, before release.',
    code: { file: 'data/Store.kt', lines: '213–214', href: at('punctum', 'app/src/main/kotlin/io/activitytape/widget/data/Store.kt#L213-L228'),
      text: "/** Marks a day's point, replacing the one it had. */\n@Synchronized fun put(login: String, point: Point) { load().getOrPut(login.lowercase()) { HashMap() }[point.day] = point; save() }",
      says: 'Points are stored by day, so a second one has nowhere to go but the first one’s place.' },
    stack: 'Kotlin, Jetpack Compose, RemoteViews, WorkManager, sound made on the phone',
    main: ['Get the APK (1.7 MB)', punctumApk],
    links: [['Android app 3.0.0 (APK, 1.7 MB)', punctumApk], ['Release notes and checksum', punctum + '/releases/tag/v3.0.0'], ['Source code', punctum], ['Design notes', at('punctum', 'DESIGN.md')]],
    shots: [
      { src: '/screens/punctum-day.png', w: 640, h: 1387, alt: 'Punctum’s day page: a dark disc with eleven holes, one marked in yellow, and “The point of today: Explain the format in the README”', cap: 'A day, with its point marked.' },
      { src: '/screens/punctum-roll.png', w: 640, h: 1387, alt: 'Punctum’s roll: each day of December and November as a row of holes on coloured paper', cap: 'The roll, up to 180 days.' },
      { src: '/screens/punctum-points.png', w: 640, h: 1387, alt: 'Punctum’s points page: fifteen marked commits, with buttons to tell someone what you did', cap: 'The points you kept.' },
      { src: '/screens/punctum-widget-disc.png', w: 958, h: 463, alt: 'Punctum’s wide disc widget, asking “What was the point of today?”', cap: 'The disc widget.' },
      { src: '/screens/punctum-widget-tape.png', w: 958, h: 463, alt: 'Punctum’s tape widget: a month of commits as punched holes with the wallpaper showing through', cap: 'The tape widget. App pictures use a made-up account.' },
    ],
    src: ['punctum-source', 'punctum-release'],
  },
  {
    id: 'aura', name: 'AURA', when: 'August to December 2025, now archived',
    no: ['No orders', 'from strangers.'],
    what: 'kept a calendar by chat, on your own computer. A document could suggest a change, but only you could approve it.',
    prompt: 'Something in a PDF wants into your calendar. Push it through the door.',
    chips: [['you', 'You: remind me at four'], ['pdf', 'A PDF: add an event Friday'], ['delete', 'You: delete my reminder']],
    honest: 'A small model of AURA’s real confirmation policy. Nothing here touches a calendar.',
    gist: 'A private assistant that ran on your own computer and asked before acting on anything it had read in a document.',
    code: { file: 'backend/app/agent/policy.py', lines: '57–58', href: at('aura', 'backend/app/agent/policy.py#L43-L69'),
      text: 'if from_document:\n    return FROM_DOCUMENT',
      says: 'It is the first question the policy asks. Whatever came out of a document has to wait for you.' },
    part: 'In a team of four, I ran the language model locally through llama.cpp and connected document search to each user’s own records.',
    rule: 'A policy check lets clear requests go ahead unless you’ve asked to approve every change. Anything from a document waits for you, and deleting always asks.',
    limit: 'Retired, with no security updates. The archive ships without model weights or personal data.',
    stack: 'Python, FastAPI, SQLite, Ollama',
    main: ['Source code', aura],
    links: [['Source code', aura], ['Archived release', aura + '/releases/tag/v1.0.0-archive']],
    shots: [{ src: '/screens/day.png', w: 1440, h: 900, alt: 'AURA turns a request into a work block, an appointment and a completed task, each with Undo', cap: 'One request, three changes, each with Undo.' }],
    src: ['resume', 'aura-source', 'aura-archive'],
  },
  {
    id: 'slate', name: 'Slate', when: 'November 2026, team prototype',
    no: ['No rubbing', 'it out.'],
    what: 'is one building-site record shared by a contractor, an engineer and an owner.',
    prompt: 'Take the eraser and try the cement.',
    chips: [['rub', 'Rub out the cement'], ['fix', 'Add a correction']],
    honest: 'The entries are invented. The rule is real: stock entries can be added to, never edited.',
    gist: 'One building-site record for a contractor, an engineer and an owner. Stock entries can be corrected, never rewritten.',
    code: { file: 'db/migrations/0002_stock_ledger_guards.sql', lines: '6 and 10', href: at('slate', 'src/db/migrations/0002_stock_ledger_guards.sql#L3-L11'),
      text: "RAISE EXCEPTION 'Table % is append-only', TG_TABLE_NAME USING ERRCODE = '55000';\n…\nCREATE TRIGGER stock_movements_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON stock_movements",
      says: 'The database itself refuses, so no screen can get round it.' },
    part: 'With Team SixSeven for Avishkar 2K26, I worked on the original capture times of photos, the owner’s decision notes, and checks across the three roles.',
    rule: 'Stock movements are only ever added. A correction is a new line that says who changed the balance and why, and the database protects the original.',
    limit: 'A team prototype. Supplier payments are simulated, and nothing is cryptographically tamper-proof.',
    stack: 'Next.js, TypeScript, Hono, Drizzle, PostgreSQL',
    main: ['Source code', slate],
    links: [['Source code', slate]],
    shots: [],
    src: ['slate-source', 'slate-photo', 'slate-decision', 'slate-roles'],
  },
]

/** Historical and fresh measurements are kept in tests/questions.mjs and tests/holdout.mjs. */
export const site: Machine = {
  id: 'ask', name: 'This site', when: 'December 2026',
  no: ['No making', 'things up.'],
  what: 'is a machine too. Ask it about me. It answers only from facts it has on file, and if none covers your question, it says no.',
  prompt: 'Ask what you’d ask in an interview.',
  chips: [['shipped', 'Anything shipped?'], ['won', 'What did you win?'], ['kubernetes', 'Do you know Kubernetes?']],
  honest: 'This one isn’t a toy. It is a real search over the facts on this site, running in your browser. Nothing you type is sent anywhere.',
  gist: 'A search that answers questions about me from sourced facts, or says no.',
  code: { file: 'src/lib/ask.ts', lines: '172–173', href: 'https://github.com/Rakshak-D/portfolio/blob/461a1f5175725eda840317bd7666336742f29da0/src/lib/ask.ts#L172-L173', text: 'const unknown = asked.find((w) => !df.has(key(w)))\nif (unknown) return no(unknown)', says: 'If a word that matters isn’t in any fact, the answer is no, and you’re told which word.' },
  rule: 'BM25 ranks the cards by keyword. One card has to cover every topic and give the right kind of number. Ask which projects use a tool and it compares their listed stacks.',
  limit: 'It matches words, so it can refuse fair questions or pick the wrong card. When it can, it shows a near match separately after a refusal.',
  proof: 'Earlier version. On 48 questions it had never seen, it answered 17 of 24 and refused 23 of the 24 it should have. This version got 13 of 16 answers and 15 of 16 refusals right on a new set. Three fair questions got a no. Once it corrected a premise instead of refusing.',
  stack: 'TypeScript. No model and no network',
  main: ['Ask me on LinkedIn', linkedin], links: [['Project facts and sources', '/plain'], ['Search tests and results', 'https://github.com/Rakshak-D/portfolio/blob/461a1f5175725eda840317bd7666336742f29da0/EVALUATION.md']], shots: [], src: [],
}

export const role = 'AI/ML engineering student'
export const seeking = 'I graduate in May 2027 and I’m looking for AI/ML engineering work on LLM apps, retrieval and agents.'
export const lead = 'I’m a final-year AI and machine learning student in Hassan, India. I build tools that read, plan and act for people, and I care most about when they should stop.'

export const education = {
  degree: 'B.E. in Artificial Intelligence and Machine Learning', school: 'Malnad College of Engineering, Hassan', when: '2023 to May 2027 (expected)',
}
export const skills: [string, string][] = [
  ['Retrieval and agents', 'BM25, BGE, OpenCLIP, reranking, ChromaDB, LangChain, LangGraph, Ollama, multi-agent debate with checked outputs'],
  ['Machine learning', 'PyTorch, scikit-learn, Hugging Face Transformers, fine-tuning and LoRA on FLAN-T5'],
  ['Software', 'Python, TypeScript, JavaScript, Kotlin, SQL, FastAPI, Next.js, PostgreSQL, Git, GitHub Actions'],
]
export interface Award { place: string; title: string; note: string; machine: Id; src: string }
export const awards: Award[] = [
  { place: 'Second', title: 'HackAbhigna national hackathon', note: 'October 2025. At least 50 teams.', machine: 'seo', src: 'linkedin' },
  { place: 'Third', title: 'AI Sprouts Winter Hackathon', note: 'December 2026. Built alone.', machine: 'north', src: 'north-submission' },
]
export const certs: [string, string, string][] = [
  ['DataCamp', 'AI Engineer for Data Scientists Associate', 'https://www.datacamp.com/certificate/AEDS0015352311411'],
  ['IBM SkillsBuild', 'Getting Started with Artificial Intelligence', 'https://www.credly.com/badges/fb66b259-778c-4902-acd5-0aaf5c979461'],
  ['NPTEL', 'The Joy of Computing using Python', 'https://nptel.ac.in/noc/E_Certificate/NPTEL25CS103S95800038710760312'],
  ['NPTEL', 'Public Speaking', 'https://nptel.ac.in/noc/E_Certificate/NPTEL25HS160S15800016010760312'],
]
