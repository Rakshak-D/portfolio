> **Baseline document.** This describes the Kinetic Index build preserved on branch `kinetic-index-baseline` (tag `kinetic-index-qualified`). The current build is "Paper Trail"; see [REDESIGN.md](REDESIGN.md). Selectors, counts and file names below refer to the baseline.

# Kinetic Index • Release qualification

18 December 2026 · Windows · Node 24.14.0 · Astro 7.5.2

**GO for an owner-approved release.** No blocking local defect remains in the tested paths. Nothing was deployed. The local build intentionally requests no indexing. Before publishing, rebuild with the approved HTTPS origin using `npm.cmd run build -- --site <origin>` and serve only `dist/` at the domain root. The reserved example origin was tested in an isolated directory. Never publish that test directory.

## Confirmed corrections

| Finding and change | Before | After |
| --- | --- | --- |
| The 37-liter answer showed the 184-watt application capture. All three choices now synchronize the headline, evidence and citation in the page and notes. Only the first uses a recorded answer. The others show excerpts rendered from the source PDF. | [Reader](output/playwright/release/before/1440-rag.png) | [Reader](output/playwright/release/after/1440-rag.png) |
| The opening hid the beta and local-engine requirement. Both are visible now. A direct résumé shortcut replaces the header GitHub link. GitHub remains in About, contact and project links. | [Opening](output/playwright/release/before/1440-home.png) | [Opening](output/playwright/release/after/1440-home.png) |
| The AURA screenshot shrank conversation text to a few pixels on phones. A CSS crop enlarges the original conversation, with access to the full archived image. | [Phone](output/playwright/release/before/390-aura.png) | [Phone](output/playwright/release/after/390-aura.png) |
| The short landscape opening now keeps the beta status, project and reader together. | [Landscape](output/playwright/release/before/667-home.png) | [Landscape](output/playwright/release/after/667-home.png) |

- Project selection overwrote navigation history. Distinct jumps now add entries. Back and Forward restored the expected sections in three engines. A wheel interruption previously finished the jump at 1,800 px. It stopped partway at 623 px on retest.
- Firefox and WebKit left focus under fixed bars. The correction scrolls by the obscured distance, skips pointer presses and respects the sticky dialog header. [Initial sweep](output/playwright/release/logs/initial-focus.txt) · [Final sweep](output/playwright/release/logs/cross.txt)
- Skills now distinguish hands-on work, exposure and foundations. Slate and Punctum have separate dates. The approved résumé supports the team roles and ongoing RAG work. Repository evidence supports the additional Slate and Punctum entries. AURA remains archived, Slate credits SixSeven and SEO uses measured example findings. Research metrics were not reproduced.
- Kept the aperture, project environments and Ember palette. Avoided redundant scroll style writes and added recovery links for missing images. [Desktop overview](output/playwright/release/after/1440-full-s.png) · [Phone overview](output/playwright/release/after/390-full-s.png) · [Social preview](public/kinetic-index.png)

## Checks executed

| Command | Result |
| --- | --- |
| `npm.cmd run build` and `npm.cmd run check` | [Static build](output/playwright/release/logs/build.txt) passed. [20 files](output/playwright/release/logs/check.txt) with zero errors, warnings or hints. |
| `npm.cmd ls svgo css-what` and `npm.cmd audit` | [Zero known vulnerabilities](output/playwright/release/logs/dependencies.txt). The four earlier moderate entries shared the SVGO selector dependency. The existing scoped override resolves 8.1.0. SVG selector optimization passed without a downgrade. |
| `npm.cmd test` | [Chrome suite](output/playwright/release/logs/regression.txt) passed. All five projects, dialogs, focus return, axe scans, rapid keys, touch swipe, drag, examples and reduced motion. No violations in scanned states. |
| `npx.cmd --no-install playwright install firefox webkit` and `node output/playwright/release/cross.mjs` | Chrome 159, Firefox 162 and WebKit 27.2 passed history, citations and geometry at 1440×900, 1024×640, 820×1180, 667×375, 390×844 and 320×568. No eligible focused control was covered. Controls taller than the reading area require scrolling. |
| `node output/playwright/release/qual.mjs` | [Runtime checks](output/playwright/release/logs/runtime.txt) passed for reversal, cancelled drag, wheel interruption, skip link, dialog semantics, 13 local paths and all five examples with external requests and screenshot assets blocked. |
| `python output/playwright/release/assets.py` | [20-file allowlist](output/playwright/release/logs/assets.txt), font OFL notices, document comparison, sensitive text and image metadata checks passed. The approved public PDF excludes the contact line and retains nine HTTPS links. Its sole attachment is C2PA provenance. No private source files, access keys, caches or audit dependencies found. |
| `npm.cmd run build -- --site https://portfolio.example --outDir ./output/playwright/release/host-check` and `node output/playwright/release/meta.mjs` | [Metadata checks](output/playwright/release/logs/metadata.txt) passed for both modes. Verified absolute canonical and social URLs, robots directives, favicon decoding, 1200×630 preview and 66 landscape Tab steps. |

**Measured locally.** Static output totals 1,648,393 bytes including the résumé and sharing image. The JS bundle is 8,518 bytes. Three fresh Chrome contexts per viewport on loopback reported seven initial requests, 188,063 encoded body bytes, zero external requests and no running animations at 2.1 seconds. Median FCP and LCP were both 540 ms at 1440×900 and 476 ms at 390×844. Maximum observed initial layout shift sum was 0.00031 and 0 respectively. These figures exclude hosting and real network latency.

**External limits.** [Browser link checks](output/playwright/release/logs/links.txt) reached all five repositories and release pages. RAG opened disconnected as expected. SEO returned 503 on wake and [200 on retry](output/playwright/release/logs/seo-retry.txt). Credly loaded. LinkedIn gated access, DataCamp challenged automation and NPTEL returned landing titles only. No physical devices, Safari app, spoken screen reader, public crawler, production headers or fresh model inference were tested.
