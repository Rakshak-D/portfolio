# M9-0 tooling inventory

These scripts support the local M9-0 foundation review. They are not application runtime code, are not wired into `package.json`, and use only dependencies already present in the repository (`@playwright/test`, `postcss`, and Node built-ins).

| File | Purpose | Type / future use | Output and safety |
| --- | --- | --- | --- |
| `m9-0-capture.mjs` | Bounded final-state capture of the homepage, four case studies, Work state, keyboard focus, favicon, hero geometry, CLS, bundle sizes, and one short touch recording. | M9-0 one-off capture; retain as a repeatable audit tool. | Requires a fresh `M9_OUTPUT_DIR` direct child of `docs/portfolio/evidence/m9-0/`; has a fixed route/viewport matrix; removes its reserved run directory on failure and closes Chromium. |
| `m9-0-compare.mjs` | Compares computed styles, geometry, overflow, fonts and CLS between baseline and candidate preview URLs for five routes × five viewports. | M9-0 one-off comparison; useful for later foundation regression checks. | Requires a fresh `M9_OUTPUT_DIR`; writes two JSON summaries only; closes contexts and Chromium, discarding partial output on failure. |
| `m9-0-helpers.test.ts` | Tests motion preference, idle visibility, storage fallback, token values and project count. | Reusable regression tests; retain. | No files written. Run with the Node type-stripping command below. |
| `m9-0-motion-css.test.ts` | Prevents new CSS layout-property animations outside three recorded M9-B exceptions. | Reusable regression test; retain. | No files written; uses the existing `postcss` dependency. |
| `m9-0-r6-diagnostic.mjs` | Repeats clean-home and Work-anchor CLS runs on main and M9-local, including reduced motion; records events, sources, state and screenshots. | Bounded diagnostic; retain because it reproduces the key R6 comparison. | Requires a fresh `M9_OUTPUT_DIR`; repetitions are limited to 1–5; closes contexts/browser and discards partial output on failure. |
| `m9-0-output.mjs` | Validates/reserves output directories and confines generated paths to one fresh evidence run. | Shared tooling utility; retain. | Requires output to be a new direct child of the M9-0 evidence root; existing directories are rejected to prevent overwrite. |
| `m9-0-tooling.test.mjs` | Exercises output-path containment and verifies an existing retained evidence directory is refused. | Reusable safety tests; retain. | No output files written. |
| `m9-0-evidence-links.mjs` | Checks Markdown local links under M9-0 evidence and design proofs. | Reusable evidence-integrity check; retain. | Read-only; reports unresolved or out-of-repository targets and exits nonzero. |
| `m9-0-evidence-links.test.mjs` | Checks local-link extraction and ignores external/in-page links. | Reusable safety test; retain. | No files written. |

## Commands

Run the helper/CSS/safety tests:

```powershell
node --experimental-strip-types --test scripts/m9-0-helpers.test.ts scripts/m9-0-motion-css.test.ts scripts/m9-0-tooling.test.mjs scripts/m9-0-evidence-links.test.mjs
```

Check retained evidence references:

```powershell
node scripts/m9-0-evidence-links.mjs
```

Before any capture tool, choose a new, unused direct-child output name. Existing output folders are never reused:

```powershell
$env:M9_OUTPUT_DIR = 'docs/portfolio/evidence/m9-0/review-capture'
$env:M9_PREVIEW_URL = 'http://127.0.0.1:4321'
node scripts/m9-0-capture.mjs
```

For baseline comparison, set `M9_BASELINE_URL` as well. The R6 diagnostic accepts `R6_VARIANT`, `R6_SCENARIO`, and `R6_REPETITIONS` (1–5). Outputs from a successful run are retained as evidence; partial output from a failed run is removed by the tool.

No script is run automatically by install, build or deployment commands. Do not use `git add -A`; select evidence and source paths explicitly when a later commit is authorized.
