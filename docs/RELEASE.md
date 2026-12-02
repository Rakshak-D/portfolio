# Rylix — Afterimage release

Release date: 2 December 2026 (Asia/Kolkata).

## Status

The redesigned application is implemented, visually reviewed, tested, merged into `main`, and deployed in the existing Vercel project. The deployment is READY and its protected HTML identifies the intended source commit. **Public access is not complete:** the project's existing Vercel Authentication protection still covers all deployments.

Automatic approval review rejected the requested change to Standard Protection (`all_except_custom_domains`). It requires explicit approval for this persistent production protection change despite the broader authorization to deploy the portfolio. No alternate public deployment or protection workaround has been used. Once that exact approval is provided, change only this project's protection and perform the prepared anonymous production checks.

The canonical URL is <https://rakshak-portfolio-preview.vercel.app>. It currently requires authorized Vercel access. Temporary review credentials are deliberately absent from this repository.

## Source and deployment identity

| Item | Verified value |
| --- | --- |
| Repository | [Rakshak-D/portfolio](https://github.com/Rakshak-D/portfolio) |
| Implementation branch | `redesign/rylix-afterimage` |
| Deployed source | `f36c76c1f603656963acacb629d04a616b35ac46` |
| Pull request | [#19, merged](https://github.com/Rakshak-D/portfolio/pull/19) |
| Merge commit | `8e47cba897d58d0ea5f04fae9535393697cd05bc` |
| Complete source tree at release and merge | `78e99ce1e74a3c6eed1dc7a6cf29e552ccff41ef` |
| Vercel project | `rakshak-portfolio-preview` / `prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L` |
| Production deployment | `dpl_J57GFKFsvMP1JKLuU8BJds8bmFem` |
| Unique deployment URL | <https://rakshak-portfolio-preview-pffybo94u-31rakshak-1370.vercel.app> |
| Deployment target / state | production / READY |
| Preserved source checkpoint | `checkpoint/pre-rylix-2026-12-02` at `572fd1c331850920efe3ecdec147e277f1d4213a` |

The production build used the implementation head, not the later merge SHA. Their complete source trees were independently compared and are identical. This release-documentation update follows the merge and does not change application code or deployed assets.

Vercel build logs identify the correct repository and source SHA, install with `npm ci`, build the Astro application, and report zero published projects and three unpublished records. An authorized fetch of the canonical production URL returned HTTP 200, `Rylix — Rakshak D`, the exact `rylix:revision` value above, two eye elements, and production indexing metadata. No draft or unrelated project titles were present. An authorized fetch is not an anonymous access test.

## Creative direction

Three actual interactive studies were implemented and captured on desktop and mobile:

- **Afterimage:** a close encounter with two eyes, oversized identity, then a silver-line light study. Selected for continuity, negative space, and the most coherent mobile composition.
- **Stereoscope:** tall instrumental housings, split typography and a native horizontal study rail. Rejected because the housings competed with the eyes and translated less well to mobile.
- **Palimpsest:** charcoal, asymmetry, italic typography and curtain-like reveals. Rejected because the heavier brow shapes became cartoon-like and the mobile crop weakened the pair.

The selected application uses original layered eye artwork and an original interactive ribbon drawing. It contains no copied anime images, reference-site assets, generic project-card grid, invented achievements or public draft placeholders. Rylix is the visual identity; Rakshak D remains the factual name. Contact is a quiet ending rather than a lengthy biography.

Refinement included darker sclera, a closer mobile eye pair, slight resting asymmetry, coordinated blinking, a wider mobile light study, clearer action labels, explicit SVG controls, destination focus handling, and a first-paint/failure fallback. See [the study record](studies/selection-review.md), [the visual critique](VISUAL_REVIEW.md), and [artwork provenance](ARTWORK.md).

### Reference investigation

The actual reference at <https://dizziedbliss.lol/> was visited interactively. The inspection covered its cat entrance, serif identity, recurring character, route-loading behavior, a project-row hover, the quote interaction, ordinary vertical navigation, and an emulated 390×844 mobile menu and layout.

Its useful principle was consistency: a recognizable character returns in meaningful interactions and gives navigation a personality. That principle informed the eye system; the layouts, artwork, assets and interaction sequences were not copied.

The reference's complete idle, cursor and horizontal behavior was not established. Mobile was emulated, not a physical-device test. Full findings and limitations are in [REFERENCE_FOLLOWUP.md](REFERENCE_FOLLOWUP.md).

## Implemented interactions

- Brief first-visit eye opening with independent eyelid timing; immediate artwork for returning visitors, reduced motion and delayed enhancement.
- Bounded pointer gaze, variable idle blink intervals, and a deliberate Blink control.
- A persistent motion pause, including preservation of a manual pause across an operating-system reduced-motion preference change.
- Animation work only during entrance, gaze adjustment or a blink; suspension offscreen and in hidden tabs.
- Native document scrolling and anchor navigation.
- A native Index dialog with keyboard focus, Escape handling and destination focus.
- A native Focus range control that changes the original silver-line drawing by pointer, touch or keyboard.
- Static SVG artwork and usable content when JavaScript, storage or artwork loading fails.
- Conditional project exhibit routes and navigation for verified published entries only.

## Verification and visual evidence

The original implementation and lockfile were recovered intact after a workspace interruption. Fresh browser evidence was regenerated in GitHub Actions rather than relying on inaccessible local files.

- [Fresh evidence run 46859102919](https://github.com/Rakshak-D/portfolio/actions/runs/46859102919), application source `9de8c212408d349942e811d34dc38bf4de3a9c45`.
- [Normal verification run 46859103043](https://github.com/Rakshak-D/portfolio/actions/runs/46859103043).
- Final deployed-source checks: [46860002408](https://github.com/Rakshak-D/portfolio/actions/runs/46860002408) and [46860129404](https://github.com/Rakshak-D/portfolio/actions/runs/46860129404), both successful for `f36c76`.
- [Committed evidence](https://github.com/Rakshak-D/portfolio/tree/98381484cc96637a350f7eb5c1d0446108efb2cd/docs/evidence/rylix) and [downloadable run artifact](https://github.com/Rakshak-D/portfolio/actions/runs/46859102919/artifacts/15593331931).

Results:

| Check | Result |
| --- | --- |
| Astro / TypeScript | Zero errors or warnings |
| Publication tests | 6 passed |
| Browser tests | 19 passed; no skips, failures or retries in the fresh capture run |
| Automated accessibility | 5 actual axe scans; zero violations reported |
| Browser faults in review | Zero |
| Representative viewports | 360×844, 390×844, 768×1024, 1366×900, 1920×1080 |
| Browser | Chromium 156.0.8078.4 in the fresh cloud run |
| Evidence | 29 application PNGs, 6 concept-study PNGs, JSON results and a real browser video |

Browser checks cover first and returning visits, eye motion, pause persistence, offscreen suspension, Index keyboard behavior, scrolling and history, touch/range behavior, reduced motion, blocked storage, no JavaScript, failed artwork or motion-module loading, draft routes, overflow and browser errors. Tests derive published exhibits from the catalogue instead of assuming that it is permanently empty.

The fresh final desktop, mobile and light-study screenshots were inspected again during release documentation. These are captures of the real production build served in the cloud test environment, not hosted Vercel screenshots. The [browser tour](https://github.com/Rakshak-D/portfolio/blob/98381484cc96637a350f7eb5c1d0446108efb2cd/docs/evidence/rylix/world-tour.webm) records actual browser interaction; its duration was not separately measured.

### Protected hosted inspection

A live browser reached the protected production deployment through authorized temporary access. It observed the detailed eye pair and identity, repeated pointer tracking, the light study, Index opening and Escape closing, Contact and Back to eyes, and the motion control changing to Enable motion while tracking stopped. No public project placeholders were observed.

This inspection did **not** establish hosted idle blinking, returning-visit persistence or mobile layout. Its first pass did not locate the Focus control in the viewport. The targeted follow-up stayed with the exact authorized deployment URL but repeatedly encountered Vercel login before application content. It therefore supplied no additional behavioral evidence and does not establish a defect. The Focus control and persistence passed the cloud application tests; anonymous hosted confirmation remains outstanding.

### Performance

The cold local mobile lab recorded LCP **884 ms**, CLS **0.000771**, and no observed long tasks, at 390×844 with 4× CPU slowdown, 1.6 Mbps download and 150 ms latency. This is a controlled local-build observation, not production field data or a Lighthouse score.

The main motion module is 5,459 bytes, approximately 2,245 bytes gzip. The optimized original iris is 90,758 bytes. The application uses Astro, TypeScript, CSS and SVG with self-hosted fonts, no React runtime, WebGL, inference backend or paid runtime API.

Automated axe and Chromium emulation do not establish complete accessibility conformance or replace physical-device, Safari, Firefox and assistive-technology testing. See [CLOUD_VERIFICATION.md](CLOUD_VERIFICATION.md) for the fresh measurement context.

## Project publication

All three permitted projects remain unpublished:

| Project | Publication requirement |
| --- | --- |
| RAG-PDF | Verify the intended updated release and only demonstrate capabilities supported by that version. |
| SEO-Sensei | Complete the planned improvements and release gates, then verify the actual application. |
| Dock | Complete and verify the intended assistant/agent product before presenting it. |

No unrelated older project, fictional screenshot or fabricated demonstration was substituted. Draft titles, routes and private review metadata are excluded from the generated public application.

Follow [ADDING_PROJECTS.md](ADDING_PROJECTS.md): verify an actual project commit, capture genuine media, include its provenance, complete the published content record, set its order, run the publication/build/browser checks, review the exhibit, merge and deploy the intended source SHA. The shared exhibit system does not require rewriting the animation code.

## Cleanup and recovery

The replacement removes **411 legacy paths**, containing 44,848,643 bytes (42.77 MiB) of baseline file contents. Removed material includes the obsolete React frontend, old routes and project content, superseded styles and scripts, unused artwork and fonts, earlier tests and outdated generated evidence. `src/pages/index.astro` was rewritten at its existing path and is not counted as deleted. The complete list is in [CLEANUP.md](CLEANUP.md).

The original checkpoint retains the removed contents in Git history. No history was rewritten or force-pushed. The temporary write-capable evidence-capture workflow and summary script were removed from the release; the normal verification workflow remains.

Independent remote work was preserved, including `redesign/afterimage-2026-12-02` and `checkpoint/rylix-artwork-2026-12-02`. Work existing only on another local machine was inaccessible and is not claimed to have been inspected or protected by a local backup.

**No completed Vercel deployments were deleted.** The exposed tools cannot delete completed deployments, and cancellation cannot remove READY or ERROR deployments. There was no authenticated Vercel management browser profile available. Deleting the project would be an inappropriate substitute.

Preserved deployment history:

- New active production: `dpl_J57GFKFsvMP1JKLuU8BJds8bmFem`.
- Historical READY preview: `dpl_HAcD8QCVk6N5hnFwaxCh42c7wNb5`. It has no verified source SHA and is a recovery reference, not a tested one-click production rollback.
- Independent-work READY preview: `dpl_4AeRyAuCfKkVi2Haa7iytzHYfhgj`, associated with the other redesign branch; it was not classified as disposable.
- Old failed production: `dpl_9kyy8yEhYrepYa2qGi4f8Kf5pWfD`; deletion was unavailable.

Existing project identity, aliases, domains and environment settings were retained.

## Remaining launch work

1. Obtain explicit approval for changing only this project's protection to Standard (`all_except_custom_domains`), making its production domain public while retaining preview protection.
2. Confirm the active production deployment still identifies `f36c76`, apply that approved protection setting, then run anonymous production browser verification.
3. Review the actual hosted Focus control at desktop and mobile sizes, first/returning visits, full browser checks and the production revision before reporting public launch complete.
4. Delete genuinely superseded completed deployments only when an appropriate project-scoped deletion capability is available; preserve active production and recovery history.

A prepared, unexecuted audit exists at `prepared/rylix-public-verification`, commit `41f30e4b8b5aba69286645071dd32496e23e2287`. Creating the specific trigger branch `verification/rylix-production-2026-12-02` at that commit will run anonymous revision assertions, the 19 browser checks, accessibility scans, recording and targeted Focus viewport checks against the actual production URL. **It must only run after the protection change is approved and applied.** Its evidence writes are confined to that audit branch. No anonymous-production success is claimed now.

The existing Vercel project is not connected for automatic Git deployments. Pushing `main` alone does not publish. The connector can deploy an exact Git source but cannot establish an ongoing Git connection for this existing project. Future automatic deployment requires the existing project's Settings → Git to connect this repository and select `main`; a new project or domain replacement is unnecessary.
