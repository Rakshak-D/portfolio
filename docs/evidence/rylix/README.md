# Rylix — verification evidence

Evidence from the actual locally built Astro application in Chromium 158.0.8127.0. These files are browser captures and measured runtime samples, not design mockups. They establish local behavior; production deployment verification is recorded separately.

## Curated final views

| View | Evidence | Context |
| --- | --- | --- |
| Desktop opening, settled | [final-desktop.png](final-desktop.png) | Two open eyes, readable identity, motion and Index controls. |
| Desktop light study | [final-afterimage.png](final-afterimage.png) | Complete fold and Focus control; the earlier anchor-framing issue is corrected. |
| Mobile opening, settled | [final-mobile.png](final-mobile.png) | 390 px-wide composition, both eye corners contained. Motion is paused in this capture, as the button label indicates. |
| Mobile light study | [final-mobile-afterimage.png](final-mobile-afterimage.png) | Whole fold, range control, and transition toward contact. |
| Mobile contact | [final-mobile-contact.png](final-mobile-contact.png) | Verified identity/contact links and return to the eyes. |
| Keyboard navigation | [desktop-index-keyboard.png](desktop-index-keyboard.png) | Visible focus in the modal Index. |

The `small-mobile-*`, `tablet-*`, `laptop-*`, and `wide-desktop-*` captures document additional responsive compositions at 360, 768, 1366, and 1920 px widths. Earlier named opening/contact captures are retained as review evidence; use the `final-*` images for the final visual presentation.

The independent critique and correction record is [VISUAL_REVIEW.md](../../VISUAL_REVIEW.md).

## Motion recording

[world-tour.webm](world-tour.webm) is a direct browser recording of the built site: **11.12 seconds, 1366 × 900, VP9, 25 frames/second, 2,844,589 bytes**. It was produced by [scripts/record-tour.mjs](../../../scripts/record-tour.mjs); no compositing or invented application content was added.

Decoded representative frames across the recording confirm this visible sequence:

1. Eyelids open and the name arrives.
2. The gaze changes during the pointer movement sequence.
3. The Blink control closes and reopens the pair.
4. Native scrolling moves from the opening into Afterimage.
5. Dragging Focus changes the folded line drawing.
6. Scrolling reaches the contact area.
7. “Back to the eyes” returns to the opening.
8. Index opens and closes after Escape.

The recording and sample sequence establish that these transitions occurred. They do **not** establish smoothness on every real device, long-term idle behavior, or native touch ergonomics. The short recording's blink is explicitly triggered; autonomous blinking has separate evidence below.

## Runtime motion samples

| File | Observation | Limit |
| --- | --- | --- |
| [first-opening-samples.json](first-opening-samples.json) | 108 sampled frames. First visible aperture heights are approximately 6.07/6.07 SVG units; settled heights are 129.64/125.15. Both lids change through the opening. | One recorded first-visit run, not every possible loading condition. |
| [eye-motion-samples.json](eye-motion-samples.json) | 67 samples over about 1.1 seconds contain 25 distinct paired lid states and 48 distinct gaze states. | DOM state evidence complements the recording; it alone does not prove aesthetic quality. |
| [idle-blink-samples.json](idle-blink-samples.json) | 599 frames during a 10-second idle observation. The pair blinks autonomously and returns to the recorded open baseline. | A bounded run, not an indefinite stability test. |
| [offscreen-eye-samples.json](offscreen-eye-samples.json) | 43 samples over about 0.7 seconds contain one unchanged lid state and one unchanged gaze state while offscreen. | Confirms the observed interval; source and browser tests cover the suspension mechanism. |

Related behavior assertions live in [tests/experience.spec.ts](../../../tests/experience.spec.ts).

## Accessibility and failure modes

[accessibility.json](accessibility.json) records five automated scans: desktop home, open Index, mobile home with motion paused, mobile light study, and mobile contact. Each reports 26 passes and zero detected violations; the capture records no browser faults.

Automated scans do not certify WCAG compliance or replace screen-reader testing, native zoom testing, or real-device testing. Keyboard focus, dialog behavior, reduced motion, and touch-emulated controls are separate browser-test responsibilities.

Additional visual evidence:

- [mobile-reduced-motion.png](mobile-reduced-motion.png) — artwork remains visible under reduced motion.
- [desktop-motion-paused.png](desktop-motion-paused.png) — user-controlled motion pause.
- [mobile-without-javascript.png](mobile-without-javascript.png) — static identity, eyes, and contact remain available.
- [desktop-module-failure-static-eyes.png](desktop-module-failure-static-eyes.png) — failed enhancement module retains visible static artwork.
- [touch-index-390.png](touch-index-390.png) — mobile Index presentation.

## Performance

[performance-lab.json](performance-lab.json) is a **single local lab observation**, not a Lighthouse score or production field measurement. Its scenario is a cold 390 × 844 Chromium page, 4× CPU slowdown, 1.6 Mbps download, and 150 ms simulated latency.

Recorded results:

- Largest Contentful Paint: **920 ms**.
- Cumulative Layout Shift: **0.000771**.
- One recorded long task: **57 ms**.
- Encoded response bodies for the page and recorded resources: **337,915 bytes** before transport compression; this includes the original iris asset and self-hosted fonts.
- Main experience module: **5,459 bytes**, **2,245 bytes gzip**; the page bootstrap is an additional 33-byte module.

The older [browser-performance.json](browser-performance.json) is an unthrottled diagnostic capture from an earlier asset size. Prefer `performance-lab.json` for the stated optimized-build numbers. Neither file measures public-network Vercel performance, real mobile GPU/battery impact, or traffic-derived Core Web Vitals.

## Scope boundaries

These records contain no published project demonstrations because RAG-PDF's intended updated version, SEO-Sensei's improvements, and Dock remain drafts. The artwork is the site's own interactive work, not a fabricated preview of those applications.

This directory does not prove the production URL, deployed Git revision, deployment cleanup, or the absence of inaccessible local work. Those require the separate release and repository records.
