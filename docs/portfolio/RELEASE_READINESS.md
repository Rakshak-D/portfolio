# Production release readiness

**Recommendation: NOT READY.** M7B isolates the intended production routes and retains their review gate. The repository remains private and no host or deployment has been configured. Cleanup and passing CI do not constitute publication approval.

## Audit basis

- Repository: `Rakshak-D/portfolio`; private visibility was confirmed with GitHub CLI at the M7B baseline. The M7A starting branch was `feat/m7a-quality-audit` at `790769e9f08d426eee7f5b78a97ed5166b718463`; M7B is isolated on `feat/m7b-release-candidate`.
- Environment: Windows, Node `v24.14.0`, npm `11.12.1`, Astro `7.4.5`, React `19.3.1`, TypeScript `6.0.3`, Playwright `1.64.1`; static output.
- M7A had reviewed the site across Chromium, Firefox and WebKit and captured Lighthouse `13.6.0` laboratory measurements. M7B re-ran the retained Chromium production suite after route cleanup; Firefox, WebKit and Lighthouse were not rerun in this milestone.

## Routes, behavior and release isolation

The release-candidate build contains exactly four HTML routes: `/`, `/work/rag-pdf`, `/work/sentinel`, and `/work/seo-sensei`. The homepage's identity-to-Work transition, bounded poster exploration, keyboard/touch selection, focused project introductions, Escape/focus return, About/Contact anchors, case-study navigation and no-JavaScript content remain covered by the production browser suite. Direct case-study navigation and existing source links remain present.

The five `/lab/` pages, proof-only components/styles/data/tests, recording scripts, and historical M1–M6 evidence files have been removed from this branch. A production-preview test requests every former lab path and confirms it is not served. Tests assert the exact static HTML route inventory and the robots directives on each of the four routes. Generated test screenshots go to ignored `test-results/`, preserving tracked review evidence.

Prior milestone branches and their evidence were present on `origin` before deletion from this branch. Historical evidence can be inspected at the immutable [M7A evidence tree](https://github.com/Rakshak-D/portfolio/tree/790769e9f08d426eee7f5b78a97ed5166b718463/docs/portfolio/evidence); the M7A narrow-mobile audit captures remain in this release branch. Fresh M7B browser captures are under `docs/portfolio/evidence/m7b/`.

## Validation

- `npm ci` — passed; 278 packages installed, 0 reported vulnerabilities, no manifest or lockfile change.
- `npm run check` — passed; 17 Astro files, 0 errors, warnings, or hints.
- `npm run build` — passed; exactly 4 static routes emitted.
- `npm run test:e2e` — passed; 34 Chromium tests. This is the retained production coverage after removing the proof-only suite; 20 lab-specific test cases were removed. It includes the new generated-route inventory and failed-preview-response assertions for `/lab/` routes.
- `git diff --check` — passed on the reviewed M7B diff.
- GitHub Actions workflow — retains minimal `contents: read` permission and runs install, check, build and Chromium tests. The checkout and setup-node steps use verified Node 24-compatible releases `actions/checkout@v7.0.1` and `actions/setup-node@v7.1.0`; permissions and build behavior are unchanged. The final pushed run is reported in the M7B completion report.

## Accessibility, responsive behavior and cross-browser scope

The M7A audit found no automated axe violations across the production pages and review widths, confirmed keyboard focus restoration, reduced-motion layouts, no-JavaScript reading, 200% text enlargement at 320 CSS pixels, and no horizontal overflow. It also explicitly left physical screen-reader traversal and manual contrast review of layered artwork/diagrams outstanding. M7B preserves that production implementation and reruns Chromium coverage at 1440×900, 768×1024, 390×844 and 320×844; the M7B screenshot set includes the homepage, focused Work state and all three case studies at desktop/mobile/narrow-mobile widths, plus reduced-motion focused Work.

M7A's Firefox and WebKit checks covered the four production routes and core navigation, clipping, focus and reduced-motion interactions. They were not rerun after M7B source removal and the corrected Sentinel freshness note; cross-browser revalidation remains a release-review task. No physical-device touch test or assistive-technology user test is claimed.

## Performance measurements

M7A's local Lighthouse `13.6.0` simulated-mobile runs measured `/` at 0.98 performance, 1.00 accessibility, 1.00 best practices, 0.8s LCP, 0.097 CLS, 0ms TBT and 292,623 bytes transferred over 11 requests. `/work/seo-sensei` measured 1.00 / 1.00 / 1.00, 0.9s LCP, 0 CLS, 0ms TBT and 219,895 bytes. These are laboratory measurements from the M7A build, not real-user/Core Web Vitals data. Lighthouse was not rerun against M7B. The homepage's 0.097 CLS remains worth checking against the eventual host; no defining asset or interaction was removed for a score.

## Content integrity, source freshness and privacy

The three project narratives remain bounded by the pinned source evidence in `PROJECT_EVIDENCE.md`; individual feature authorship, achievements, performance outcomes, deployment and publication are not inferred. A read-only upstream recheck on 2026-11-06 found `rag-pdf/main` unchanged at `7e9522618296af6a7f25652cc8161009d9a92685`, `SEO-Sensei/main` unchanged at `eefd2393cb3447d15e4068159b5c1bdd6dd1605c`, and `sentinel/main` advanced to `b5f31dd990f6d12ff301cc21456ad364dd66de5e`. The Sentinel advance changed documentation only; its independent scope review reclassifies bounded CR1 exit rows but leaves F13 in progress and a separate release decision open. The Sentinel page and evidence inventory were updated to avoid a stale matrix-status statement; its implementation/test claims remain pinned to their examined code revision.

The repository was private at the verified baseline; this milestone did not change visibility. The static output retains `noindex, nofollow, noarchive`, but this is not access control. The site has no backend or contact form. GitHub is the only verified professional contact destination. No résumé asset, email, phone, private contact data, credential or private key was added. Fonts include their SIL Open Font License texts; illustrations are original site-authored SVG/CSS.

## Corrections and remaining issues

### Confirmed corrections

- Removed all five internal proof routes from source and static output, rather than relying on robots directives.
- Removed proof-only implementation and automated tests while retaining shared production artwork/components and all homepage, Work, About, Contact and case-study regression suites.
- Stopped normal test runs from writing generated screenshots or recordings into tracked milestone evidence.
- Replaced the documentation-only root README and historical wall-of-text ledger with concise descriptions of the actual application and current evidence.
- Corrected Sentinel's link and note about the latest CR1 matrix after confirming its documentation-only upstream change.

### Remaining defects and release gates

**P0:** None identified in the local production build and retained Chromium checks.

**P1 — before public hosting:**

- Obtain explicit publication approval for the personal content and project narratives.
- Select a host/domain, configure deployment, HTTPS, security headers, redirects and error behavior, then verify them on that host.
- Remove `noindex` only after explicit release approval. Do not treat it, or repository privacy, as a substitute for access control.
- Complete manual assistive-technology and contrast review; recheck upstream source freshness and cross-browser behavior at release.

**P2 — resolve or explicitly accept:**

- No verified résumé asset or publication approval exists. No résumé link or dummy asset is present.
- GitHub is the only verified professional contact channel; no direct email or other contact channel was supplied and approved.
- Returning from a case study resets the Work selection to RAG-PDF; this was observed in M7A and remains a low-impact context loss.
- Navigation does not announce an active section with `aria-current`.
- Homepage CLS was 0.097 in the earlier M7A lab run; remeasure in the final deployment environment.
- Manual screen-reader traversal, layered-artwork contrast review, physical-device touch, and host behavior remain unverified.

## Publication prerequisites

1. Confirm publication intent for the identity, About copy and all project material; supply and approve a real résumé only if it should be published.
2. Decide whether GitHub remains the appropriate public contact destination or provide another approved channel.
3. Choose and configure hosting, domain, HTTPS, headers, redirects, monitoring and error behavior; verify on the deployed candidate before release.
4. Repeat cross-browser, manual accessibility, source freshness and performance checks against that candidate.
5. Keep the repository private and noindex until release decisions are complete. The current site is **not ready** for public release.
