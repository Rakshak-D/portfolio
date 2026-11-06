# Project ledger

## Repository and current application

- Repository: [`Rakshak-D/portfolio`](https://github.com/Rakshak-D/portfolio), private at the M7B baseline; local checkout: `C:\RAKSHAK\MY CODE\portfolio`.
- M7B starts from the reviewed M7A commit `790769e9f08d426eee7f5b78a97ed5166b718463` on `feat/m7a-quality-audit`. This release-candidate work is isolated on `feat/m7b-release-candidate`; `main`, `dev/portfolio`, M7A, and earlier milestone branches are not modified.
- Static Astro `7.4.5` with React `19.3.1` for the interactive homepage island, TypeScript `6.0.3`, npm `11.12.1`, and Playwright `1.64.1`. Node requirement: `>=22.23.4`. Dependencies and framework are unchanged.
- Production output is limited to `/`, `/work/rag-pdf`, `/work/sentinel`, and `/work/seo-sensei`. Each keeps `noindex, nofollow, noarchive`; the site is not deployed.
- Shared homepage behavior and poster artwork are in `src/components/PortfolioHome.tsx` and `ProjectPosterArtwork.tsx`; production content and artwork IDs are in `src/data/homepage.ts` and `project-artwork.ts`. Astro owns the homepage shell and three case-study pages. There are no `/lab/` routes in the release-candidate source.

## Content and assets

- Public identity: Rakshak D; final-year B.E. AI/ML student. The verified GitHub profile is the available professional contact destination. No résumé asset, direct email, phone, or other contact channel was verified or approved in the scoped project materials.
- Project descriptions and technical claims are bounded by the pinned source evidence in `PROJECT_EVIDENCE.md`. Repository ownership does not establish individual contribution. Unverified achievements, deployment, adoption, metrics, and publication claims are excluded.
- Poster graphics are original site-authored SVG/CSS. Local Bricolage Grotesque, Fraunces, and IBM Plex Sans fonts include SIL Open Font License texts. No repo-wide source license is declared.

## M7B — release-candidate isolation

- Verified base: `feat/m7a-quality-audit` at `790769e9f08d426eee7f5b78a97ed5166b718463`. The M1–M7A milestone branches were verified on `origin` before cleanup. Historical proof implementations and evidence remain available in their existing remote commits; M7A's immutable archive is [here](https://github.com/Rakshak-D/portfolio/tree/790769e9f08d426eee7f5b78a97ed5166b718463/docs/portfolio/evidence). The M7A audit captures remain in this branch under `docs/portfolio/evidence/m7a/`.
- Removed the five internal `/lab/` routes, their proof-only components/layouts/styles/data/tests/recording scripts, and redundant M1–M6 evidence files from this release branch. Shared production artwork/components and production regression tests remain. Automated test captures now go to ignored `test-results/` rather than historical evidence folders.
- Validation: `npm ci` passed (278 packages, 0 reported vulnerabilities); `npm run check` passed (17 Astro files, no diagnostics); `npm run build` emitted exactly the four production routes; `npm run test:e2e` passed 34 Chromium tests, including route inventory and former-lab-path checks. GitHub Actions status is reported after push.
- CI runtime warning cleanup is a separate reviewable change: `actions/checkout@v7.0.1` and `actions/setup-node@v7.1.0` use the Node 24-compatible runtime while the workflow retains its read-only permission.
- Nineteen current browser captures are in `docs/portfolio/evidence/m7b/`: homepage arrival and focused Work at 1440×900, 390×844, and 320×844; Work field at desktop/mobile; the three full case-study routes at all three widths; and a reduced-motion focused Work state. The full release and remaining gates are in `RELEASE_READINESS.md`.

## Milestones and release gate

M0 baseline → M1 comparative proofs → M2 unified visual foundation → M3 homepage → M4 evidence-backed Work experience → M5 three case studies → M6 About/Contact foundation → M7A quality audit → M7B release-candidate source isolation.

The Atlas-led spatial editorial direction with Framebreak-inspired typography and transformations was approved for this portfolio. M7A recommended **NOT READY** for release. M7B removes experiment-only routes and documents the source tree; it does not approve publication or deployment. The site remains private, non-indexable, and unreleased. See `RELEASE_READINESS.md` for outstanding prerequisites.
