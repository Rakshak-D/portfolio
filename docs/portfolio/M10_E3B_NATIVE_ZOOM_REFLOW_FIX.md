# M10-E3B — Narrow Viewport Reflow Correction

## Finding and correction

The M10-E3A Edge audit recorded a 400% zoom viewport with `window.innerWidth` 314 CSS px, `documentElement.clientWidth` 310 px, and `scrollWidth` 320 px. It also recorded AURA text extending to about x=318.8 px. The shared `320px` minimum-width floors on the document/page roots forced every route wider than the available viewport.

Removed only those page-level floors from `html` in `global.css`, the homepage root/body selectors in `site.css`, the Press Room body selector in `press-room.css`, and the case-study body groups in `case-study.css`. The five static routes use these rules. Existing component `min-width: 0` wrapping rules and intentional 44px control minimums remain. No overflow-hiding rule, font, copy, artwork, or layout treatment changed.

The new `tests/native-zoom-reflow.spec.ts` checks all five routes at CSS viewport widths 280, 300, 310, 314, 320, and 390px. It expands native disclosures by keyboard, checks a visible focus outline, measures text with DOM Range rectangles against the viewport and horizontal clipping ancestors, checks interactive-control bounds and document scroll width, and requires body text to remain at least 16px.

## Automated results

The regression test passed all 30 route/width combinations. On the pre-fix baseline, the test reproduced a 280px homepage viewport with `clientWidth=280` and `scrollWidth=320`. After the correction, all 30 combinations had `scrollWidth === clientWidth`, no text or visible control outside the viewport or a clipping ancestor, and 16px body text.

| CSS viewport | Routes | Client/scroll width | Maximum text right edge |
|---:|---:|---:|---:|
| 280px | 5 | 280 / 280px | 279.47px |
| 300px | 5 | 300 / 300px | 299.45px |
| 310px | 5 | 310 / 310px | 308.95px |
| 314px | 5 | 314 / 314px | 308.95px |
| 320px | 5 | 320 / 320px | 318.84px |
| 390px | 5 | 390 / 390px | 389.52px |

Environment: Playwright Chromium 156.0.8078.4, production static preview, 844px viewport height, reduced motion. These CSS viewport measurements approximate available widths; they are not native browser zoom measurements.

Fresh verification: `npm run check` passed with zero diagnostics across 37 Astro files; `npm run build` produced the five existing routes; `npm run test:e2e -- --workers=2 --retries=0` passed 131/131; `git diff --check` passed. All five built routes retain `noindex, nofollow, noarchive`. No dependency or lockfile changed.

## Native browser zoom status

The installed Edge reports version 157.0.4341.60. The Edge window became unresponsive during post-change follow-up; keyboard navigation timed out, so post-fix 100%, 200%, and 400% native zoom checks and route-by-route native geometry are **NOT TESTED**. The M10-E3A `browser-*400.jpg` captures are preserved historical pre-fix evidence and are not represented as after captures. Native zoom remains a release gate; the automated CSS-width results do not close it.

## Local review evidence and preservation

Ignored, regenerable CSS-viewport captures and measurements are under `playwright-report/m10-e3a-native-zoom-at/`:

- `css-view-314-home-post-fix.png`
- `css-view-314-rag-pdf-post-fix.png`
- `css-view-314-rag-retrieval-open-post-fix.png`
- `css-view-314-seo-sensei-post-fix.png`
- `css-view-314-aura-post-fix.png`
- `css-view-314-sentinel-post-fix.png`
- `css-view-390-home-post-fix.png`
- `css-view-1440-home-post-fix.png`
- `css-viewport-reflow-post-fix.json`

The 318-image tracked baseline hash manifest is also in that ignored directory. Playwright regenerated six tracked M10-A screenshots; each was restored from its pre-run preserved copy after verifying its manifest hash. A final hash comparison found zero mismatches. No screenshots or raw measurements are included in the source change.

This scoped correction does not establish full WCAG conformance or substitute for completing the native zoom audit.
