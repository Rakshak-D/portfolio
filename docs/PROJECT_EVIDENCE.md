# Project publication evidence

Inspected on **2026-12-02** through connected GitHub access. This was a read-only source, pull-request and hosted-CI review. The applications were not executed in this portfolio workspace, and no project repository was modified. Local-only work on the owner's computer was inaccessible.

This document preserves the investigation snapshot used for the portfolio publication decision. After the execution environment disconnected, its text was reconstructed from retained findings; it does not claim a fresh application run or a later readiness review.

## Publication decision

All three projects remain unpublished drafts. This follows the owner's instruction to publish the intended updated or completed versions only. A successful older release is useful evidence, but it does not establish that the requested future version is ready.

| Project | Inspected default-branch commit | Decision |
| --- | --- | --- |
| [RAG-PDF](https://github.com/Rakshak-D/rag-pdf) | `d8efd8b7ece3afab261fb35090b5107e46710a53` | Hold until the intended updated version and real exhibit media are verified. |
| [SEO-Sensei](https://github.com/Rakshak-D/SEO-Sensei) | `f3a024b83653f738fd55124d3c012e94b1605b57` | Hold while planned improvements and release gates remain open. |
| [Dock](https://github.com/Rakshak-D/dock) | `9eb7414044e3f2307cd717de657bb78ef10941e0` | Hold until the application is complete and a real agent transaction is verified. |

Draft records are authoring data. The portfolio uses the filtered build-time export for public pages; draft names, routes, media and descriptions must not enter the built site.

## RAG-PDF

### Verified source and release evidence

The public default branch, `main`, was at `d8efd8b7ece3afab261fb35090b5107e46710a53`. The November 29 merge of PR #16 promoted the stabilized RAG-PDF product to main. No open pull request was found during the inspection.

The product source implements a local document assistant with PDF attachment, automatic passage indexing, a library and saved conversations. Text embeddings are generated through Ollama and stored in SQLite. Retrieval combines embedding results and SQLite FTS5 BM25 results through rank fusion. The frontend includes citations, a source panel and an original-PDF view with source highlighting.

Evidence at the inspected commit:

- [README](https://github.com/Rakshak-D/rag-pdf/blob/d8efd8b7ece3afab261fb35090b5107e46710a53/README.md)
- [Product database](https://github.com/Rakshak-D/rag-pdf/blob/d8efd8b7ece3afab261fb35090b5107e46710a53/backend/product/db.py)
- [Product indexer](https://github.com/Rakshak-D/rag-pdf/blob/d8efd8b7ece3afab261fb35090b5107e46710a53/backend/product/indexer.py)
- [Product retrieval](https://github.com/Rakshak-D/rag-pdf/blob/d8efd8b7ece3afab261fb35090b5107e46710a53/backend/product/retrieval.py)
- [Source panel](https://github.com/Rakshak-D/rag-pdf/blob/d8efd8b7ece3afab261fb35090b5107e46710a53/frontend/src/product/chat/SourcePanel.tsx)

The [hosted run for main](https://github.com/Rakshak-D/rag-pdf/actions/runs/46277884354) was successful. [PR #15](https://github.com/Rakshak-D/rag-pdf/pull/15) records release-candidate evidence for actual Ollama PDF indexing, a grounded answer, byte verification, highlighted sources, cancellation persistence and shutdown. Its historical candidate checks included 315 frontend tests and five deterministic Chromium journeys. These are repository-reported checks; they were not rerun as part of this investigation.

### Boundaries and reason for holding

The inspected product database uses schema version 1, and its indexer indexes textual passages. The newer intended figure or multimodal product capabilities were not established by this inspected main branch. Legacy research code involving OpenCLIP, BGE or Chroma is separate from the normal product path and must not be presented as an available product capability merely because the files exist.

Scanned PDFs without extractable text can be viewed, but this source does not establish searchable OCR content for them. Likewise, text citations and PDF highlights do not establish image embeddings, figure retrieval or multimodal grounding.

The project is not being described as nonfunctional. Its stabilized text-retrieval release has substantial evidence. The publication hold concerns the owner's requested updated version and the absence of verified media for that intended version.

### Suitable future exhibit

Capture the actual application answering a question, opening the cited passage and showing the highlighted source in the PDF. A short recording can communicate this sequence without live inference in the portfolio. Label it as a recording and identify the sample document. Add image or figure claims only after the released source and captured behavior establish them.

## SEO-Sensei

### Verified source and release evidence

The public `main` branch was at `f3a024b83653f738fd55124d3c012e94b1605b57`, the November 18 S2-B2 on-page and preview work. Its [hosted run](https://github.com/Rakshak-D/SEO-Sensei/actions/runs/44310208435) was successful.

The source implements an authenticated FastAPI backend with SafeFetcher and deterministic, versioned SEO scoring. Optional Gemini commentary is separate from the deterministic analysis. The React frontend contains a summary, fix list, Page X-ray, on-page analysis and metadata previews.

Evidence:

- [Repository README at the inspected commit](https://github.com/Rakshak-D/SEO-Sensei/blob/f3a024b83653f738fd55124d3c012e94b1605b57/README.md)
- [S2-B2 review evidence](https://github.com/Rakshak-D/SEO-Sensei/blob/f3a024b83653f738fd55124d3c012e94b1605b57/web/review/s2-b2/README.md)
- [Guest Page X-ray source](https://github.com/Rakshak-D/SEO-Sensei/blob/f3a024b83653f738fd55124d3c012e94b1605b57/web/src/features/guest/GuestPageXray.tsx)

The older README describes Streamlit while the inspected product tree contains the React application. Older repository descriptions also suggest competitor research beyond what the current source establishes. Those descriptions should not be carried into the portfolio without verification.

The S2-B2 review folder contains actual browser captures, including fictional Northstar sample content and controlled HTTPS inputs. These are useful review evidence, but any exhibit must retain their fixture provenance.

### Open work and reason for holding

[PR #16](https://github.com/Rakshak-D/SEO-Sensei/pull/16), from `fix/s2-c1-quality-accessibility`, was open, draft and unmerged. Its inspected head was `fc588cdbfb0b751b607bc540b5ffe306bac26d8c`; the [exact-head hosted run](https://github.com/Rakshak-D/SEO-Sensei/actions/runs/44352844452) succeeded.

The review still identified live Turnstile verification, worker/replica and shared-limiter review, production HTTPS/Caddy validation, and abuse/resource review as release gates. Guest access remained disabled by default. This evidence did not establish a production deployment or completion of S2-C2. Manual screen-reader review and 200% browser zoom had not been verified in that review. Draft PR #10 concerned static proof and did not establish a deployment.

The source reviewed here does not establish competitor discovery, backlinks, rank tracking, traffic/authority estimates or measured page-speed capabilities. Metadata preview illustrations must not be represented as actual social-platform rendering.

### Suitable future exhibit

After the intended improvements are complete, capture a real analysis moving from Page X-ray findings to a specific fix. A factual annotation and a controlled URL or fixture disclosure are enough. Present metadata previews as application previews, with no implication that a social platform was queried or captured.

## Dock

### Verified source evidence

The public `main` branch was at `9eb7414044e3f2307cd717de657bb78ef10941e0`, with a December 1 commit adding an agent for task/project queries and task creation.

The FastAPI source implements task listing, pending/completed queries, statistics, individual lookups, task and project creation, completion updates and deletion. Storage uses PostgreSQL with SQLAlchemy text queries.

The LangChain/Groq CLI agent exposes tools for pending and completed tasks, project statistics, individual task retrieval and task creation. The source includes an input approval step.

Evidence:

- [API source](https://github.com/Rakshak-D/dock/blob/9eb7414044e3f2307cd717de657bb78ef10941e0/src/dock/main.py)
- [Agent source](https://github.com/Rakshak-D/dock/blob/9eb7414044e3f2307cd717de657bb78ef10941e0/src/dock/agent.py)
- [NiceGUI source](https://github.com/Rakshak-D/dock/blob/9eb7414044e3f2307cd717de657bb78ef10941e0/src/dock/ui.py)
- [README](https://github.com/Rakshak-D/dock/blob/9eb7414044e3f2307cd717de657bb78ef10941e0/README.md)

### Incomplete work and reason for holding

The NiceGUI project-creation request uses `project_name` and `status`, whereas the API expects `name` and `description`. This is a source-level contract mismatch, not an observed runtime result.

The inspected committed tree contained no test suite or GitHub workflow. The brief README described the project as being built. In the agent's task-creation error path, the `response.raise_for_status` reference appears after an unconditional return and is not called. These findings do not support declaring the application complete.

No claim is established here for cross-device operation, calendar or email integrations, autonomous daily planning or a hosted application.

### Suitable future exhibit

Complete and verify one real agent transaction, such as creating a task with approval and confirming the resulting database-backed state. A recording of that verified transaction can become the exhibit. Do not simulate absent integrations or present an invented assistant conversation as working functionality.

## When publication becomes appropriate

1. Inspect the actual intended release and record its exact commit.
2. Exercise the behavior to be shown, including the relevant failure and approval paths.
3. Capture real screenshots or a short recording using safe sample data.
4. Write a concise factual sentence and identify recording/replay provenance.
5. Verify GitHub and optional live links.
6. Replace the draft record in `src/content/projects.ts` with a complete published record and run the documented checks.

See [ADDING_PROJECTS.md](ADDING_PROJECTS.md) for the field contract and publication procedure.
