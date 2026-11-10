# Rakshak D — Developer Portfolio

A private, non-indexable portfolio for Rakshak D, a final-year B.E. AI/ML student. It presents verified project introductions, three source-grounded engineering case studies, and concise About and Contact sections.

## Application

The site is generated as a static Astro application. Astro owns the page and case-study structure; the homepage uses one React island for the identity-to-Work and spatial project-selection interactions. Strict TypeScript and custom CSS support the implementation. Project summaries and poster selection are kept in shared production data, while case-study narratives cite pinned upstream source evidence.

Production routes:

- `/` — identity, Work, About, and Contact.
- `/work/rag-pdf` — experimental notebook pipeline case study.
- `/work/sentinel` — local CLI and evidence-handling case study.
- `/work/seo-sensei` — webpage SEO analysis case study.

All four routes retain `noindex, nofollow, noarchive`. This is indexing guidance, not access control. The repository is private and the site has not been deployed.

## Local development

Requirements: Node.js `>=22.23.4` and npm `11.12.1` (locked in `package.json`).

```sh
npm ci
npm run dev
```

Available checks:

```sh
npm run check
npm run build
npm run test:e2e
npm run preview
```

`npm run test:e2e` builds the static site and runs the Playwright Chromium suite against a local production preview. Test screenshots are written to ignored `test-results/`; curated review evidence is kept separately under `docs/portfolio/evidence/`.

## Project structure

- `src/pages/` — homepage and three static case-study routes.
- `src/components/` — homepage interaction and shared project poster artwork.
- `src/data/` — verified homepage content and poster identifiers.
- `src/styles/` — global, homepage, and case-study styles.
- `public/fonts/` — locally hosted font files and their SIL Open Font License texts.
- `docs/portfolio/PROJECT_EVIDENCE.md` — pinned source evidence and claim boundaries.
- `docs/portfolio/PROJECT_LEDGER.md` — current implementation and development record.
- `docs/portfolio/RELEASE_READINESS.md` — release gates and audit status.

The artwork is authored as SVG/CSS for this site; no stock artwork is used. The bundled Bricolage Grotesque, Fraunces, and IBM Plex Sans font files include their OFL license texts. No repository-wide source-code license has been declared.

## Content integrity and status

Project descriptions are limited to behavior supported by inspected source and tests. Individual contribution scope, achievements, performance claims, deployment history, résumé availability, and direct contact details are not inferred from repository ownership or project discussions. Known gaps and excluded claims are recorded in the evidence inventory.

This is an unreleased development repository. Publication approval, résumé/contact decisions, final manual accessibility review, hosting and deployment verification remain open. No deployed URL or production-readiness claim is made.
