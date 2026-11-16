# M9-0 — Press Room Foundation

**Foundation status: M90_PARTIAL.** The approved styling, motion helpers, interaction corrections and regression coverage are prepared for local integration. The original strict CLS and motion performance targets remain unmet; the verified Work-entry debt is deferred to M9-B and is not passed.

## Repository checkpoint

- Repository: Rakshak-D/portfolio (private).
- Branch: feat/m9-0-press-foundation.
- Base: 089ed859bcfdd77857683c263383e439aa44985c.
- PR #2 was merged to main at that SHA. The reviewed candidate and post-merge CI runs passed; see [main CI](https://github.com/Rakshak-D/portfolio/actions/runs/42849523793) and [development CI](https://github.com/Rakshak-D/portfolio/actions/runs/42850294881).
- The branch was at the verified base with no commits ahead when R10 began. This closeout creates two local commits only; neither is pushed. No deployment or publication is part of this milestone.

## Implemented foundation

- One shared token source retains the approved ink, paper, coral, lilac and mint colors; Bricolage Grotesque, Fraunces italic and IBM Plex Sans; easing and duration values. Existing font files, licenses, font-face definitions and swap behavior remain unchanged.
- Common case-study styling is shared across RAG-PDF, SEO-Sensei, AURA and Sentinel. Project accents, distinct layouts and copy remain project-specific.
- SSR-safe motion preference and idle-visibility helpers provide persisted user preference, OS reduced-motion handling, multi-subscriber observer cleanup and hidden/offscreen pausing. No new visible animation or control was added.
- The existing Explore Work CTA remains integrated into its poster. It is the only poster-child clearance exception. Other sampled hero text/control gaps remain at least 24px; minimum recorded interaction gap is 26.35px. No horizontal overflow was observed at the five required viewports.
- The 320px approved hero statement is five lines. Touch dragging, tap activation, vertical scrolling, Escape focus restoration and compact mobile navigation retain regression coverage.
- Featured count comes from project data. Sentinel remains secondary. The RD favicon is original and dependency-free.
- All five routes build with noindex, nofollow, noarchive for robots and googlebot. Project claims, contact destinations and résumé state were unchanged.

## Visual evidence

The baseline and final captures below are existing canonical screenshots, not newly generated for closeout.

| Viewport | Baseline | Final |
| --- | --- | --- |
| 1440 × 900 | [Before](before/home/home-1440x900-normal.png) | [After](after/home/home-1440x900-normal.png) |
| 1024 × 768 | [Before](before/home/home-1024x768-normal.png) | [After](after/home/home-1024x768-normal.png) |
| 768 × 1024 | [Before](before/home/home-768x1024-normal.png) | [After](after/home/home-768x1024-normal.png) |
| 390 × 844 | [Before](before/home/home-390x844-normal.png) | [After](after/home/home-390x844-normal.png) |
| 320 × 844 | [Before](before/home/home-320x844-normal.png) | [After, R2-approved](r2/after/settled/home/identity-320x844-normal.png) |

Representative reduced-motion captures: [desktop Work](r2/after/home/work-1440x900-reduce.png) and [320px Work](r2/after/home/work-320x844-reduce.png). Five-viewport hero bounds and interaction measurements are in [hero-clearance-interactions.json](after/reports/hero-clearance-interactions.json).

## Verification

| Check | Result |
| --- | --- |
| Astro check | Passed, 30 files, zero diagnostics. |
| Production build | Passed; exactly five static routes listed above. |
| Chromium Playwright | 97/97 passed, two workers, zero retries. |
| Helper/CSS/tooling | 17/17 passed. Includes motion preference, shared observer lifecycle, CSS motion guard and evidence-tool checks. |
| Local evidence links | Passed for the current worktree. The committed report and its evidence links were separately checked against the planned Git tree before commit. |
| Robots metadata | All five built routes carry noindex, nofollow, noarchive. |
| Dependencies | None added; package manifest and lockfile unchanged. |
| Hero geometry | Five viewport sizes measured, including transformed poster bounds and interaction states. No horizontal overflow; minimum independent sampled gap 26.35px. |

The 320px final image uses the approved R2 capture; the earlier R1 320px capture is not represented as final. Test summaries are recorded here; the relevant test sources and scripts are included in the implementation commit.

## Bundle sizes

The existing Node gzip comparison against the exact main baseline is retained in [bundle-delta-r3.json](r3/after/performance/bundle-delta-r3.json): JavaScript +333 raw / +340 gzip bytes; CSS +1,596 raw / −373 gzip bytes. The added JavaScript remains below the 40 KB gzip budget. This measurement does not imply that the motion performance target passed.

## CLS and motion debt

**PRE-EXISTING — DEFERRED TO M9-B — NOT PASSED**

R6 used Chromium with a 412 × 823 mobile viewport, 4× CPU throttle and five fresh-context repetitions per scenario. Session-window CLS medians:

| Build / navigation | Median | Range |
| --- | ---: | ---: |
| Exact main, clean home | 0.00259923 | 0.00259923–0.00259923 |
| M9-0, clean home | 0.00259923 | 0.00259923–0.00259923 |
| Exact main, direct Work anchor | 0.29613335 | 0.29317259–0.29898999 |
| M9-0, direct Work anchor | 0.29628258 | 0.29351964–0.29710620 |
| Exact main, reduced-motion Work anchor | 0.25015679 | 0.23111336–0.25015679 |
| M9-0, reduced-motion Work anchor | 0.25015679 | 0.23111336–0.25015679 |

The large direct-anchor shift occurs on both builds and remains assigned to M9-B. The target remains CLS 0.000. Existing Work-entry motion measured about 16.7ms median and 33.3ms p95; the 60fps goal is not met. No new continuous animation was added. The 50fps floor for any new animation remains a requirement, not a measured pass.

Case-study font-load stress tests also produced nonzero shifts. Windows-only metric-adjusted fallback candidates were not portable across the checked font environments and were not integrated. Production font loading is unchanged.

## Lighthouse and open gates

One owner-reported Lighthouse 13.5.0 mobile Work-anchor run (2026-11-15) scored Performance 84, Accessibility 100, Best Practices 100, SEO 60, with CLS 0.2472458424700392. This was not a clean-home audit and was not independently reproduced. The SEO score is diagnostic; intentional noindex remains.

All release gates remain open: native browser zoom, real screen-reader traversal, personal and project contribution verification, current-source evidence checks, résumé approval, contact publication approval, hosting security review and explicit public-launch authorization. No gate was marked passed by this closeout.

## Cleanup and evidence boundaries

R8 removed 321 classified files and 18 empty directories; the recorded net scope reduction was 38,533,492 bytes. The second commit removes 74 byte-identical tracked duplicate paths with retained canonical replacements; the three edited historical evidence references point to verified peers. The full R9 matrix and cleanup inventory remain in a local-only report and are not part of this concise report.

Two removed, untracked R5 font-matrix snapshots differed from the retained matrix hashes. Their row-level equivalence cannot be verified after deletion; the canonical matrices and R5 conclusion remain. This evidence limitation is retained explicitly.

The committed evidence package is 15 files totaling 889,923 bytes, including this report. It contains the ten before/after home captures, two reduced-motion examples, the five-viewport geometry JSON and the gzip comparison. The nine provenance-uncertain WebM files, the touch recording, raw diagnostics, experimental font matrices, ignored test output, local-only full report, cleanup manifest with local paths, and private workspace are excluded and preserved outside the commit. No external temporary folder was accessed in this closeout.

## Local commit boundary

Two local commits are prepared:

1. **Consolidate portfolio styles and motion helpers** — approved source, tests, favicon and continuing tooling. The one-off R4 font comparison and R6 accessibility-tree capture tools are excluded and retained locally.
2. **Organize portfolio evidence and remove duplicates** — 74 verified duplicate deletions, three historical reference updates, this concise report and its 14 selected evidence assets.

Both commits are local only. No remote push or PR is authorized.
