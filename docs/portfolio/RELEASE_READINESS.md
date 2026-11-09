# Production release readiness

**Recommendation: NOT READY.** M7B isolates the four intended production routes. M7D-R3 created one authenticated Vercel Preview from the approved source and verified the hosted visitor journey. M7E pins future builds to Node 24.x and verifies source-upload exclusions without redeploying. M8C-A adds user-supplied About, email, and LinkedIn details to a private feature branch; public approval for those contact values and a public résumé PDF remain unresolved. The site remains private, non-indexable, and unreleased. Publication, credential-revocation, native-zoom/screen-reader, and production-host gates remain open.

## M7C — final UX corrections and verification

- **Base:** `feat/m7b-release-candidate` at `857840834f8a47e11bbf09dec3bd5b1e5669a831`. Work is isolated on `feat/m7c-final-verification`.
- **Return context:** Case-study Work links now carry `/?project=<validated-id>#work-index`. The homepage accepts only an ID found in its project data, returns to the Work field without opening a project introduction, preserves the selected marker in the permanent index, and focuses the matching index link. Invalid IDs are ignored and use the RAG-PDF default. Browser back/forward, direct URLs, keyboard selection/Escape, and no-JavaScript navigation were checked.
- **No-JavaScript fallback and CLS:** The static project-introduction fallback now lives in a `<noscript>` block outside the hydrated island. The former in-flow duplicate shifted About on hydration. Repeated M7A-profile runs reproduced CLS `0.097205`; after the change, all three runs recorded CLS `0.000000` and no layout-shift rows. The no-JavaScript route and project links remain covered.
- **Active navigation:** No current-section marker was added. The main navigation remains direct section links; a scroll-tracked marker risks stale `aria-current`. Project selection continues to use `aria-current` on the selected project index item.
- **Validation:** `npm ci` passed (278 packages installed, 0 reported vulnerabilities; the first attempt hit a Windows file lock from the running local preview, then passed after that process was stopped). `npm run check` passed with 19 Astro files and 0 errors, warnings, or hints. `npm run build` emitted exactly four static routes. `npm run test:e2e` passed all 36 Chromium tests, including the new project-return, direct/invalid URL, history, and keyboard regressions. `git diff --check` passed on the final diff.
- **Cross-browser:** Playwright Chromium `156.0.8078.4`, Firefox `157.0`, and WebKit `27.2` each checked all four production routes at 1440×900, 768×1024, 390×844 and 320×844 (16 route/viewport checks per engine). Poster selection, Escape/focus return, case-study Work navigation and reduced motion passed with zero observed page/console errors.
- **Manual accessibility:** Keyboard/focus behavior, no-JavaScript content, reduced motion and responsive reading were checked. Sampled solid-color text pairs measured paper/ink 14.53:1, coral/ink 6.32:1, lilac/ink 9.03:1, mint/ink 12.44:1, purple-heading/paper 5.76:1 and muted-coral/paper 4.97:1. These samples do not cover every diagram/artwork layer. A 200% root-font-size enlargement at 320px exposed clipped oversized headings/navigation across the homepage and case studies, despite document overflow being clipped. Browser-native zoom and screen-reader traversal were not tested. No WCAG conformance claim is made.
- **Content/source preflight:** RAG-PDF and SEO-Sensei `main` remain at their pinned evidence commits. Sentinel `main` advanced to `335b3e53c81ed98e783edf663cc0bcc7df7043d6`; two intervening commits change documentation only. The bounded CR1 audit is `READY_FOR_OWNER_APPROVAL`, while CR1/F13 remain `IN_PROGRESS`, owner approval is absent, and no release/tag/promotion occurred. The four routes retain `noindex, nofollow, noarchive`; no host-specific canonical, sitemap, or social-image URL was added.
- **Evidence:** Actual-browser captures are under `docs/portfolio/evidence/m7c/`: homepage arrival, selected Work returns, keyboard focus, three representative case-study routes and reduced motion.

## M7C-R1 — text enlargement and reflow correction

- **Base:** `feat/m7c-final-verification` at `a45361b54c7e06097215902817141f6ec1b7fcd7`; continued on the same feature branch.
- **Reproduced root causes:** At 320 CSS px and a 200% root font, the homepage's fixed-height, overflow-hidden scene combined with absolutely positioned identity text and oversized no-wrap display type. The case-study openings allowed intrinsic grid/flex widths and oversized navigation/headings to extend outside clipped containers. Sentinel's inline-flex links also kept their text wider than the tap target. The mobile focused-project region was overlaid on the artwork and its keyboard focus could put the band beneath the sticky header.
- **Corrections:** The mobile homepage scene now grows in normal flow; identity/descriptor and navigation wrap without splitting names; mobile Work identity/descriptor use separate rows. Case-study content grids can shrink, opening containers no longer clip reading text, and narrow study navigation stacks whole labels. Sentinel links wrap inside their targets. The mobile project focus region now follows the poster field in the scene, uses a compact fluid title and a tighter row gap, and scrolls the complete focused scene below the enlarged sticky header. The focus effect follows both view and selected project and restores URL-derived focus on the next animation frame after fragment layout. Normal desktop compositions remain unchanged.
- **Validation method:** Playwright applied `html { font-size: 200% }` to the built pages at 320×844 and 390×844 CSS px. Geometry checks measured selected text ranges against their boxes, viewport bounds and clipping ancestors, including navigation, homepage identity/descriptor/aperture, project index, About/Contact, case-study titles, links and reading/diagram text. Touch selection, keyboard focus, Escape/return, reduced motion and JavaScript-disabled reading were checked. This is root-font enlargement, not browser-native zoom.
- **Cross-browser:** Chromium `156.0.8078.4`, Firefox `157.0` and WebKit `27.2` each checked all four production routes at 1440×900, 768×1024, 390×844 and 320×844, plus 200% root text at 320px and 390px, poster selection/Escape and reduced motion. No horizontal layout failures or console/page exceptions were observed in those runs. Chromium touch emulation passed.
- **Validation:** `npm ci` passed (278 packages installed, 0 vulnerabilities); `npm run check` passed (20 Astro files, 0 diagnostics); `npm run build` emitted exactly 4 routes; `npm run test:e2e` passed all 40 Chromium tests, retaining the 36-test M7C suite and adding 4 reflow tests; `git diff --check` passed. The browser-history focus test passed five consecutive local repetitions after the focus correction. The scene/reading-sheet boundary allows 2.5px for fractional browser rounding; text-range and clipping-ancestor checks remain strict.
- **Hosted CI:** [Run 42202609421](https://github.com/Rakshak-D/portfolio/actions/runs/42202609421) passed all 40 Chromium tests on implementation SHA `b53c8ffdb84d7d95868240fa14195e5f9e7f4e07`. Earlier runs exposed a Work-return focus race for SEO-Sensei; URL-derived focus now waits until fragment layout, and the test asserts restoration after browser-forward navigation. Earlier mobile box-boundary failures were addressed with a tighter focused-scene gap and a documented 2.5px fractional-geometry tolerance.
- **Evidence:** Before captures remain at `docs/portfolio/evidence/m7c/text-enlargement-home-200pct-320x844.png` and `text-enlargement-seo-200pct-320x844.png`. New Chromium captures are in `docs/portfolio/evidence/m7c-reflow/`, including enlarged homepage identity/Work/focus/Contact, all three enlarged case-study openings, reduced motion, and ordinary desktop/mobile route regressions.
- **Limitations:** Native browser zoom was not verified. Screen-reader traversal, complete layered-artwork/diagram contrast review, physical-device touch, host behavior, publication approval and hosting remain open. The hosted history-focus issue was corrected and the 40-test suite passes on the implementation SHA. These checks do not establish WCAG conformance. The site remains private, non-indexable and undeployed; recommendation remains **NOT READY**.

The final local production build contained `index.html` and exactly `work/rag-pdf/index.html`, `work/sentinel/index.html`, and `work/seo-sensei/index.html`; the production-preview suite confirmed that all five former `/lab/` routes remain absent. No screen reader or browser-native zoom test was available. Local simulated-mobile Lighthouse results are described below; host-level performance and security remain unmeasured.

## M7D — protected preview attempt (blocked)

- **Source:** exact reviewed commit `bf5a197172324d836368d0a71676aaccc20772af` on `feat/m7c-final-verification`. The checkout was clean and matched `origin` before verification.
- **Account/project:** Vercel team `31rakshak-1370` (`team_bshlk83MUpxCCdXcELx6QhqS`), Hobby plan; dedicated project `rakshak-portfolio-preview` (`prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L`). The project has no Git connection or custom domain. Node was set to `24.x`, matching repository CI.
- **Protection gate:** before uploading the built files, Vercel read-back showed `ssoProtection.enabled: true`, `deploymentType: all`; password and Trusted IP protection were off. The feature is documented as available on every plan in Vercel's [September 9, 2026 changelog](https://vercel.com/changelog/protect-production-deployments-for-free-on-every-plan). No bypass link or authentication credential was created or exposed.
- **Local verification:** `npm ci` passed (278 packages, zero reported vulnerabilities); `npm run check` passed with zero diagnostics; `npm run build` emitted exactly four static routes; `npm run test:e2e` passed all 40 Chromium tests. The uploaded artifact was the 17-file, 603,739-byte `dist/` output from the source commit above.
- **Deployment result:** API deployment `dpl_9kyy8yEhYrepYa2qGi4f8Kf5pWfD` (`rakshak-portfolio-preview-oax02wc55-31rakshak-1370.vercel.app`) returned `target: production` even though the Preview target was omitted as specified in the [Vercel MCP deployment instructions](https://vercel.com/docs/agent-resources/vercel-mcp/tools/deployments/create_deployment). The project still selected the Astro builder and attempted `astro build` against the prebuilt output; it ended in `ERROR` with `ENOENT` / exit code 127. `live` remains false. No application was served; the generated project alias returned 404.
- **Exposure check:** unauthenticated GET requests to the failed deployment URL's `/` and a font asset both returned HTTP 302 to Vercel SSO. This confirms the configured access gate on those requests, but does not verify an application because the build failed. The project alias returned HTTP 404. No authenticated application test or hosted screenshot is available; the CLI is not installed, and no shareable bypass was generated.
- **Stop condition:** no retry was made because the API selected Production instead of the required Preview environment. Do not treat this failed attempt as a hosted preview or public release. A safe Preview-only deployment path must be established before another upload/deployment attempt.
- **Repository state:** this milestone changes documentation only; application source, dependencies, route count and `noindex` directives are unchanged. GitHub Actions [run 42209942200](https://github.com/Rakshak-D/portfolio/actions/runs/42209942200) passed on documentation commit `4d12389052ac38e17d103b58993fb3c8fbc4f3e9`; it does not establish hosted application success.

## M7D-R1 — authenticated CLI stop

- The approved source SHA `bf5a197172324d836368d0a71676aaccc20772af` was checked in a detached, isolated worktree. `npm ci`, `npm run check`, `npm run build` (four static routes), and `npm run test:e2e` (40 Chromium tests) passed there.
- Vercel CLI `65.12.1`, run through `npx` because the executable is not installed on PATH, documents `--environment preview`. However, `whoami --format json` returned `loggedIn: false`, and there was no `.vercel/project.json`. Therefore the required authenticated link and CLI-side project/auto-deployment checks could not be completed. No new deployment or project link was attempted.
- The existing project's Vercel API read-back still shows Astro, Node `24.x`, the expected project/team IDs, no Git connection, and `ssoProtection.enabled: true`, `deploymentType: all`. The M7D failed Production-target deployment remains unchanged.
- No application-source or dependency change was needed. This remains a deployment-authentication blocker; the site is not hosted successfully and is **NOT READY** for release.

## M7D-R2 — authentication recheck

- In the isolated approved-source worktree, `npx --yes vercel@65.12.1 whoami --format json` returned `loggedIn: false`, `cliVersion: 65.12.1`, and `linkedProject: null` (exit code 1). No Vercel link or deployment command was run.
- The worktree remains clean at `bf5a197172324d836368d0a71676aaccc20772af`; `.vercel` is absent. No deployment record changed. A successful protected Preview, authenticated application checks, and host-level security/performance measurements remain unresolved.

### Authenticated retry and validation gate

- On 2026-11-06 the same CLI succeeded as team `31rakshak-1370` (`team_bshlk83MUpxCCdXcELx6QhqS`). CLI project inspection confirmed `rakshak-portfolio-preview` (`prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L`), owned by that team, with Astro and Node `24.x`. Vercel read-back confirmed SSO protection enabled for `all` deployments.
- CLI `deploy --help` explicitly offers `--environment preview`. `npm ci`, `npm run check` (20 files, zero diagnostics), and `npm run build` (four routes) passed at approved source SHA `bf5a197172324d836368d0a71676aaccc20772af`.
- `npm run test:e2e` failed: 37 passed, 3 failed. SEO-Sensei source-link checking timed out on `rel`; the homepage keyboard/touch test timed out during context close; and project-data selection timed out waiting for `.portfolio__scene[data-state="project"]`. The run was not retried or debugged.
- No project link or deployment was attempted after the failed suite. `.vercel` is absent; no hosted application, routes, headers, or authenticated browser behavior have been verified. Recommendation remains **NOT READY**.

## Audit basis

- Repository: `Rakshak-D/portfolio`; private visibility was confirmed with GitHub CLI at the M7B baseline. M7A was `feat/m7a-quality-audit` at `790769e9f08d426eee7f5b78a97ed5166b718463`, M7B at `857840834f8a47e11bbf09dec3bd5b1e5669a831`, and this audit continues on `feat/m7c-final-verification`.
- Environment: Windows, Node `v24.14.0`, npm `11.12.1`, Astro `7.4.5`, React `19.3.1`, TypeScript `6.0.3`, Playwright `1.64.1`; static output.
- M7A captured Lighthouse `13.6.0` laboratory measurements. M7C reran three-browser route/interaction checks and repeated simulated-mobile Lighthouse measurements against the local production build.

## Routes, behavior and release isolation

The release-candidate build contains exactly four HTML routes: `/`, `/work/rag-pdf`, `/work/sentinel`, and `/work/seo-sensei`. The homepage's identity-to-Work transition, bounded poster exploration, keyboard/touch selection, focused project introductions, Escape/focus return, About/Contact anchors, case-study navigation and no-JavaScript content remain covered by the production browser suite. Case-study Work return URLs restore the originating project selection and focus its index link. Direct case-study navigation and existing source links remain present.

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

The M7A audit reported no automated axe violations and no overflow in its 200% text-enlargement check. M7C manually repeated route/keyboard/reduced-motion checks; sampled solid-color text contrasts are listed in the M7C section above. M7C-R1 reproduced and corrected the 200% root-font-size clipping at 320px, then checked text geometry at 320px and 390px in Chromium, Firefox and WebKit. This is not browser-native zoom, which remains untested. M7A's layered artwork/diagram contrast review and physical screen-reader traversal also remain outstanding.

M7C reran Chromium, Firefox and WebKit against each of the four routes at all four review widths, plus poster selection, return focus, case-study navigation and reduced motion. All three engines produced zero observed page/console exceptions. Playwright touch coverage passed in Chromium. No physical-device touch test or assistive-technology user test is claimed.

## Performance measurements

M7A's local Lighthouse `13.6.0` simulated-mobile runs measured `/` at 0.98 performance, 0.8s LCP and 0.097 CLS. M7C first reproduced the homepage shift on its pre-fix production build in three runs: performance 0.98, CLS `0.097205`, LCP 764–829ms, TBT 0–3.5ms, and 291,048 transferred bytes over 8 requests. Lighthouse's trace identified the About section shifting when the hydrated client hid duplicate in-flow no-JavaScript project content. After moving that fallback into `<noscript>`, three repeated runs measured performance 1.00, CLS `0.000000`, LCP 759–774ms, TBT 0–16.54ms, and 290,983 bytes over 8 requests, with zero layout-shift rows. Conditions: Lighthouse 13.6.0, headless Playwright Chromium 156.0.8078.4, simulated-mobile profile (150ms RTT, 1,638.4Kbps throughput, 4× CPU), local production preview. These are lab results, not field/Core Web Vitals data; repeat on the eventual host.

## Content integrity, source freshness and privacy

The three project narratives remain bounded by the pinned source evidence in `PROJECT_EVIDENCE.md`; individual feature authorship, achievements, performance outcomes, deployment and publication are not inferred. A read-only upstream recheck on 2026-11-06 found `rag-pdf/main` unchanged at `7e9522618296af6a7f25652cc8161009d9a92685`, `SEO-Sensei/main` unchanged at `eefd2393cb3447d15e4068159b5c1bdd6dd1605c`, and `sentinel/main` advanced to `b5f31dd990f6d12ff301cc21456ad364dd66de5e`. The Sentinel advance changed documentation only; its independent scope review reclassifies bounded CR1 exit rows but leaves F13 in progress and a separate release decision open. The Sentinel page and evidence inventory were updated to avoid a stale matrix-status statement; its implementation/test claims remain pinned to their examined code revision.

M7C rechecked the upstream heads read-only on 2026-11-06. RAG-PDF remains `7e9522618296af6a7f25652cc8161009d9a92685`; SEO-Sensei remains `eefd2393cb3447d15e4068159b5c1bdd6dd1605c`; Sentinel is now `335b3e53c81ed98e783edf663cc0bcc7df7043d6`, two documentation-only commits beyond the M7B recheck. Sentinel's current CR1-X note recommends owner approval for a bounded offline core but explicitly says the scope interpretation is proposed, owner approval absent, CR1/F13 still in progress, and no release promoted or tagged. No case-study implementation claim changed.

`gh repo view Rakshak-D/portfolio --json nameWithOwner,isPrivate,url` returned `isPrivate: true` during M7C; this milestone did not change visibility. The static output retains `noindex, nofollow, noarchive`, but this is not access control. The site has no backend or contact form. GitHub is the only verified professional contact destination. No résumé asset, email, phone, private contact data, credential or private key was added. Fonts include their SIL Open Font License texts; illustrations are original site-authored SVG/CSS.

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
- Verify native browser zoom/reflow on the target browser and device; root-font 200% reflow is covered by M7C-R1 but is not a substitute for native zoom.
- Complete manual screen-reader and layered-artwork/diagram contrast review; recheck upstream source freshness and host behavior at release.

**P2 — resolve or explicitly accept:**

- No public-facing résumé PDF or publication approval exists. No résumé link or dummy asset is present.
- Email (`rakshakmce@gmail.com`) and LinkedIn (`linkedin.com/in/rakshak-d`) were supplied for private implementation based on the previously reviewed master résumé. Explicit approval to publish either value is still required. GitHub remains the previously verified public profile.
- No active-section marker is provided in main navigation by deliberate choice; it remains a simple link set, while project selection has a current item.
- Homepage CLS measured 0 in three M7C local lab runs after a hydration-shift fix; field CLS remains unmeasured until hosting exists.
- Physical-device touch behavior and host-specific rendering/security remain unverified.

## Publication prerequisites

1. Confirm publication intent for the identity, About copy, and project material. Explicitly approve or remove the supplied email and LinkedIn destinations before public release.
2. Approve GitHub as a public contact destination. Add a résumé only if Rakshak supplies and approves a real public-facing PDF; the private master résumé is not a website asset.
3. Choose and configure hosting/domain, HTTPS, headers, redirects, monitoring and error behavior; once the hostname is known, add truthful canonical and absolute social metadata plus sitemap/robots policy, then verify the deployed candidate before release.
4. Repeat cross-browser, manual accessibility, source freshness and performance checks against that candidate.
5. Keep the repository private and noindex until release decisions are complete. The current site is **not ready** for public release.

## M7D-R3 — protected Preview and hosted verification (2026-11-06)

- **Application source:** approved SHA bf5a197172324d836368d0a71676aaccc20772af, branch feat/m7c-final-verification; the isolated deployment worktree was clean and linked to the existing project ID prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L.
- **Deployment:** dpl_HAcD8QCVk6N5hnFwaxCh42c7wNb5, target Preview, state READY, URL https://rakshak-portfolio-preview-r8euec586-31rakshak-1370.vercel.app/. The deployment API record points to the expected project, reports source cli, no aliases, and no production URL. Vercel does not attach a Git commit to this CLI deployment; source provenance is the clean worktree SHA and recorded invocation. The earlier failed Production-classified deployment remains untouched.
- **Authentication:** final project read-back confirmed Vercel Authentication enabled for all deployments. Unauthenticated root and font requests redirected to SSO; authenticated route checks used a hostname-scoped OIDC request header. An earlier approved vercel curl command created a project-level automation bypass secret; no value was disclosed or committed. Review and revoke it if no longer required. Authentication remains enabled.
- **Local test diagnosis:** default six-worker Playwright run: 37 passed, three timeouts. Each affected test passed twice in isolated one-worker, zero-retry runs; the full suite passed 40/40 using two workers, zero retries, and a fresh preview server. Classification: local environment contention, moderate confidence. No code or test changes were made.
- **Hosted checks:** all four routes returned 200, refreshed, and retained noindex. Work transitions, project return, browser history, keyboard/Escape focus, touch, reduced motion, About/Contact, no-JavaScript reading, fonts, removed-lab/unknown-route 404s, and Chromium/Firefox/WebKit mobile smoke checks passed. Six settled Chromium reflow runs at 390px and 320px passed. No page exceptions or failed requests were observed.
- **HTTP/browser:** plain HTTP redirected to HTTPS (308); HTTPS succeeded and HSTS was present. HTML and font responses are must-revalidate; HTML also returned X-Robots-Tag: noindex. The four route metas remain noindex, nofollow, noarchive. No native-zoom or screen-reader traversal was performed.
- **Evidence:** actual protected-browser captures are in docs/portfolio/evidence/m7d/; hosted details are in HOSTED_PREVIEW.md.
- **Release decision:** remains NOT READY. The Preview is for protected review, not public release. Publication approval, résumé/contact decisions, production host/domain, manual accessibility review, hostname-specific metadata, and public-host verification remain open.

## M7E — protected Preview hardening (2026-11-06)

- **Base:** `feat/m7d-hosted-preview` at `1d12b20297ba665b71c3206a79c02bc434f711e4`; changes are isolated on `feat/m7e-release-hardening`.
- **Protected deployment:** the existing READY Preview (`dpl_HAcD8QCVk6N5hnFwaxCh42c7wNb5`) and project (`prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L`) were re-read through the Vercel integration and dashboard. Project ID/name/framework match the approved project, `live` remains false, and Vercel Authentication remains enabled for All Deployments. M7E did not deploy, promote, create an alias, or change the Preview.
- **Credential hygiene:** dashboard inspection found one masked automation-bypass entry, selected as the `VERCEL_AUTOMATION_BYPASS_SECRET` system environment variable. The repository has no GitHub Actions secrets, no workflow/code reference to the bypass, and no project environment variables were returned by the Vercel environment API. It is unused by this repository. It remains active because dashboard removal requires immediate user confirmation before deleting a cloud credential. Exact action is documented in `HOSTED_PREVIEW.md`; the secret value is not stored or reported.
- **Node runtime:** Vercel's project setting is `24.x`; local validation used Node `24.14.0`, CI already selects Node 24, and npm is `11.12.1`. `package.json` and the lockfile now declare `engines.node: 24.x`, preventing the previous broad `>=22.23.4` range from selecting the newer Node 26 default. No application dependencies changed. The existing Preview remains the earlier build; M7E was not deployed.
- **Upload hygiene:** added `.vercelignore` and Git ignore protection for local `.vercel/` metadata. Vercel CLI `65.12.1` `deploy --dry --format=json --target=preview` detected Astro and reported 33 included files / 564,994 bytes and 28 ignored paths. It retained application source, package/lock/config, local fonts and license files, while excluding docs/evidence, tests, Playwright artifacts/config, generated output, local Vercel metadata, and GitHub workflow files. The dry-run created no deployment. Separately, the local static build had 17 files and exactly four HTML routes; no lab routes, environment files, or scanned credential-pattern matches appeared in `dist`.
- **Validation:** `npm ci` installed 278 packages and reported zero vulnerabilities; `npm run check` passed with 20 Astro files and zero errors/warnings/hints; `npm run build` emitted four routes; `npm run test:e2e -- --workers=2 --retries=0` passed all 40 Chromium tests; `git diff --check` passed. GitHub Actions [run 42244315520](https://github.com/Rakshak-D/portfolio/actions/runs/42244315520) passed on source/config SHA `4e1659dc003258a4c16422776da5d506fb7b02fd`: dependency install, check, build, and all 40 Chromium tests succeeded (workflow 2m31s; browser step 1m39s, one CI worker).
- **Accessibility:** existing root-font 200% reflow coverage remains passing in the 40-test suite. Native Chrome zoom was not completed because the computer-use session was stopped before navigating to the site. No screen-reader traversal was performed. Both remain manual pre-release checks; sampled M7C contrast ratios do not establish full layered-artwork contrast or WCAG conformance.
- **Configuration and release state:** `.vercelignore` affects future CLI source uploads, not current static output or existing deployments. The site remains private, non-indexable on all four routes, protected-preview only, and not promoted. No hosting or application code was deployed by M7E.

## Public release checklist — proposal, not authorization

1. **Source and merge:** select the reviewed production source branch and use a reviewed pull request; do not treat the documentation-only `main` baseline as deployable. Merge only after independent code, content, and accessibility approval.
2. **Hostname and hosting:** decide between a Vercel-provided subdomain and an approved custom domain. Define which environments stay behind Vercel Authentication and which, if any, become public. Keep automatic production deployment disabled until its branch and protection rules are explicitly approved.
3. **Metadata and indexing:** after a real hostname is selected, create or approve a suitable social-preview image and add accurate canonical metadata and absolute social-preview URLs; verify routing and robots behavior. Keep all four routes noindex until explicit public-release approval; remove the gate only at the authorized launch step.
4. **Claims and personal information:** refresh source evidence for all three projects and verify attribution; approve the identity/About content. Add a résumé only from a real, accurate, publication-approved asset. Add direct contact only if a channel is explicitly supplied and approved; GitHub remains the verified option.
5. **Final verification:** test the production candidate's four routes, HTTPS, headers, redirects, 404s, browser history, responsive views, native zoom, keyboard, screen reader, reduced motion, contrast, and lab performance. Separate lab measurements from field data.
6. **Rollback:** retain the last known-good source SHA and deployment record. If a production deployment is later authorized and fails, restore the previous known-good deployment/alias using the hosting rollback procedure, then recheck all routes and protections. No production alias currently exists, so there is nothing to roll back today.

The automation bypass remains a pre-release hygiene item until its masked entry is removed with user confirmation. Public release remains **NOT READY**.

## M8C-A — private About and Contact integration (2026-11-07)

- Implemented the confirmed college/program introduction and user-supplied email/LinkedIn values on private branch `feat/m8c-a-professional-content`. The email and LinkedIn are functional for private review but are not approved for public publication. No résumé PDF was added; the private master résumé is not a website asset, and no phone number is present.
- Updated the About and Contact presentation without changing the homepage interaction, project content, dependencies, routes, or release indexing directives. All four generated routes still carry `noindex, nofollow, noarchive`; no deployment or Vercel configuration change was made.
- Local checks: `npm ci` passed with 0 reported vulnerabilities; `npm run check` reported 0 errors/warnings/hints; `npm run build` emitted the four intended routes; `npm run test:e2e -- --workers=2 --retries=0` passed 46 Chromium tests; `git diff --check` passed. Contact destination/security attributes, keyboard and touch access, no-JavaScript links, and 200% root-text reflow at 320px and 390px are covered.
- Before/after captures are stored in `docs/portfolio/evidence/m8c-a/`. The site remains private, non-indexable, undeployed from this branch, and **NOT READY** until publication approvals and other release gates are resolved.

## M8D-A accessibility verification (2026-11-09)

- The skip-to-content destination now receives keyboard focus and a visible coral outline on the main Work scene. Project artwork has consistent action/state names; the aria-disabled selected poster is not a sequential tab stop. Focus restoration is deferred until the state is committed and invalidates stale pending focus, preserving the URL-derived project selection and Escape path. When a return target is off-screen, it is scrolled into view before focus; visible targets preserve the current scroll position.
- Local validation: Node 24.14.0 / npm 11.12.1; npm ci (278 packages, 0 reported vulnerabilities); npm run check (21 Astro files, 0 diagnostics); npm run build (exactly four static routes); npm run test:e2e -- --workers=2 --retries=0 (49/49 Chromium tests); git diff --check passed. No application content, route, dependency, indexing directive, résumé, or Vercel setting changed.
- Playwright 1.64.1 browser smoke checks: Chromium 156.0.8078.4 and Firefox 157.0 passed sequential keyboard skip, all project selection/Escape focus restoration paths, reduced motion, and 320px SEO-Sensei layout. WebKit 27.2 passed direct keyboard activation of the skip link and all project paths. Its headless Windows keyboard traversal skipped anchors with implicit tab order; this does not establish real Safari behavior, which remains unverified.
- Root font-size 200% checks at 320px and 390px pass in the existing browser suite. The new root-text screenshots explicitly use a CSS font-size override and are not native browser zoom evidence. True browser-native 200%/400% zoom could not be tested: the available computer-use browser session ended because it could not identify the active page. Native zoom is therefore still an open P1 accessibility gate.
- No NVDA or other screen-reader application was available in the environment. Semantic DOM and Playwright accessibility-tree checks were performed; real screen-reader traversal remains open. No claim of WCAG conformance is made.
- The initial GitHub run on `57c564910d59230ffac50def2ba26aa340a38a19` exposed a focus race: the scene entered project state, but a deferred focus callback returned focus to the aperture and selected the wrong poster. The application now cancels a pending restoration when a different control receives focus. A deterministic regression test holds and releases the deferred animation frame. Local validation passes 50/50 Chromium tests; GitHub Actions run 42610889143 passed all 50 tests on source SHA `3f8d7de55032100bdb5f01ca463ac72fa29cd135` using one worker.
- Before/after skip-link, responsive focus, reduced-motion, and root-text examples are in docs/portfolio/evidence/m8d-a/. The site remains private, protected-preview-only, non-indexable on all four production routes, and **NOT READY**. Existing publication, hosting, bypass-credential, native-zoom, screen-reader, and manual contrast gates remain unresolved.
