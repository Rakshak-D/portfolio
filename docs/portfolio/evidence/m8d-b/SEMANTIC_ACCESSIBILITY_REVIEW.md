# M8D-B semantic accessibility review

## Inspection performed

Inspected the M8D-A React/Astro output, semantic DOM and Chromium Playwright accessibility snapshots for the homepage's Identity, Work, and selected-project states. Cross-browser smoke checks used Chromium 156.0.8078.4, Firefox 157.0, and Playwright WebKit 27.2. Each engine loaded all four production routes at 1440×900 and 390×844 and checked one `<h1>`, the `noindex` directive, document reflow, page errors, and hidden focus targets. The homepage keyboard smoke path entered Work, selected Sentinel, and used Escape to restore the selected Work-index link.

## Findings and bounded correction

- **Landmarks and heading names:** The homepage has named Main navigation, main content, the Work project-selection navigation, a named project-artwork field, About and Contact sections, and project-introduction regions. The identity scene is named by the `Rakshak D` heading. Work and selected-project scenes now receive their own explicit `aria-label` values instead of retaining `aria-labelledby="home-name"`; this corrects the old scene-name override without changing visible content.
- **Selection and announcements:** Project anchors have concise action names. The selected index entry exposes `aria-current="true"`. The selected poster is `aria-disabled` and removed from sequential tab order while remaining available for the established programmatic Escape/focus-restoration path. The polite live region announces `Work preview open.` and the selected project title and summary.
- **Hidden controls:** Inactive posters use `aria-hidden="true"` and `tabindex="-1"`; their SVGs are `aria-hidden` and `focusable="false"`. A new regression checks hidden regions for focusable descendants in Identity, Work, and selected-project states; the existing coverage separately checks hidden poster tab indices. No inactive action was found in the sequential focus path.
- **Artwork and diagrams:** Poster SVG text is decorative and hidden from the accessibility tree, while the enclosing project anchors convey the action and project identity. Case-study figures provide captions or adjacent ordered text equivalents for the source-derived SVG diagrams; diagrams themselves are hidden to avoid duplicate speech. The selected project's visible heading, return button and normal-flow introduction remain available in the DOM.
- **Skip link and focus:** M8D-A's skip-to-content target and visible focus treatment remain intact. The M8D-B contrast correction gives light and dark surfaces a visible two-tone focus edge. Chromium regressions check computed focus geometry/contrast on home and case-study links at desktop, 390px and 320px widths.
- **No-JavaScript and reduced motion:** Existing tests still verify static project reading/navigation without JavaScript and complete reduced-motion presentation. No additional motion or dependency was added.

## Automated results

- New M8D-B Chromium coverage: 7 tests passed, covering focus edge contrast, alpha-composited text samples, generated RAG-PDF counters, diagrams and score bars, poster lettering and overlap geometry, hover text, dynamic region names/live announcements, and hidden controls.
- Complete Chromium suite: 57 passed with two workers and zero retries.
- Cross-browser smoke: all four routes passed at 1440×900 and 390×844 in Chromium 156.0.8078.4, Firefox 157.0 and WebKit 27.2. Each had zero observed page/console errors, horizontal document overflow, missing `noindex`, unexpected multiple `<h1>` elements, or hidden focusable descendants. The Work → Sentinel → Escape/focus-return path passed in each engine.
- WebKit's smoke path focuses controls directly before Enter; it does not establish full sequential keyboard traversal under real Safari settings. Chromium's full suite provides the sequential keyboard/touch/history coverage.

These checks establish DOM semantics and browser automation behavior only. **Actual NVDA, Narrator, VoiceOver, and other screen-reader traversal was not performed.** See [manual verification gates](MANUAL_VERIFICATION_GATES.md).
