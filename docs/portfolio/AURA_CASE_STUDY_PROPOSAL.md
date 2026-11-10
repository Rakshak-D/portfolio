# M8H-A — AURA case-study content proposal

**Proposal only.** This is not a production case study and does not change the Work lineup or routes.

## Proposed project summary

> A self-hosted productivity application with authenticated task, reminder, and schedule workflows. Optional local Phi-3 chat and user-scoped document retrieval sit alongside a deterministic core.

## Proposed opening

> AURA brings user-owned tasks, reminders, routines, and chat into a single-host FastAPI application backed by SQLite. Its schedule service combines saved routine events and due tasks with explicit rules. The repository also contains optional local Phi-3 Mini inference through llama.cpp and a separate SentenceTransformers/Chroma retrieval path. The model and retrieval dependencies require local provisioning, so their runtime behavior is not established by this review. The exact-head CI covers API, ownership, frontend, browser, and localhost container behavior; it does not establish a public deployment or individual ownership of each subsystem.

## Suggested reading sequence

1. **Application boundary:** FastAPI routes, authenticated user identity, SQLAlchemy/SQLite records.
2. **Daily workflows:** manually managed tasks, saved routines, deterministic schedule assembly, reminder delivery and its at-least-once limit.
3. **Optional intelligence:** local model adapter, bounded chat/action flow, separately provisioned document retrieval.
4. **Verification and limits:** exact tests/CI, one-host/one-worker operating model, optional model prerequisites, no public deployment or contribution attribution.

## Wording boundary

Use “the repository implements” until the owner confirms personal contribution. Say “optional local inference path” and “user-scoped retrieval path”; do not imply these models were run in this review. Describe scheduling as rule-based/deterministic. Do not call AURA an autonomous agent, claim streamed chat, or imply a public deployment.
