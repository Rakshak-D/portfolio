# M8H-A — Featured project lineup decision

**Status:** Recommendation for owner decision only. No production project was added, removed, or reordered.

**Reviewed:** 2026-11-10. The portfolio remains on private review work based on `dev/portfolio` at `ebf4e93bfb63d2f1c2881f5336ee37fa1cfa59f8`.

## Recommendation

For a general AI/ML, GenAI, RAG, and applied-AI internship portfolio, **recommend RAG-PDF, SEO-Sensei, and AURA**, with AURA replacing Sentinel only after the owner confirms their individual contribution scope and approves the change. This is a lineup recommendation, not approval to publish new claims or to build the AURA case study.

AURA adds a repository-supported application layer: an authenticated FastAPI service, SQLite-backed user records, task/reminder/routine flows, a bounded chat/action path, and separately provisioned local inference and document retrieval. It complements RAG-PDF's retrieval experiment and SEO-Sensei's deterministic webpage analysis. Its optional Phi-3 and Chroma paths have not been run in this review, and no personal authorship of individual subsystems is established.

Sentinel remains the stronger choice for portfolios targeting source provenance, trust boundaries, policy enforcement, or offline-first systems. Its current `main` contains a verified bounded offline CR1 scope and substantial CR2 development, but it is not a connected or autonomous personal assistant. The production portfolio case study is pinned to an earlier implementation snapshot, so its content would need a separate evidence refresh before public release.

## Comparison

| Criterion | AURA | Sentinel | Lineup implication |
| --- | --- | --- | --- |
| Applied AI/ML role relevance | A complete application shell with an optional local model/chat path and optional user-scoped retrieval. The model/runtime paths are code-supported, not runtime-demonstrated here. | Strong local CLI, deterministic evidence workflows, source-bound citations, and developing policy controls. No live provider access or private model inference. | AURA communicates applied AI application engineering more directly beside RAG-PDF and SEO-Sensei. |
| Implemented engineering depth | FastAPI route/service boundaries, SQLite/SQLAlchemy persistence, authenticated ownership checks, task/reminder/schedule flows, vanilla JS client, optional local LLM/RAG. | Manual persistent tasks, fixture and allowlisted-file readers, citation binding, deterministic overview and evaluation; CR2 adds narrowly gated synthetic preview/proposal paths. | Both are substantive; AURA has more end-to-end product breadth, Sentinel has deeper evidence-policy focus. |
| Distinctiveness | Local single-host productivity app that brings stored workflows, chat, and optional retrieval together. | Explicitly bounded trust model, source-span verification, offline synthetic fixtures, and deny-by-default policy work. | Sentinel is more unusual; AURA is easier to relate to common AI application roles. |
| Demonstrability | Exact-head CI covers Python checks, frontend contracts, browser tests, and a localhost container smoke/restore flow. Model execution and public deployment are not demonstrated. | Source and audit docs describe deterministic CLI verification; current repository has no GitHub Actions workflows or recorded Actions runs. Its offline fixtures are relatively reproducible. | AURA has a recent exact-head CI record; Sentinel needs its newer source and demonstrations reviewed before its case study is refreshed. |
| Evidence and claim risk | Current `main` is the previously examined SHA. CI passed that SHA. Optional artifacts, local model behavior, and individual authorship remain unverified. | Current `main` is 39 commits ahead of the original portfolio case-study pin. CR2 is development scope; no real integrations, autonomous assistant, or complete reference monitor. | AURA is simpler to present accurately in the proposed lineup; Sentinel's new source is materially fresher than its page. |
| Maintenance/runtime limits | One host and one application worker; SQLite, scheduler, and WebSocket state are process-local. Reminder delivery is at-least-once. Local model artifacts are optional and lack authoritative checksum metadata. | Rapidly changing development scope; many capabilities are still synthetic, gated, or explicitly incomplete. Local task records are unauthenticated and unencrypted. | Both need visible limitations; neither supports a public-scale deployment claim. |
| Fit with the other two projects | Adds backend/product integration and optional local inference to retrieval and deterministic analysis. | Adds trust engineering and source evidence; overlaps somewhat with RAG-PDF's evidence/provenance theme while offering a different CLI/system lens. | For broad AI/ML internships, AURA is the recommended third project. For AI safety, agent governance, or local systems roles, Sentinel may be the better third project. |

## Source freshness checked

| Repository | Current `main` checked | Portfolio evidence basis | Result |
| --- | --- | --- | --- |
| [AURA](https://github.com/Rakshak-D/AURA) | [`b3e46b8f3f24b67919a396d4b93517fd5dec46b8`](https://github.com/Rakshak-D/AURA/tree/b3e46b8f3f24b67919a396d4b93517fd5dec46b8) | Same SHA; prior M8F read-only source review | Exact match. |
| [RAG-PDF](https://github.com/Rakshak-D/rag-pdf) | [`7e9522618296af6a7f25652cc8161009d9a92685`](https://github.com/Rakshak-D/rag-pdf/tree/7e9522618296af6a7f25652cc8161009d9a92685) | Same SHA | Exact match; experimental notebook limits remain. |
| [Sentinel](https://github.com/Rakshak-D/sentinel) | [`d8f6239a346d1b19baa109a752e8361b355b83b7`](https://github.com/Rakshak-D/sentinel/tree/d8f6239a346d1b19baa109a752e8361b355b83b7) | Production study based on the earlier M5C snapshot, with later scope references | 39 commits ahead; current `main` has substantial CR1/CR2 development beyond the page's reviewed implementation. |
| [SEO-Sensei](https://github.com/Rakshak-D/SEO-Sensei) | [`9ed7298376b1d9c05a6c406187fc9843d27206ce`](https://github.com/Rakshak-D/SEO-Sensei/tree/9ed7298376b1d9c05a6c406187fc9843d27206ce) | Public case-study claims remain pinned to `eefd2393cb3447d15e4068159b5c1bdd6dd1605c` | 54 commits ahead; newer application work was not imported into portfolio claims. |

## Contribution and approval boundary

Repository code, tests, CI, commit attribution, and repository ownership do not establish personal authorship of each feature. Before changing the featured lineup or writing first-person contribution claims, the owner must confirm which AURA components they personally designed, implemented, tested, or integrated. No such contribution attribution is made in this review.

The production `homepageProjects` data, Sentinel route, all other routes, and case-study content remain unchanged. The separate visual proof under `evidence/m8h-a/` is a proposal only.
