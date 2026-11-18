# M10-E1 — Release-Gate Audit and Evidence-Based Triage

**Audit date:** 2026-11-18
**Status:** Diagnostic findings recorded; no production behavior changed.
**Repository:** `Rakshak-D/portfolio` (private)
**Branch:** `audit/m10-e1-release-gates`
**Baseline:** `873f4441ba309bf02059fedf30e3912dc42aebce`

## Executive findings

- **CONFIRMED BLOCKER — responsive text clipping:** At 320 CSS px with the root font set to 200%, the expanded RAG-PDF technical-evidence disclosure clips the right side of the image-retrieval paragraph. Its rendered text reaches x=350.2px in a 320px viewport while `.rag-study` uses `overflow-x: clip`; `documentElement.scrollWidth` remains 320px and therefore masks the clipping. This audit did not alter production CSS.
- **CONFIRMED BLOCKER — CLS target not met:** Repeatable mobile anchor loads report session-window CLS from 0.02814 to 0.03327. Clean mobile homepage CLS is 0.004742. The strict 0.000 target remains unmet. Desktop runs were usually 0, but observed up to 0.001290; a passing median does not satisfy the target.
- **NEEDS INVESTIGATION — intermittent Back assertion:** The reported CI failure was not reproduced in 40 focused local repetitions. Actual Back/Forward runs restored the Work entry and scroll position. The original failure's cause remains **UNDETERMINED** because no usable trace or screenshot was available from that failed run.
- **NEEDS INVESTIGATION — Picomatch advisory:** `npm audit` reports 13 high-severity affected package records (11 remain with dev dependencies omitted), largely propagated from the same Picomatch ReDoS advisory. The package is present in the build dependency graph but no Picomatch bundle was found in the static site. The reachable glob input and CI/build exposure have not been proven exploitable.
- **CONFIRMED NON-BLOCKER — Astro image-endpoint advisory for this build:** The installed Astro version is in the advisory range, but its described vulnerable endpoint requires `@astrojs/node` and on-demand rendering. This repository builds static output and has no Node adapter in its installed tree.
- **NOT TESTED:** Actual native-browser zoom and screen-reader traversal. CSS root-font enlargement is reported separately and is not represented as browser zoom.

## 1. Git and CI baseline

| Check | Result |
| --- | --- |
| Repository visibility | PRIVATE, verified through GitHub metadata |
| `origin/main` | `873f4441ba309bf02059fedf30e3912dc42aebce`, exact expected SHA |
| Required post-merge run | [44266322737](https://github.com/Rakshak-D/portfolio/actions/runs/44266322737) succeeded on that exact SHA |
| `origin/dev/portfolio` | `089ed859bcfdd77857683c263383e439aa44985c`, unchanged |
| Audit branch | `audit/m10-e1-release-gates`, created directly from verified `origin/main` |
| Protected historical worktree | the detached `portfolio-m7d-r1` worktree remained at `bf5a197172324d836368d0a71676aaccc20772af`; not modified |
| Baseline worktree/index | Clean before audit; no staged or unstaged source changes |

The post-merge workflow was the `Check, build, and browser tests` job. It checked out the baseline, used Node 24/npm 11.12.1, installed the locked dependencies, ran Astro check/build, installed Playwright Chromium, and ran browser tests. It contains no deployment, release, publication, or artifact-upload step. Workflow source: `.github/workflows/ci.yml`.

## 2. Audit environment and reproduction

- Windows 10 build `10.0.26300`; Node `v24.14.0`; npm `11.12.1`.
- Playwright `1.64.1`; Chromium `156.0.8078.4`.
- Built the current static site and served it with `npm run preview -- --host 127.0.0.1 --port 4322 --strictPort`.
- Performance runs used a fresh browser context per repetition, disabled the browser cache, retained pre-FCP shift entries, and observed for at least 5.3 seconds. Five repetitions were taken for each of five scenarios under each profile (75 runs total).
- Mobile profiles used a 390×844 viewport, 4× CPU throttling, 150ms simulated network latency, 1600kbps down / 750kbps up, once with normal motion and once with reduced motion. Desktop used 1440×900 without CPU or network throttling.
- `document.fonts.ready` was awaited before each initial snapshot; the observers started before navigation so earlier events were retained. The CLS value is the largest 5-second session window, with a new session after a 1-second gap. Entries with `hadRecentInput=true` are excluded from standardized CLS but preserved in raw evidence. Pre-FCP entries were not discarded.
- This is local synthetic Chromium evidence, not Lighthouse, field data, a physical mobile device, or a production-network measurement.

Reproducible local scripts and raw outputs are in the ignored directory `test-results/m10-e1-release-gates/` (not committed). The scripts refuse to overwrite their named outputs. `performance-runs.json` contains all 75 runs, individual raw entries, source rectangles, font/resource events, phases, scroll positions, and Back/Forward state. `performance-summary.md` is the derived table below. The local preview must be running at port 4322 to replay the scripts.

## 3. Performance measurements

### Individual CLS, median, and worst observed

| Profile / scenario | Individual session CLS (five runs) | Median | Worst |
| --- | --- | ---: | ---: |
| Mobile normal / clean home | 0.00474200, 0.00474200, 0.00474200, 0.00474200, 0.00474200 | 0.00474200 | 0.00474200 |
| Mobile normal / direct `/#work` | 0.02929280, 0.02929280, 0.02929280, 0.02929280, 0.02929280 | 0.02929280 | 0.02929280 |
| Mobile normal / direct `/#work-rag-pdf` | 0.03322765, 0.03326739, 0.03326739, 0.03326739, 0.03326739 | 0.03326739 | 0.03326739 |
| Mobile normal / home → case study → Back/Forward | 0.03326739, 0.03322765, 0.03326739, 0.03326739, 0.03326739 | 0.03326739 | 0.03326739 |
| Mobile normal / case study → Work → Back/Forward | 0.00187981, 0.00187981, 0.00187981, 0.00187981, 0.00187981 | 0.00187981 | 0.00187981 |
| Mobile reduced motion / clean home | 0.00474200, 0.00474200, 0.00474200, 0.00474200, 0.00474200 | 0.00474200 | 0.00474200 |
| Mobile reduced motion / direct `/#work` | 0.02814016, 0.02814016, 0.02814016, 0.02814016, 0.02814016 | 0.02814016 | 0.02814016 |
| Mobile reduced motion / direct `/#work-rag-pdf` | 0.03219425, 0.03219425, 0.03219425, 0.03219425, 0.03219425 | 0.03219425 | 0.03219425 |
| Mobile reduced motion / home → case study → Back/Forward | 0.03219425, 0.03219425, 0.03219425, 0.03219425, 0.03219425 | 0.03219425 | 0.03219425 |
| Mobile reduced motion / case study → Work → Back/Forward | 0.00187981, 0.00187981, 0.00187981, 0.00187981, 0.00187981 | 0.00187981 | 0.00187981 |
| Desktop / clean home | 0, 0.00128958, 0, 0, 0 | 0 | 0.00128958 |
| Desktop / direct `/#work` | 0, 0, 0, 0.00128958, 0.00128958 | 0 | 0.00128958 |
| Desktop / direct `/#work-rag-pdf` | 0.00128958, 0.00128958, 0, 0, 0 | 0 | 0.00128958 |
| Desktop / home → case study → Back/Forward | 0.00128958, 0.00128958, 0, 0, 0.00128958 | 0.00128958 | 0.00128958 |
| Desktop / case study → Work → Back/Forward | 0, 0, 0, 0, 0 | 0 | 0 |

The scenario table reports initial-document CLS. The JSON also records every subsequent page phase separately. On mobile, the case-study → Work phases recorded Work-anchor CLS of 0.03326739 in all five normal-motion runs and 0.03219425 in all five reduced-motion runs. Back to the case study and Forward to Work were performed in-browser; the Forward phase returned to the same Work-entry location. Reduced motion did not remove the shift.

### Paint, long tasks, and asset payload

For clean homepage loads, median FCP/LCP were 752ms/752ms on throttled mobile, 768ms/768ms with reduced motion, and 100ms/100ms on desktop. The recorded LCP element was `h1#hero-title`. Direct fragment loads did not report LCP consistently, so no direct-anchor LCP value is claimed.

For direct-load scenarios, the final snapshot after at least 5.3 seconds gives these totals of Long Task API entries:

| Profile / direct-load scenario | Five-run totals | Median | Range |
| --- | --- | ---: | ---: |
| Mobile normal / clean home | 180, 193, 201, 190, 198ms | 193ms | 180–201ms |
| Mobile normal / `/#work` | 277, 247, 305, 267, 211ms | 267ms | 211–305ms |
| Mobile normal / `/#work-rag-pdf` | 350, 255, 261, 260, 210ms | 260ms | 210–350ms |
| Mobile reduced / clean home | 203, 198, 207, 226, 203ms | 203ms | 198–226ms |
| Mobile reduced / `/#work` | 205, 224, 203, 186, 230ms | 205ms | 186–230ms |
| Mobile reduced / `/#work-rag-pdf` | 201, 214, 202, 220, 221ms | 214ms | 201–221ms |
| Desktop direct loads | 0ms in every run | 0ms | 0ms |

These are sums of Long Task API entries, not a Lighthouse Total Blocking Time score. The navigation-flow phase snapshots are retained in the raw JSON; their phase-local totals are not added together or treated as end-to-end TBT.

Production-preview homepage payload, measured from `dist/index.html` and its linked assets:

| Resource | Raw bytes | Gzip bytes |
| --- | ---: | ---: |
| HTML, including its inline script | 10,570 | 2,987 |
| Inline homepage module script (standalone gzip) | 856 | 517 |
| External JavaScript assets loaded by the homepage | 0 | 0 |
| Homepage CSS (two Astro CSS assets) | 57,973 | 11,166 |

The homepage script's isolated gzip size is reported separately; it is already included in the compressed HTML total. No `astro-island`, `client:` hydration directive, or external homepage JavaScript asset was found. The three self-hosted font responses observed were Bricolage Grotesque 76,888 bytes, IBM Plex Sans 45,712 bytes, and Fraunces italic 81,520 bytes.

### CLS timing and attribution

- On clean mobile home, FCP was 740ms in the representative run. The largest non-input shift was 0.00447288 at 1316.2ms, with `#text` sources moving vertically by about 9px and a span changing width/height. A further 0.00026911 shift occurred at 1455ms. Both were recorded while `document.fonts.status` was `loading`; the observer later recorded `loadingdone` at 1461.2ms. One tiny raw entry (0.00001116 at 997.3ms) had `hadRecentInput=true` and is excluded from CLS, but remains in raw data.
- On direct mobile `/#work`, FCP was 756ms. At 1313.9ms the single non-input shift was 0.02929280. The source was `section#work`, whose rectangle changed from `(x=0, y=135.6, 390×708.4)` to `(x=0, y=107.3, 390×736.7)`. At that event the document was interactive, the hash remained `#work`, scrollY was 887, fonts were still loading, and no CSS transition was recorded. The FontFaceSet completed at 1447.1ms; Bricolage's response ended at 1249.1ms and Fraunces at 1420.9ms.
- On direct mobile `/#work-rag-pdf`, FCP was 816ms. At 1343.1ms the `section#work` rectangle changed from y=36.6 / height 807.4px to y=8.3 / height 835.7px, producing CLS 0.03322765. Fonts were still loading; `loadingdone` occurred at 1481.1ms. No CSS transition was recorded.
- On the RAG-PDF case-study route, FCP/LCP was 812ms and session CLS was 0.00187981. Two raw non-input entries moved `section#at-a-glance` and heading text before font loading completed at 1444ms.
- Direct homepage fragments and Back-to-Work phases loaded with static HTML. The homepage has no hydrated React island. The shifts follow first paint and overlap font loading; their timing supports font-related geometry instability. The evidence does not isolate one font face as the sole cause. No image node appeared as a layout-shift source in these runs, and no transition event was recorded. This points away from hydration, image loading, or a running layout transition as the primary measured cause.

The historical M9 report recorded approximately 0.296 direct Work-anchor CLS on the earlier implementation/profile. The current mobile direct-anchor values are lower, but the designs, viewport/profile and build revision differ, so this is not a controlled before/after comparison. Do not report the historical problem as fixed. The strict zero target remains unmet.

## 4. Browser Back/Forward investigation

The prior CI failure was run [44250736865](https://github.com/Rakshak-D/portfolio/actions/runs/44250736865), in `tests/accessibility-focus.spec.ts`: “keyboard activation opens the selected case study and browser Back returns to the Work index.” The failed assertion was `#work` viewport intersection after the URL returned to `/#work`. The independent push run and later PR rerun passed. The failed run did not provide a usable downloadable trace or screenshot.

Reproduction on this exact baseline:

| Command | Result |
| --- | --- |
| `npx playwright test tests/accessibility-focus.spec.ts --grep "keyboard activation opens the selected case study and browser Back returns to the Work index" --repeat-each=20 --workers=1 --retries=0` | 20/20 passed |
| Same focused test with `--workers=2 --retries=0` | 20/20 passed |

The full suite also passed. No test assertion was modified or weakened. Separate real browser Back/Forward navigation runs returned to `/#work-rag-pdf` with the matching entry in view. In a representative mobile run, scrollY was 987, `#work` top was 7.3px and `#work-rag-pdf` top was 109.3px; desktop returned with Work top −46.3px and the entry top 136.5px. The target remained stable across animation frames. These were ordinary browser history operations; no fixed sleep, forced `scrollIntoView`, or application scroll restoration was added.

**Classification: NEEDS INVESTIGATION — cause UNDETERMINED.** The repeated test did not reproduce the failure, so this audit cannot distinguish the original timing, browser-restoration, font-loading, or transient CI cause. Preserve the current assertion and collect a trace if it recurs.

## 5. Accessibility audit

### Automated browser evidence

The full Playwright suite passed 127/127 tests and covers semantic chapter/case-study structure, skip link and focus visibility, keyboard navigation without forced focus movement, touch/native anchor navigation, email-copy success and failure feedback, no-JavaScript routes/contact links, reduced motion, route indexing metadata, direct fragments into native disclosures, contrast samples, and responsive text geometry. Relevant files include `tests/accessibility-focus.spec.ts`, `tests/accessibility-m8d-b.spec.ts`, `tests/text-reflow.spec.ts`, `tests/featured-case-study-sections.spec.ts`, `tests/personal-sections.spec.ts`, `tests/case-study.spec.ts`, and `tests/quality-audit.spec.ts`.

Observed source patterns include text equivalents for the RAG-PDF and AURA diagrams, a text-equivalent list for the Sentinel map, and captions/labels for project illustrations. Automated DOM/accessibility assertions are not a substitute for human assistive-technology traversal. Representative contrast tests passed, including the SEO-Sensei dark-section labels at desktop/mobile and enlarged text; this is not an exhaustive contrast audit of every possible state.

### Reflow finding

A local diagnostic checked the five routes at widths 320px and 390px with CSS root font sizes of 200% and 400%, under reduced motion. All runs reported `documentElement.scrollWidth == viewportWidth`. At 200% and 320px, however, the test opened the native “Technical evidence” disclosure on `/work/rag-pdf` and inspected actual text ranges. The image-retrieval paragraph reached x=350.2px while the viewport ended at x=320px. Its `.rag-study` ancestor has `overflow-x: clip`; visible text is cut off even though no horizontal scrollbar is reported. Screenshot: `test-results/m10-e1-release-gates/rag-image-note-320-root200.png` (ignored/local).

The current `tests/text-reflow.spec.ts` checks selected RAG content and a text equivalent but does not include `.rag-study__retrieval-note` in its selectors, explaining why the full suite passes. The focused correction should constrain the narrow retrieval grid/items and add a visible text-range/clipped-ancestor assertion for that disclosure. No CSS or test was changed here.

CSS root enlargement is not native browser zoom. At 400% CSS root size, the diagnostic found off-viewport element/text rectangles in multiple layouts; this is an exploratory stress result, not a browser-zoom conformance verdict. **Actual native browser zoom: NOT TESTED. Screen-reader traversal: NOT TESTED.** No real device was used. The Playwright project’s emulated mobile context is not physical-device evidence.

### Contrast, focus, controls, and disclosure summary

- Skip-to-main focus, visible focus outlines, logical chapter keyboard navigation, and no unexpected focus movement are covered by passing Playwright tests.
- Copy-email tests cover successful clipboard writes, rejected/unavailable clipboard behavior, repeated success then failure, live status feedback, and preservation of the real `mailto:` link. Tests also check contact/action target heights.
- Representative text and non-text contrast tests calculate rendered colors against effective backgrounds; the suite’s scoped samples pass. No claim is made that every hover/focus combination was manually sampled.
- Direct fragments into the three featured case studies’ native technical disclosures are tested to open the containing disclosure. The 200% reflow test currently misses the RAG retrieval-note clipping described above.
- Reduced-motion tests passed. No motion-related shift or CSS transition was observed in the measured direct Work-anchor shift.

## 6. Dependency-security investigation

Environment: Node 24.14.0 / npm 11.12.1. `npm ci` installed 278 packages and audited 279; package files remained unchanged. The locked dependency tree is recorded by `npm ls --all` (exit 0). Commands and exit codes:

| Command | Exit | Result |
| --- | ---: | --- |
| `npm audit --json` | 1 | 13 high package-level records in npm metadata; no critical. The advisory list also contains one separate moderate Astro finding propagated alongside the high Picomatch chain |
| `npm audit --omit=dev --json` | 1 | 11 high package-level records remain without dev dependencies; the separate moderate Astro advisory is also present |
| `npm ls --all` | 0 | Dependency tree resolves |
| `npm view astro@7.4.7 version` | 0 | `7.4.7` available |
| `npm view astro version` | 0 | `7.4.12` latest at audit time |
| `npm view picomatch version` | 0 | `4.0.7` latest at audit time |

The 13/11 figures count affected package records along dependency chains, not independently exploitable vulnerabilities. The JSON contains two distinct advisory IDs:

| Advisory | Installed package/path | Severity and range | Usage/exposure assessment | Patch status |
| --- | --- | --- | --- | --- |
| [GHSA-fc5q-39xc-vjpf / CVE-2026-112366](https://github.com/advisories/GHSA-fc5q-39xc-vjpf) | `picomatch@4.0.7` via `astro -> picomatch`, `astro -> tinyglobby -> fdir -> picomatch`, and `@astrojs/react -> @astrojs/internal-helpers -> picomatch`; `picomatch@2.3.2` via `astro -> unstorage -> anymatch -> picomatch` | High; affected range `<=4.0.7`; ReDoS from single-branch repeated extglob patterns | These copies are transitive. Production-dependency graph paths keep the finding in `npm audit --omit=dev`; however, static build output contains no Picomatch client asset. The package is build/dev tooling. No externally controlled glob reaching it was established, so exploitability in this portfolio build is **not established**. | GitHub lists no patched version; npm latest remains 4.0.7. Track upstream and audit the consuming glob paths before deciding on a constraint/fork/replacement. |
| [GHSA-r3h5-4585-7x3w / CVE-2026-126364](https://github.com/advisories/GHSA-r3h5-4585-7x3w) | Direct `astro@7.4.5` | Moderate; Astro `>=5.14.3 <=7.4.6`; case-sensitive path/case-variant sibling issue in the `@astrojs/node` image endpoint | Requires on-demand rendering with `@astrojs/node`, a case-sensitive filesystem, and a neighboring directory differing from the output directory by case. `@astrojs/node` is absent; `astro.config.mjs` selects static output and has no adapter. Thus this condition is not present in the inspected build/deploy architecture. | Fixed in Astro 7.4.7; current npm latest `7.4.12`. A later narrowly scoped Astro patch update is recommended and still needs its own check/build/test review. |

`@astrojs/check@0.9.12` and `@astrojs/language-server@2.17.3` are dev-only paths; omitting dev dependencies reduces package-level records by two. `@astrojs/react@7.1.2`, `astro@7.4.5`, and React are direct `dependencies`, while the static site build does not ship their server/compiler packages as client JavaScript. The Picomatch finding remains a build-toolchain supply-chain concern even though no production browser bundle contains it.

Recommended later remediation: first submit a small Astro patch update to a verified fixed release (currently 7.4.12) and rerun check/build/e2e; separately trace Picomatch call sites and input provenance through Astro/Vite and CI. Do not use `npm audit fix`, force upgrades, or suppress findings. Reassess once Picomatch publishes a patched version.

## 7. Build, indexing, and publication safety

- `npm run build` emitted exactly five static pages: `/`, `/work/rag-pdf`, `/work/seo-sensei`, `/work/aura`, and `/work/sentinel`.
- All five generated HTML files contain `noindex, nofollow, noarchive`.
- `dist/` contains no source maps. A bounded scan found no common API-key, GitHub-token, private-key, or local Windows-path patterns; no test-result/private-evidence directory was emitted.
- The homepage loads one inline module (856 raw bytes; 517 bytes standalone gzip), zero external JS files, and no hydrated Astro island. No runtime API secret was found in client assets.
- The homepage CSS files and local fonts are listed in the payload table above. The existing site artwork is rendered as project-approved local content; no new/third-party asset was added in this audit.
- The inspected GitHub Actions workflow only checks, builds, installs Chromium and runs browser tests. It has no deployment/publication step.
- Repository visibility and indexing policy were not changed. `noindex` is indexing metadata, not access control.

## 8. Verification results and harness note

| Command/check | Result |
| --- | --- |
| `npm ci` | Passed; 278 packages installed; lockfile unchanged |
| `npm run check` | Passed; 36 files, 0 errors, 0 warnings, 0 hints |
| `npm run build` | Passed; five static routes |
| `npm run test:e2e -- --workers=2 --retries=0` | Passed, 127/127; no retries |
| Focused browser-history test, 20 repetitions / one worker | Passed, 20/20 |
| Focused browser-history test, 20 repetitions / two workers | Passed, 20/20 |
| `node scripts/m9-0-evidence-links.mjs` | Passed; 14 local references checked across one Markdown file |
| `git diff --check` | Passed on the audit-document diff |
| Existing helper/CSS/tooling command | 16/17 passed; see note below |

The additional helper command was `node --experimental-strip-types --test scripts/m9-0-helpers.test.ts scripts/m9-0-motion-css.test.ts scripts/m9-0-tooling.test.mjs scripts/m9-0-evidence-links.test.mjs`. Its sole failure was `reserving an existing evidence folder refuses to overwrite retained files` in `scripts/m9-0-tooling.test.mjs`. The test assumes `docs/portfolio/evidence/m9-0/r6` already exists. On this checkout it did not; `createEvidenceOutputRun()` therefore created the directory and returned successfully, contrary to the test’s expected rejection. This is a tooling-test fixture/precondition failure, not a production behavior failure. The failed test left an empty local `r6` directory; an attempted exact-path removal was blocked by filesystem policy, so the empty directory remains untracked and is not part of this PR. No test source was changed.

**Evidence preservation incident:** Playwright’s configured `outputDir` clears `test-results/` before a suite run. The full suite removed two earlier ignored M10-D2 review captures, which were not in Git and were absent from the canonical and protected worktrees when checked:

- `test-results/m10-d2-visual-review/seo-sensei-contrast-fix-mobile-390x844.png`
- `test-results/m10-d2-visual-review/seo-sensei-contrast-fix-desktop-1440x900.png`

Those files could not be recovered. Ten tracked M10-A screenshots rewritten by the suite were restored byte-for-byte from the baseline. The current M10-E1 measurements were regenerated after the suite in the ignored `test-results/m10-e1-release-gates/` directory. The loss is recorded here rather than hidden; no generated M10-E1 evidence is committed.

## 9. Ranked triage and proposed M10-E2 slices

1. **CONFIRMED BLOCKER — RAG-PDF 320px / 200% text clipping.** Correct narrow retrieval-grid sizing/overflow so every text range remains inside the viewport and its visual field. Add a regression assertion that opens the technical disclosure and checks actual text ranges against the clipped ancestors, not only `documentElement.scrollWidth`.
2. **CONFIRMED BLOCKER — mobile fragment CLS.** Reproduce the font-swap geometry in a focused route/viewport case, determine which face/line box shifts the Work section, and propose the smallest design-preserving stabilization. Keep the exact 0.000 target and capture multiple runs; do not hide content or change font-display solely to improve the score.
3. **NEEDS INVESTIGATION — high Picomatch advisory.** Trace any untrusted glob inputs through the static build and CI context. Monitor the advisory for a fixed release; then use a narrow compatible dependency update and verify the lockfile/test blast radius.
4. **NEEDS INVESTIGATION — Back/Forward CI outlier.** Preserve current test strength. If it recurs, capture a trace/video/screenshot and state/scroll snapshot on the failing CI attempt before deciding whether the product or test is responsible.
5. **NOT TESTED — actual zoom and assistive technology.** Schedule a real native-browser zoom check and human screen-reader traversal before closing those release gates.

These are recommendations only. M10-E1 changed no application behavior and does not authorize M10-E2 implementation.

## 10. Limitations and retained evidence

- Lighthouse was not installed or run; no Lighthouse score is claimed.
- Local synthetic measurements are not field data. Anchor LCP is inconsistently available and is intentionally marked unavailable above.
- Native browser zoom, screen-reader traversal, physical-device testing, and production-host behavior were not tested.
- Raw output and screenshots are ignored local artifacts under `test-results/m10-e1-release-gates/`; they are not included in the commit. Key files: `performance.mjs`, `performance-runs.json`, `performance-summary.md`, `reflow-diagnostic.mjs`, `reflow-results.json`, `rag-retrieval-expanded.mjs`, `rag-image-note-viewport.mjs`, `rag-image-note-320-root200.png`, `rag-reflow-320-root200.png`, `rag-retrieval-320-root200-open.png`, and `rag-retrieval-320-root200-viewport.png`, `npm-audit-full.json`, and `npm-audit-production.json`.
- Historical M9 measurements remain linked from [the M9-0 report](evidence/m9-0/REPORT.md); they are not presented as current results.
