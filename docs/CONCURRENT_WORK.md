# Concurrent portfolio work — preserve

Observed on 2 December 2026 during release preparation. This record describes a separate remote branch and preview discovered while the current local implementation was on `redesign/rylix-afterimage`. The release owner reports that it did not create the separate deployment.

## Verified remote state

| Item | Observed value |
| --- | --- |
| Repository | `Rakshak-D/portfolio` |
| Separate branch | `redesign/afterimage-2026-12-02` |
| Commit | [`6a90edca5e736d5c463f6adfa4f9c9376dc16481`](https://github.com/Rakshak-D/portfolio/commit/6a90edca5e736d5c463f6adfa4f9c9376dc16481) |
| Sole parent | `572fd1c331850920efe3ecdec147e277f1d4213a` |
| Commit message | `Reinvent portfolio as RYLIX Afterimage; gate exhibit publication and verify motion` |
| Author / committer | `Rakshak D`; both timestamps `2026-12-02T07:46:36Z` / 13:16:36 IST |
| Tree | `7b6a0e6258c3759ded98126b62a2f19560b4cec5`; 17 files, recursive response not truncated |
| Vercel team | `team_bshlk83MUpxCCdXcELx6QhqS` / `31rakshak-1370` |
| Vercel project | `prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L` / `rakshak-portfolio-preview` |
| Preview deployment | `dpl_4AeRyAuCfKkVi2Haa7iytzHYfhgj`; `READY`; preview (`target: null`) |
| Created | `2026-12-02T07:46:48.109Z` / 13:16:48 IST |
| Recorded creator | Vercel username `31rakshak-1370`, UID `jLxJ2TMqFY901Kgg13rrS23O` |
| Preview URL | https://rakshak-portfolio-preview-2lavsl77u-31rakshak-1370.vercel.app |
| Branch alias | https://rakshak-portfolio-preview-git-redesign-af-aec1e9-31rakshak-1370.vercel.app |

The Vercel build log explicitly records cloning `github.com/Rakshak-D/portfolio`, branch `redesign/afterimage-2026-12-02`, commit `6a90edc`. It then runs `node build.mjs`, reports zero published exhibits, and completes deployment. GitHub comparison reports one commit ahead of the common baseline and none behind. Its changed-file response contains 300 entries and is not used as a complete deletion count.

GitHub `main` remained at `572fd1c331850920efe3ecdec147e277f1d4213a` when rechecked at approximately 08:10 UTC / 13:40 IST. Recheck immediately before integrating the current release; this observation is not a lock.

## Distinct implementation

This branch has a dependency-free static implementation: `site/index.html`, `site/motion.js`, `site/style.css`, a favicon and robots file, `build.mjs`, `content/projects.json`, publication tests, and two review documents. It removes the Astro application rather than sharing the current release's `src/` architecture. Its package is named `rylix-afterimage`, and its HTML source title is `RYLIX / Rakshak D`.

Source inspection found 520 client-generated SVG iris fibers, an Archive section with no published exhibits, a contour photogram, and a contact footer. It keeps RAG-PDF, SEO-Sensei and Dock unpublished. Its review document describes offline Chromium fixtures and explicitly distinguishes those checks from HTTP deployment verification. These are observations of committed source and its documentation, not an independent visual approval of that implementation.

The deployment's metadata and build log identify its Git source. Its live HTML was not retrieved in this investigation: the public web-open attempt was inaccessible, and the deployment-files endpoint returned `404 File tree not found`. No protection setting was changed and no authenticated share URL was created for this read-only review.

## Preservation decision

**Preserve this branch, commit, preview, and its branch alias. Do not classify them as superseded or delete them as part of this release's cleanup.** They contain unique work and are separate from `redesign/rylix-afterimage`.

The commit author/committer fields and Vercel creator account do not establish which person, browser, device, agent, or conversation performed the work. Its origin remains unproven. No remote branch, deployment, project setting, or alias was modified during this investigation.

Evidence was read through GitHub commit/tree/file/branch/compare endpoints and Vercel deployment metadata/build-event endpoints, scoped to the repository and project above.
