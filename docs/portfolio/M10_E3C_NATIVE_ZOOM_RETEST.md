# M10-E3C Native Zoom Retest

**Verdict: PASS — NATIVE ZOOM VERIFIED**

The M10-E3B page-width correction was checked in Microsoft Edge at actual browser zoom levels of 100%, 200%, and 400%. At 400%, each of the five routes reflowed to the available page width without page-level horizontal scrolling, text crossing the client viewport, detected clipping ancestors, or visible controls extending outside it. This verifies the specific reflow gate on this Edge/Windows setup; it is not a claim of full WCAG conformance.

## Baseline and environment

- Repository: `Rakshak-D/portfolio`, private.
- Base and audit branch starting commit: `4a0d2006a7c57937f0d771a116a5acb8b5e291f1` (PR #16 merge; `origin/main` at preflight).
- Required post-merge run [45064829417](https://github.com/Rakshak-D/portfolio/actions/runs/45064829417) succeeded on that exact commit; PR #16 was merged.
- `origin/dev/portfolio` remained `089ed859bcfdd77857683c263383e439aa44985c`.
- Browser: Microsoft Edge `157.0.4341.60`, `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`, process 31088.
- Edge was launched with a separate profile under the ignored local evidence directory, not connected to the previously unresponsive browser profile.
- Static production preview: `http://127.0.0.1:4325/`, served by the current worktree's Astro preview process (PID 20220).
- Browser outer window: about 1282 × 882 logical pixels (1602 × 1102 captured physical pixels at 125% Windows display scaling). Edge's own Zoom control showed 100%, 200%, and 400%; zoom was not simulated with CSS, page scale, or viewport emulation. `visualViewport.scale` remained 1.
- The browser and preview were identified before use. Other Edge, Chrome, and Brave processes were left untouched.

## Native zoom geometry

The same Edge window was used at each zoom level. `innerWidth` is the layout viewport; `clientWidth` and `scrollWidth` are document-root measurements. Every route had `scrollWidth === clientWidth`, with no text range outside the client viewport, no detected horizontal clipping ancestor, and no visible control outside the client viewport.

| Native zoom | `innerWidth` × `innerHeight` | `clientWidth` / `scrollWidth` | `devicePixelRatio` |
|---|---:|---:|---:|
| 100% | 1260 × 791 CSS px | 1245 / 1245 px | 1.25 |
| 200% | 630 × 395 CSS px | 622 / 622 px | 2.5 |
| 400% | 315 × 197 CSS px | 311 / 311 px | 5 |

Per-route DOM Range and control measurements:

| Route | Zoom | Text range count | Furthest text right edge | Visible controls / outside | Clipped or outside text |
|---|---:|---:|---:|---:|---:|
| `/` | 100% | 99 | 1191.20 px | 32 / 0 | 0 |
| `/` | 200% | 100 | 594.00 px | 32 / 0 | 0 |
| `/` | 400% | 118 | 295.45 px | 32 / 0 | 0 |
| `/work/rag-pdf` | 100% | 182 | 1194.40 px | 38 / 0 | 0 |
| `/work/rag-pdf` | 200% | 239 | 608.80 px | 38 / 0 | 0 |
| `/work/rag-pdf` | 400% | 271 | 299.53 px | 38 / 0 | 0 |
| `/work/seo-sensei` | 100% | 226 | 1228.69 px | 41 / 0 | 0 |
| `/work/seo-sensei` | 200% | 294 | 608.80 px | 41 / 0 | 0 |
| `/work/seo-sensei` | 400% | 336 | 299.20 px | 41 / 0 | 0 |
| `/work/aura` | 100% | 150 | 1194.40 px | 36 / 0 | 0 |
| `/work/aura` | 200% | 163 | 616.88 px | 36 / 0 | 0 |
| `/work/aura` | 400% | 257 | 308.95 px | 36 / 0 | 0 |
| `/work/sentinel` | 100% | 138 | 1194.40 px | 30 / 0 | 0 |
| `/work/sentinel` | 200% | 134 | 611.20 px | 30 / 0 | 0 |
| `/work/sentinel` | 400% | 200 | 300.00 px | 30 / 0 | 0 |

At 400%, computed `min-width` on both `html` and `body` was `0px` on every route. The RAG-PDF image-retrieval paragraph remained 16 CSS px with 26.4px line height; its six rendered line fragments stayed within x=16–295.2px of the 311px client width. It was vertically scrollable as ordinary page content and not clipped. The AURA's rightmost measured text ended at 308.95px, about 2.25px within the client edge.

### Comparison with M10-E3A

The earlier M10-E3A observation at native 400% was `innerWidth=314`, `clientWidth=310`, `scrollWidth=320`; AURA text reached about x=318.8px. The retest after E3B measured `315`, `311`, and `311` respectively, with AURA text ending at 308.95px. Thus the former 10px page-level overflow is absent in this retest, and the formerly over-edge AURA text now falls within the client width. The exact viewport varies slightly because of browser chrome and rounding; the comparison is of measured native-zoom sessions, not identical CSS viewport emulation.

## Route and interaction results

- **Homepage:** 400% keyboard focus exposed the skip link with a visible 3px outline. The native Chapters disclosure opened; its seven links remained available. Activating Work navigated to `#work` and settled with the section in view. Home and Work entry links were available without relying on client-side rendering.
- **RAG-PDF:** Direct loading of `#technical-details` opened the native disclosure. The corrected image-retrieval text remained within the viewport. Keyboard activation opened the case study; Back restored `/#work-rag-pdf` with the selected project entry in view, and Forward returned to the case study. The case-study Work link returned to the matching homepage entry.
- **SEO-Sensei, AURA, Sentinel:** Direct `#technical-details` loading opened the native technical disclosure on each route. Source links, case-study links, and return-to-Work links remained present and inside the viewport width. Their project-specific page layouts and diagrams remained intact.
- **Contact:** The Copy email button measured 48 CSS px high at native 400%, exceeding the 44px target. Keyboard activation copied exactly `rakshakmce@gmail.com`; the polite status region announced `Copied` after success. The regular `mailto:` link remained separate.
- Browser input and navigation checks used the headed Edge instance at actual 400% zoom. DOM automation, not a human screen reader, was used for keyboard events and geometry collection.

The screenshot helper initially produced DPI-cropped images because the capture process was not DPI-aware. Those were not used as layout evidence. Final browser-window captures were taken with process-local DPI awareness and are 1602 × 1102 physical pixels; no browser, site, or persistent Windows setting was changed to correct the capture.

## Evidence

Raw evidence is local, ignored, and not included in this documentation PR:

`playwright-report/m10-e3c-native-zoom-retest/`

- `metrics-100.json`, `metrics-200.json`, `metrics-400.json` — route-by-route viewport, range, clipping, disclosure, focus, and control measurements.
- `edge-window-zoom-menu-100.png`, `edge-window-zoom-menu-200.png`, `edge-window-zoom-menu-400.png` — Edge Zoom menu states; the live accessibility state also reported the current Zoom value.
- `edge-window-400-home-dpi-aware.png`
- `edge-window-400-rag-retrieval-dpi-aware.png`
- `edge-window-400-seo-technical-dpi-aware.png`
- `edge-window-400-aura-technical-dpi-aware.png`
- `edge-window-400-sentinel-technical-dpi-aware.png`

The RAG-PDF image shows the technical disclosure at the retrieval content; the other case-study captures show the direct-fragment technical section. The homepage capture shows its initial 400% viewport. Captures are genuine browser-window screenshots, retained without retouching.

The existing ignored Playwright results directory was checked before running tests. After the full suite, all **318** tracked screenshot hashes matched their pre-test hashes; six regenerated M10-A images were restored individually from verified byte-identical copies. No prior review captures were discarded.

## Checks and route safety

| Command | Result |
|---|---|
| `npm run check` | Passed; 37 Astro files, 0 errors, warnings, or hints |
| `npm run build` | Passed; exactly five static routes emitted |
| `npm run test:e2e -- --workers=2 --retries=0` | Passed **131/131** Chromium tests |
| `git diff --check` | Passed before this report; rerun after the documentation edit |

The first Playwright invocation stopped before test execution because the task's own preview occupied the configured port. That exact preview process was stopped, no unrelated process was touched, and the command was rerun successfully with two workers and zero retries.

All five built HTML routes retained `noindex, nofollow, noarchive`. No production CSS, JavaScript, content, dependencies, lockfiles, indexing settings, or deployment configuration changed. Native screen-reader traversal, other browser engines, other operating systems, and real-device testing remain untested. The CSS-width tests are complementary automated coverage and are not presented as native zoom evidence. This focused retest does not close any other release gate or claim full WCAG compliance.

## Release-gate verdict

**PASS — NATIVE ZOOM VERIFIED** for the five routes in Microsoft Edge 157.0.4341.60 on this Windows display/browser configuration at native 100%, 200%, and 400% zoom. The E3A shared minimum-width overflow and the measured AURA over-edge text were not reproduced after E3B. No production changes were needed.

No screen-reader validation, M10-B media work, deployment, publication, merge, or public launch was performed.

