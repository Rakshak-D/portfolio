# Project ledger

## Repository and current application

- Repository: [`Rakshak-D/portfolio`](https://github.com/Rakshak-D/portfolio), private as confirmed with GitHub CLI during M7C; local checkout: `C:\RAKSHAK\MY CODE\portfolio`.
- M7C continues from `feat/m7b-release-candidate` at `857840834f8a47e11bbf09dec3bd5b1e5669a831` on isolated branch `feat/m7c-final-verification`; no base branch is modified.
- M7B starts from the reviewed M7A commit `790769e9f08d426eee7f5b78a97ed5166b718463` on `feat/m7a-quality-audit`. This release-candidate work is isolated on `feat/m7b-release-candidate`; `main`, `dev/portfolio`, M7A, and earlier milestone branches are not modified.
- Static Astro `7.4.5` with React `19.3.1` for the interactive homepage island, TypeScript `6.0.3`, npm `11.12.1`, and Playwright `1.64.1`. Node requirement: `24.x` (local validation Node `24.14.0`; CI already selects Node 24). Dependencies and framework are unchanged.
- Production output is limited to `/`, `/work/rag-pdf`, `/work/sentinel`, and `/work/seo-sensei`. Each keeps `noindex, nofollow, noarchive`. M7D-R3 has a READY Vercel Preview under All Deployments authentication.
- Shared homepage behavior and poster artwork are in `src/components/PortfolioHome.tsx` and `ProjectPosterArtwork.tsx`; production content and artwork IDs are in `src/data/homepage.ts` and `project-artwork.ts`. Astro owns the homepage shell and three case-study pages. There are no `/lab/` routes in the release-candidate source.

## Content and assets

- Public-facing identity remains Rakshak D, final-year B.E. AI/ML student. M8C-A implements the user-supplied college, email, and LinkedIn details for private review; email and LinkedIn still need explicit approval for public use. GitHub remains the previously verified public profile. No public-facing résumé PDF is approved; no phone number is included.
- Project descriptions and technical claims are bounded by the pinned source evidence in `PROJECT_EVIDENCE.md`. Repository ownership does not establish individual contribution. Unverified achievements, deployment, adoption, metrics, and publication claims are excluded.
- Poster graphics are original site-authored SVG/CSS. Local Bricolage Grotesque, Fraunces, and IBM Plex Sans fonts include SIL Open Font License texts. No repo-wide source license is declared.

## M7B — release-candidate isolation

- Verified base: `feat/m7a-quality-audit` at `790769e9f08d426eee7f5b78a97ed5166b718463`. The M1–M7A milestone branches were verified on `origin` before cleanup. Historical proof implementations and evidence remain available in their existing remote commits; M7A's immutable archive is [here](https://github.com/Rakshak-D/portfolio/tree/790769e9f08d426eee7f5b78a97ed5166b718463/docs/portfolio/evidence). The M7A audit captures remain in this branch under `docs/portfolio/evidence/m7a/`.
- Removed the five internal `/lab/` routes, their proof-only components/layouts/styles/data/tests/recording scripts, and redundant M1–M6 evidence files from this release branch. Shared production artwork/components and production regression tests remain. Automated test captures now go to ignored `test-results/` rather than historical evidence folders.
- Validation: `npm ci` passed (278 packages, 0 reported vulnerabilities); `npm run check` passed (17 Astro files, no diagnostics); `npm run build` emitted exactly the four production routes; `npm run test:e2e` passed 34 Chromium tests, including route inventory and former-lab-path checks. GitHub Actions status is reported after push.
- CI runtime warning cleanup is a separate reviewable change: `actions/checkout@v7.0.1` and `actions/setup-node@v7.1.0` use the Node 24-compatible runtime while the workflow retains its read-only permission.
- Nineteen current browser captures are in `docs/portfolio/evidence/m7b/`: homepage arrival and focused Work at 1440×900, 390×844, and 320×844; Work field at desktop/mobile; the three full case-study routes at all three widths; and a reduced-motion focused Work state. The full release and remaining gates are in `RELEASE_READINESS.md`.

## M7C — final UX corrections and verification

- Case-study Work links carry the validated project ID in `/?project=<id>#work-index`. The homepage restores the matching Work selection, does not open the project introduction, and returns keyboard focus to the selected index link. Invalid IDs fall back safely; direct loads, browser back/forward, Escape, and JavaScript-disabled navigation are covered.
- Moved duplicate no-JavaScript project introductions into a `<noscript>` fallback. This removed the measured hydration shift while preserving no-JavaScript project and case-study links.
- Main navigation remains a direct link set without an active-section marker. The selected project index retains accurate `aria-current` state.
- Validation: `npm ci` passed (278 packages, 0 reported vulnerabilities; after stopping the local preview that held the Windows Astro compiler file); `npm run check` passed (19 Astro files, 0 diagnostics); `npm run build` emitted exactly four production routes; `npm run test:e2e` passed 36 Chromium tests; `git diff --check` passed. GitHub Actions is checked after push.
- Cross-browser review covered Chromium 156.0.8078.4, Firefox 157.0, and WebKit 27.2, all four routes at 1440×900, 768×1024, 390×844 and 320×844, plus core poster/keyboard/return/reduced-motion behavior. No browser exceptions were observed.
- Three repeated simulated-mobile Lighthouse runs measured CLS 0 after the fallback correction (pre-fix M7C reproduction: 0.097205). No field/Core Web Vitals result is claimed.
- Upstream RAG-PDF and SEO-Sensei heads were unchanged; Sentinel advanced to `335b3e53c81ed98e783edf663cc0bcc7df7043d6` in two documentation-only commits. Implementation claims remain tied to pinned evidence.
- Fresh M7C screenshots are under `docs/portfolio/evidence/m7c/`. Manual root-font enlargement exposed clipping at 320px; M7C-R1 records the correction and new evidence. Screen-reader traversal, layered-graphic contrast, publication approval, résumé/contact choices, hosting and host-specific metadata remain open. The site stays private, non-indexable, undeployed and **NOT READY**.

## M7C-R1 — text enlargement and reflow correction

- Continued on `feat/m7c-final-verification` from `a45361b54c7e06097215902817141f6ec1b7fcd7`.
- Reproduced the 200% root-font defects at 320px. Fixed the homepage fixed-height/clipped mobile scene and absolute identity text; corrected whole-word identity sizing, navigation, case-study grid sizing and opening overflow; wrapped Sentinel links; and moved the mobile focused-project band into normal flow with a visible poster/title/return layout and sticky-header-aware focus scrolling. Tightened the mobile focus-scene row gap after CI showed a small height overrun. The focus effect now tracks both view and selected project, and URL-derived project focus is restored on the next animation frame after fragment layout settles.
- Added rendered text-range and geometry regressions for all four routes, including homepage identity, index, About/Contact and case-study reading/diagrams. Keyboard, touch, reduced motion, no-JavaScript reading and focused-scene visibility are included. Browser history now asserts focus after forward restoration; the focused history test passed five consecutive local repetitions. The scene/reading-sheet boundary allows 2.5px for fractional browser layout rounding; text-range and clipping checks remain element-specific.
- Chromium, Firefox and WebKit checked the four production routes at 1440×900, 768×1024, 390×844 and 320×844; 200% root text was checked at 320×844 and 390×844. Native browser zoom remains unverified; screen-reader traversal and complete layered-artwork contrast review remain open.
- Final validation: `npm ci` passed (278 packages, 0 vulnerabilities); `npm run check` had 0 diagnostics; `npm run build` emitted 4 routes; `npm run test:e2e` passed 40 Chromium tests (36 retained plus 4 reflow tests); `git diff --check` passed.
- Hosted CI [run 42202609421](https://github.com/Rakshak-D/portfolio/actions/runs/42202609421) passed all 40 Chromium tests on implementation SHA `b53c8ffdb84d7d95868240fa14195e5f9e7f4e07`. Earlier runs exposed the SEO-Sensei URL-return focus race and mobile geometry rounding; the URL path now focuses after fragment layout, and geometry tolerances are documented.
- Fresh actual-browser captures are in `docs/portfolio/evidence/m7c-reflow/`. The old M7C failure captures remain unchanged under `docs/portfolio/evidence/m7c/` for comparison.
- The focused correction does not approve publication. The site remains private, non-indexable, undeployed and **NOT READY**. See `RELEASE_READINESS.md` for the remaining gates.

## M7D — protected preview attempt

- On `feat/m7d-hosted-preview`, based on reviewed source `bf5a197172324d836368d0a71676aaccc20772af`, the current Vercel Hobby team `31rakshak-1370` created project `rakshak-portfolio-preview` (`prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L`) without Git integration. Before file upload, project read-back confirmed Vercel Authentication enabled for `all` deployments; Node was set to `24.x`.
- `npm ci`, `npm run check`, `npm run build` (4 routes), and `npm run test:e2e` (40 passed) succeeded on the exact source. A 17-file / 603,739-byte built artifact was uploaded. The API unexpectedly classified the deployment as `production` and ran `astro build` against the artifact; it failed with `ENOENT` / exit 127 before serving the app. The project remains `live: false` and protected; no custom domain was attached.
- Unauthenticated requests to the failed deployment URL's root and font path returned HTTP 302 to Vercel SSO; the project alias returned 404. No authenticated app test or hosted screenshot was possible. No bypass link was created. A Preview-only deployment mechanism remains unresolved; see `RELEASE_READINESS.md` and `HOSTED_PREVIEW.md`.
- Repository source and dependencies are unchanged. The site remains private, `noindex`, undeployed as a successful application, and **NOT READY** for release.

## M7D-R1 — authenticated CLI gate

- Created detached worktree `C:\RAKSHAK\MY CODE\portfolio-m7d-r1` at approved application SHA `bf5a197172324d836368d0a71676aaccc20772af`; verified its 96 tracked source files, Astro config, package lock, source, fonts/licenses and tests.
- Vercel CLI `65.12.1` supports explicit Preview via `--environment preview`, but `whoami --format json` returned `loggedIn: false`; no CLI project link or deployment was attempted. Existing Vercel API read-back still confirms the expected Astro project, Node `24.x`, no Git connection, and `all` authentication protection.
- On the isolated source worktree, `npm ci`, `npm run check`, `npm run build` (four routes), and `npm run test:e2e` (40 tests) passed. No production source or dependencies changed; hosted preview remains blocked pending authenticated CLI access.

## Milestones and release gate

## M7D-R2 — authentication and preflight gate

- The first CLI check returned unauthenticated. On 2026-11-06, after login, `whoami` succeeded for team `31rakshak-1370` (`team_bshlk83MUpxCCdXcELx6QhqS`). CLI project inspection and Vercel read-back confirmed project `rakshak-portfolio-preview` (`prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L`) and SSO protection for `all` deployments. CLI 65.12.1 explicitly supports `--environment preview`.
- At approved application SHA `bf5a197172324d836368d0a71676aaccc20772af`, `npm ci`, `npm run check` (20 files, 0 diagnostics), and `npm run build` (four routes) passed. `npm run test:e2e` failed with 37 passed and 3 timeouts: SEO-Sensei source-link `rel` checking, homepage keyboard/touch context close, and project-selection scene state.
- No project link or deployment was attempted after the failing browser suite. The source worktree remains clean and detached; `.vercel` is absent. The prior failed Production deployment is unchanged, and M7D remains blocked before hosting verification.

## Milestones and release gate

M0 baseline → M1 comparative proofs → M2 unified visual foundation → M3 homepage → M4 evidence-backed Work experience → M5 three case studies → M6 About/Contact foundation → M7A quality audit → M7B release-candidate source isolation → M7C final UX verification → M7C-R1 text enlargement and reflow correction → M7D protected preview attempt → M7D-R1 authenticated CLI gate → M7D-R2 test diagnosis → M7D-R3 protected Preview and hosted verification.

The Atlas-led spatial editorial direction with Framebreak-inspired typography and transformations was approved for this portfolio. M7A, M7C, M7C-R1, M7D, M7D-R1 and M7D-R2 recommend **NOT READY** for release. M7B removes experiment-only routes; M7C resolves return-context and hydration/CLS issues; M7C-R1 corrects root-font enlargement reflow; M7D-R3 verifies one protected Preview deployment of the approved source. The site remains private, non-indexable and unreleased. See `RELEASE_READINESS.md` and `HOSTED_PREVIEW.md` for outstanding prerequisites.

## M7D-R3 — protected Preview and hosted verification

- Approved application source bf5a197172324d836368d0a71676aaccc20772af was deployed once from a clean isolated worktree to existing Vercel project rakshak-portfolio-preview (prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L), team 31rakshak-1370. Deployment dpl_HAcD8QCVk6N5hnFwaxCh42c7wNb5 is READY with explicit Preview target at https://rakshak-portfolio-preview-r8euec586-31rakshak-1370.vercel.app/; no production alias or domain was assigned.
- Vercel Authentication remains enabled for all deployments. Unauthenticated homepage and font requests redirected to SSO. Hosted Chromium, Firefox, and WebKit checks covered four routes, navigation/history, selected-project restoration, keyboard, touch, reduced motion, no-JavaScript reading, noindex, fonts, and 404s. Six settled SEO-Sensei mobile width checks passed at 390px and 320px.
- Local Playwright timeouts under six workers did not reproduce in six targeted one-worker repetitions or a full 40-test run with two workers and zero retries. Classification: local environment contention, moderate confidence. No source/test files or dependencies changed.
- Protected browser evidence: docs/portfolio/evidence/m7d/. Vercel build used Node 26.x although the project is configured for 24.x; CLI deployment metadata has no Git commit association. An automation bypass secret was created by vercel curl; its value was not exposed and it persists until revoked.
- Site remains private, non-indexable, protected-preview only, and NOT READY for public release. Publication approval, résumé/contact decisions, production host/domain, native zoom and screen-reader review, and hostname-specific metadata remain open.

## M7E — protected Preview hardening

- Based on verified M7D documentation HEAD `1d12b20297ba665b71c3206a79c02bc434f711e4` on `feat/m7e-release-hardening`. Existing READY Preview `dpl_HAcD8QCVk6N5hnFwaxCh42c7wNb5` and Vercel Authentication for All Deployments remain unchanged; no deployment or alias action was made.
- Pinned `engines.node` to `24.x` in package and lock metadata. Local validation used Node `24.14.0`, npm `11.12.1`; CI uses Node 24, and the Vercel project setting reads `24.x`. This closes the prior open-range/Node-26 mismatch for future builds; the existing Preview remains the earlier Node 26 build.
- Added `.vercelignore` and ignored local `.vercel/` metadata in Git. Vercel CLI `65.12.1` dry-run reported Astro, 33 included files / 564,994 bytes and 28 ignored paths; application source, manifests/config, and all six public font/license files remained included. Docs/evidence, tests, Playwright artifacts/config, generated output, local Vercel metadata, and GitHub workflow files were excluded. The dry-run did not upload or create a deployment. Local `dist` separately contained exactly four HTML routes in 17 total files and had no `/lab/` references or scanned credential-pattern matches.
- Vercel dashboard showed one masked automation-bypass entry selected as `VERCEL_AUTOMATION_BYPASS_SECRET`. The repository has no GitHub Actions secrets or code/workflow references, and the project environment API returned no variables. It is unused by this repository but remains active because dashboard removal requires immediate user confirmation before credential revocation. The exact dashboard path is in `HOSTED_PREVIEW.md`; no secret value is recorded. Vercel Authentication still reads All Deployments.
- `npm ci`: 278 packages, zero reported vulnerabilities. `npm run check`: 20 Astro files, zero diagnostics. `npm run build`: four static routes. `npm run test:e2e -- --workers=2 --retries=0`: 40 passed. GitHub Actions [run 42244315520](https://github.com/Rakshak-D/portfolio/actions/runs/42244315520) passed all 40 Chromium tests on source/config SHA `4e1659dc003258a4c16422776da5d506fb7b02fd`. Native browser zoom and physical screen-reader traversal were not completed; no WCAG-conformance claim is made. See `RELEASE_READINESS.md` for the proposed release checklist and remaining gates.

## M8A — Atlas Ink Registration

- Based on the verified M7E source SHA 656f3f4385a7cd474ba334b96582f681b4121594 on feat/m7e-release-hardening. The isolated implementation branch is feat/m8a-atlas-ink-registration; no existing branch or Vercel deployment was changed.
- Grouped the existing RAG-PDF, Sentinel, and SEO-Sensei SVG paint into neutral plate groups without changing their paths, colors, poster dimensions, or order. Work entry uses finite CSS transforms with distinct stagger and easing per poster; hover and keyboard focus use smaller offsets. Plate animation pauses during active poster dragging. Reduced motion keeps the artwork aligned and disables plate motion.
- No dependencies, routes, project claims, personal details, or indexing directives changed. The site remains private, noindex, and undeployed from this branch.
- Validation on Node 24.14.0 / npm 11.12.1: npm ci (278 packages, 0 vulnerabilities); npm run check (20 files, 0 diagnostics); npm run build (four static routes); npm run test:e2e -- --workers=2 --retries=0 (42 Chromium tests passed); git diff --check passed.
- Before/after screenshots, real transition frames, and a Chromium interaction recording are in docs/portfolio/evidence/m8a/. The recording shows Work entry, all three poster interactions, keyboard selection, and Escape return. Independent review is pending.

## M8C-A — About and professional contact integration

- Based on `feat/m8b-framebreak-handoff` at `c07a30bdd04efe99625d475829ba05458378a7bd`; implementation is isolated on `feat/m8c-a-professional-content`.
- About now states the confirmed Malnad College of Engineering, Hassan B.E. program and interests in retrieval systems, local language-model applications, and practical AI tools. Contact provides functional email, LinkedIn, and GitHub destinations in a ruled editorial layout. Their project-data values are the user-supplied details from the previously reviewed master résumé; the email and LinkedIn still require explicit public-release approval.
- No private résumé, phone number, résumé link, dummy asset, or external contact service was added. No route, dependency, artwork, or indexing directive changed. The site remains private, `noindex`, and NOT READY for public release.
- Actual before/after About and Contact captures, keyboard-focus evidence, and 320px root-font enlargement captures are in `docs/portfolio/evidence/m8c-a/`. Local validation: `npm ci` passed with 0 reported vulnerabilities; `npm run check` passed with 0 diagnostics; `npm run build` emitted four static routes; the full Chromium suite passed 46 tests with two workers and zero retries; `git diff --check` passed. The final branch CI result is reported in the handoff.
