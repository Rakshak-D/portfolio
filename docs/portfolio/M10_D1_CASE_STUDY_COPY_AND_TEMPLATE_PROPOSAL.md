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

## 2. Source freshness and evidence

Claims below are limited to the immutable revisions already used by the portfolio audit. Current upstream default-branch SHAs are recorded for freshness only; they are not substituted as evidence and do not change the pinned source links.

| Project | Portfolio evidence pin | Current upstream `main` | Relationship and evidence status |
|---|---|---|---|
| RAG-PDF | [`7e9522618296af6a7f25652cc8161009d9a92685`](https://github.com/Rakshak-D/rag-pdf/tree/7e9522618296af6a7f25652cc8161009d9a92685) | `7e9522618296af6a7f25652cc8161009d9a92685` | Pin matches current upstream. Notebook implementation was inspected; runtime/model behavior was not established by that inspection. |
| SEO-Sensei | [`eefd2393cb3447d15e4068159b5c1bdd6dd1605c`](https://github.com/Rakshak-D/SEO-Sensei/tree/eefd2393cb3447d15e4068159b5c1bdd6dd1605c) | `77a6b9757decf708514823b2950edec1afd0dff6` | Pin differs from current upstream. Only the pinned revision supports this proposal's implementation claims. The newer rebuild requires a separate freshness, functionality, and authorship review. |
| AURA | [`b3e46b8f3f24b67919a396d4b93517fd5dec46b8`](https://github.com/Rakshak-D/AURA/tree/b3e46b8f3f24b67919a396d4b93517fd5dec46b8) | `9e98b50387c9149fb2bbe59380fc6c4618d6c065` | Pin differs from current upstream. Claims below refer only to the pinned revision and portfolio source audit; optional model/retrieval paths were not runtime-verified. |
| Sentinel | [`63b8e3450e7837be02a77dc10bdf036487753d29`](https://github.com/Rakshak-D/sentinel/tree/63b8e3450e7837be02a77dc10bdf036487753d29) | `c00c81968b07917e4834873e2c3a397b0e5dea11` | Pin differs from current upstream. Sentinel remains secondary. The existing route has citations to more than one reviewed revision; later work must preserve claim-to-revision boundaries. |

**Claim labels used in this proposal:** **SOURCE-VERIFIED** means implementation or test source was inspected at the stated pin; it does not by itself prove the code executed. **OWNER-CONFIRMED** is a contribution fact supplied by the owner. **NOT RUNTIME-VERIFIED** marks source-defined behavior that was not demonstrated running. **UNVERIFIED** marks a detail that must not be presented as fact without further evidence.

Sources reviewed include [M10 content and test triage](M10_CONTENT_AND_TEST_TRIAGE.md), [project evidence](PROJECT_EVIDENCE.md), [AURA source audit](AURA_SOURCE_AUDIT.md), and [project-lineup decision](PROJECT_LINEUP_DECISION.md), along with all four live routes, the shared layout/styles, the homepage project data, and the current case-study test files.

## 3. Featured case-study drafts

These drafts are for owner review only. Their section order is the proposed shared order; none of this text has been added to a production route.

### RAG-PDF — DRAFT — OWNER APPROVAL REQUIRED

#### 1. Overview

RAG-PDF is an experimental notebook pipeline for exploring retrieval over PDF text and extracted images. Its source keeps a page number and bounding-box position with text passages and image records, so retrieved material can be traced back to where it appeared in the document. The implementation explores text search, visual search, and combined retrieval before assembling context for a local-model path. **SOURCE-VERIFIED** at the pinned notebook revision. **NOT RUNTIME-VERIFIED** as a complete application or deployed service.

#### 2. My contribution

I developed RAG-PDF, with Codex assistance on frontend work. **OWNER-CONFIRMED.** This wording describes the project contribution without claiming that I independently authored every file or subsystem.

#### 3. How it works

The notebook loader uses PyMuPDF to extract text blocks and embedded-image references. Text is grouped into chunks using token count, vertical gaps, and overlap; the chunk records retain page and position metadata as well as stable identifiers and related image identifiers. The text path uses BGE embeddings and BM25, while the image path uses OpenCLIP; Chroma collections are kept separate for the modalities. Query modes can use semantic, BM25, or hybrid retrieval, including adaptive weighting and reciprocal-rank fusion. A cross-encoder reranks text candidates. The formatter selects material for a prompt, and the local-generation path sends text and image content to Ollama. These are descriptions of the pinned source structure, not claims that a particular model produced a correct answer. **SOURCE-VERIFIED; execution and output quality NOT RUNTIME-VERIFIED.**

#### 4. Evidence

The pinned repository includes notebook steps for loading, chunking, embedding, vector storage, retrieval, and language-model integration, alongside a manual question set and six ablation configurations. The key implementation references are [`rag_pipeline.py`](https://github.com/Rakshak-D/rag-pdf/blob/7e9522618296af6a7f25652cc8161009d9a92685/notebooks/rag_pipeline.py) and [`config.py`](https://github.com/Rakshak-D/rag-pdf/blob/7e9522618296af6a7f25652cc8161009d9a92685/notebooks/config.py). The source audit found saved outputs in notebooks 01–04 and 06, but not in retrieval stage 05 or `rag_pipeline.ipynb`. Two small reports use different question counts (14 and 20), and the metric code includes heuristic overlap measures. This supports describing the experiment's mechanisms and test setup; it does not support a reproducible quality result. **SOURCE-VERIFIED** at [`7e952…`](https://github.com/Rakshak-D/rag-pdf/tree/7e9522618296af6a7f25652cc8161009d9a92685); no retrieval or answer-quality score is proposed.

#### 5. Limitations

This is an experimental notebook pipeline, not evidence of a verified production application or deployment. The inspected snapshot does not establish a reproducible retrieval or answer-quality result, OCR capability, or the behavior of the separate application currently being modified. Notebook cells and configuration show intended local-model paths, but this audit did not run them or establish a working model installation. A notebook output or diagram must not be described as a running application capture. **SOURCE-VERIFIED boundaries; runtime, OCR, deployment, and quality claims UNVERIFIED.**

#### 6. Links

Proposed route: [`/work/rag-pdf`](../../src/pages/work/rag-pdf.astro). Source pin: [RAG-PDF at `7e9522618296af6a7f25652cc8161009d9a92685`](https://github.com/Rakshak-D/rag-pdf/tree/7e9522618296af6a7f25652cc8161009d9a92685). Repository: [Rakshak-D/rag-pdf](https://github.com/Rakshak-D/rag-pdf). A future return link should target the RAG-PDF Work entry while keeping existing query-based return URLs compatible until their replacement is tested.

### SEO-Sensei — DRAFT — OWNER APPROVAL REQUIRED

#### 1. Overview

SEO-Sensei has two versions that need separate descriptions. The October 2025 hackathon version was built by a four-person team. A newer rebuild also exists, but its current functionality, source freshness, and authorship have not been verified as a continuation of the hackathon version. The source-backed technical description below applies only to the immutable portfolio pin, `eefd2393cb3447d15e4068159b5c1bdd6dd1605c`. **OWNER-CONFIRMED** team history; **SOURCE-VERIFIED** implementation only at the pin; newer rebuild status beyond its existence requires separate review.

#### 2. My contribution

For the October 2025 hackathon version, I was part of a four-person team and primarily worked on the SEO analyzer and Chrome extension. **OWNER-CONFIRMED.** This statement is limited to that version. It does not assign the whole project to me, describe other teammates' work, or claim that I personally implemented each subsystem in the current rebuild.

#### 3. How it works

At the pinned revision, a client submits a URL to an authenticated `POST /analyse-url` endpoint. The service validates the URL and fetches HTML through a bounded fetch path, then parses observable page signals into a typed result. The deterministic analyzer covers technical and indexability signals, metadata, headings and content, links and images, structured data, social markup, and related HTML signals. Gemini recommendations are optional and disabled by default; when enabled, the model receives bounded context after deterministic analysis, and its recommendations do not change the score. The Streamlit dashboard and Manifest V3 extension consume the API; the extension client does not fetch the target page directly. **SOURCE-VERIFIED** at the pin; actual live Gemini behavior **NOT RUNTIME-VERIFIED**.

#### 4. Evidence

The pinned source contains parser and fetch-boundary tests, including unsafe destination and redirect handling. The route, scoring, fetch, and optional-model references are [`main.py`](https://github.com/Rakshak-D/SEO-Sensei/blob/eefd2393cb3447d15e4068159b5c1bdd6dd1605c/backend/app/main.py), [`engine.py`](https://github.com/Rakshak-D/SEO-Sensei/blob/eefd2393cb3447d15e4068159b5c1bdd6dd1605c/backend/app/seo/engine.py), [`fetcher.py`](https://github.com/Rakshak-D/SEO-Sensei/blob/eefd2393cb3447d15e4068159b5c1bdd6dd1605c/backend/app/security/fetcher.py), and [`gemini.py`](https://github.com/Rakshak-D/SEO-Sensei/blob/eefd2393cb3447d15e4068159b5c1bdd6dd1605c/backend/app/ai/gemini.py). A focused test subset run against that revision passed 93 tests; that is test evidence for the selected code paths, not a product-quality measure. The fetch implementation constrains redirects, response size, and request time, and revalidates same-host redirects. This is a process-level mitigation whose guarantees still depend on the HTTP libraries, operating system, DNS behavior, and network path. The source-linked evidence supports explaining those controls without claiming that every network attack is prevented. **SOURCE-VERIFIED** at [`eefd239…`](https://github.com/Rakshak-D/SEO-Sensei/tree/eefd2393cb3447d15e4068159b5c1bdd6dd1605c).

#### 5. Limitations

The SEO score is an engineering heuristic over selected HTML signals. It is not a Google ranking, traffic, or page-quality prediction. The inspected checks do not establish backlink authority, traffic, page speed or Core Web Vitals, search intent, or overall content quality. Fake-client Gemini tests do not establish live provider quality. Deployment, adoption, and real-world outcomes were not established by the pinned evidence. The October 2025 team attribution must not be transferred to the current rebuild. The repository image at `assests/images/Extension.png` has unclear provenance and displays an unverified third-party score; it is excluded from this proposal. **SOURCE-VERIFIED limitations; current rebuild authorship/functionality and outcomes UNVERIFIED.**

#### 6. Links

Proposed route: [`/work/seo-sensei`](../../src/pages/work/seo-sensei.astro). Source pin: [SEO-Sensei at `eefd2393cb3447d15e4068159b5c1bdd6dd1605c`](https://github.com/Rakshak-D/SEO-Sensei/tree/eefd2393cb3447d15e4068159b5c1bdd6dd1605c). Repository: [Rakshak-D/SEO-Sensei](https://github.com/Rakshak-D/SEO-Sensei). A later copy pass should add a distinct, reviewed source link for the current rebuild only after its identity and evidence basis are confirmed.

### AURA — DRAFT — OWNER APPROVAL REQUIRED

#### 1. Overview

AURA is a self-hosted productivity application whose pinned source describes authenticated workflows for tasks, routines, schedules, reminders, and chat records. Its core scheduling path is explicit and deterministic. The source also defines optional local-model and document-retrieval paths, which must remain distinct from the core because the portfolio source audit did not run them. The homepage status “Working self-hosted app; being rewritten” is an owner-supplied draft status, not independent evidence of a public deployment. **SOURCE-VERIFIED** core structure at the pin; status wording is an **OWNER-SUPPLIED DRAFT**; optional paths are **NOT RUNTIME-VERIFIED**.

#### 2. My contribution

I developed AURA. **OWNER-CONFIRMED.** This identifies my contribution at the project level; it does not claim independent authorship of every dependency, subsystem, or file.

#### 3. How it works

The inspected revision uses FastAPI routes and authenticated, user-scoped records backed by SQLAlchemy and SQLite. Its core includes task and routine records, reminder scheduling, and a bounded chat/action path. The scheduling logic assembles routine tasks using explicit rules. Notifications are delivered over a WebSocket path. Separately, a lazy adapter can connect to `llama-cpp-python` when an appropriate GGUF model is provisioned; the repository manifest names Phi-3 Mini, but the model was not downloaded or run in the source audit. An optional retrieval path uses SentenceTransformers and ChromaDB. These model and retrieval paths are not prerequisites for the described deterministic scheduling core. **SOURCE-VERIFIED** structure; model and retrieval execution **NOT RUNTIME-VERIFIED**.

#### 4. Evidence

The source audit inspected the pinned route, persistence, scheduling, reminder, authentication, and optional-adapter code. The linked implementation includes [`main.py`](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/main.py), [`schedule_service.py`](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/services/schedule_service.py), [`reminder_service.py`](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/services/reminder_service.py), and the separately defined [`llm_models.py`](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/models/llm_models.py) and [`rag_service.py`](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/services/rag_service.py). At the exact pinned revision, GitHub Actions run 37729957665 passed its Python, frontend, browser, localhost-container, persistence, and backup-restore jobs. That CI result supports tested behavior in that revision and environment; it does not establish a public service or user outcome. The existing portfolio page also labels its architecture illustration as source-derived and states that optional paths were not executed in the review. **SOURCE-VERIFIED** at [`b3e46b…`](https://github.com/Rakshak-D/AURA/tree/b3e46b8f3f24b67919a396d4b93517fd5dec46b8); CI evidence is revision-specific.

#### 5. Limitations

The audited deployment model assumes one host and one Uvicorn worker. SQLite state, scheduler execution, and WebSocket connections are process-local. Reminder delivery is at-least-once, so a crash or retry can cause duplicate delivery. Optional local inference and document retrieval were not runtime-verified by the portfolio audit, and no model-quality result was established. The audit did not establish an autonomous agent, public deployment, user outcomes, or a security guarantee. The draft “self-hosted” status must not be expanded into a public availability claim. **SOURCE-VERIFIED operational boundaries; public deployment, quality, outcomes, and optional-path execution UNVERIFIED.**

#### 6. Links

Proposed route: [`/work/aura`](../../src/pages/work/aura.astro). Source pin: [AURA at `b3e46b8f3f24b67919a396d4b93517fd5dec46b8`](https://github.com/Rakshak-D/AURA/tree/b3e46b8f3f24b67919a396d4b93517fd5dec46b8). Repository: [Rakshak-D/AURA](https://github.com/Rakshak-D/AURA). A future Work return link should land on AURA’s own homepage entry and preserve legacy return URLs during migration.

## 4. Sentinel preservation plan

Sentinel remains the only project under “Also built,” retains `/work/sentinel`, its existing source links and legacy URLs, and stays explicitly in progress. Do not add a “My contribution” paragraph until the owner supplies personal-contribution wording. The existing route documents manually managed local tasks, a source-cited evidence brief built from a synthetic GitHub fixture, and the absence of established live provider integration. Those boundaries must remain visible.

Sentinel can reuse shared page-frame, navigation, skip-link, focus, link, section-heading, and limitation/evidence disclosure primitives later. Its unique operations, fixture explanation, citations, and project artwork should remain project-specific. Do not force it into the featured six-section copy format as part of this round. Its existing route cites multiple reviewed source revisions; any later consolidation must preserve the pin attached to each retained claim rather than attributing all evidence to `63b8e3450e7837be02a77dc10bdf036487753d29`.

## 5. Media-use proposal and approval matrix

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

## 6. Shared Astro template proposal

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

## 7. Test migration proposal for M10-D2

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

## 8. Owner approvals and verification gaps

The following contribution decisions are already supplied and should not be asked again: RAG-PDF was developed by the owner with Codex-assisted frontend work; AURA was developed by the owner; the October 2025 SEO-Sensei hackathon version was a four-person team project and the owner primarily worked on the analyzer and Chrome extension. No Sentinel contribution statement has been supplied.

Before M10-D2 writes copy into production, owner review is requested for:

1. Approve, edit, or reject each of the three complete draft narratives, including whether the proposed “How it works” detail and limitations are readable for the intended audience.
2. Confirm whether “I developed RAG-PDF, with Codex assistance on frontend work” and “I developed AURA” accurately express the intended personal attribution.
3. Confirm the preferred wording for the October 2025 SEO-Sensei team contribution and approve keeping the current rebuild explicitly separate until its source and authorship are checked.
4. Decide whether the owner wants to provide a personally verified Sentinel contribution statement later; otherwise omit that section's personal claim.
5. Approve or decline each media class in the matrix, and separately review any particular poster, diagram, or notebook output before use. Real product captures remain a distinct approval, with M10-B still blocked.
6. Confirm the shared-shell direction: common semantic structure and navigation, project-specific content/components and styles, additive fragment compatibility, and native disclosures/no-JS reading.

Verification gaps remain: the current SEO-Sensei rebuild's precise source basis, runtime behavior, and authorship need their own review; current upstream SEO/AURA/Sentinel SHAs differ from the immutable pins; optional RAG-PDF and AURA model paths were not runtime-verified; and media licensing/privacy/provenance must be reviewed for any selected asset. None of these gaps is filled by this proposal.

## 9. M10-D2 boundary

M10-D2 may implement only after owner approval of the copy and shared-template direction. It may introduce the shared structural shell and focused replacement tests while preserving each project's individual artwork, technical explanation, caveats, source pins, fragments, and styles where they carry identity. It may not invent contribution details, change project order, generalize SEO-Sensei hackathon authorship to the rebuild, add a Sentinel authorship claim, include unapproved media, claim runtime or deployment behavior not demonstrated by evidence, or implement M10-B scenes. The production routes remain unchanged until that next round is explicitly authorized.
