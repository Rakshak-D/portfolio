# M10-0 — Content Intake and Test Triage

## 1. Scope and verified repository baseline

This document is a planning audit only. It does not approve new public copy, alter application behavior, or authorize the M10-A redesign. It records evidence from the merged source and proposes a test migration; owner answers and approval remain pending.

| Item | Verified state |
|---|---|
| Repository | Rakshak-D/portfolio; GitHub metadata reports PRIVATE |
| Merged source base | origin/main at 0730ea0dd860f9ba50062b6d5e086b27e5527f21 |
| Development reference | origin/dev/portfolio at 089ed859bcfdd77857683c263383e439aa44985c; it has not been advanced by this task |
| PR #3 | Merged to main at 0730ea0dd860f9ba50062b6d5e086b27e5527f21 |
| Merged M9-0 test correction | 89473a8c141983a99f8f5f5b9c7f31609bdd50a2 is included in the merge |
| Post-merge CI | Run 43931672247 succeeded on 0730ea0dd860f9ba50062b6d5e086b27e5527f21; check/build/browser job succeeded, with 97 Chromium tests reported passed |
| New branch | docs/m10-0-content-test-triage, created directly from verified origin/main at 0730ea0dd860f9ba50062b6d5e086b27e5527f21 |
| Local scope at intake | Tracked tree and index were clean. Existing untracked M9-0 diagnostics/evidence were preserved and are excluded from this document and any commit |
| Protected historical worktree | portfolio-m7d-r1 remains detached at bf5a197172324d836368d0a71676aaccc20772af; it was not changed |

PR #3’s merge and the successful post-merge run were checked before work. The repository’s current GitHub metadata confirms private visibility. The workflow runs check, build, and browser tests on push and pull_request; it contains no deployment, release, or artifact-publication step. This task changes no workflow, hosting, indexing, contacts, résumé data, or application code.

The merged application contains five static routes: /, /work/rag-pdf, /work/seo-sensei, /work/aura, and /work/sentinel. The shared layout retains noindex, nofollow, noarchive for the routes. Keep the route set and indexing gate until an explicitly approved migration.

The owner selected “The Press Room, scrolled” as the next design direction. Its planned chapters, native-scroll approach, media rules, performance targets, and architecture below are restated as planning constraints from the owner’s brief, not implementation results.

Planning constraints for later rounds:

- Seven primary navigation destinations: Hero, Statement, Work, Also built, Toolbox, About and Contact. Work contains three featured scenes, one each for RAG-PDF, SEO-Sensei and AURA.
- Keep the print-inspired palette, three existing font families and approved artwork. Use native scrolling; desktop Work scenes may be sticky for about two screens per featured project, while mobile scenes stack normally.
- Limit idle motion to two visible effects at once, with plate drift no greater than 2px and loops of at least 24 seconds. Pause offscreen and in hidden tabs; disable under reduced motion. Use CSS scroll-driven animation only where supported, with a verified IntersectionObserver fallback. No browser-support claim is made here.
- Later architecture may use static Astro sections and small TypeScript enhancements, and may remove homepage React only if the replacement no longer needs it. The stated homepage JavaScript target is under 20 KB gzip; reserve media geometry to reduce layout shift.
- Case studies may target roughly 400–600 words, subject to accurate evidence and owner-approved content. Real approved captures only; optional muted 8–12-second loops should remain under 1.5 MB, play only in view and have a still for reduced motion. AVIF/WebP stills are preferred where appropriate. No media is generated or selected in this round.
- New copy should remain plain, specific and evidence-backed. No new portfolio copy is proposed in this document.

Known performance debt remains **PRE-EXISTING — DEFERRED TO M9-B — NOT PASSED**:

- Clean-home CLS was approximately 0.002599 in the documented R6 throttled profile.
- Direct Work-anchor CLS was approximately 0.29613335 on exact main and 0.29628258 on M9-0.
- Existing Work-entry p95 was approximately 33.3ms under the documented throttled profile.
- The owner-provided Work-anchor Lighthouse audit reported Performance 84, Accessibility 100, Best Practices 100, SEO 60, and CLS approximately 0.247. It is not a clean-home audit.
- Strict CLS 0.000 and the 60fps motion target are unmet. The new-animation floor remains 50fps on the agreed throttled profile.
- The Windows-specific fallback-font proposal was rejected for production because cross-platform portability was not established.
- Native browser zoom, real screen-reader traversal, contribution/source freshness checks, publication permissions, hosting security review, and explicit launch approval remain open.

The intentional noindex policy is not an SEO defect to “fix.” No M10-A code or test work is authorized here.

## 2. Existing content and evidence inventory

Classifications distinguish repository evidence from personal or publication approval:

- **REPO-VERIFIED** — directly supported by inspected repository source/evidence. This verifies what the repository contains, not who personally authored each part.
- **OWNER-CONFIRMED** — explicitly provided or approved by the owner. Only the featured lineup and the scrolled Press Room direction are treated as approved in this planning scope.
- **UNVERIFIED** — not established by the available source or test evidence.
- **OWNER-INPUT REQUIRED** — a personal fact, contribution, permission, or editorial choice that must come from the owner.

Existing copy being present in this private repository does not itself approve its reuse in a new public-facing narrative.

### Current sections

| Current section | Existing material and source | Evidence and repetition | Status and later input |
|---|---|---|---|
| Home / identity | Content type: personal identity, academic descriptor and navigation. Name and current academic descriptor are in [homepage data](../../src/data/homepage.ts#L3). The page mounts the interactive React island and a no-JavaScript fallback in [index.astro](../../src/pages/index.astro#L1). Identity, engineering statement, CTA and poster presentation are rendered in [PortfolioHome.tsx](../../src/components/PortfolioHome.tsx#L378). | Current app source establishes what is displayed. The same project summaries are repeated in the Work field and on separate project routes. The current first impression gives substantial space to poster artwork. | Name and academic details appear in existing private-review content; accuracy and permission for the new public narrative still require confirmation. Exact hero introduction, proof line, displayed designation and voice are OWNER-INPUT REQUIRED. No replacement copy is drafted here. |
| Work / featured projects | Content type: project facts, implementation claims and navigation. [homepage.ts](../../src/data/homepage.ts#L23) contains project summaries, detail bullets, source destinations and case-study routes; the approved featured IDs are RAG-PDF, SEO-Sensei, AURA at [lines 74–78](../../src/data/homepage.ts#L74). | Each featured project is introduced in homepage data and again in its case study. The case studies carry more technical explanation and caveats than a short-scrolling chapter needs. | The lineup is OWNER-CONFIRMED by the M8H-B instruction. Personal contribution, team/inherited/AI-assisted work, current demonstrations and public media are UNVERIFIED until separately confirmed. |
| Also built / Sentinel | Content type: secondary project facts and contribution boundary. Sentinel has a concise in-progress summary in [homepage.ts](../../src/data/homepage.ts#L60), and is rendered in the homepage’s secondary-work area in [PortfolioHome.tsx](../../src/components/PortfolioHome.tsx#L497). | The summary and the retained [Sentinel case study](../../src/pages/work/sentinel.astro#L43) overlap. Its manual task flow and fixture-backed evidence are bounded; it is not described as a completed autonomous assistant. | Sentinel is secondary, not a fourth featured poster. Keeping it visible as secondary engineering work is established in the accepted lineup decision. Personal contribution and any other secondary project require OWNER INPUT REQUIRED. |
| Toolbox (planned, not a current standalone section) | Content type: proposed skills/proficiency claims. Technologies are mentioned in project summaries, case studies and source evidence; the current homepage has no standalone Toolbox chapter. | Repository dependencies demonstrate repository use, not independent proficiency. Current technology references should not be automatically converted into a personal skills claim. | OWNER INPUT REQUIRED: categorize each tool as independently used, used with guidance or AI assistance, experimentally explored, or not yet comfortable claiming. |
| About | Content type: personal and academic information. Existing biography, education and interests are maintained in [homepage.ts](../../src/data/homepage.ts#L3) and rendered in [PortfolioHome.tsx](../../src/components/PortfolioHome.tsx#L525). | The existing academic descriptor and degree context recur in page metadata and body content. M10-A’s new one-line identity should not repeat an entire About section. | Historical project records describe some details as owner-supplied for private review. Exact institution, degree, field, graduation timing, current status, career interests, opportunity/location preferences and excluded details require OWNER INPUT REQUIRED for the new narrative. A photo is optional and requires explicit permission. |
| Contact | Content type: personal contact and publication permission. Existing destinations are centralized in [homepage.ts](../../src/data/homepage.ts#L7). Contact UI is in [PortfolioHome.tsx](../../src/components/PortfolioHome.tsx#L560). | Contact endpoints are rendered in one section and referenced by internal safety documentation. Do not echo their values in this planning document. | Current values must remain unchanged in M10-0. Public-use approval, email-copy control, optional contact methods and any résumé publication are OWNER INPUT REQUIRED. No résumé is currently approved for publication. |
| RAG-PDF case study | [Route](../../src/pages/work/rag-pdf.astro#L30) covers the notebook pipeline, retrieval and evidence; its visible scope boundary is at [lines 290–295](../../src/pages/work/rag-pdf.astro#L290). | The source pin and verified boundaries are in [PROJECT_EVIDENCE.md](PROJECT_EVIDENCE.md#L5). The route repeats the homepage summary, then explains text/image retrieval, experiments, model path and limitations. Some wording is audit-like because the results are not reproducibly established. | REPO-VERIFIED for the pinned repository behavior only. The examined source pin is 7e9522618296af6a7f25652cc8161009d9a92685. No reproducible quality score, production app, OCR, deployment, user outcome or individual subsystem authorship is established. OWNER INPUT REQUIRED for personal contribution and usable real media. |
| SEO-Sensei case study | [Route](../../src/pages/work/seo-sensei.astro#L29) explains deterministic HTML checks, score scope and optional Gemini; visible boundaries/evidence are at [lines 68–82](../../src/pages/work/seo-sensei.astro#L68). | The source snapshot and caveats are in [PROJECT_EVIDENCE.md](PROJECT_EVIDENCE.md#L36). The score’s heuristic limitation and mocked Gemini test boundary appear in both overview and detailed content. Some defensive repetition can be consolidated later without losing the distinction between a signal score and search results. | REPO-VERIFIED at examined pin eefd2393cb3447d15e4068159b5c1bdd6dd1605c. It does not establish ranking, traffic, live provider quality or deployment. The evidence record notes the inspected upstream repository may have advanced; recheck current source before a public narrative. Contribution scope and real media are OWNER INPUT REQUIRED. |
| AURA case study | [Route](../../src/pages/work/aura.astro#L29) describes authenticated task/reminder/schedule workflows; limitations and authorship qualification appear at [lines 212–231](../../src/pages/work/aura.astro#L212). | The pinned source audit is in [AURA_SOURCE_AUDIT.md](AURA_SOURCE_AUDIT.md#L1). Its main summary and optional local-model/document-retrieval boundaries are repeated between the overview, technical appendix and limitations. | REPO-VERIFIED at pin b3e46b8f3f24b67919a396d4b93517fd5dec46b8. Source-inspected optional local inference and Chroma retrieval were not runtime-verified by that audit; CI and localhost smoke results do not establish public deployment. Individual authorship is not established. OWNER INPUT REQUIRED for personal contribution and media. The project evidence table still contains an older “lineup review only” label at [line 63](PROJECT_EVIDENCE.md#L63); the later owner approval of AURA as featured supersedes that historical status but this document does not edit it. |
| Sentinel case study | [Route](../../src/pages/work/sentinel.astro#L29) covers the current manual CLI and fixture-backed evidence; limitations are visible in its overview/limits sections. | The project evidence and contribution boundary are in [PROJECT_EVIDENCE.md](PROJECT_EVIDENCE.md#L20). Its in-progress status, fixed synthetic fixture and lack of live GitHub reading need to remain clear. | REPO-VERIFIED at the route’s pinned source snapshot. Do not claim a completed autonomous assistant, live connected-account reader, or personal authorship beyond owner-confirmed scope. Current-source freshness and personal contribution require verification before publication. |

The project evidence document explains its immutable source pins and explicitly says repository ownership or commit attribution does not establish individual feature ownership. It distinguishes implementation from unverified outcomes. Keep that distinction in all future copy.

### Repetition and defensive wording

- Homepage summaries and case-study openings repeat project purpose; the future three Work chapters should give the short explanation once and link to the detailed route.
- Case studies intentionally distinguish source-inspected paths from runtime-verified paths. RAG-PDF contains explicit caution around unreproducible evaluation; SEO-Sensei bounds the score as an engineering heuristic; AURA separates optional model/retrieval paths from verified deterministic workflows; Sentinel is in progress with manual and fixture-backed behavior.
- Terms such as “not an application screenshot,” “not runtime-verified,” and “does not establish” are used to prevent a visual or source claim from overstating evidence. M10-D may consolidate repeated caveats, but must preserve each substantive boundary in clear, ordinary language.
- Current case-study illustrations are portfolio-authored explanatory artwork/diagrams, not project UI. Do not relabel them as screenshots.

## 3. Owner content questionnaire

Every item below is **OWNER INPUT REQUIRED**. Please answer only the questions you can verify; unknown items can remain unanswered. This is not draft portfolio copy.

### A. Hero

1. What exact one-line introduction should appear below your name?
2. What one factual proof line should follow it, and what source/evidence supports that statement?
3. Which name and professional designation do you approve for display?
4. What tone should the hero convey within the approved plain-language voice?

### B. Featured projects

Answer the following separately for RAG-PDF, SEO-Sensei and AURA.

1. What problem does this project actually address?
2. What parts did you personally implement?
3. Which parts were team contributions, inherited code, integrations, or AI-assisted work?
4. What is demonstrably working today, and how can it be reproduced?
5. Which limitations must remain visible?
6. Is the current public source-repository link usable and approved?
7. Is a real running version available to capture? If so, how can it be accessed safely?
8. Which actual screenshots or recordings can you provide?
9. Do you approve each supplied capture for public portfolio use?
10. Are there privacy, licensing, security or confidentiality restrictions?

Do not infer individual contribution from repository ownership or commit history alone.

### C. Secondary projects

1. Should Sentinel remain in “Also built,” and what personally verified work should be attributed to you?
2. Are there other projects you want considered? For each, provide its source, role, evidence, current state and limitations. Do not include every historical project by default.

### D. Toolbox

For each language, framework, model tool, infrastructure tool and testing tool you want listed, mark one:

- Independently used.
- Used with guidance or AI assistance.
- Explored experimentally.
- Not yet comfortable claiming.

Which tools can you personally demonstrate using, and in which repository or project?

### E. About

1. Which education institution, degree, field and graduation timing do you approve for publication?
2. Should current academic status appear?
3. What career interests and types of opportunity are you seeking?
4. Are location or work preferences relevant and approved to include?
5. What personal introduction or interests do you want included?
6. What information should be excluded?
7. Do you want a portrait considered? If yes, will you supply and approve the image and its use?

### F. Contact and résumé

1. Which email address may be published?
2. Should the email-copy control be included?
3. Which GitHub and LinkedIn destinations are approved for publication?
4. Should a résumé link exist now, later, or not at all?
5. Is any other contact method authorized?

Current values and publication settings are unchanged and are not repeated here.

### G. Visual media

For each featured project, please identify:

| Project | Real app available? | Screenshot/video available? | Desired screen or action | Public-use approval | Sanitization/licensing constraints | Missing material |
|---|---|---|---|---|---|---|
| RAG-PDF | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED |
| SEO-Sensei | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED |
| AURA | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED | OWNER INPUT REQUIRED |

Repository review found no confirmed real application screenshots or product recordings for the featured projects. Existing portfolio posters, architecture diagrams, explanatory illustrations and browser screenshots show the portfolio or explain code; they are not captures of a running project. Media availability and permission remain OWNER INPUT REQUIRED.

## 4. Project media availability and approval matrix

| Project | Evidence in this repository | What is not established | Approval state |
|---|---|---|---|
| RAG-PDF | Site-authored poster/diagram and pinned notebook evidence; source detail at [PROJECT_EVIDENCE.md](PROJECT_EVIDENCE.md#L5) | A running app, real product UI capture, generated answer, reproducible retrieval evaluation or permission to publish external/local captures | OWNER INPUT REQUIRED |
| SEO-Sensei | Site-authored poster/diagram and pinned source tests; evidence at [PROJECT_EVIDENCE.md](PROJECT_EVIDENCE.md#L36) | A verified current UI capture or live demonstration; the inspected extension image’s origin and relation to current source were not established | OWNER INPUT REQUIRED |
| AURA | Site-authored schedule/artwork and architecture explanation; source audit at [AURA_SOURCE_AUDIT.md](AURA_SOURCE_AUDIT.md#L1) | An application screenshot or verified public service; optional inference and Chroma retrieval were not runtime-verified by the portfolio source audit | OWNER INPUT REQUIRED |

The checked-in captions explicitly distinguish the portfolio artwork from application screenshots: RAG-PDF [lines 58–59](../../src/pages/work/rag-pdf.astro#L58), SEO-Sensei [lines 58–63](../../src/pages/work/seo-sensei.astro#L58), AURA [lines 55–60](../../src/pages/work/aura.astro#L55), and Sentinel [lines 58–63](../../src/pages/work/sentinel.astro#L58). Sentinel’s source-derived map is also labeled as an explanation rather than a live execution trace. No mockup, stock image, generated portrait or invented product UI is proposed.

Capture checklist for each project: verify real app access; identify the exact screen/action; capture only real software; redact private data and credentials; check repository and third-party asset licensing; obtain the owner’s public-use approval; preserve a matching still for reduced motion; and record the source/version shown. All items are pending owner input.

## 5. Complete Playwright test triage

The merged suite has 15 spec files and 97 individually named Chromium tests, confirmed by Playwright’s test listing and the post-merge CI log. Counts below sum to 14 KEEP, 62 REWRITE LATER, 18 RETIRE WITH REPLACEMENT, and 3 INVESTIGATE.

**Method key:** B/WU means a real Chromium browser test intended to run on both Windows and Ubuntu CI. U+B/WU means source/data-level assertions plus a browser smoke for visible behavior. CAP/WU means keep functional assertions in both CI environments while treating screenshots/recordings as bounded review captures, not brittle pixel snapshots. No current assertion is changed in M10-0. Proposed tests must avoid platform-specific exact font positions and line metrics while keeping meaningful overflow, focus, touch, contrast and semantic checks.

### tests/about-transition-m8e-a.spec.ts — 6 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L21 — the About chapter registers its rule and name without changing layout, then stays settled](../../tests/about-transition-m8e-a.spec.ts#L21) | About content remains visible and settled; exact rule/data attribute and one-shot animation are implementation-specific. | **REWRITE LATER — M10-A/C.** Assert chapter visibility, readable content, no layout movement from enhancement and no repeat-triggered content loss. B/WU. |
| [L73 — direct About anchor navigation reaches readable content and triggers the one-time handoff](../../tests/about-transition-m8e-a.spec.ts#L73) | Direct fragment navigation reaches About and links; also expects the old motion handoff. | **REWRITE LATER — M10-A.** Load the About chapter anchor directly, verify heading/links and URL/scroll destination without requiring animation. B/WU. |
| [L86 — reduced motion presents the finished rule and type without running the handoff](../../tests/about-transition-m8e-a.spec.ts#L86) | Reduced-motion content is static/readable; tied to current transform, class and animation name. | **REWRITE LATER — M10-E.** Verify static readable chapter and no active forbidden motion under reduce preference, without asserting a specific transform. B/WU. |
| [L105 — About and its case-study links remain readable through direct anchors without JavaScript](../../tests/about-transition-m8e-a.spec.ts#L105) | Static anchors, readable About, case-study links and narrow overflow. | **KEEP — M10-A.** Update selectors to chapter markup; retain no-JS anchor and overflow invariant. B/WU. |
| [L127 — the Work poster and Escape path still work before navigating into About](../../tests/about-transition-m8e-a.spec.ts#L127) | Escape closes selected-project state and returns to the old poster trigger. | **RETIRE WITH REPLACEMENT — M10-A/B.** Replace with keyboard navigation from Work to About chapter and correct focus/URL behavior; no carousel Escape expectation. B/WU. |
| [L151 — the About chapter stays inside the viewport and text frame at all review widths](../../tests/about-transition-m8e-a.spec.ts#L151) | No clipping/overflow; fixed text-frame and current name composition are coupled to current layout. | **REWRITE LATER — M10-C.** With approved About content, assert reflow/no clipping at agreed viewports rather than exact current frame geometry. B/WU. |

### tests/accessibility-focus.spec.ts — 4 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L9 — Skip to content moves keyboard focus to the main landmark](../../tests/accessibility-focus.spec.ts#L9) | Skip link reaches main by keyboard; exact current outline/color is presentation-coupled. | **REWRITE LATER — M10-A/E.** Preserve keyboard skip/focus destination and visible contrast, asserting ratio/visibility rather than a fixed color. B/WU. |
| [L35 — poster labels are concise and project-specific in the Work field](../../tests/accessibility-focus.spec.ts#L35) | Project name/action is announced and Enter selects old poster state. | **REWRITE LATER — M10-B.** Assert each Work scene/media link has project-specific accessible name and correct route/action. B/WU. |
| [L50 — Work entry focuses its trigger and does not steal a later focus choice](../../tests/accessibility-focus.spec.ts#L50) | Focus does not jump after Work-entry deferred callback; tied to current trigger and RAF implementation. | **REWRITE LATER — M10-A.** Navigate to a chapter, move focus, then verify scroll enhancement never steals that choice. B/WU with keyboard input. |
| [L82 — Escape returns keyboard focus to the project selection trigger](../../tests/accessibility-focus.spec.ts#L82) | Escape closes an old selection and restores a selection trigger. | **RETIRE WITH REPLACEMENT — M10-B.** Replace with keyboard scene navigation, native case-study link activation and browser Back/Forward focus/URL expectations. B/WU. |

### tests/accessibility-m8d-b.spec.ts — 7 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L90 — focus indicators retain a 3:1 palette edge on light and dark surfaces at desktop and mobile widths](../../tests/accessibility-m8d-b.spec.ts#L90) | Focus-indicator contrast across both surface colors. | **KEEP — M10-E.** Retain computed-colour contrast and visible keyboard focus using semantic controls. B/WU. |
| [L131 — representative body and secondary text meet WCAG AA after foreground compositing](../../tests/accessibility-m8d-b.spec.ts#L131) | Computed text contrast includes ancestor alpha compositing. | **KEEP — M10-E.** Keep contrast math and select representative live content from the approved design. B/WU. |
| [L188 — generated RAG-PDF diagram counters retain readable text contrast on paper](../../tests/accessibility-m8d-b.spec.ts#L188) | Diagram text contrast; depends on current counter SVGs/selectors. | **REWRITE LATER — M10-D.** Check actual retained diagram labels and surfaces for text contrast after template/art integration. B/WU. |
| [L203 — diagram connectors and SEO weight bars retain non-text contrast against their actual fields](../../tests/accessibility-m8d-b.spec.ts#L203) | Non-text contrast; bound to current SVG and bar implementation. | **REWRITE LATER — M10-D.** Evaluate actual remaining diagram/control graphics against computed adjacent fields. B/WU. |
| [L258 — project lettering and labels on coral poster plates meet text contrast](../../tests/accessibility-m8d-b.spec.ts#L258) | Text contrast in retained poster artwork. | **KEEP — M10-B.** Keep the contrast invariant for poster media/labels that remain; do not treat colors alone as state. B/WU. |
| [L315 — paper-surface source links keep readable text contrast when hovered](../../tests/accessibility-m8d-b.spec.ts#L315) | Hover text contrast; exact hover RGB is not durable. | **REWRITE LATER — M10-D/E.** Measure computed contrast for actual source links in default, hover and focus states. B/WU. |
| [L341 — the homepage scene announces its current identity, Work, and selected-project state](../../tests/accessibility-m8d-b.spec.ts#L341) | Live-region announces Identity/Work/selected poster; current hidden-state model is obsolete. | **RETIRE WITH REPLACEMENT — M10-A/B.** Replace with semantic chapter headings/nav, accessible project scene names, and no hidden focusable content; do not announce scroll every frame. B/WU plus accessibility-tree inspection. |

### tests/aura-featured-lineup.spec.ts — 10 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L8 — Work features exactly RAG-PDF, SEO-Sensei, and AURA in the approved order](../../tests/aura-featured-lineup.spec.ts#L8) | Owner-approved featured lineup and order. | **KEEP — M10-B.** Assert semantic Work order and project-to-source/case-study mapping. U+B/WU. |
| [L19 — AURA is keyboard-selectable and Escape restores its index focus](../../tests/aura-featured-lineup.spec.ts#L19) | Old poster selection and Escape focus restoration. | **RETIRE WITH REPLACEMENT — M10-B.** Replace with keyboard reachability of AURA scene links and correct focus after native navigation/history. B/WU. |
| [L34 — AURA can be selected and returned by touch at mobile and narrow widths](../../tests/aura-featured-lineup.spec.ts#L34) | Touch selects a poster and restores old Work state. | **RETIRE WITH REPLACEMENT — M10-B.** Replace with actual touch scroll through stacked Work scenes and tap-through to case study/source without trapping vertical scroll. B/WU touch device emulation. |
| [L56 — legacy Sentinel project URLs open the retained Sentinel case study](../../tests/aura-featured-lineup.spec.ts#L56) | Compatibility route for old Sentinel URL. | **KEEP — M10-D.** Preserve until an explicit route migration is approved; test exact legacy URL and retained case-study destination. B/WU. |
| [L64 — AURA case study exposes the overview, verified boundaries, and pinned repository evidence](../../tests/aura-featured-lineup.spec.ts#L64) | AURA claim boundary and pinned-source content; page-specific selectors. | **REWRITE LATER — M10-D.** Drive shared-template route assertions from AURA data, exact source pin, scope/limitations and evidence links. U+B/WU. |
| [L83 — AURA cover and overview links reach the overview and open technical evidence](../../tests/aura-featured-lineup.spec.ts#L83) | Section fragment and native details behavior; current class names. | **REWRITE LATER — M10-D.** Test semantic overview/evidence targets and direct disclosure fragments for the shared template. B/WU with JS on/off. |
| [L94 — Sentinel remains reachable as secondary work and its Work return lands there](../../tests/aura-featured-lineup.spec.ts#L94) | Sentinel’s secondary placement and return link. | **KEEP — M10-A/D.** Preserve visible “Also built” link and return destination through shell/template changes. B/WU. |
| [L109 — AURA and secondary Sentinel descriptions remain available without JavaScript](../../tests/aura-featured-lineup.spec.ts#L109) | Essential project descriptions and links without JS. | **KEEP — M10-A/D.** Keep static Work and secondary project links in the server-rendered document. B/WU with JS disabled. |
| [L132 — AURA poster and reading layout stay in bounds across review widths](../../tests/aura-featured-lineup.spec.ts#L132) | No clipped art/overflow; old poster bounds/layout are pinned. | **REWRITE LATER — M10-B.** Verify approved media has reserved dimensions, no clipping/overflow, and text/actions remain reachable across widths. B/WU. |
| [L154 — captures the AURA project journey and responsive reading evidence](../../tests/aura-featured-lineup.spec.ts#L154) | Route path plus generated browser captures; capture is not a visual baseline. | **REWRITE LATER — M10-B.** Keep the actual home-to-AURA journey assertion; make review capture opt-in and use only owner-approved real media. CAP/WU. |

### tests/case-study.spec.ts — 6 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L37 — SEO-Sensei case study is direct-loadable, source-linked, and readable at review widths](../../tests/case-study.spec.ts#L37) | Direct route, repository link, caveat/disclosure and responsive reading; many SEO-specific selectors. | **REWRITE LATER — M10-D.** Data-driven four-route matrix validates route identity, pinned source, caveats, media bounds and reflow. U+B/WU. |
| [L100 — SEO-Sensei case-study link is real, and Work navigation returns to the spatial field](../../tests/case-study.spec.ts#L100) | Internal route plus query-based Work selection return. | **REWRITE LATER — M10-D.** Test case-study-to-Work chapter anchor and browser Back/Forward URL/scroll/focus without selection query. B/WU. |
| [L119 — technical excerpts and relationships expose their intended group names](../../tests/case-study.spec.ts#L119) | Named semantic technical groups. | **KEEP — M10-D.** Preserve accessible labels/grouping on evidence diagrams and template sections. B/WU/accessibility tree. |
| [L129 — case-study content and navigation remain available without JavaScript](../../tests/case-study.spec.ts#L129) | No-JS content, links and native disclosure. | **KEEP — M10-A/D.** Retain direct static route reading and browser-native details without hydration. B/WU with JS disabled. |
| [L155 — reduced motion keeps the editorial artwork and document readable](../../tests/case-study.spec.ts#L155) | Readable reduced-motion page; exact transform expectation. | **REWRITE LATER — M10-E.** Verify still media, visible content and no prohibited running animation; do not require transform:none. B/WU. |
| [L165 — captures actual browser evidence for the project introduction and case study](../../tests/case-study.spec.ts#L165) | Creates browser captures after navigation; no stable comparison assertion. | **REWRITE LATER — M10-D.** Keep route/navigation assertions in CI; use bounded review capture only for approved media and composition review. CAP/WU. |

### tests/homepage.spec.ts — 16 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L80 — homepage identity, content, navigation, and SEO shell are truthful at all review sizes](../../tests/homepage.spec.ts#L80) | Identity, descriptor, nav, metadata and page geometry; exact current copy is not approved for new hero. | **REWRITE LATER — M10-A.** Test only owner-approved hero content, chapter anchors, route metadata and responsive readability. B/WU. |
| [L116 — featured artwork releases into the Work field and project selection focuses matching artwork](../../tests/homepage.spec.ts#L116) | Identity-to-Work handoff and selected-poster state machine. | **RETIRE WITH REPLACEMENT — M10-A/B.** Replace with native “See the work” anchor to Work 01, URL/hash/scroll correctness and project links. B/WU. |
| [L156 — Framebreak handoff traces the featured cut into Work and settles safely when interrupted](../../tests/homepage.spec.ts#L156) | Exact animation timing/name and interrupted handoff behavior. | **RETIRE WITH REPLACEMENT — M10-A.** Replace with native-scroll state, no hidden content and stable focus when navigation occurs during enhancement. B/WU; no fixed frame sampling. |
| [L244 — Framebreak handoff adapts to mobile and resolves immediately for reduced motion](../../tests/homepage.spec.ts#L244) | Current transition and responsive class details. | **RETIRE WITH REPLACEMENT — M10-A/E.** Replace with mobile chapter order/stacking and static reduced-motion reading/link behavior. B/WU. |
| [L277 — Framebreak incision connects the settled D to the poster field without clipping its descriptor](../../tests/homepage.spec.ts#L277) | Exact SVG cut path and 5/8px visual geometry. | **RETIRE WITH REPLACEMENT — M10-A/B.** Replace with relational name/tagline/CTA/media non-overlap, legibility and viewport-bound checks. B/WU. |
| [L389 — poster ink registers on Work entry and responds to hover and keyboard focus without changing selection behavior](../../tests/homepage.spec.ts#L389) | Fourteen layer animation starts/stagger, hover/focus and old selection. | **REWRITE LATER — M10-A/B.** Verify any approved idle effect’s in-view pause, reduced-motion finish and focus response; keep project navigation independent of hover. B/WU; controlled animation timeline only if an effect ships. |
| [L488 — poster registration pauses during pointer exploration without selecting the dragged artwork](../../tests/homepage.spec.ts#L488) | Mouse-drag and poster-loop pause behavior. | **RETIRE WITH REPLACEMENT — M10-B.** Replace drag interaction with scroll-through scenes and test offscreen/hidden-tab idle suspension only if idle loops are enabled. B/WU. |
| [L526 — homepage controls work with keyboard and touch without dragging](../../tests/homepage.spec.ts#L526) | Keyboard/touch activation for old aperture/scene/selection controls. | **REWRITE LATER — M10-A/B.** Test real touch vertical scroll, link tap and full keyboard access to chapter navigation/actions. B/WU touch emulation + keyboard. |
| [L564 — keyboard selection opens the matching evidence-backed project introduction and Escape restores the index](../../tests/homepage.spec.ts#L564) | Project selection, intro panel and Escape restoration. | **RETIRE WITH REPLACEMENT — M10-B.** Replace with keyboard scene traversal and correct case-study/source destinations, browser return and focus. B/WU. |
| [L584 — desktop poster exploration is bounded, suppresses drag clicks, and preserves field context](../../tests/homepage.spec.ts#L584) | Desktop drag/z-order/bounds and pointer timing. | **RETIRE WITH REPLACEMENT — M10-B.** Verify desktop sticky scene bounds, native scroll progression, no clipping, and link activation. B/WU at desktop plus mobile stack. |
| [L699 — focused project notes remain discoverable on mobile, tablet, and with reduced motion](../../tests/homepage.spec.ts#L699) | Project note overlay/state and viewport ratio/class coupling. | **REWRITE LATER — M10-B.** Verify project name, three visual beats and actions remain visible/readable in stacked mobile and static reduced motion. B/WU. |
| [L749 — project data is unique, evidence-backed, and matched to each selected poster](../../tests/homepage.spec.ts#L749) | Unique IDs and source/case-study pairing; old selection UI. | **REWRITE LATER — M10-B.** Validate canonical data map uniqueness and each scene’s correct media, case-study and source link, plus one browser smoke. U+B/WU. |
| [L794 — homepage remains navigable without JavaScript and retains the launch indexing gate](../../tests/homepage.spec.ts#L794) | Static fallback links and noindex metadata. | **KEEP — M10-A.** Update to seven chapter anchors; preserve JS-disabled navigation and robots metadata. B/WU with JS disabled. |
| [L821 — reduced motion removes the release transition while preserving project navigation](../../tests/homepage.spec.ts#L821) | Reduced motion plus current project selection transition. | **REWRITE LATER — M10-E.** Verify all content/actions stay usable with motion disabled and no idle loops run. B/WU. |
| [L846 — captures evidence-backed project introductions and responsive lower-page layouts](../../tests/homepage.spec.ts#L846) | Route/content checks mixed with multi-size generated screenshots and current components. | **REWRITE LATER — M10-A/B.** Keep route/content/navigation/overflow checks; move bounded visual captures to review workflow with approved media. CAP/WU. |
| [L906 — captures actual identity-to-Work transition frames](../../tests/homepage.spec.ts#L906) | Fixed 40–220ms transition captures. | **RETIRE WITH REPLACEMENT — M10-A.** Replace with native anchor destination/history and scroll-state checks; optional manual visual review, not timing-specific frames. B/WU. |

### tests/m9-0-foundation.spec.ts — 12 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L45 — identity text and the integrated Explore Work control remain clear at every viewport](../../tests/m9-0-foundation.spec.ts#L45) | Hero text/control clearance and integrated CTA exception; current poster geometry and copy. | **REWRITE LATER — M10-A.** Use approved content and assert readable text, no name/tagline overlap, viewport bounds and only the explicit CTA/art exception. B/WU. |
| [L128 — 320px identity statement keeps editorial line lengths without breaking its compound word](../../tests/m9-0-foundation.spec.ts#L128) | Five/six line expectation and current typography. | **REWRITE LATER — M10-A.** Preserve minimum readable type, no clipped or broken compound text, and no overflow; avoid exact line count. B/WU. |
| [L176 — Work posters clear the name, descriptor, and independent controls at rest, hover, and focus](../../tests/m9-0-foundation.spec.ts#L176) | Non-overlap across old poster-field interaction poses. | **REWRITE LATER — M10-B.** Assert new scene title/media/action non-overlap, poster/media visible bounds and focus at rest/hover/focus. B/WU. |
| [L259 — touch dragging moves a poster, preserves taps, and allows vertical page scrolling](../../tests/m9-0-foundation.spec.ts#L259) | Poster drag versus tap and vertical scroll. | **RETIRE WITH REPLACEMENT — M10-A/B.** Replace with actual touch scroll through stacked scenes, tappable case/source links and no horizontal scroll trap. B/WU touch emulation. |
| [L377 — keyboard focus chosen before URL-derived restoration is not stolen in reduced motion](../../tests/m9-0-foundation.spec.ts#L377) | Focus race around query-derived old project selection. | **RETIRE WITH REPLACEMENT — M10-A.** Replace with direct chapter navigation and keyboard focus remaining on the user’s chosen control after enhancement. B/WU. |
| [L441 — shared tokens, data-derived project count, and favicon retain the approved foundation](../../tests/m9-0-foundation.spec.ts#L441) | Token values, derived count and favicon; current selectors may change. | **REWRITE LATER — M10-D.** Keep source/unit assertions for shared tokens/data and one browser check that the favicon loads; update UI selectors for shared case-study template. U+B/WU. |
| [L490 — all case-study routes keep meaningful content inside five viewport widths](../../tests/m9-0-foundation.spec.ts#L490) | Four case-study routes and no clipping; page-specific roots. | **REWRITE LATER — M10-D.** Use one four-route shared-template data matrix at five widths for content, limits, media bounds and overflow. B/WU. |
| [L533 — computed keyboard focus indicators contrast against dark and light portfolio surfaces](../../tests/m9-0-foundation.spec.ts#L533) | Computed focus ring contrast and keyboard visibility. | **REWRITE LATER — M10-E.** Retain 3:1 non-text indicator requirement with semantic selectors and actual adjacent surfaces. B/WU. |
| [L587 — primary touch controls retain 44px targets at narrow mobile widths](../../tests/m9-0-foundation.spec.ts#L587) | 44px target minimum; current component selectors. | **REWRITE LATER — M10-A/C/D.** Measure primary nav, copy/contact and case-study controls by role/name at narrow width. B/WU. |
| [L666 — explanatory body copy remains at least 16px at narrow mobile widths](../../tests/m9-0-foundation.spec.ts#L666) | Mobile body type floor; route-specific selectors. | **REWRITE LATER — M10-A/D.** Keep 16px minimum for body text in hero and case-study fixtures after template migration. B/WU. |
| [L694 — all portfolio routes share the compact mobile header and 44px navigation targets](../../tests/m9-0-foundation.spec.ts#L694) | Four-link compact header and 72px cap; planned nav has seven chapters. | **REWRITE LATER — M10-A.** Test all seven chapter links, 44px targets, logical order, 200% reflow and no horizontal overflow. B/WU. |
| [L763 — AURA cover retains the original desktop composition and complete caveat wrapping](../../tests/m9-0-foundation.spec.ts#L763) | Exact caveat text, font-size/readability, no overflow and structural title/deck/caveat order; R12 removed OS-sensitive coordinates and same-line final-word assumption. | **KEEP — M10-D.** Preserve this corrected test until equivalent shared-template route coverage exists; then migrate only with a test mapping. B/WU. |

### tests/personal-sections.spec.ts — 6 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L37 — About distinguishes verified identity, interests, and the three evidence-backed case studies](../../tests/personal-sections.spec.ts#L37) | About facts and current three-project statement. | **REWRITE LATER — M10-C.** Assert only owner-approved biography/education/opportunities and approved project references. B/WU. |
| [L68 — Contact exposes only the verified email, LinkedIn, and GitHub destinations](../../tests/personal-sections.spec.ts#L68) | Current contact links and exclusion of phone/resume. | **REWRITE LATER — M10-C.** Assert approved destinations only and absence of unapproved contact/resume data. B/WU; never hard-code private values into logs. |
| [L96 — About, Contact and case-study links work without JavaScript](../../tests/personal-sections.spec.ts#L96) | Static anchor and route availability. | **REWRITE LATER — M10-A/C.** Verify server-rendered chapter links and direct case routes with JavaScript disabled. B/WU. |
| [L124 — contact links retain visible keyboard focus and a real touch path](../../tests/personal-sections.spec.ts#L124) | Keyboard focus, touch path, 44px controls. | **REWRITE LATER — M10-C/E.** Add approved copy-email behavior only if chosen; test keyboard and actual touch target/action. B/WU. |
| [L160 — keyboard navigation has visible focus and anchors reach the real sections](../../tests/personal-sections.spec.ts#L160) | Tab order reaches current About/Contact anchors; fixed item count is structural. | **REWRITE LATER — M10-A.** Traverse semantic seven-chapter nav by keyboard and activate each real section anchor. B/WU. |
| [L181 — captures About and Contact at desktop, tablet, mobile, and narrow mobile sizes](../../tests/personal-sections.spec.ts#L181) | Generates screenshots but has no visual baseline and current content is not approved for redesign. | **INVESTIGATE — M10-C.** Keep only as an opt-in review capture if it provides distinct value after approved content; ensure functional assertions remain separate. CAP/WU. |

### tests/product-experience-m8f-a.spec.ts — 7 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L15 — homepage identifies the person and engineering focus before the Work field](../../tests/product-experience-m8f-a.spec.ts#L15) | Identity and engineering copy precede old Work field. | **REWRITE LATER — M10-A.** Assert exact owner-approved hero and evidence line before chapter navigation. B/WU. |
| [L33 — identity copy and featured artwork retain distinct readable geometry at all review widths](../../tests/product-experience-m8f-a.spec.ts#L33) | Copy/art distinction in current side-by-side composition. | **REWRITE LATER — M10-A/B.** Check hero text reflow and scene media bounds separately across desktop/mobile layouts. B/WU. |
| [L61 — case studies lead with a concise overview, visible limitations, and an optional technical appendix](../../tests/product-experience-m8f-a.spec.ts#L61) | Overview, visible limits and native disclosure across current pages. | **REWRITE LATER — M10-D.** Parameterize the shared template over four truthful project fixtures and require each critical boundary visible. U+B/WU. |
| [L83 — technical appendix fragment opens the native disclosure and limitations remain directly addressable](../../tests/product-experience-m8f-a.spec.ts#L83) | Fragment reveals details and limits anchor; old route class selectors. | **REWRITE LATER — M10-D.** Direct-load disclosure target, verify details opens and focus/scroll reaches named evidence. B/WU with JS on/off. |
| [L93 — project introduction keeps the internal case study as its primary action](../../tests/product-experience-m8f-a.spec.ts#L93) | Internal route is primary and source is secondary. | **REWRITE LATER — M10-B.** Assert each Work scene’s project case-study link and separate source link have accurate labels/destinations. B/WU. |
| [L107 — no-JavaScript Work navigation reaches the index and native technical disclosure remains readable](../../tests/product-experience-m8f-a.spec.ts#L107) | Static Work and native details. | **REWRITE LATER — M10-A/D.** Preserve static chapter links and browser-native evidence disclosure without JS. B/WU with JS disabled. |
| [L130 — reduced-motion, keyboard selection, Escape restoration and browser history still work](../../tests/product-experience-m8f-a.spec.ts#L130) | Mixes durable reduced motion/history with obsolete poster selection/Escape. | **RETIRE WITH REPLACEMENT — M10-A/E.** Replace with keyboard chapter navigation, reduced-motion static content, native hash history and non-stealing focus. B/WU. |

### tests/quality-audit.spec.ts — 2 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L22 — the static build contains only the five intended non-indexable production routes](../../tests/quality-audit.spec.ts#L22) | Five routes and noindex metadata. | **KEEP — M10-A/E.** Keep route allowlist and robots checks until route migration is approved. B/WU against production preview. |
| [L40 — historical lab paths do not resolve in the production preview](../../tests/quality-audit.spec.ts#L40) | Removed experiment URLs remain absent. | **KEEP — M10-E.** Preserve historical path exclusion unless an explicit route policy changes. B/WU. |

### tests/rag-case-study.spec.ts — 5 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L37 — RAG-PDF case study is source-grounded and readable at review widths](../../tests/rag-case-study.spec.ts#L37) | Source pin, limitations, route and responsive text; route-specific selectors. | **REWRITE LATER — M10-D.** Include RAG fixture in the common route matrix and retain exact evidence/limitations assertions. U+B/WU. |
| [L93 — RAG-PDF Work link opens the case study while other candidate links stay accurate](../../tests/rag-case-study.spec.ts#L93) | Case route and other project mapping; current candidate-link semantics. | **REWRITE LATER — M10-B.** Test its scene’s internal case route, source destination and adjacent scene links. B/WU. |
| [L119 — case-study reading and Work return remain available without JavaScript](../../tests/rag-case-study.spec.ts#L119) | Direct case route, static content and Work return. | **REWRITE LATER — M10-A/D.** Verify no-JS route content and return-to-Work chapter anchor with actual URL/history. B/WU with JS disabled. |
| [L147 — reduced motion preserves the RAG-PDF composition and readable page model](../../tests/rag-case-study.spec.ts#L147) | Readable page under reduce; exact transform state is implementation-coupled. | **REWRITE LATER — M10-D/E.** Verify still artwork, reading order and links with no uncontrolled motion. B/WU. |
| [L158 — captures actual RAG-PDF browser evidence](../../tests/rag-case-study.spec.ts#L158) | Produces screenshot without a visual baseline assertion; “actual browser evidence” is ambiguous with real product media. | **INVESTIGATE — M10-B/D.** Decide whether it remains a bounded portfolio capture after real project media is approved; keep route/link assertions separate. CAP/WU. |

### tests/reading-flow-m8f-a-r1.spec.ts — 5 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L52 — case-study cover actions lead to At a Glance and appendix links reveal their targets](../../tests/reading-flow-m8f-a-r1.spec.ts#L52) | Overview/evidence anchors and disclosure state. | **REWRITE LATER — M10-D.** Parameterize cover-to-overview and direct evidence opening for all four routes. B/WU. |
| [L85 — cover, overview and native technical disclosure remain navigable without JavaScript](../../tests/reading-flow-m8f-a-r1.spec.ts#L85) | No-JS case reading and native details. | **REWRITE LATER — M10-D.** Retain static shared-template reading and disclosure keyboard/browser behavior with JS disabled. B/WU. |
| [L122 — SEO-Sensei mobile puts overview navigation before a bounded, recognizable poster](../../tests/reading-flow-m8f-a-r1.spec.ts#L122) | Overview precedes poster; exact poster size range is design-specific. | **REWRITE LATER — M10-D.** Preserve early overview and reserved/bounded recognizable artwork without pinning arbitrary dimensions. B/WU at 320/390. |
| [L146 — Sentinel summary, visible capability boundaries and limitations heading reflow at review widths](../../tests/reading-flow-m8f-a-r1.spec.ts#L146) | Sentinel truth boundary and readable heading; old heading/class geometry. | **REWRITE LATER — M10-D.** Preserve visible “in progress/not autonomous” scope and heading reflow at 200% and narrow width. B/WU. |
| [L184 — direct technical appendix links open from a fresh load with JavaScript enabled or disabled](../../tests/reading-flow-m8f-a-r1.spec.ts#L184) | Fragment opens disclosure on three routes; overlaps more general appendix test. | **RETIRE WITH REPLACEMENT — M10-D.** Retire only after a single four-route shared-template disclosure matrix covers direct fragment, open state and keyboard use with/without JS. B/WU. |

### tests/sentinel-case-study.spec.ts — 5 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L37 — Sentinel case study is direct-loadable, source-pinned, and readable at review widths](../../tests/sentinel-case-study.spec.ts#L37) | Route, source pin, truth boundary and responsive reading; bespoke selectors. | **REWRITE LATER — M10-D.** Include the secondary project’s route and pinned evidence in the shared template fixture. U+B/WU. |
| [L106 — Sentinel is discoverable as secondary work and returns to that section](../../tests/sentinel-case-study.spec.ts#L106) | Secondary-work discovery and return link. | **REWRITE LATER — M10-A/D.** Keep “Also built” reachable in chapter flow and case-study return anchor/history. B/WU. |
| [L122 — Sentinel reading and Work navigation are available without JavaScript](../../tests/sentinel-case-study.spec.ts#L122) | Static case-study reading and Work path. | **REWRITE LATER — M10-A/D.** Verify static route and return anchor with scripts disabled. B/WU. |
| [L153 — reduced motion preserves the poster, evidence explanation, and mobile reading order](../../tests/sentinel-case-study.spec.ts#L153) | Readable reduced motion; exact transform none expectation. | **REWRITE LATER — M10-D/E.** Assert static explanatory media, evidence labels and reading order under reduce. B/WU. |
| [L164 — captures actual Sentinel case-study browser evidence](../../tests/sentinel-case-study.spec.ts#L164) | Fixed 900ms capture and generated artifact, no image comparison. | **INVESTIGATE — M10-B/D.** Retain only if a distinct review capture is useful with approved media; no arbitrary wait or capture-only CI invariant. CAP/WU. |

### tests/text-reflow.spec.ts — 4 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L102 — homepage navigation, identity, work and personal sections reflow at 200% root text](../../tests/text-reflow.spec.ts#L102) | 200% CSS root-text reflow across old sections. | **REWRITE LATER — M10-A/E.** Preserve overflow-free, readable seven-chapter content at 200% root text; separately keep native browser zoom as manual gate. B/WU. |
| [L212 — case study navigation, titles, reading content and diagrams reflow at 200% root text](../../tests/text-reflow.spec.ts#L212) | Enlarged text reflow; route-specific selectors. | **REWRITE LATER — M10-D/E.** Run the same 200% reflow invariants across all shared-template route fixtures. B/WU. |
| [L247 — touch selection and reduced motion remain usable at 200% root text](../../tests/text-reflow.spec.ts#L247) | Touch project selection is old carousel behavior. | **RETIRE WITH REPLACEMENT — M10-A/B.** Replace selection with touch scrolling, tappable scene links and reduced-motion reading at 200% text. B/WU touch emulation. |
| [L280 — enlarged technical reading and navigation remain present without JavaScript](../../tests/text-reflow.spec.ts#L280) | No-JS text/reflow, with fixed waits. | **REWRITE LATER — M10-A/C/D.** Assert static content, logical link order and no overflow directly; remove timing dependence only during authorized test migration. B/WU with JS disabled. |

### tests/work-return-context.spec.ts — 2 tests

| Test and source | Existing invariant and coupling | Triage and proposed coverage |
|---|---|---|
| [L9 — case-study Work links restore the matching field selection through browser history](../../tests/work-return-context.spec.ts#L9) | Return link restores query-selected poster and history state. | **REWRITE LATER — M10-A/B.** Verify case-to-Work anchor, correct history/back-forward destination, scroll position and focus without query selection. B/WU. |
| [L40 — direct Work URLs validate project IDs and keep keyboard return behavior](../../tests/work-return-context.spec.ts#L40) | Query validation/fallback plus legacy Sentinel behavior. | **REWRITE LATER — M10-A.** Test approved chapter URL semantics and preserve explicit legacy Sentinel handling until route policy changes. B/WU. |

### Triage totals and retirement rule

| Disposition | Count | Interpretation |
|---|---:|---|
| KEEP | 14 | Durable current invariant; update selectors only if the approved structure changes |
| REWRITE LATER | 62 | Invariant remains, but current exact markup, state machine, layout, or wording is scheduled to change |
| RETIRE WITH REPLACEMENT | 18 | The old interaction is intentionally removed; listed replacement coverage must be implemented before retiring old coverage |
| INVESTIGATE | 3 | Capture/test purpose needs a decision before retaining or retiring |
| **Total** | **97** | No tests are changed or removed in M10-0 |

Every proposed browser replacement is intended to run on Windows and Ubuntu Chromium. Assertions should express URLs, semantic relationships, accessible names, actual focus, minimum target sizes, no overlap/overflow, content boundaries and reduced-motion outcomes rather than OS-specific glyph coordinates or exact line wraps. Data integrity can be checked below the browser level, with a browser smoke for visible mapping. Capture-only tests should not make ordinary CI depend on a particular font rasterizer or unapproved product media.

No replacement has been implemented. Any future removal requires its replacement to pass before the old assertion is retired.

## 6. Proposed future test coverage map

| Milestone | Required coverage for the approved direction |
|---|---|
| M10-A — scroll-story shell | Seven-chapter navigation; native scrolling and anchors; static server-rendered content before enhancement; responsive hero/statement; IntersectionObserver fallback; CSS scroll-animation feature detection; reduced motion; offscreen/hidden-tab idle suspension; no homepage React hydration dependency if React is removed; keyboard and screen-reader navigation. |
| M10-B — featured Work scenes | Exactly three approved project scenes; desktop sticky and mobile stacked behavior; three beats per scene; only owner-approved real project captures; intrinsic/reserved media dimensions; in-view playback and reduced-motion stills; accurate case-study/source links; direct-anchor CLS measurement. |
| M10-C — personal sections | Owner-approved toolbox evidence; first-person About content and education; contact actions and copy-email control only if approved; no unapproved personal data; optional résumé only after separate publication approval; social preview metadata only after real content/asset approval. |
| M10-D — case studies | One shared, data-driven template; correct route/project data; consistent semantics; source pins and project-specific scope; truthful limitations; no fabricated media; route continuity and navigation; owner-approved narrative. |
| M10-E — hardening | Windows and Ubuntu CI; native browser zoom; actual screen-reader traversal; performance budgets; accessibility and contrast checks; strict CLS target; frame-time measurements; view-transition fallback; release and hosting safety verification. |

These are planning requirements, not claims about current browser support or completed work. The site must keep its private/noindex gate and all currently existing routes during any future migration unless the owner explicitly approves otherwise.

## 7. Source findings requiring later action

| Finding | Verification | Planning consequence |
|---|---|---|
| README route count is stale | [README](../../README.md#L3) says three case studies; [lines 9–16](../../README.md#L9) list four routes excluding AURA and state four total. Current source has four case-study page files plus homepage. | Update README only in a later authorized documentation pass; no README edit in M10-0. |
| README and package Node requirements disagree | README [line 20](../../README.md#L20) says Node >=22.23.4; [package.json](../../package.json#L6) declares 24.x and npm 11.12.1. | Reconcile documentation in a later maintenance change; do not modify package files now. |
| Homepage remains a substantial React island | [index.astro](../../src/pages/index.astro#L2) mounts PortfolioHome with client:load; [PortfolioHome.tsx](../../src/components/PortfolioHome.tsx#L44) is a 592-line stateful component. | M10-A may remove the hydration dependency if the approved static chapter architecture supports it. |
| Homepage JavaScript estimate | A fresh rendered-page inspection counted 193 word-like tokens across body.innerText and 32 tokens intersecting the 1440×900 first viewport. The whole-page count uses a simple Unicode word-token regex; it is not a screen-reader or editorial word count. This is close to, but not identical with, the earlier rough 209 estimate. | Review copy density against the actual scrolled design; do not treat these counts as a target or rewrite copy without owner answers. |
| Homepage JS size | A fresh build on 2026-11-17 produced three JavaScript assets under dist/_astro: Astro client, PortfolioHome island and React chunk. Their sizes total 247,649 bytes raw and 76,306 bytes as the sum of each file’s gzip size. This is a local build-size measurement, not a network transfer measurement. | M10-A target is under 20 KB gzip, requiring the same asset accounting before and after. |
| Four route-specific case studies and styles remain | Current routes are four separate .astro files under src/pages/work, with distinct rag-pdf.css, seo-sensei.css, aura.css and sentinel.css plus shared case-study.css. | M10-D can consolidate structure through data, but must retain project-specific content/artwork and truthful caveats. |
| Social image metadata is absent | [PortfolioLayout.astro](../../src/layouts/PortfolioLayout.astro#L21) defines robots and descriptive/Open Graph title fields; lines 24–28 do not define og:image or twitter:image. No approved project/social preview image was found under public. | Consider metadata only after a real image and public identity are owner-approved; no fabricated share image. |
| Historical evidence outweighs hand-written application source | Fresh working-tree inventory measured docs/portfolio/evidence at 547 files / 84,708,554 bytes (80.78 MiB) and src at 22 files / 255,839 bytes (0.24 MiB). Evidence includes untracked local M9-0 diagnostics that are preserved and excluded from this PR. | Keep future review capture output bounded and retain only evidence tied to a specific acceptance claim. |
| Current project evidence records have historical status wording | [PROJECT_EVIDENCE.md](PROJECT_EVIDENCE.md#L63) still describes AURA as lineup review only; the owner later approved the RAG-PDF, SEO-Sensei, AURA lineup in M8H-B. | Refresh the evidence record only in a separately authorized documentation update; do not change it here. |
| Ledger/release records lag current integration | [PROJECT_LEDGER.md](PROJECT_LEDGER.md#L5) and [RELEASE_READINESS.md](RELEASE_READINESS.md#L217) contain older branch/route/lineup status. PR #3 merged M9-0 on 0730ea0; current app has five routes. | Later update status records accurately, preserving historical notes. This planning PR does not edit existing records. |

The bundle size is a local pre-M10-A baseline and is not a before/after M10 comparison. The document does not claim a new performance improvement or resolve any item above.

## 8. Open owner decisions and next-round prerequisites

Before M10-A content is written or implemented:

1. Answer the hero and academic/role questions in Section 3; do not turn repository behavior into personal authorship claims.
2. For each featured project, confirm the owner’s personal contribution, team/inherited/integration/AI-assisted boundaries, working demonstration, limitations and current source freshness.
3. Identify real project captures and grant or withhold public-use approval, with privacy/licensing/security restrictions.
4. Confirm which tools can be represented as proficiency and how they were used.
5. Approve About, education, opportunity, contact and résumé choices without using résumé files or publishing contact data before approval.
6. Decide whether Sentinel remains the only secondary project or whether another verified project should be considered.
7. Confirm the M10-A technical plan against the approved architecture: static Astro sections, native scrolling, progressive enhancement, under-20-KB gzipped homepage JavaScript target, media-space reservation, and five-route/noindex continuity.
8. Keep native zoom, screen-reader traversal, cross-platform source verification, CLS/frame-time targets, hosting security, contact/resumé publication and public launch authorization open until each is independently verified and approved.

This document records requirements and questions only. It does not draft future copy, mark release gates passed, alter the current lineup, or authorize M10-A implementation.
