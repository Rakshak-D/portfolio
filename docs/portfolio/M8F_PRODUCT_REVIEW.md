# M8F-A Product Experience Review

## Scope and source

This review starts from the approved M8E-A source commit e4b9decd791a2c9644badf8d7b4637e3ae94a980 on feat/m8e-a-editorial-scroll-handoff. The implementation is isolated on feat/m8f-a-product-experience. It retains the Framebreak identity-to-Work handoff, Atlas poster field, Work-to-About transition, existing contact content, and three production routes. The site remains private, noindex, undeployed from this branch, and NOT READY for public release.

The M8E-A baseline run 42665114880 passed 63 Chromium tests on the exact source commit. M8F validation is recorded in the project ledger and final handoff.

## Visitor-journey diagnosis

| Moment | Before | M8F-A correction |
| --- | --- | --- |
| First five seconds | The monumental name and RAG-PDF artwork established personality, but the person’s academic position and engineering focus were not sufficiently connected to the composition. | Retains the name, descriptor, artwork, and Framebreak entrance; adds one concise statement about retrieval systems, local language-model applications, and practical AI tools. |
| Find Work | The project list was discoverable below the scene, but no Home navigation item existed and selecting a project emphasized an external source action. | Adds Home and makes each selected project’s internal case study the primary action. Work remains available directly from navigation. |
| Understand a project | The selected artwork and title were strong, but the project introduction offered limited depth and leaned toward GitHub. | Preserves the poster and concise verified introduction; the case-study route is the next step, while each project repository remains available from its study. |
| Read a case study | Technical implementation, diagrams, tests, and many source links were all in the default document flow. | Adds a visible at-a-glance overview and scope/limitations, with the longer implementation narrative and technical evidence behind native closed disclosures. |
| Return or change destination | Work, About, and Contact were available, but Home could not explicitly restore the identity state from the primary navigation. | Home restores Identity; Work enters the project field; About and Contact remain direct anchors. Case-study pages retain Home, Work, About, and Contact paths. |
| No JavaScript or no mouse | The Astro fallback already supplied project links and reading content. | Keeps native project links and native details/summary disclosure. Work is an ordinary #work-index anchor without JavaScript; the drag gesture is never required. |

The existing spatial field remains the signature discovery mechanism. This work does not replace it with a static grid or add a conventional hero/button stack.

## First-screen proof comparison

Both directions used the existing name, descriptor, RAG-PDF artwork, palette, fonts, and interaction. They changed only where the short engineering statement sat and how it was typeset.

| Criterion | Direction A — editorial introduction | Direction B — integrated identity and artifact |
| --- | --- | --- |
| Readability | The statement is an expressive secondary typographic block, but desktop/mobile separation makes it read after the name and poster. | The direct sans statement sits beside the signature artwork under the academic descriptor and scans as plain language. |
| Visual interest | Strong editorial contrast and a distinct literary cadence. | Retains the monumental wordmark and torn poster while letting the concise copy share the composition. |
| Mobile | The statement occupies a separate lower-left area, creating a later reading stop and making the initial composition taller. | The copy and featured artwork share the first scene; the final layout places the name and descriptor before the Work list without removing the poster’s personality. |
| Existing interaction | Preserved in the proof. | Preserved in the selected implementation, including click/touch, keyboard, poster exploration, and Framebreak transition. |

**Selected: Direction B.** It communicates identity, student status, technical focus, and a direct Work path in the same composition. Direction A is retained as a proof, not shipped as a second homepage.

- [Direction A desktop proof](evidence/m8f-a/proofs/direction-a-1440x900.png)
- [Direction B desktop proof](evidence/m8f-a/proofs/direction-b-1440x900.png)
- [Direction A mobile proof](evidence/m8f-a/proofs/direction-a-390x844.png)
- [Direction B mobile proof](evidence/m8f-a/proofs/direction-b-390x844.png)
- [M8E-A desktop before](evidence/m8f-a/before/home-desktop.png)
- [M8F-A desktop arrival](evidence/m8f-a/after/home-1440x900.png)
- [M8E-A mobile before](evidence/m8f-a/before/home-mobile.png)
- [M8F-A mobile arrival](evidence/m8f-a/after/home-390x844.png)
- [M8F-A narrow mobile](evidence/m8f-a/after/home-320x844.png)
- [M8F-A real desktop journey recording](evidence/m8f-a/after/m8f-product-journey-1440x900.webm)

Visual review: desktop keeps the original expressive scale while adding a readable statement and a more useful navigation row. At 390px, the name remains prominent, the statement has a bounded text column, and the RAG-PDF aperture remains recognizable and actionable. A later 200% root-text check at 320px exposed one overlap between the statement and poster column; the mobile statement now wraps inside its column. This correction is covered by rendered geometry assertions. The 200% test is root-font enlargement, not browser-native zoom.

## Navigation and interaction

- The primary navigation is Home · Work · About · Contact on the homepage and all three case studies.
- Home returns the homepage scene to Identity and records the ordinary hash/history transition.
- Work enters the spatial field and moves to the persistent index; it does not select or automatically open a project.
- With JavaScript disabled, Work remains a real #work-index anchor, the index links expose the static project summaries, and project case-study links remain usable.
- About and Contact remain direct, real section anchors. Case-study navigation returns to the selected project using the existing URL-derived query.
- Keyboard, Escape focus restoration, pointer/touch selection, reduced motion, poster dragging and browser history remain covered by the retained regression suite.
- Work index and Home behavior are tested together. The focused Escape/index restoration test passed five sequential one-worker, zero-retry repetitions during M8F review.

## Case-study reading hierarchy

No technical material was deleted to meet a word target. The default reading path is now the artwork/lead, an at-a-glance explanation, important scope or limitation, and an invitation to open technical evidence. Full implementation sections, diagrams, source references, tests, and longer explanations remain in native closed details. Limitations remain visible and directly addressable.

| Study | Default-visible | Optional technical evidence | Important visible qualification |
| --- | --- | --- | --- |
| RAG-PDF | Experimental notebook scope, what it analyzes, page-aware approach, evidence boundary, and limitations. | Page/chunk model, extraction, separate text/image retrieval, reranking, context construction, local generation, evaluation configuration, source files and notebooks. | Notebook experiment; not an established production application. Saved reports do not establish reproducible quality results; the reviewed path does not include OCR or full-page rendering for vector-only figures. |
| Sentinel | In-progress local-first CLI, manual task state, separate fixture-backed evidence path, selected implementation evidence, and release-scope caveat. | Task lifecycle, citation/span verification, local notes, gateway contract, selected tests and pinned source references. | It is not a completed autonomous assistant. Main later advanced; CR2 policy/proposal changes are explicitly marked not reviewed in this study. |
| SEO-Sensei | What HTML signals are inspected, bounded FastAPI fetch, deterministic analysis, optional Gemini recommendations, and score limitation. | Request/response path, scoring semantics, URL controls, frontend/extension clients, tests, fixtures and source references. | The score is an engineering heuristic, not a ranking, traffic, or quality prediction. Gemini tests used a fake client; live provider quality/deployment was not verified. |

Examples:

- [SEO-Sensei at-a-glance desktop](evidence/m8f-a/after/seo-sensei-at-a-glance-1440x900.png)
- [SEO-Sensei complete default-visible reading flow](evidence/m8f-a/after/seo-sensei-full-collapsed-1440x900-final.png)
- [Sentinel complete default-visible mobile reading flow](evidence/m8f-a/after/sentinel-mobile-overview-final.png)
- [SEO-Sensei technical evidence expanded](evidence/m8f-a/after/seo-sensei-technical-evidence-expanded-1440x900.png)
- [SEO-Sensei collapsed mobile](evidence/m8f-a/after/seo-sensei-full-collapsed-390x844.png)
- [SEO-Sensei expanded mobile](evidence/m8f-a/after/seo-sensei-technical-evidence-expanded-390x844.png)
- [RAG-PDF mobile overview](evidence/m8f-a/after/rag-pdf-at-a-glance-390x844.png)
- [RAG-PDF expanded evidence](evidence/m8f-a/after/rag-pdf-technical-evidence-expanded-390x844.png)
- [Sentinel mobile overview](evidence/m8f-a/after/sentinel-at-a-glance-390x844.png)
- [Sentinel expanded evidence](evidence/m8f-a/after/sentinel-technical-evidence-expanded-390x844.png)

The technical appendices remain substantial when expanded; M8F reduces the default reading burden rather than shortening the source-grounded engineering record. The cover artwork remains large, especially on SEO-Sensei. This is a deliberate continuation of the approved editorial system, but a visitor who wants only a one-screen summary still needs to scroll from its cover to At a glance.

## External-link audit

| Class | Current treatment | Audit finding |
| --- | --- | --- |
| Primary project repositories | One clear repository link remains on each case-study cover for RAG-PDF, Sentinel, and SEO-Sensei. | Appropriate destination and understandable label; external links use a new tab with noopener/noreferrer. The homepage selection now leads to an internal case study first. |
| Profile/contact destinations | Email, LinkedIn, and GitHub remain in Contact. | Existing user-supplied destinations were not changed. Email is mailto; external profile links use noopener/noreferrer. |
| Important source evidence | Immutable source-code, test, fixture, notebook, and documentation references remain in each technical appendix. | RAG-PDF links pin to 7e9522618296af6a7f25652cc8161009d9a92685. SEO-Sensei links pin to eefd2393cb3447d15e4068159b5c1bdd6dd1605c. Those source snapshots remain the basis of the case-study claims. |
| Sentinel evidence and freshness | Pinned CR1/source links remain, with a later reviewed snapshot and current-main ledger link explicitly labeled by revision and scope. | Current Sentinel main is d8f6239a346d1b19baa109a752e8361b355b83b7. The latest ledger is identified as not reviewed here; newer CR2 policy/proposal work is not silently presented as part of the case study. |
| Internal navigation | Home, Work, About, Contact, section links, project selection, limitations, and technical-detail anchors point to real routes or IDs. | Browser tests cover primary paths, disclosure fragments, no-JavaScript routes, return selection, history, and four-route output. |
| Redundant or misleading | Repeated direct GitHub actions were removed from selected-project introductions, no-JavaScript project entries, and case-study footers. The introduction’s principal action is the real internal study. | No fake demo, invented deployment, placeholder URL, or arbitrary external action was added. |

The link audit is source- and browser-test-based; it is not a comprehensive live HTTP probe of every third-party file URL. SEO-Sensei main has advanced to 9ed7298376b1d9c05a6c406187fc9843d27206ce since its pinned portfolio snapshot; this milestone does not import those newer changes. Refresh technical evidence before public release.

A source and built-output scan found the expected GitHub and LinkedIn destinations; the homepage email link is mailto. A simple href-like text scan also matched example.test inside an escaped HTML fixture example, but it is not an anchor. No active placeholder/demo URL was added. External HTTP availability was not exhaustively probed.

## Featured-project recommendation

The featured lineup is unchanged: RAG-PDF, Sentinel, and SEO-Sensei.

For AI/ML, GenAI, RAG, and applied-AI internship applications, the strongest future three-project lineup is likely RAG-PDF, SEO-Sensei, and AURA, subject to owner approval and contribution confirmation:

- RAG-PDF demonstrates an experimental multimodal document-retrieval pipeline and offers the clearest retrieval-focused technical case.
- SEO-Sensei demonstrates deterministic HTML analysis, bounded fetching, typed API flow, and a separate optional Gemini recommendation path.
- AURA would add a local assistant application with task, reminder, routine/scheduling, retrieval and local-model paths. The reviewed current source snapshot is b3e46b8f3f24b67919a396d4b93517fd5dec46b8. Source inspection found a request/response chat client rather than server-streamed chat; algorithmic scheduling remains distinct from model generation. This review did not execute the application or establish personal ownership.
- Sentinel is a useful systems/trust and local-workflow case study, but the reviewed portfolio snapshot is explicitly in-progress and not an autonomous assistant. Sentinel main advanced to d8f6239a346d1b19baa109a752e8361b355b83b7; this milestone did not audit its new CR2 implementation.

The recommendation weighs relevance, implemented depth, evidence boundaries, and complementarity. Repository ownership is not evidence of individual contribution. No project is added or removed without owner approval.

Read-only AURA pointers at the examined commit: [chat route](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/routes/chat.py), [chat service](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/services/chat_service.py), [retrieval service](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/services/rag_service.py), and [scheduling service](https://github.com/Rakshak-D/AURA/blob/b3e46b8f3f24b67919a396d4b93517fd5dec46b8/backend/app/services/schedule_service.py). These links support code inspection only, not ownership or runtime claims.

## Upstream freshness

| Repository | Current main observed during M8F | Portfolio evidence snapshot | Freshness decision |
| --- | --- | --- | --- |
| RAG-PDF | 7e9522618296af6a7f25652cc8161009d9a92685 | Same | Unchanged. |
| SEO-Sensei | 9ed7298376b1d9c05a6c406187fc9843d27206ce | eefd2393cb3447d15e4068159b5c1bdd6dd1605c | Advanced; keep current public claims tied to the pin and re-audit before release. |
| Sentinel | d8f6239a346d1b19baa109a752e8361b355b83b7 | Original case-study pin 63b8e3450e7837be02a77dc10bdf036487753d29; later references include b5f31dd990f6d12ff301cc21456ad364dd66de5e | Advanced. The page calls out its scope and links to later work without claiming it was reviewed here. |
| AURA | b3e46b8f3f24b67919a396d4b93517fd5dec46b8 | Not a featured case study | Read-only source inspection for lineup recommendation; no new public claim. |

## Escape focus reliability

M8E-A had recorded an intermittent Escape focus-restoration failure. GitHub Actions reproduced it twice during M8F: on documentation commit `f5945c335d51808e5b95725cceb6432d6f1cad65`, the selected Sentinel poster lost focus after Escape returned to Work (69 passed, 1 failed); on source commit `e3b871a45359ea96efea1977479b5371cd454bfc`, the RAG-PDF aperture lost focus after Escape returned from Work to Identity (69 passed, 1 failed). Both are treated as application defects. The final correction runs state-driven focus restoration in a client-side layout effect immediately after the DOM commit; URL-derived initial focus retains its animation-frame handoff because native fragment navigation can otherwise take focus back. The regression test now verifies focus both enters Work on its trigger and remains with a later user focus choice. The two focus/history test files passed `--repeat-each=5` in one worker (30 test executions, including five Escape flows and five direct-URL flows); the Work-entry focus regression passed a further 10 repetitions, and the full two-worker suite passed all 70 tests locally. Final GitHub Actions [run 42690130297](https://github.com/Rakshak-D/portfolio/actions/runs/42690130297) passed check, build, and all 70 Chromium tests on `790c5af9392d6d7774c1ada934ebb80fda111436`. Continue monitoring this path; repeated passes do not prove timing failures are impossible.

## Unchanged boundaries

M8F changes no contact value, academic claim, project achievement, résumé file, dependency, route inventory, palette, font, Vercel setting, domain, deployment, or indexing directive. The four routes remain noindex, nofollow, noarchive. The existing private résumé workspace was not accessed.

Three incidental browser-context video outputs remain locally under after/recordings/ and are not part of the curated evidence commit: two are empty, and one is an unreviewed intermediate capture. They are retained, not deleted, and that exact generated folder is excluded by a local-only .git/info/exclude rule. The curated desktop journey recording above is the submitted recording.
