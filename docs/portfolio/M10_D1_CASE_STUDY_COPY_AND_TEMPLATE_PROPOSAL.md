# M10-D1 — Case-Study Copy and Shared-Template Proposal

**Status: DRAFT — OWNER APPROVAL REQUIRED**

**Round:** Documentation-only proposal. No production route, content, style, test, or shared data was changed.

## 1. Verified baseline

| Check | Verified result |
|---|---|
| Repository | `Rakshak-D/portfolio`, private |
| Base branch and SHA | `origin/main` at `a367550ebb454d35b2bdcf439690306805ddd0c4` |
| M10-C integration | PR #7 merged at the base SHA |
| Required post-merge workflow | [Run 44134192227](https://github.com/Rakshak-D/portfolio/actions/runs/44134192227), completed successfully on the exact base; Astro check, production build, and Playwright passed |
| Development branch | `origin/dev/portfolio` at `089ed859bcfdd77857683c263383e439aa44985c`; unchanged |
| Documentation branch | `docs/m10-d1-case-study-copy-plan`, created from the verified base SHA |
| Other work | Pre-existing untracked M9/M10-A evidence was preserved; the detached `portfolio-m7d-r1` worktree remains at `bf5a197172324d836368d0a71676aaccc20772af` |

The existing case-study routes are [RAG-PDF](../../src/pages/work/rag-pdf.astro), [SEO-Sensei](../../src/pages/work/seo-sensei.astro), [AURA](../../src/pages/work/aura.astro), and [Sentinel](../../src/pages/work/sentinel.astro). They share [PortfolioLayout](../../src/layouts/PortfolioLayout.astro) and [case-study.css](../../src/styles/case-study.css), while retaining individual project stylesheets and artwork. The shared layer currently covers the page surface, skip link, common header/navigation, focus treatment, and links. Project styles retain the editorial compositions, diagrams, and responsive behavior that make the pages distinct.

The current homepage data and route definitions in [homepage.ts](../../src/data/homepage.ts) retain the three featured projects in RAG-PDF → SEO-Sensei → AURA order, with Sentinel secondary. Existing case-study routes and robots policy are outside this proposal; no production change is authorized here.

## 2. Existing page inventory and review basis

The current routes are [RAG-PDF](../../src/pages/work/rag-pdf.astro), [SEO-Sensei](../../src/pages/work/seo-sensei.astro), [AURA](../../src/pages/work/aura.astro), and [Sentinel](../../src/pages/work/sentinel.astro). They share [PortfolioLayout](../../src/layouts/PortfolioLayout.astro) and [case-study.css](../../src/styles/case-study.css), while retaining individual project stylesheets and artwork. The shared layer currently covers the page surface, skip link, common header/navigation, focus treatment, and links. Project styles retain their separate editorial compositions, diagrams, and responsive behavior.

The homepage data in [homepage.ts](../../src/data/homepage.ts) keeps featured order RAG-PDF → SEO-Sensei → AURA and Sentinel secondary. The source revisions and claim-by-claim provenance for the following drafts are consolidated in the editorial evidence matrix immediately after them. The draft copy is not in a production route.

Sources reviewed include [M10 content and test triage](M10_CONTENT_AND_TEST_TRIAGE.md), [project evidence](PROJECT_EVIDENCE.md), [AURA source audit](AURA_SOURCE_AUDIT.md), and [project-lineup decision](PROJECT_LINEUP_DECISION.md), as well as all four routes, the shared layout/styles, homepage project data, and the current case-study test files.

## 3. Featured case-study drafts

**DRAFT — OWNER APPROVAL REQUIRED.** Section headings below define the proposed structure. The paragraphs are written as visitor-facing copy; source links and review notes are identified separately.

### RAG-PDF — DRAFT — OWNER APPROVAL REQUIRED

#### 1. Overview

RAG-PDF is an experimental notebook project for exploring how text and embedded images in a PDF can be retrieved together. It keeps passages connected to their page and position, so a result can be traced back to part of the source document. The pinned repository documents this notebook-based retrieval pipeline; it does not show a complete web application.

#### 2. My contribution

I developed RAG-PDF. Separate frontend work involved Codex assistance, and that frontend is not demonstrated by the pinned notebook snapshot.

#### 3. How it works

The notebook loader uses PyMuPDF to extract text blocks and image references from a PDF. It groups text into overlapping chunks and keeps page, bounding-box, and identifier metadata with each passage and related image. For text, the pipeline combines BGE embeddings with BM25; for images, it uses OpenCLIP. When caption text is available, its representation can be blended with the image embedding. ChromaDB stores the two retrieval paths separately. A query can use semantic search, keyword search, or a hybrid of the two; hybrid modes use adaptive weights and reciprocal rank fusion to combine candidates. A cross-encoder reranks text results. The formatter then selects passages and images for the local Ollama generation path. Text and image results keep their page references as they move toward generation, so their source location remains inspectable in the notebook. That structure lets the experiments compare text-only, image-only, and combined retrieval while retaining each result's place in the PDF. These mechanisms explain how the experiment is organized, while leaving its measured answer quality as a separate question.

#### 4. Evidence

The pinned repository contains notebooks for document loading, chunking, embeddings, vector storage, retrieval, and language-model integration. It also includes a manual question set and configurations for comparing retrieval approaches. Some notebooks have saved outputs, while the retrieval stage and main pipeline do not. The source and notebook structure can therefore be inspected, but the available material does not provide a repeatable end-to-end run tied to fixed inputs, configuration, and results.

#### 5. Limitations

This remains an experimental notebook pipeline, not a verified deployed product or complete web application. The pinned snapshot does not establish OCR capability or reproducible retrieval and answer quality. The reports do not consistently link results to the same question set, runtime, and configuration, and the included overlap measures are heuristic. The Ollama path is defined in source but was not runtime-verified in this review. Nothing in this notebook snapshot demonstrates the separate frontend work. Notebook output or portfolio artwork should not be presented as a running application capture.

#### 6. Links

Portfolio route: [`/work/rag-pdf`](../../src/pages/work/rag-pdf.astro). Pinned source: [RAG-PDF at `7e9522618296af6a7f25652cc8161009d9a92685`](https://github.com/Rakshak-D/rag-pdf/tree/7e9522618296af6a7f25652cc8161009d9a92685). Repository: [Rakshak-D/rag-pdf](https://github.com/Rakshak-D/rag-pdf). The source references below point to the notebook pipeline and its configuration.

### SEO-Sensei — DRAFT — OWNER APPROVAL REQUIRED

#### 1. Overview

SEO-Sensei spans two distinct versions. The original October 2025 hackathon project was a four-person team effort. The technical mechanisms described here come from a later implementation at commit `eefd2393cb3447d15e4068159b5c1bdd6dd1605c`, dated October 5, 2026; they should not be read as a description of what the team delivered at the hackathon. Current rebuilding work continues beyond that source pin and has not been fully audited for this case study.

#### 2. My contribution

During the October 2025 hackathon, I primarily worked on the SEO analyzer and Chrome extension as part of the four-person team. This contribution statement applies to that hackathon version. It does not assign the later implementation or current rebuild to me or to the earlier team.

#### 3. How it works

In the pinned 2026 implementation, a client sends a URL to an authenticated API endpoint. The service validates the address, fetches the page’s HTML within configured limits, and parses its visible technical and content signals into a typed result. The deterministic analyzer covers metadata, headings, links, images, structured data, social markup, and indexability signals. An optional Gemini path can suggest recommendations after the deterministic analysis; it does not change the score. The Streamlit dashboard and browser extension use the API, while the extension does not fetch the target page itself. The fetch path checks destinations, validates network addresses, and rechecks same-host redirects, with limits on redirect count, response size, and request time.

#### 4. Evidence

The pinned revision provides parser and fetch-boundary tests for HTML fixtures, unsafe destinations, and redirect handling. The API, analyzer, fetcher, and Gemini boundary can be inspected in the source links below. Those tests exercise selected code paths; they do not show live Gemini recommendation quality or establish that the current rebuild behaves identically.

#### 5. Limitations

The score is an engineering heuristic over selected HTML signals, not a Google ranking or a prediction of traffic. It describes the fetched HTML, not how a search engine ultimately ranks a page. The inspected implementation does not establish backlink authority, page speed, Core Web Vitals, search intent, or overall content quality. Gemini is optional, and fake-client tests do not demonstrate live provider behavior. Fetch safeguards reduce exposure to unsafe requests but depend on the HTTP stack, operating system, DNS, and network path; they are not a universal security guarantee. Deployment and real-world outcomes were not established by the pinned source. The later rebuild’s functionality and authorship need separate review before making claims about it. The repository image `assests/images/Extension.png` is excluded because its provenance and displayed score are unverified.

#### 6. Links

Portfolio route: [`/work/seo-sensei`](../../src/pages/work/seo-sensei.astro). Technical source pin: [SEO-Sensei at `eefd2393cb3447d15e4068159b5c1bdd6dd1605c`](https://github.com/Rakshak-D/SEO-Sensei/tree/eefd2393cb3447d15e4068159b5c1bdd6dd1605c). Repository: [Rakshak-D/SEO-Sensei](https://github.com/Rakshak-D/SEO-Sensei). The technical evidence is dated October 5, 2026; it is distinct from the October 2025 hackathon version.

### AURA — DRAFT — OWNER APPROVAL REQUIRED

#### 1. Overview

AURA is a productivity application for authenticated task, routine, schedule, reminder, and chat workflows. In the examined source, application records are stored through SQLAlchemy and SQLite, while the core schedule is assembled with explicit rules. Separate local-model and document-retrieval paths are also present, but they are optional and have not been demonstrated running as part of this review.

#### 2. My contribution

I developed AURA.

#### 3. How it works

FastAPI routes handle authenticated requests and user-scoped records. SQLAlchemy persists application data in SQLite. The task and routine workflow uses explicit schedule rules, while a separate reminder service manages due reminders and notification delivery. WebSocket connections carry notifications. The source also defines an authenticated, bounded chat/action path, separate from task planning. The examined deployment supports one host and one Uvicorn worker: scheduler state and WebSocket connections are process-local, so the inspected setup does not support simply adding multiple application workers while keeping those behaviors coordinated. The source also defines a lazy adapter for local inference through `llama-cpp-python` and a document-retrieval path using SentenceTransformers and ChromaDB. These optional paths are separate from the deterministic task and schedule core. In practice, that means the source-backed story is about saved task and routine state plus rule-based planning; a chat model is not required for the schedule itself. The notification channel is for reminders, not a claim of streaming model responses.

#### 4. Evidence

The pinned implementation links below cover the API, persistence models, schedule and reminder services, and optional model/retrieval adapters. Tests at the pin cover authentication, database integrity, and reminder reliability. Together, those checks provide code-level evidence for access boundaries, saved records, and reminder behavior in the tested environment. CI at the same pinned revision passed Python, frontend, browser, container, persistence, and backup-restore checks. That supports the tested behavior in that revision and environment; it is not evidence of public availability or user outcomes.

#### 5. Limitations

The one-host, one-worker assumption matters: SQLite state, scheduler execution, and WebSocket connections are process-local, which limits multi-worker operation without additional coordination. Reminder delivery is at-least-once, so retries or a crash can produce duplicate notifications. The local model and retrieval paths were not runtime-verified, and no model-quality result was established. The source manifest names Phi-3 Mini, but no local model was loaded or evaluated for this case study. The source does not establish public deployment, an autonomous assistant, or outcomes for users. “Self-hosted” describes the project’s intended operating model; it should not be read as a public deployment claim.

#### 6. Links

Portfolio route: [`/work/aura`](../../src/pages/work/aura.astro). Pinned source: [AURA at `b3e46b8f3f24b67919a396d4b93517fd5dec46b8`](https://github.com/Rakshak-D/AURA/tree/b3e46b8f3f24b67919a396d4b93517fd5dec46b8). Repository: [Rakshak-D/AURA](https://github.com/Rakshak-D/AURA). CI evidence: [run 37729957665](https://github.com/Rakshak-D/AURA/actions/runs/37729957665), on the pinned revision.

## 4. Editorial evidence matrix — not visitor copy

This matrix preserves the source and contribution basis for the drafts. Status labels in this section are editorial annotations and should not appear in the published case-study prose.

| Project and claim | Evidence status | Revision and evidence | Editorial boundary |
|---|---|---|---|
| RAG-PDF is an experimental notebook retrieval pipeline with page/position metadata and text/image retrieval paths | SOURCE-VERIFIED; execution NOT RUNTIME-VERIFIED | Pin [`7e9522618296af6a7f25652cc8161009d9a92685`](https://github.com/Rakshak-D/rag-pdf/tree/7e9522618296af6a7f25652cc8161009d9a92685); [`rag_pipeline.py`](https://github.com/Rakshak-D/rag-pdf/blob/7e9522618296af6a7f25652cc8161009d9a92685/notebooks/rag_pipeline.py), [`config.py`](https://github.com/Rakshak-D/rag-pdf/blob/7e9522618296af6a7f25652cc8161009d9a92685/notebooks/config.py). Current upstream `main` matches this pin. | Does not demonstrate a web application, deployed product, OCR, or separate frontend implementation. Owner-confirmed: developed by the owner; frontend work involved Codex assistance. |
| RAG-PDF quality and output claims | UNVERIFIED | Manual questions and six ablation configurations exist; saved notebook outputs are partial; reports use inconsistent question counts (14 and 20), and overlap metrics are heuristic. | Do not present reproducible retrieval or answer quality, or portray notebook output as an app capture. |
| Sentinel route and implementation boundaries | SOURCE-VERIFIED at the existing route's cited revisions; personal contribution UNVERIFIED | Existing [`Sentinel route`](../../src/pages/work/sentinel.astro) cites the original pin [`63b8e3450e7837be02a77dc10bdf036487753d29`](https://github.com/Rakshak-D/sentinel/tree/63b8e3450e7837be02a77dc10bdf036487753d29) plus later reviewed revisions. Current upstream `main` is `c00c81968b07917e4834873e2c3a397b0e5dea11`. | Retain Sentinel as secondary and preserve claim-to-revision links. Do not add a personal-contribution statement. |
| SEO-Sensei hackathon contribution | OWNER-CONFIRMED | October 2025 project: four-person team; owner primarily worked on the analyzer and Chrome extension. | Applies only to the October 2025 hackathon version; do not infer other team roles or later authorship. |
| SEO-Sensei technical mechanisms | SOURCE-VERIFIED at the later pinned revision | Commit [`eefd2393cb3447d15e4068159b5c1bdd6dd1605c`](https://github.com/Rakshak-D/SEO-Sensei/tree/eefd2393cb3447d15e4068159b5c1bdd6dd1605c), dated October 5, 2026; [`engine.py`](https://github.com/Rakshak-D/SEO-Sensei/blob/eefd2393cb3447d15e4068159b5c1bdd6dd1605c/backend/app/seo/engine.py), [`fetcher.py`](https://github.com/Rakshak-D/SEO-Sensei/blob/eefd2393cb3447d15e4068159b5c1bdd6dd1605c/backend/app/security/fetcher.py), [`gemini.py`](https://github.com/Rakshak-D/SEO-Sensei/blob/eefd2393cb3447d15e4068159b5c1bdd6dd1605c/backend/app/ai/gemini.py). Current upstream `main` is `77a6b9757decf708514823b2950edec1afd0dff6`. | These 2026 mechanisms are not evidence of the October 2025 delivery. The current rebuild continues beyond the pin and has not been fully audited for this narrative. |
| SEO-Sensei score, Gemini, fetch, deployment and outcome claims | SOURCE-VERIFIED limitations; live Gemini behavior NOT RUNTIME-VERIFIED; outcomes UNVERIFIED | Pinned analyzer/fetcher and fake-client Gemini tests; portfolio [project evidence](PROJECT_EVIDENCE.md). | Score is heuristic; no ranking/traffic prediction, live Gemini quality, deployment, or real-world outcome claim. Fetch controls are bounded mitigations, not guarantees. |
| AURA project-level contribution | OWNER-CONFIRMED | Owner confirmation recorded in [project evidence](PROJECT_EVIDENCE.md) and [AURA source audit](AURA_SOURCE_AUDIT.md). | Say “I developed AURA”; do not claim independent authorship of every subsystem. |
| AURA persistence, schedule, reminder, and notification mechanisms | SOURCE-VERIFIED at the pinned revision | Pin [`b3e46b8f3f24b67919a396d4b93517fd5dec46b8`](https://github.com/Rakshak-D/AURA/tree/b3e46b8f3f24b67919a396d4b93517fd5dec46b8); [`main.py`](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/main.py), [`schedule_service.py`](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/services/schedule_service.py), [`reminder_service.py`](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/services/reminder_service.py). Exact-pin [CI run](https://github.com/Rakshak-D/AURA/actions/runs/37729957665) succeeded. Current upstream `main` is `9e98b50387c9149fb2bbe59380fc6c4618d6c065`. | SQLite persists application records. Examined deployment assumes one host/one Uvicorn worker; scheduler/WebSocket behavior is process-local; reminders are at-least-once and can duplicate. No public deployment or user-outcome inference. |
| AURA local model and document-retrieval paths | SOURCE-VERIFIED as optional definitions; NOT RUNTIME-VERIFIED | [`llm_models.py`](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/models/llm_models.py), [`rag_service.py`](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/services/rag_service.py), [model manifest](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/model_manifest.json). | Keep optional from the tested core; no model-quality result, autonomous-assistant, or runtime claim. |

## 5. Sentinel preservation plan

Sentinel remains the only project under “Also built,” retains `/work/sentinel`, its existing source links and legacy URLs, and stays explicitly in progress. Do not add a “My contribution” paragraph until the owner supplies personal-contribution wording. The existing route documents manually managed local tasks, a source-cited evidence brief built from a synthetic GitHub fixture, and the absence of established live provider integration. Those boundaries must remain visible.

Sentinel can reuse shared page-frame, navigation, skip-link, focus, link, section-heading, and limitation/evidence disclosure primitives later. Its unique operations, fixture explanation, citations, and project artwork should remain project-specific. Do not force it into the featured six-section copy format as part of this round. Its existing route cites multiple reviewed source revisions; any later consolidation must preserve the pin attached to each retained claim rather than attributing all evidence to `63b8e3450e7837be02a77dc10bdf036487753d29`.

## 6. Media-use proposal and approval matrix

No media was imported, generated, edited, or published in this round.

| Candidate | Proposed treatment | Evidence/permission needed | M10-D1 decision |
|---|---|---|---|
| Existing project posters | Keep only where useful, caption as original portfolio artwork; never call it a product screenshot | Confirm existing attribution and ensure context does not imply a running app | Eligible for later owner review; not a substitute for product capture |
| Existing source-derived diagrams | Label as “Source-derived architecture diagram” or equivalent; describe only relationships present in the cited revision | Check every node/edge and cite the revision(s) it represents; provide meaningful text alternative | Eligible for later owner review |
| Notebook output | Exact label **“Notebook output”**; exclude evaluation scores/metrics and private document content | Owner confirms source/licensing and privacy review of the actual input/output; inspect provenance before use | Conditional; no notebook output selected |
| `assests/images/Extension.png` | Do not use or repeat its displayed score | Provenance and score remain unverified; no approval supplied | Excluded |
| Real application screenshot/recording | Only an authentic capture of the actual running project with accurate label and context | Separate owner approval for capture, privacy, provenance, licensing, and publication | Not approved in M10-D1; M10-B first-scene capture remains blocked |
| Fabricated/generated UI or third-party stock image | None | Not permitted under current instructions | Prohibited |

The M10-B dependency is unchanged: the first Work scene needs a real owner-approved capture. This proposal does not fill that gap with poster art, diagrams, notebook images, or a simulated interface.

## 7. Shared Astro template proposal

### Recommended shape

Use a shared static Astro **structural shell** for the three featured routes, with project-specific page content and styles. Keep each route as an explicit page module and preserve server-rendered HTML. A proposed `CaseStudyShell.astro` may own document-level semantics and repeated chrome: skip link, common project navigation, `<main>`, project heading association, a contents/navigation region where useful, section landmarks, and shared link/focus primitives. Each project page should supply named content regions or components for the six proposed sections, while retaining its own diagram, explanatory markup, technical tables, or other source-specific presentation.

Keep common route identity, canonical project route, pinned repository URL/revision, and Work return destination in small typed metadata where that reduces duplication. Do not encode all technical content, arbitrary diagrams, SVG structure, limitation prose, or project-specific visual composition in one universal object. Project-specific copy and components should remain close to the route that uses them. Validate source links from the explicit pinned revision, not a mutable default-branch URL.

### Keep, share, and replace only with parity

| Area | Proposal |
|---|---|
| Keep | `PortfolioLayout.astro`, shared fonts/tokens, current `case-study.css`, each route, each project's art and its own stylesheet, and source-cited content that remains accurate. |
| Share | Common header/navigation semantics, skip/focus behavior, main landmark, section heading conventions, repeated section spacing/link treatment, disclosure affordances, and route metadata/link helpers. |
| Keep project-specific | RAG page-model and retrieval diagrams; SEO request/fetch/analyzer explanation and signal groups; AURA core-versus-optional architecture and operation details; Sentinel fixture/citation and manual-operation content. |
| Remove only after parity | Duplicate structural markup or selectors demonstrated to be equivalent and covered by route-matrix replacement tests. Do not delete a project stylesheet or old fragment in D2 merely to reduce file count. |

### Navigation, fragments, and progressive reading

Keep the five-route set and native page navigation. Featured Work return links should point to the matching entry (`/#work-rag-pdf`, `/#work-seo-sensei`, `/#work-aura`); Sentinel should return to `/#secondary-work`. Preserve existing `/?project=…#work-index` behavior and legacy Sentinel URLs as compatibility paths until browser-history and direct-load tests prove an additive migration safe. The current homepage IDs—`#hero`, `#statement`, `#work`, `#also-built`, `#toolbox`, `#about`, `#contact`, `#work-rag-pdf`, `#work-seo-sensei`, `#work-aura`, and `#secondary-work`—must remain stable.

Existing case-study fragments such as `#main`, `#at-a-glance`, `#technical-details`, `#evidence`, `#limits`, `#system`, `#page-model`, `#retrieval`, `#evidence-path`, `#operations`, and `#boundaries` must continue to load directly. Where a new section ID is needed, prefer retaining the old ID on the same meaningful destination or adding an alias target; do not silently break a saved deep link. Use native links and `<details>/<summary>` where disclosure is appropriate. With JavaScript disabled, all essential copy, source links, and document navigation remain present and usable. Diagrams require concise text alternatives or an adjacent explanation, while their caption must identify them as diagrams rather than captures. No project demo or motion is required to read the page.

## 8. Test migration proposal for M10-D2

No application tests were changed in D1. The controlling inventory is the [M10 content and test triage](M10_CONTENT_AND_TEST_TRIAGE.md): 14 KEEP, 62 REWRITE LATER, 18 RETIRE WITH REPLACEMENT, and 3 INVESTIGATE across the audited 97-test suite. Existing tests should remain until equivalent replacement coverage lands and passes; retirement must never be used as a route to a green suite.

| Existing coverage | D2 proposal | Preserve / replacement invariant |
|---|---|---|
| `tests/aura-featured-lineup.spec.ts`: featured order, Sentinel secondary/legacy path, AURA boundaries, no-JS content | Keep lineup/secondary-route invariants; convert repeated AURA assertions to a shared four-route fixture where the template changes them | Exact route-to-project mapping, pinned evidence, Sentinel legacy behavior, meaningful static content |
| `tests/rag-case-study.spec.ts`, `tests/case-study.spec.ts`, `tests/sentinel-case-study.spec.ts`: route-specific source, limits, links, reading, reduced motion, and capture checks | Rewrite duplicated content/layout assertions as data-driven route cases; retain unique project-specific checks; investigate capture-only tests separately | Correct pin/caveat per claim, route load, native reading, reduced-motion reading, route-specific content |
| `tests/reading-flow-m8f-a-r1.spec.ts`, `tests/product-experience-m8f-a.spec.ts`: overview, technical disclosures/fragments, no-JS, browser history | Replace redundant route-specific selectors only after a four-route fragment/disclosure matrix passes with and without JS | Direct fragment load, disclosure target, focus order, native history, no-JS content |
| `tests/work-return-context.spec.ts` and return-link assertions in route tests | Migrate to matching Work-entry anchors and browser Back/Forward; keep legacy query and Sentinel destinations covered through transition | Correct return destination, no forced focus, preserved history and legacy compatibility |
| `tests/text-reflow.spec.ts` and `tests/m9-0-foundation.spec.ts` case-study width tests | Parameterize reading/reflow tests across all four routes and 200% root-text enlargement; preserve five-viewports coverage | No clipping/overflow, readable type, project artwork/content remains in bounds |
| `tests/accessibility-m8d-b.spec.ts`, focus tests, and route navigation tests | Update only selectors affected by a structural shell; add actual browser checks for semantic names and visible focus if markup changes | Contrast, keyboard traversal, correctly named links, useful diagram alternatives |
| `tests/quality-audit.spec.ts` | Keep unchanged unless route output truly changes | Exactly five intended static routes; all five remain non-indexable |
| Capture/browser-artifact tests | INVESTIGATE; retain only when capture itself is a separately useful review artifact, never as an arbitrary-wait product invariant | No fabricated media; test assertions remain deterministic and independent of screenshot generation |

For D2, every test disposition should be mapped by current test name to a replacement test name and the invariant retained before removing or rewriting that assertion. Test the shared structure, exact per-project source links, six-section order for featured projects, limitations, media labels, no-JavaScript access, direct fragments, keyboard/focus/history, five viewports, 200% root text, and reduced motion. Sentinel stays in the route matrix for regression coverage but is not assigned a personal-contribution section.

## 9. Owner approvals and verification gaps

The following contribution decisions are already supplied and should not be asked again: RAG-PDF was developed by the owner with Codex-assisted frontend work; AURA was developed by the owner; the October 2025 SEO-Sensei hackathon version was a four-person team project and the owner primarily worked on the analyzer and Chrome extension. No Sentinel contribution statement has been supplied.

Before M10-D2 writes copy into production, owner review is requested for:

1. Approve, edit, or reject each of the three complete draft narratives, including whether the proposed “How it works” detail and limitations are readable for the intended audience.
2. Confirm whether “I developed RAG-PDF, with Codex assistance on frontend work” and “I developed AURA” accurately express the intended personal attribution.
3. Confirm the preferred wording for the October 2025 SEO-Sensei team contribution and approve keeping the current rebuild explicitly separate until its source and authorship are checked.
4. Decide whether the owner wants to provide a personally verified Sentinel contribution statement later; otherwise omit that section's personal claim.
5. Approve or decline each media class in the matrix, and separately review any particular poster, diagram, or notebook output before use. Real product captures remain a distinct approval, with M10-B still blocked.
6. Confirm the shared-shell direction: common semantic structure and navigation, project-specific content/components and styles, additive fragment compatibility, and native disclosures/no-JS reading.

Verification gaps remain: the current SEO-Sensei rebuild's precise source basis, runtime behavior, and authorship need their own review; current upstream SEO/AURA/Sentinel SHAs differ from the immutable pins; optional RAG-PDF and AURA model paths were not runtime-verified; and media licensing/privacy/provenance must be reviewed for any selected asset. None of these gaps is filled by this proposal.

## 10. M10-D2 boundary

M10-D2 may implement only after owner approval of the copy and shared-template direction. It may introduce the shared structural shell and focused replacement tests while preserving each project's individual artwork, technical explanation, caveats, source pins, fragments, and styles where they carry identity. It may not invent contribution details, change project order, generalize SEO-Sensei hackathon authorship to the rebuild, add a Sentinel authorship claim, include unapproved media, claim runtime or deployment behavior not demonstrated by evidence, or implement M10-B scenes. The production routes remain unchanged until that next round is explicitly authorized.
