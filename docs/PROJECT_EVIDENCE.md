# Project publication evidence

Inspected 2026-12-02 through the connected GitHub service. This is a read-only repository and hosted-CI review; none of the three applications was executed in this review. No project repository was modified. Local-only work on the owner's Windows machine is inaccessible here.

## Publication decision

Keep **RAG-PDF, SEO-Sensei and Dock unpublished** in the portfolio content collection for this release. This follows the owner's explicit requirement to wait for each intended updated version. Existing code or a passing older CI run does not establish completion of the newer work the owner described. Do not publish empty exhibit shells, fabricated screenshots, or public “coming soon” cards.

| Project | Verified default-branch commit | Public portfolio status | Reason |
| --- | --- | --- | --- |
| RAG-PDF | `d8efd8b7ece3afab261fb35090b5107e46710a53` | Draft | Stabilized text-grounded product is merged and hosted checks pass, but the newer figure/multimodal version described in recent work is not present in the inspected default branch. |
| SEO-Sensei | `f3a024b83653f738fd55124d3c012e94b1605b57` | Draft | Later quality/accessibility work remains in draft PR #16, whose own acceptance notes retain production release gates. |
| Dock | `9eb7414044e3f2307cd717de657bb78ef10941e0` | Draft | Early task/project backend and command-line agent exist; a complete released application is not established. |

## RAG-PDF

Repository: <https://github.com/Rakshak-D/rag-pdf> (public, default `main`). The complete default-branch tree resolves to [d8efd8b7](https://github.com/Rakshak-D/rag-pdf/commit/d8efd8b7ece3afab261fb35090b5107e46710a53), merged on November 29, 2026 via PR #16, “Promote the stabilized RAG-PDF product to main.” No open pull requests were returned by the connected search at inspection time.

### Verified implementation scope

- Local document assistant with PDF attachment, automatic passage indexing, document library and stored conversations.
- Passage embeddings are requested from Ollama and persisted in SQLite; SQLite FTS5 supplies lexical search. Dense and lexical ranks are fused for passage retrieval.
- Citation and source-panel frontend components exist, including original PDF rendering/highlighting and a reading-order text view.
- The current product database declares `SCHEMA_VERSION = 1`. Product ingestion stores pages and text chunks, then calls Ollama with text inputs. It does **not** establish the newer image/figure ingestion or unified multimodal embedding feature described in recent discussions.
- Research-era OpenCLIP/BGE/Chroma modules remain in a distinct research workbench. Their existence must not be advertised as current ordinary-product functionality.
- README explicitly says scanned PDFs without a text layer are viewable but cannot be searched.

Sources at the inspected revision:

- [README](https://github.com/Rakshak-D/rag-pdf/blob/d8efd8b7ece3afab261fb35090b5107e46710a53/README.md)
- [Product database](https://github.com/Rakshak-D/rag-pdf/blob/d8efd8b7ece3afab261fb35090b5107e46710a53/backend/product/db.py)
- [Product indexer](https://github.com/Rakshak-D/rag-pdf/blob/d8efd8b7ece3afab261fb35090b5107e46710a53/backend/product/indexer.py)
- [Product retrieval](https://github.com/Rakshak-D/rag-pdf/blob/d8efd8b7ece3afab261fb35090b5107e46710a53/backend/product/retrieval.py)
- [Source panel](https://github.com/Rakshak-D/rag-pdf/blob/d8efd8b7ece3afab261fb35090b5107e46710a53/frontend/src/product/chat/SourcePanel.tsx)

### Readiness evidence and boundary

[Hosted run 46277884354](https://github.com/Rakshak-D/rag-pdf/actions/runs/46277884354) reports success on the exact default-branch SHA. [PR #15](https://github.com/Rakshak-D/rag-pdf/pull/15) records a separate local Ollama acceptance run with PDF indexing, a grounded answer, original-byte verification, highlighted source, cancellation persistence and shutdown. Its recorded candidate checks include 315 frontend tests and five deterministic Chromium journeys; those counts are historical evidence, not tests rerun for this portfolio task.

The release has meaningful qualification, so do not describe the whole repository as nonfunctional. The publication hold is specifically about verifying the **intended new version** and capturing honest presentation media before making it an exhibit.

Suggested future exhibit: a short real recording or deterministic replay of a documented question → passage → highlighted original PDF. Label replay footage as recorded. Only add figure retrieval or image embedding after the actual release demonstrates those features.

## SEO-Sensei

Repository: <https://github.com/Rakshak-D/SEO-Sensei> (public, default `main`). The default-branch tree resolves to [f3a024b8](https://github.com/Rakshak-D/SEO-Sensei/commit/f3a024b83653f738fd55124d3c012e94b1605b57), the November 18 merge of S2-B2 On-page and Previews. [Hosted run 44310208435](https://github.com/Rakshak-D/SEO-Sensei/actions/runs/44310208435) reports success for that SHA.

### Verified implementation scope

- Authenticated FastAPI analysis, a bounded SafeFetcher and deterministic, versioned SEO scoring.
- Optional Gemini recommendations are separate from deterministic score calculation.
- React guest UI includes Summary, Fix list, Page X-ray, On-page and metadata-driven Previews.
- Current README retains older Streamlit/extension descriptions and is therefore insufficient by itself to describe the React application; the complete tree and latest review records were also inspected.
- Competitor discovery, backlink analysis, rank tracking, traffic/authority claims and measured page-speed tooling are explicitly outside the documented current scope. The repository's old description mentions competitor research; do not repeat that stale claim.
- S2-B2 evidence distinguishes a fictional Northstar sample from controlled HTTPS integration inputs. Existing screenshots are genuine application captures, but some display fixture data; their provenance must remain explicit if reused.

Sources:

- [README](https://github.com/Rakshak-D/SEO-Sensei/blob/f3a024b83653f738fd55124d3c012e94b1605b57/README.md)
- [S2-B2 screenshot and controlled integration provenance](https://github.com/Rakshak-D/SEO-Sensei/blob/f3a024b83653f738fd55124d3c012e94b1605b57/web/review/s2-b2/README.md)
- [React Page X-ray](https://github.com/Rakshak-D/SEO-Sensei/blob/f3a024b83653f738fd55124d3c012e94b1605b57/web/src/features/guest/GuestPageXray.tsx)

### Unmerged work and release gates

[PR #16](https://github.com/Rakshak-D/SEO-Sensei/pull/16), “S2-C1: Quality, pointer navigation and accessibility,” remains **open, draft, unmerged**, head `fc588cdbfb0b751b607bc540b5ffe306bac26d8c`, branch `fix/s2-c1-quality-accessibility`. Its exact-head [hosted run 44352844452](https://github.com/Rakshak-D/SEO-Sensei/actions/runs/44352844452) reports success. The PR explicitly retains release gates: live Turnstile, reviewed worker/replica or shared-limiter topology, production HTTPS/Caddy routing, and operational abuse/resource-limit review. It says guest access remains disabled by default and no deployment or S2-C2 work occurred. Actual 200% browser zoom and manual screen-reader behavior remain unverified there.

[PR #10](https://github.com/Rakshak-D/SEO-Sensei/pull/10) is also a draft unmerged static design proof. Do not treat its proof screenshots as deployed functionality.

Suggested future exhibit: a real Page X-ray with keyboard-selectable findings and exact evidence, or a recorded transition from an analyzed page to a concrete fix. Do not present estimated social previews as actual live social-platform rendering.

## Dock

Repository: <https://github.com/Rakshak-D/dock> (public, default `main`). Complete tree resolves to [9eb74140](https://github.com/Rakshak-D/dock/commit/9eb7414044e3f2307cd717de657bb78ef10941e0), committed December 1, 2026: “added an agent to get tasks,project and create task.”

### Verified implementation scope

- FastAPI task listing, pending/completed filters, statistics, individual lookup, task/project creation, task completion updates and task deletion, backed by SQLAlchemy text queries against PostgreSQL.
- Command-line LangChain/Groq agent tools for pending/completed tasks, projects, statistics, single-task lookup and task creation with an `input()` approval prompt.
- A small NiceGUI source exists. Its project POST uses `project_name`/`status`, whereas the API expects `name`/`description`; this is a concrete source-level mismatch, not a runtime-verified failure.
- The complete committed tree contains no tests directory, test files or GitHub workflow. The short README says the agent is being built.
- Source-level task creation has incomplete error handling (`response.raise_for_status` appears after an unconditional return and is not called), so a polished end-to-end agent claim would be premature.

Sources:

- [API](https://github.com/Rakshak-D/dock/blob/9eb7414044e3f2307cd717de657bb78ef10941e0/src/dock/main.py)
- [Agent](https://github.com/Rakshak-D/dock/blob/9eb7414044e3f2307cd717de657bb78ef10941e0/src/dock/agent.py)
- [NiceGUI source](https://github.com/Rakshak-D/dock/blob/9eb7414044e3f2307cd717de657bb78ef10941e0/src/dock/ui.py)
- [README](https://github.com/Rakshak-D/dock/blob/9eb7414044e3f2307cd717de657bb78ef10941e0/README.md)

Suggested future exhibit: one verified task transaction with a visibly confirmed database result and an honest recording of the agent using the application's tools. Do not imply cross-device synchronization, calendar/email integration, autonomous daily planning or hosted operation from the inspected code.

## Publish later

For each project, record the released commit, verify the exact presented behavior, capture genuine application media with safe sample data, add concise factual text and valid repository/live links, then switch its portfolio content record from draft to published. The exhibit renderer should filter unpublished items at build time so drafts do not leak through navigation, static routes, SEO metadata or client JSON.
