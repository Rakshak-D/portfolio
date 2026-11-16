# M8E-A — Work-to-About editorial handoff

The About chapter now enters with a brief registration of its existing top rule, followed by a small alignment settle on the existing name. The rule and type use separate timing so the paper chapter reads after the dark Work field. All copy remains visible throughout; the animation adds no layout space and runs once after the About section enters the reading area.

## Evidence

- `before/work-to-about-baseline.webm` — real Chromium scroll from the M8D-B baseline, before the change.
- `before/work-settled-desktop.png`, `before/scroll-2-desktop.png`, `before/scroll-3-desktop.png`, `before/scroll-4-desktop.png`, `before/scroll-6-desktop.png` — baseline frames.
- `after/desktop/work-to-about-1440x900.webm` — real Chromium scroll through the updated transition.
- `../m8f-a/before/home-desktop.png`, `work-settled-1440x900.png`, `handoff-start-1440x900.png`, `handoff-middle-1440x900.png`, and `about-settled-1440x900.png` — desktop sequence.
- `after/work-768x1024.png` and `about-768x1024.png` — tablet.
- `../m8d-b/after/home-work-mobile-poster-contrast.png` and `about-390x844.png` — mobile.
- `after/work-320x844.png` and `about-320x844.png` — narrow mobile.
- `after/about-390x844-reduced-motion.png` — static reduced-motion composition.

The before and after recordings were captured in Chromium 156.0.8078.4 from their respective built revisions. They show real page scrolling, but are not frame-synchronized comparisons. The key visual difference is the coral rule registering across the paper edge, then the About name making a restrained settle. It makes the chapter change clearer on desktop; the effect is intentionally quieter on mobile. The rule is a repeated editorial rule, not a continuous stroke physically connected to the Work-index underline.

## Validation

- `npm ci` — passed, Node 24.14.0 / npm 11.12.1; 278 packages installed, 0 reported vulnerabilities.
- `npm run check` — passed, 23 Astro files, no diagnostics.
- `npm run build` — passed, exactly four production routes.
- `npm run test:e2e -- --workers=2 --retries=0` — passed, 63 Chromium tests (57 baseline plus 6 focused tests).
- Focused `tests/about-transition-m8e-a.spec.ts` — 6 passed.
- `git diff --check` and `git diff --cached --check` — passed after the documentation and implementation were staged.

The focused checks cover final visual state without layout-height changes, one-shot entry, direct About navigation, reduced motion, no-JavaScript reading, project selection/Escape, and narrow viewport bounds. No new dependency was added. The change uses a one-shot `IntersectionObserver` and finite CSS animations; there is no idle rendering loop.

Native browser zoom and actual screen-reader traversal remain unverified, as recorded in the M8D-B accessibility gates. The reduced-motion capture shows the final static composition. This evidence is a bounded visual review, not a WCAG conformance claim.
