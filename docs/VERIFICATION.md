# Rylix verification — 2 December 2026

## Release gate

The final implementation passed `git diff --check`, `npm run check`, `npm run test:content`, `npm run build`, and `npm run test:e2e` in the cloud workspace. Astro checked 16 files with no errors, warnings, or hints. All 6 content tests and all 19 Chromium browser tests passed; the last complete browser run took 27.3 seconds, with no skipped, failed, or flaky tests.

The build contains the home and 404 pages. RAG-PDF, SEO-Sensei, and Dock remain unpublished. The postbuild guard checked 8 generated text files for draft leakage. Publication tests also passed with 0, 1, and 3 published fixture entries in isolated copies; no fixture was added to production content.

## Actual browser coverage

Chromium 158.0.8127.0 was run against the built static site. The checks exercised first and returning visits, visible eyelid opening, actual SVG gaze and blink changes, a naturally scheduled idle blink, persisted pause, offscreen suspension, Index keyboard focus and Escape, native scrolling, hash links and refresh, browser Back, touch input, range interaction, reduced motion, blocked storage, disabled JavaScript, a failed iris request, a failed script module, project route visibility, console errors, asset responses, and overflow.

Viewport coverage: 360×844, 390×844, 768×1024, 1366×900, and 1920×1080. Desktop and mobile images were visually inspected. The final anchor adjustment brings the full light study and its Focus control into the desktop viewport. The 11.12-second `world-tour.webm` records the real running page; it is not a render of the design studies.

These are Chromium checks with emulated viewport and touch settings, not tests on physical phones, Safari, Firefox, or assistive technologies. Project transition behavior will receive its full real-media test when the first project is published; the current empty catalogue intentionally has no public exhibit route.

## Accessibility

The actual home, open Index, mobile paused home, mobile light study, and mobile contact were scanned with axe using WCAG 2 A/AA, WCAG 2.1 AA, and WCAG 2.2 AA tags. All five final scans reported zero violations and no browser faults. Automated scans are supplementary to the exercised keyboard, focus, reduced-motion, and fallback behavior; they do not establish complete accessibility conformance.

The first scan found a motion-button visible-label mismatch. The visible action now agrees with the accessible name: **Pause motion** or **Enable motion**.

## Loading observation

One cold local run at 390×844 used a 4× CPU slowdown, 1.6 Mbps download, and 150 ms network latency. Observed LCP: **920 ms**. Observed CLS: **0.000771**. One long task lasted **57 ms**. This is a reproducible lab observation, not field data, a Lighthouse score, or a guarantee of performance on every device.

The main motion bundle is 5,459 bytes before compression and 2,245 bytes gzipped. The home imports it through a 33-byte module. The original iris texture is 90,758 bytes. Fonts are self-hosted. Eye animation has no permanent animation-frame loop when settled and pauses offscreen or in a hidden document.

## Evidence and reproducibility

- `docs/evidence/rylix/` — final screenshots, video, actual motion samples, axe results, and the lab timing report.
- `docs/studies/` — three interactive visual studies and selection criticism.
- `docs/VISUAL_REVIEW.md` — independent production critique and refinements.
- `docs/TECHNICAL_REVIEW.md` — concrete behavior defects found and corrected.
- `npm run review` — repeat visual/accessibility/lab checks.
- `node scripts/record-tour.mjs` — repeat the recorded interaction sequence when Playwright's FFmpeg is installed.

The environment could not download Playwright's browser from its normal CDN, so verification used the Chromium executable supplied by the official `@sparticuz/chromium` npm package. The browser package lives outside the repository; it is not a website dependency. CI installs the matching Playwright browser normally. A system FFmpeg binary was used for the recording.

Deployment verification is recorded separately after the exact pushed revision has been built and opened at its live URL.
