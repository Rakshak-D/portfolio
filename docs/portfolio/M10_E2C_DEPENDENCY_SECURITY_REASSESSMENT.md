# M10-E2C — Dependency Security Reassessment

**Review date:** 2026-11-22
**Repository:** `Rakshak-D/portfolio` (private)
**Branch:** `fix/m10-e2c-astro-advisory`
**Baseline:** `a01bf5c0e4aa2ebf12841d90c29e4104cb69e171`

This assessment supersedes the advisory-status portion of the historical [M10-E1 audit](M10_E1_RELEASE_GATE_AUDIT.md). It does not rewrite that audit's dated measurements or conclusions.

## Summary

- Updated the exact direct Astro dependency from `7.4.5` to `7.4.13`, the latest published `7.4.x` patch on the review date. This is above the `7.4.7` fix floor for the active Astro advisory.
- The current full and production-only npm audits report **zero findings** after the update. Before it, both reported one moderate Astro package record and no Picomatch records.
- GitHub withdrew the Picomatch GHSA on 2026-11-18 because the reported behavior was not a security issue. Picomatch remains in the dependency graph; it was not overridden, replaced, or updated for that withdrawn advisory.
- The portfolio uses static output and has no `@astrojs/node` adapter. The runtime conditions described by the Astro advisory were absent from the inspected project configuration; this update addresses the package's affected version range without claiming the portfolio was exploitable.
- `npm run check`, build, and the full Chromium suite passed. Building the same source with Astro 7.4.5 and 7.4.13 produced identical hashes for all 19 files under `dist/`.

## Baseline and toolchain

| Item | Before update | After update |
| --- | --- | --- |
| Git baseline | `a01bf5c0e4aa2ebf12841d90c29e4104cb69e171` | Same source baseline plus this scoped change |
| Node / npm | `v24.14.0` / `11.12.1` | `v24.14.0` / `11.12.1` |
| Astro direct dependency | `7.4.5` | `7.4.13` |
| `@astrojs/react` | `7.1.2` | `7.1.2` |
| React / React DOM | `19.3.1` / `19.3.1` | Unchanged |
| Root direct dependencies | Four | Same four; only Astro's exact version changed |

`astro@7.4.13` is the latest version returned for the `7.4` release line by npm on the review date. Its Node requirement (`>=22.23.4`) and npm requirement (`>=9.6.5`) are satisfied by the locked toolchain. `@astrojs/react@7.1.2` accepts React 19 and Vite `^8.3.4`; Astro 7.4.13 requires Vite `^8.3.8`, and the shared installed Vite is `8.3.8`. The integration exposes no Astro peer-version constraint. Check, build, and browser tests passed with this combination.

## Advisory reassessment

### Picomatch — withdrawn

GitHub's [GHSA-fc5q-39xc-vjpf](https://github.com/advisories/GHSA-fc5q-39xc-vjpf) page records an original **High** severity (CVSS 8.7), an affected range of `picomatch <=4.0.7`, and withdrawal on **2026-11-18**. The advisory now states it was withdrawn because the behavior is not a security issue. Its linked [maintainer discussion](https://github.com/micromatch/picomatch/pull/235) explains that glob patterns compile to regular expressions, the general star-height problem does not allow all patterns to be predicted, and the practical guidance is not to use problematic patterns or allow untrusted users to define regex/glob patterns.

The baseline dependency tree contains `picomatch@4.0.7` through Astro, Vite/tinyglobby, and `@astrojs/react` helper paths, plus `picomatch@2.3.2` through Astro → `unstorage` → `anymatch`. These are package instances, not distinct active advisories. The current `npm audit` and `npm audit --omit=dev` JSON contain no Picomatch record. No Picomatch version was changed by this update. No override, fork, replacement, or manual suppression was added.

The M10-E1 count of 13 high-severity package records is historical and must not be interpreted as 13 distinct current vulnerabilities. The current baseline npm audit contained one distinct active advisory/package record, for Astro.

### Astro — patched version selected

[GHSA-r3h5-4585-7x3w](https://github.com/advisories/GHSA-r3h5-4585-7x3w) remains a **Moderate** advisory (CVSS 6.3). It affects Astro `>=5.14.3` through `7.4.6`; the advisory identifies `7.4.7` as the first fixed release. It describes a file-read issue in the on-demand `/_image` endpoint when all specified conditions are present: the `@astrojs/node` adapter, on-demand rendering, a case-sensitive filesystem, and a neighboring directory whose name differs from the output directory only by letter case.

The baseline used direct production dependency `astro@7.4.5`, so npm reported one moderate record in both the full audit and the dev-omitted audit. However, `astro.config.mjs` sets `output: 'static'`, declares no adapter, and `npm ls @astrojs/node --all` returns an empty tree. The described on-demand endpoint conditions were therefore not present in the inspected portfolio build. This is an exposure-condition finding, not evidence that the portfolio had been exploitable.

The direct Astro dependency is now pinned to `7.4.13`. Official [Astro 7.4 release notes](https://github.com/withastro/astro/blob/main/packages/astro/CHANGELOG.md) show this as a patch release; the change is confined to the existing 7.4 line. The portfolio's five built HTML routes and their CSS/JavaScript assets were byte-identical between Astro 7.4.5 and 7.4.13 in the matched local build comparison.

## Audit results

Commands used with Node `v24.14.0` and npm `11.12.1`:

```sh
npm ci
npm ls --all
npm audit --json
npm audit --omit=dev --json
npm ls astro picomatch @astrojs/react --all
```

| Snapshot / command | Exit | Info | Low | Moderate | High | Critical | Total records |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline `npm ls --all` | 0 | — | — | — | — | — | Valid tree |
| Baseline `npm audit` | 1 | 0 | 0 | 1 | 0 | 0 | 1 (`astro`, GHSA-r3h5-4585-7x3w) |
| Baseline `npm audit --omit=dev` | 1 | 0 | 0 | 1 | 0 | 0 | 1 (`astro`, direct production dependency) |
| Updated `npm ci` | 0 | — | — | — | — | — | 0 reported by npm |
| Updated `npm ls --all` | 0 | — | — | — | — | — | Valid tree |
| Updated `npm audit` | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Updated `npm audit --omit=dev` | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

An npm audit exit of 1 on the baseline represents its single reported moderate record, not proof that all installed code was exploitable. After updating Astro, current npm metadata returns no audit findings. This result does not establish the absence of unknown vulnerabilities.

## Lockfile change review

Only the direct Astro version changed in `package.json`; no new direct dependency was added and no unrelated direct dependency was updated. The lockfile grew from 349 to 383 package entries: **36 added, 2 removed, and 49 existing entries changed version**. The complete path-level before/after package delta, including `dev` and `optional` flags, is retained in ignored local evidence at `playwright-report/m10-e2c-security/after/lockfile-package-delta.json`.

The lock changes follow Astro 7.4.13's published dependency metadata and compatible ranges. The main groups are:

- Astro compiler packages: `@astrojs/compiler-rs` and its platform binding family moved from `0.5.2` to `0.5.3`; `@astrojs/markdown-satteri` moved from `0.4.6` to `0.4.10`. Astro now resolves `@astrojs/runtime@0.1.2`, `@astrojs/vite-plugin-astro@0.1.3`, and scoped `@astrojs/internal-helpers@0.13.2` entries.
- Vite/Rolldown: shared `vite` moved from `8.3.5` to `8.3.8` to satisfy Astro's `^8.3.8` requirement; root `rolldown` moved from `1.2.16` to `1.2.19`, while Astro's `~1.3.2` range resolves a nested `rolldown@1.3.3`. The existing `@rolldown/binding-*` platform packages moved from `1.2.16` to `1.2.19`; Astro's nested `1.3.3` Rolldown adds its own platform bindings. WASI variants and their `@emnapi` / `@napi-rs/wasm-runtime` packages account for several optional lock records.
- Compiler and tokenizer platform records: the `@astrojs/compiler-binding` entry and ten target variants moved from `0.5.2` to `0.5.3`; nine existing `@bruits/satteri-*` targets moved from `0.10.5` to `0.11.7`, with Android and FreeBSD optional entries added. Added Astro graph entries also include `@oxc-project/types@0.159.0`, `mri@1.2.0`, and package-local WASI support packages. These target-specific records do not add new portfolio runtime features.
- Other resolved versions changed: `@clack/core` `1.5.1→1.6.0`, `@clack/prompts` `1.8.1→1.9.0`, `ci-info` `4.4.0→4.5.0`, `cookie` `2.0.1→2.0.2`, `neotraverse` `1.0.1→1.0.2`, `p-queue` `9.3.5→10.0.0` (Astro's declared range now requires `^10.0.0`), `satteri` `0.10.5→0.11.7`, `sisteransi` `1.0.5→2.0.0`, and `tinyps` `0.5.1→0.5.2`.
- Lock entries removed: `eventemitter3@5.0.4` and `p-timeout@7.0.2`. Astro's direct metadata also removes `clsx`, `common-ancestor-path`, and `yargs-parser`, and adds `mri@1.2.0`; where an old range is no longer declared but a resolved lock entry remains reachable elsewhere, it is retained by npm rather than forcibly pruned.

The optional platform packages are lockfile alternatives for supported targets; npm's clean install on this Windows environment installed 285 packages (286 audited). `@astrojs/react`, React, Playwright, TypeScript, Node, and npm were not changed as independent update targets. No Picomatch entry changed. The line-by-line delta at `playwright-report/m10-e2c-security/after/lockfile-package-delta.json` records each entry's exact path and before/after version.

## Build and regression verification

| Command / check | Result |
| --- | --- |
| `npm ci` | Passed on updated lockfile; 285 packages added, 286 audited, npm reported 0 vulnerabilities |
| `npm ls --all` | Passed, exit 0 |
| `npm audit --json` | Passed, exit 0; 0 findings |
| `npm audit --omit=dev --json` | Passed, exit 0; 0 findings |
| `npm ls astro picomatch @astrojs/react --all` | Passed; Astro `7.4.13`, React integration `7.1.2`, Picomatch `4.0.7` and `2.3.2` |
| `npm run check` | Passed; 36 Astro files, 0 errors, 0 warnings, 0 hints |
| `npm run build` | Passed; five static routes |
| `npm run test:e2e -- --workers=2 --retries=0` | Passed; 130/130 Chromium tests, zero retries |
| `git diff --check` | Passed |

For the generated-output comparison, the baseline and updated dependency installs built the same source. Both builds emitted 19 files. SHA-256 comparisons found **zero changed, added, or removed files** among the HTML, CSS, JavaScript, fonts, and other files under `dist/`. The final build emitted `/`, `/work/rag-pdf`, `/work/seo-sensei`, `/work/aura`, and `/work/sentinel`; all five retain `noindex, nofollow, noarchive`. The static site has no `@astrojs/node` installation or adapter. No route, visual, content, indexing, or hydration source was changed.

## Evidence and remaining work

Raw baseline/updated npm output, exit codes, lockfile delta, build manifests, and comparison output are retained locally under the ignored directory `playwright-report/m10-e2c-security/`; they are not production assets or proposed PR files. Playwright rewrote six of the eleven existing tracked M10-A screenshot files during capture. All eleven were restored byte-for-byte from SHA-256-verified local copies, and the prior ignored `test-results/.last-run.json` was restored after retaining the new run marker separately. The existing M10-E2B diagnostic evidence was not touched.

The historical M10-E1 Picomatch severity count should be read as a dated set of package records associated with the now-withdrawn GHSA, not as the current count of valid advisories. Continue routine audits against current advisory metadata. No Picomatch workaround is justified by this withdrawn GHSA. The Astro finding is resolved in the dependency tree; the advisory's specific endpoint exposure was not present in this static portfolio configuration. No broader dependency audit, deployment review, or launch gate is closed by this patch.
