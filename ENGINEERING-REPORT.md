# Paper Trail V3 Alive · engineering qualification

Local review for Rakshak D, 21 December 2026. No external changes were made.

## Baseline and scope

The checkout started clean on `paper-trail-v3-alive`. HEAD and `recovery/paper-trail-design-complete-c495a56` both resolved to `c495a5651892adee664d5db2a0bcd9a267ac4001`. Its parent was `e8a293c869adb2957479feb7429f66b2538d5321`. The design-freeze ZIP passed its integrity check. The reference build came from the frozen Git objects, with separate build output. No reset, history replacement, remote, merge, registration or deployment was used.

[DESIGN-HANDOFF.md](DESIGN-HANDOFF.md), [DESIGN.md](DESIGN.md), the review package's tests and collision results, preceding performance reports, scripts, résumé variants and release instructions were reviewed first. Earlier results describe different builds and machine conditions. This report supersedes earlier release claims for the current tree. The review archive's COMMITS.txt records the final documentation commit, independent publication root and tree IDs.

## Changes and reasons

- **Startup and drawing.** Profiling the original with Chrome DevTools showed a synchronous layout cost during module evaluation, a burst of seven title rasters and hero work after fonts resolved, and a redundant hero resize. The heavy samples included hole punching, hero and title layouts and the paper track. An early instrumented run showed 149 ms in forced style/layout during a 750 ms module task and 484 ms in the font callback. These are diagnostic samples under load. A trial with timer-spaced painting still created long tasks far down the page. The final code measures every ink-bound box together, writes the heights together and prepares each raster as it approaches the viewport. The visibility observer and pointer press can prepare it immediately. Unchanged hero geometry skips re-layout. Guide paths are cached per geometry, title multipliers are reused, and pointer coordinates are resolved at frame time. The existing gradient cache, paper detail, effects and motion budgets remain. No CSS changed.
- **Activity and lifecycle.** Idle imports now mount one at a time. Intent or deep navigation can still mount everything. Both pending and in-flight work, font readiness and layout frames are accounted for. The commit chart, labs and Chad remain interactive and use their existing lifecycles. No new runtime library, font, third-party request or tracking was introduced. The measured costs did not justify replacing the chart, eliminating motion or changing preload choices. Garbage collection was present in the CPU sample. Heap deltas include new labs and canvas state, so they are not a leak diagnosis.
- **Navigation.** The reading line remains 40% down the viewport. A new title below it can correctly coexist with the previous label. Observing individual chapter sizes addresses movement even when total page height is unchanged. A newer request or touch/wheel input supersedes a pending jump. Malformed URL fragments cannot throw during navigation. The former Firefox 320px check sampled a long smooth jump at a fixed 1600 ms, irrespective of scrolling or late mounting. It now waits for Slate, its hash and a stable position, retaining the strict absolute offset below 160px. The historical 163px frame has no trace establishing one unique cause.
- **Sources and search.** Each note pass measures obstacles and existing notes before changing classes. Passes converge because a conflicting note moves inline at most once per pass sequence. Chapter, lab and figure resizing trigger a new measurement. Duplicate citations now resolve the actual target's mode. Search waits for mounts and reveals a folded match.
- **Mobile and keyboard.** The teaser button carries its project name and introduction. Clipped controls remain inert. Keyboard opening moves focus into the demonstration. The footer offers touch, pointer and arrow instructions, preserves punch progress across redraws and keeps the selected column visible with arrows, Home and End. Tapping a partly visible column uses the same reveal logic. No vertical gesture is cancelled.
- **Verification infrastructure.** Position sweeps use instant steps so a new request cannot cancel a pending smooth scroll before a chapter is visited. Rendered-contrast sampling decodes viewport-sized normal and text-hidden captures in Node, avoiding repeated base64 copies in the browser. Sharp was already locked by Astro and is now a direct development dependency. Native engine launch failures propagate. The lab audit includes NORTH POLE and the current Slate controls. A passing local run does not establish why a previous process crashed.

## Matched performance

Chrome 159, 1440 × 900, loopback Astro previews, identical dependencies, no CPU or network throttle. Three alternating reference/current pairs on the same Windows machine. Each process ran `node tests/perf/profile.mjs 1` with RAW enabled and a fresh context per cold or primed navigation. The reference and candidate were verified by bundle name. The temporary reference served only frozen output, with a single browser engine running at any time. Sizes are KiB as reported by CDP. Blocking time here sums each long task's excess over 50 ms through 2.5 s after load. It is a local diagnostic, not a Lighthouse or field score. Main-thread percentages are shares of one core. Browser CPU across processes can exceed 100%.

Medians with observed min–max follow. Raw samples are in the review archive.

| Metric | c495a56 | Current |
| --- | ---: | ---: |
| cold DOMContentLoaded ms | 956.3 (934.9–1015.8) | 377.5 (315.2–399.4) |
| cold load ms | 1008.5 (958.7–1018.4) | 386.3 (318–415.3) |
| cold LCP ms | 1540 (1532–1564) | 1348 (1200–1572) |
| cold CLS | 0.00127 (0.00127–0.00127) | 0 (0–0) |
| cold long tasks | 5 (4–6) | 5 (3–5) |
| cold TBT ms | 1695 (1692–1696) | 923 (656–1043) |
| transfer total KiB | 157.79 (157.79–157.79) | 158.88 (158.88–158.88) |
| JS transferred KiB | 53.42 (53.42–53.42) | 54.51 (54.51–54.51) |
| JS decoded KiB | 135.43 (135.43–135.43) | 137.97 (137.97–137.97) |
| CSS transferred KiB | 16.87 (16.87–16.87) | 16.87 (16.87–16.87) |
| fonts KiB | 86.46 (86.46–86.46) | 86.46 (86.46–86.46) |
| images KiB | 1.04 (1.04–1.04) | 1.04 (1.04–1.04) |
| warm DOMContentLoaded ms | 160.3 (159.8–170.5) | 147.8 (110.3–160.4) |
| warm load ms | 163.6 (162–172.3) | 149.1 (113–163.5) |
| warm LCP ms | 236 (192–244) | 180 (180–188) |
| warm CLS | 0.00127 (0.00127–0.01233) | 0.01233 (0.00127–0.01233) |
| warm long tasks | 4 (4–4) | 2 (2–2) |
| warm TBT ms | 389 (294–422) | 28 (24–55) |
| Scroll frames over 33 ms (%) | 11.15 (10.44–11.15) | 14.14 (12.03–14.39) |
| Worst scroll frame (ms) | 145.6 (138.8–152.6) | 145.7 (145.6–145.8) |
| pointer at rest on a title (main %) | 9.74 (9.22–10.86) | 9.65 (9.26–10.81) |
| pointer at rest on a title (CPU %) | 43.39 (39.16–51.16) | 41.4 (40.4–50.36) |
| pointer moving over a title (main %) | 24.72 (24.33–24.85) | 24.15 (23.87–25.2) |
| pointer moving over a title (CPU %) | 112.31 (112.13–113.07) | 112.52 (111.18–113.41) |
| idle, pointer outside the roll (main %) | 12.83 (12.74–15.33) | 14.86 (14.12–15.55) |
| JS heap growth after 3 sweeps MiB | 6.2 (3.41–10.29) | 0.37 (-1.68–0.87) |
| Tab switch rAF callbacks in 2.5 s | 2 (2–2) | 2 (2–2) |

- Cold blocking fell 45.5% and warm blocking fell 92.8%. Median cold LCP improved by 192 ms, with overlapping ranges. JS rose 1.09 KiB. CSS and font transfers were unchanged. The startup bottleneck is smaller but remains material. The initial frozen run under different load gave 475 ms median cold blocking (280–1114) and 284 ms LCP. This variation is why the comparison uses interleaved pairs, not numbers from a different hour or fda072b.
- Warm CLS reached the same high value on both builds. To investigate the three-run median difference, six additional warm loads per build alternated order with layout-shift attribution. All six candidate loads and five reference loads recorded 0.00127. The remaining reference load recorded 0.01233 with track links moving into position. The smaller entry was a 1120 × 10 region at the fold. Across all nine warm loads per build each reached the higher value twice. There is no repeatable increase in this sample. Neither build guarantees zero movement.
- First traversal was more expensive in the candidate. The share of frames over 33 ms went up 2.99 percentage points. Deferring work moves some rasterization into the approach to a new chapter. Worst frame was essentially unchanged. Pointer CPU ranges overlap. An additional candidate-only seven-title probe averaged 24.2% main-thread use in motion. The idle sample rose. The measurements support a startup improvement, not a general scrolling or GPU speedup. Heap growth is a short observation affected by collection timing.
- A separate headless tab switch yielded two callbacks on both builds. A forced hidden-document lifecycle probe measured zero animation frames while hidden and resumed rendering after visibility restoration. The synthetic check is not an OS-level suspension test.

## Browser evidence and limits

The application revision is `17d28867d1fb9456ef012dd9750c5f158d2f8fff`. The expanded regression scripts are at `62e6d0396e66867903940f591e2fb64c55713371`. Runs used Node 24.14, Astro 7.5.2 and Playwright 1.66.1. Chrome 159.0.8154.112, Firefox 162.0.1 and WebKit 27.2 ran sequentially. The 16 GB laptop dipped below 600 MiB available during earlier tests. There were no concurrent browser suites or system setting changes. Rebuilds between isolated cases retained previously referenced chunks until the final clean build.

| Check | Observed result |
| --- | --- |
| Static build, Astro, dependencies | Preview and separate production builds. Astro summary 0 errors, 0 warnings, 13 hints including unused variables and test-only window properties. npm audit reported 0 known vulnerabilities. |
| `npm test` | 22/22 unit tests with REPOS_DIR, zero skips. 810 commits across 80 active days. 486/486 browser checks in 18 engine/viewport combinations plus fallback cases. All seven labs exercised, including search hits and misses, source jumps, repeated actions and keyboard control. |
| Accessibility | axe WCAG 2.0/2.1 A/AA and best-practice tags on desktop and phone in each engine. No reported violations. Chrome no-JS and forced-colour names at five widths, reduced motion, failure of capture images, delayed fonts, 150 ms latency, 200,000 bytes/s download, 94,000 bytes/s upload, direct Slate load, dynamic ledger and 13 width changes including orientation and breakpoints passed. |
| Tape and teasers | All 16 columns decoded by touch and keyboard per engine, one punch, five inert disclosures, focus transfer and orientation changes. A Chrome vertical touch sequence actually moved the page. No claim of native phone gesture verification. |
| Interactions | 5/5. At 1440px and 390px, 283 and 223 controls hit-tested at three heights, 223 and 171 focus stops. No occlusion, missing focus indicator or backwards jump. Chad avoided controls at 55/60/67/61 positions across desktop, 390px, 320px and landscape. Some links are smaller than the preferred 44px size. |
| Component probes | 30/30 Chad, 74/74 logo, 794/794 chart, 39/39 chapter and 381/381 title checks (127 Chrome, 254 Firefox and WebKit combined). Includes wheel direction changes, partial visibility, active states, history, hover and real clicks. |
| Layout | 11 Chrome widths clean, 10/10 deliberately broken fixtures detected. All 47 matrix configurations passed. 320–3440px including three short landscapes. Real Chrome zoom 67–200%. At 125% the 1440 and 1366 windows produced 1138 × 643 and 1078 × 538 CSS viewports. |
| Pixel clearance | 133 Chrome views at 19 sizes, plus 21 each Firefox and WebKit at 320 × 568, 390 × 844 and 1440 × 900. All 175 passed, including the 4px moving clearance guard. At 320px and 390px, Chrome prop maxima reached x=24 while the earliest ink was x=46 and x=47 respectively. |
| Local deployment | 38/38 checks. Default output 41 files. Production simulation 42 files, including sitemap. Public PDF byte equality, loaded fonts, security and cache policy, search interaction and 404 exercised. |
| Rendered appearance | 720 sampled positions and 168 lab states across the three engines. Zero reported visual problems, script errors or screenshot crashes on the final runs. Each engine completed desktop and phone stress sequences, delayed assets and reduced motion. Each used its own output directory. Alternate dimensions were isolated by context. |

**Investigation record.** A first supplementary Firefox capture timed out while the local build was being refreshed. It was inconclusive. In matched, stable builds three Firefox 320 × 640 jumps per version ended at 68px. A representative candidate sample went from 331px at 354 ms to 119px at 452 ms and 68px at 851 ms. The unchanged final tolerance is under 160px. Separately, the chapter test initially caught About with the correct label but an old URL. Redraws no longer postpone URL updates when position and chapter are unchanged. A repeated redraw test and a wheel-interrupted jump now exercise those paths. Early feature runs exposed a partially visible ninth Firefox column, WebKit choosing a different character during keyboard scrolling, and a delayed Slate load arriving in Punctum. Tape movement now requires a press or changed pointer coordinates. A pending initial anchor protects its fragment from early history replacement. The reflow detector now intersects text with the teaser's actual CSS clipping rectangle. Removing overflow protection in a separate negative test must expose the overlap.

**Visual review.** Compared 47 pairs of viewport captures at 1440 × 900 and 390 × 844 with reduced motion, seeded randomness, decoded images, settled fonts and matching chapter positions. Reviewed both sides of all seven contact sheets, including opened mobile teasers. Tall full-page images can repeat earlier tiles on this device, so the review uses bounded captures. The labels report the percentage of pixels whose weighted absolute RGB difference exceeds 20, before JPEG scaling. There was no measured difference at that threshold in the hero or first four title views. Later differences followed the changed link rows and scroll-dependent feed perforations. For example, the desktop AURA and Slate differences were confined to x=135–142. The biggest difference was the desktop footer (3.976%) where the new instructions changed the final line wrap and end-of-page scroll limit. The longest mobile teaser explanations still fade into the disclosure by design. Opening restores the full controls. Typography, split titles, margins, props, demos, tickets, navigation, chart, Ask, sources and paper treatment retained their approved compositions. The stills do not establish frame-by-frame equivalence. Separate animation, hit and clearance tests cover motion.

**Not verified.** Physical iOS/Android devices, actual Safari, NVDA/Narrator speech, every zoom and display scaling combination, all timing races, long-duration memory behavior and field Core Web Vitals remain untested. Chrome zoom was verified through actual device-pixel ratios. Firefox and WebKit used resized CSS equivalents. No Windows setting was changed or used as proof of native 125% output.

## Public project checks

The GitHub repositories and release lists were read without changing project state. Each current head matched the activity dataset. Some artwork citations deliberately refer to earlier, immutable examples. The unit run with temporary, history-only public copies reproduced the underlying counts from all seven heads. The chart describes author-matched commits and merges from the recorded default branches, not a live activity feed.

| Project and checked revision | Result |
| --- | --- |
| [RAG-PDF](https://github.com/Rakshak-D/rag-pdf) · 4ebacc198 | [Beta](https://github.com/Rakshak-D/rag-pdf/releases/tag/v1.1.0-beta.1) marked prerelease, no attached binaries. [Reader](https://rag-pdf-rakshak.vercel.app/) needs a local engine. Research and product retrieval are separated in the résumé. No Windows or Android download claimed. |
| [NORTH POLE](https://github.com/Rakshak-D/NORTH-POLE) · 96ad74345 | [Deployment](https://north-pole-gift-foundry.vercel.app/) and [Devpost](https://devpost.com/software/north-pole-7928tg). Next.js, TypeScript, Zod, streamed JSON, configurable Gateway, Groq and Ollama paths. No live provider call, deployed secrets or quota use tested. No tagged GitHub release. |
| [CORTEX](https://github.com/Rakshak-D/CORTEX) · e5c01a453 | [Engineering record](https://github.com/Rakshak-D/CORTEX/blob/main/docs/ENGINEERING.md) supports exact arithmetic, constrained branch-and-bound, 450 seeded checks against exhaustive search, 500 evaluated plans and a 24.6/30 benchmark. Results were reviewed without rerunning private evaluation inputs. No GitHub release. |
| [SEO-Sensei](https://github.com/Rakshak-D/SEO-Sensei) · 0ede1f447 | [Web v2.0.2](https://github.com/Rakshak-D/SEO-Sensei/releases/tag/v2.0.2), [extension v2.0.1](https://github.com/Rakshak-D/SEO-Sensei/releases/tag/v2.0.1) and [recorded example](https://seo-sensei-rd.onrender.com/?crawl=example). The initial HTTP fetch took about 19 seconds. The link warns of delay. Local evidence remains usable during a cold start. No keep-alive or new crawl. |
| [Punctum](https://github.com/Rakshak-D/Punctum) · ece12472e | Stable [v1.0.1](https://github.com/Rakshak-D/Punctum/releases/tag/v1.0.1) and [direct APK](https://github.com/Rakshak-D/Punctum/releases/download/v1.0.1/Punctum-1.0.1.apk) now have separate links. The downloaded binary matched the published checksums and Android v2 signature. No installation. |
| [AURA](https://github.com/Rakshak-D/AURA) · 78ad0d6c4 | [Archive](https://github.com/Rakshak-D/AURA/releases/tag/v1.0.0-archive). Retired project. The local demonstration models its confirmation policy. |
| [Slate / SixSeven](https://github.com/Rakshak-D/SixSeven) · 182a9651d | Team project. The public author of [photo timestamps](https://github.com/Rakshak-D/SixSeven/commit/00015c3), [decision notes](https://github.com/Rakshak-D/SixSeven/commit/b974b5a) and [role checks](https://github.com/Rakshak-D/SixSeven/commit/d68c759) is Rakshak-D. No GitHub release. |

APK SHA-256 `b0b3f0133006e6a9f86b8be87483fe78cfad617ee0f1b53e090a6859cfb6e096`. Signer certificate SHA-256 `1f0a5985e00dc908df214f7a94e37d5fb3686fcb3a11416f0c29343304f8cad5` matched the public fingerprint using Android build-tools 37.0.0.

See the [résumé audit](resume/AUDIT.md) for original research roles, the owner-supplied podium results, credential checks, layout alternatives and extraction. The official Orchestrate certificate takes precedence over the inconsistent README denominator. The original master reports 50+ teams at HackAbhigna. The event month is independently corroborated. The résumé omits the team count pending an organizer breakdown. No ATS compatibility guarantee is made.

A link pass found 34 HTTP 200 responses across 35 destinations, including redirects. DataCamp returned an automated challenge. Devpost returned 200 to the link check but a 403 challenge in a fresh browser. The deployed NORTH POLE workshop and RAG-PDF reader UI returned 200. The Render example initially returned 200 and later began with HTTP 503. The browser subsequently displayed the Saltmarsh example, including 53 pages and 17 jobs. Treat the recorded link as cold-start sensitive. There was no keep-alive traffic. The supplied DataCamp certificate confirms the URL identifier even though its public verifier challenged both checks. No signed redirect parameters are included in the archive.

## Privacy and publication boundary

Read-only enumeration of all 33 commits and 304 distinct blobs at intake included PDF extraction, link annotations, paths, messages and author and committer addresses. Both roles used a non-noreply identity. The three flagged commits `7ec3ed7`, `5615ada` and `9a86511` are part of private development history. Earlier sources, a historical review archive, contact-specific generator code, commit text and the master pair extend the risk beyond those three hashes. The scan treats historical archives as unsafe without claiming to have decoded every embedded object. No configured remote, public profile repository matching the portfolio or public commit search hit for the three IDs was found. This cannot rule out forks, prior exposure, caches or private remotes. If an earlier copy was uploaded, investigate at that host before release.

New local commits use the public GitHub noreply identity at command scope. No global Git configuration changed. Private source, private PDF and previous references are ignored locally. The original materials and all recovery references are retained. Publish neither the development history nor any historical ZIP. Ignoring a file in the latest commit cannot remove it from its ancestors.

The publication procedure exports only tracked files at the reviewed tip into a new empty directory, initializes a separate repository and commits the same tree once. Check the tree ID, full object connectivity, one parentless reachable commit, no remotes, noreply metadata, credentials, contact values, PDFs, paths and build output before distribution. The archive's COMMITS.txt distinguishes the private lineage from that isolated root. The isolated repository is local. No website or repository was published. Treat secret matching as a bounded audit, not proof of absolute absence.

## Deployment and housekeeping

[DEPLOY.md](DEPLOY.md) records the current registration process. Neither `rakshak.is-a.dev` nor its www variant was confirmed owned. The registry file checks suggested availability at review time. There is no working www binding, so the speculative redirect was removed. No record values were guessed. Host and registry procedures, real Vercel response headers, TLS, domain ownership, search indexing and previews remain external gates.

The build reads one optional public origin. Leaving it unset gives the local noindex preview. Production qualification used a separate local output with the proposed HTTPS origin. Tests cover crawler files, canonical and absolute social fields, structured data, the share image, icons, 404, inline script hash, CSP, same-origin requests, loaded font faces and caching. The public PDF must be served inline with hourly revalidation and match the public source PDF. The Newsreader license replaces a stale DM Sans license. The remaining compiler hints were reviewed separately from the zero-error and zero-warning totals.

Nine duplicate raw video captures in scratch storage were removed after SHA-256 matching against retained named copies. The removed content totals 173,173,306 bytes (165.15 MiB). Another 79,500,521 bytes of temporary downloads, superseded captures, extracted text and compilation products created in this run were removed. Three interim build directories (8,688,734 bytes) were moved to the Windows Recycle Bin and independently verified there. Recycled bytes are excluded from reclaimed storage. The frozen build and small public history fixtures remain local for reproducibility. Allocated blocks and net system free space can differ. The design-freeze ZIP, historical evidence with unique provenance, artwork, certificates and original private sources were retained. Earlier review bundles remain local and are not clearance for redistribution. No Git pruning, toolchain or unrelated project cleanup was performed.

## Release decision

**Ready for independent review from the isolated snapshot. Hold publication.** Keep the owner’s development checkout private. The known external challenges, real-device checks, first-scroll cost and live hosting checks remain visible in the [release checklist](RELEASE-CHECKLIST.md). No approval to publish is implied.

## Reproduction

Use Node 24 and the pinned lockfile. Run `npm.cmd ci`, `npm.cmd run build`, then `npm.cmd run preview -- --host 127.0.0.1 --port 4322` with SITE_URL unset. In a second shell run `npm.cmd run check`, `npm.cmd test` and `npm.cmd audit`. The optional REPOS_DIR points to read-only public history copies pinned to the heads above. It is available locally at `output/qualification/fixture-history`. A clean public clone skips only the history reconstruction without those fixtures.

Run the standalone scripts one at a time. The browser set for Chad, titles and chart is `BROWSERS=chromium,firefox,webkit`. Run the layout detector normally and with `--fixtures`. The clearance test defaults to the entire Chrome matrix. For Firefox and WebKit set ENGINE to one engine and VP to `320x568,390x844,1440x900` for each extra pass. Clear both variables before the next test. Run `node tests/visual/audit.mjs output/audit-chromium chromium` and substitute firefox and webkit for both occurrences in their own runs. See [README](README.md) and the test file headers for individual probes. The evidence package includes machine-readable measurements, compact paired screenshots, test outputs and public résumé files. It deliberately excludes historical archives, raw browser profiles, credentials, local paths and the master pair.
