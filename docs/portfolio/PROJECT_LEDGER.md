# Project Ledger

## Repository and verified baseline

- GitHub repository: `Rakshak-D/portfolio`; origin: `https://github.com/Rakshak-D/portfolio.git`.
- Local path: `C:\RAKSHAK\MY CODE\portfolio`; default branch: `main`.
- At M1 start, fetched `origin`: `main` and `dev/portfolio` both pointed to verified baseline `c4208d8473a3ee86f1652a4ad1fe8e87ec35ac58`; no commits or work had been added since that baseline. Feature work is on `feat/m1-visual-proofs`, branched from `dev/portfolio` at that SHA.
- GitHub reported the repository public at initial inspection. It was restored to private under M0B's no-public-exposure instruction. Final visibility is private; GitHub Pages is disabled.
- Existing project files before M1 were only `.gitignore`, `README.md`, and this ledger. No inherited application or assets.

## Tooling and commands

- Static site: Astro `7.4.5`, output mode `static`.
- Runtime/package manager: Node `24.14.0` (Astro requires `>=22.23.4`); npm `11.12.1` with `package-lock.json`.
- Strict TypeScript: `6.0.3`; `@astrojs/check` `0.9.12`.
- Interactive islands: `@astrojs/react` `7.1.2`, React and React DOM `19.3.1`. React is used only for Framebreak's focused-preview state and Atlas selection/panning state.
- Browser verification: `@playwright/test` `1.64.1`, Chromium `156.0.8078.4`.
- Available commands: `npm run dev`, `npm run build`, `npm run preview`, `npm run check`, `npm run test:e2e`, and `npm run record:evidence`. No lint script is configured.
- Verified: `npm ci --no-audit --no-fund`; `npm run check` (0 errors, warnings, or hints); `npm run build` (all three static routes); `npm run test:e2e` (8 passing Chromium tests); `npm run record:evidence` (short interaction recording saved under the evidence directory).
- Browser checks covered 1440×900, 390×844, and 768×1024; no horizontal overflow or console exceptions were observed. Tests cover keyboard focus/Escape restoration, pointer panning, touch selection, reduced motion, and no-JavaScript reading paths.

## Application and visual proofs

- `/` is an internal design-review launcher, not a proposed public homepage.
- `/lab/framebreak` is the Framebreak / The Cut proof: monumental `Rakshak D` typography, the confirmed `Final-year B.E. AI/ML student` descriptor, a cobalt diagonal aperture, and an original SVG RAG-PDF design-only preview. Opening the preview expands the cut into a readable project state.
- `/lab/atlas` is the Kinetic Atlas proof: overlapping original SVG project posters, desktop pointer panning, poster/index selection, a focused preview, and a directly accessible index with a tap-first mobile layout.
- Shared identity and title data live in `src/data/portfolio.ts`. All poster art is original inline SVG authored in M1; no stock or external artwork is used.
- Both proof directions are for comparison only. Neither is visually approved, and the proposed combination remains unresolved pending independent review.

## M1B — visual refinement (approval pending)

- M1B started on `feat/m1-visual-proofs` at reviewed HEAD `bdccb8638e57f6349aa4ea1cb6fdcb404748cecb`. GitHub confirmed this repository is private during M1B verification.
- Framebreak now keeps the full identity in place while an irregular paper aperture expands from the name seam into original RAG-PDF poster art. Its mobile composition shortens the initial scene and fits the complete focused artwork and close control inside the canvas.
- Atlas posters use related crop lines, bands, and oversized project-title typography. Selecting a poster enlarges it in the field and shows matching artwork and title in the focused preview; its index remains directly accessible. Mobile places the index before the poster field and provides touch selection without dragging.
- M1A comparison: the earlier Framebreak read mainly as a large wordmark plus slash and a blue rectangle; M1B gives the slit a project-art clue and opens a paper crop while the name stays fixed. It still relies heavily on an oversized system-impact wordmark, and the tall slit may read as a graphic effect before a navigation model. M1A's Atlas posters were mostly geometric exercises; M1B adds distinct title-led compositions and a linked selected state. It still repeats band-and-title structures, and “Titles, in orbit.” plus the index/preview rail retain familiar portfolio-template cues.
- Review evidence: 12 initial/focused PNGs across 1440×900, 390×844, and 768×1024, two 1440×900 reduced-motion PNGs, and two Playwright Chromium transition recordings are in `docs/portfolio/evidence/m1b/`. M1A evidence remains in its original directory. The screenshots and recordings are review evidence, not design approval.
- M1B validation: `npm run check` (0 errors, warnings, or hints); `npm run build` (three static routes); `npm run test:e2e` (8 Chromium tests passed, including build, no-JavaScript navigation, keyboard/focus restoration, pointer and touch selection, reduced motion, viewport overflow, console exceptions, and screenshot capture); `npm run record:evidence` (both transition videos saved). No lint script is configured.
- Factual content remains unavailable: RAG-PDF, Sentinel, and SEO-Sensei are title-only design samples. Descriptions, contributions, technologies, metrics, dates, publication status, project URLs, résumé files, contact details, and supporting project evidence remain unverified. The proof graphics are original inline SVG authored in this repository; no supplied photo or public asset directory was found.
- Typographic treatment, aperture shape, poster hierarchy/overlap, and the future balance between spatial exploration and direct indexing still need independent review. No direction is approved.

## M1C — Framebreak / Atlas integration proof (review pending)

- M1C started from reviewed `feat/m1-visual-proofs` HEAD `829e871b06baa7801d84cd336e81e28de11d31c0`; `main` and `dev/portfolio` remained at the M0 baseline. The repository was private at the last verified GitHub inspection.
- `/lab/bridge` is an isolated integration experiment. The same RAG-PDF poster element and artwork begin cropped through the typographic identity aperture, release into the overlapping poster field, and remain identifiable in the selected-project state. The direct project index is always present; no project descriptions are implied.
- Provisional shared grammar: aubergine `#302337` and paper `#f1eadf` hold both identity and field, while coral `#cc665e` marks the cut and selection. Lilac `#d3bdec` carries selected-state information; existing poster artwork retains its original lilac, mint, coral, and small cobalt details. These choices test continuity only and are not approved tokens.
- Compared with M1B's separate routes, M1C feels more like one experience because RAG-PDF visibly travels from the identity cut into the field. The sequence is coherent as an experiment, but the wordmark-plus-poster aperture, familiar index rail, and selected preview still read like recognizable portfolio/gallery conventions; repeated title-band poster structures and tablet preview overlap remain visually generic or crowded. This is not a final unified visual direction.
- Bridge validation actually run: `npm run check` (0 errors, warnings, or hints); `npm run build` (four static routes); `npm run test:e2e` (14 Chromium tests passed, including pointer pan, touch/index selection, Enter-key aperture/project selection, visible keyboard focus, Escape focus restoration, no-JavaScript navigation, reduced-motion behavior, no overflow across all three review viewports/states, and no captured console exceptions); `npm run record:evidence` (actual Playwright walkthrough saved); `git diff --check` (clean). The existing M1A/M1B evidence was preserved; legacy visual checks now write only to ignored `test-results/`.
- Review evidence lives in `docs/portfolio/evidence/m1c/`: identity, field, focus, and reduced-motion captures at 1440×900, 390×844, and 768×1024; four browser frames during aperture release; and one transition walkthrough recording. The evidence is not approval.
- All project content beyond the three historical titles remains unverified, including descriptions, contributions, technologies, metrics, dates, publication status, and URLs. No résumé asset, contact details, or supporting project evidence is present in this repository; availability elsewhere is unverified.
- The M1C integration, palette, typography, poster treatment, focused-state overlap, and future relationship between direct indexing and spatial discovery await independent review. Neither standalone direction nor the integrated proof is approved; wait for explicit approval before M2.

## M2A — unified art-direction proof (review pending)

- Started from verified `feat/m1-visual-proofs` HEAD `97fe6f9b8b36c89aea5418b7b57683557de36037` on `feat/m2a-art-direction`. GitHub CLI verified `Rakshak-D/portfolio` is private and `main` is the default branch during this milestone; no `main`, `dev/portfolio`, or M1 branch was changed.
- Added isolated `/lab/unified`; `/lab/framebreak`, `/lab/atlas`, and `/lab/bridge` remain intact. The identity aperture releases the same RAG-PDF poster into a spatial set, and project selection enlarges the same poster into a title-led opening. A permanent index and title-only no-JavaScript navigation remain available.
- Trial palette: aubergine `#24162E`, paper `#F1ECE4`, coral `#FF7067`, lilac `#CAB0FA`, mint `#B6E7CC`. Local Bricolage Grotesque, Fraunces Italic, and IBM Plex Sans Latin WOFF2 subsets are licensed under SIL OFL 1.1; license texts are included in `public/fonts/`. Combined font data is about 199 KiB, uses `font-display: swap`, and only Bricolage is preloaded. No runtime or development dependency was added; the npm manifest adds only a recording command.
- `npm run check` passed (17 Astro files, 0 errors/warnings/hints). `npm run test:e2e` passed 21 Chromium tests and its production build generated all five static routes. Tests cover M1 and M2A keyboard/pointer/touch behavior, Escape/focus restoration, no-JavaScript paths, reduced motion, screenshots at 1440×900 / 768×1024 / 390×844, overflow, and console exceptions. `npm run record:m2a` saved a 1,074,841-byte Playwright walkthrough. `git diff --check` passes.
- Evidence is under `docs/portfolio/evidence/m2a/`: identity, field, and focus screenshots at each review viewport; reduced-motion equivalents for each state and viewport; five transition frames; and one browser recording. M1A/B/C evidence remains in its original directories.
- Compared with M1C, the poster language is more distinct: RAG-PDF recombines title fragments, Sentinel uses a focal ring, and SEO-Sensei uses stepped type. The reused RAG-PDF artwork makes the route feel connected across the three states. Remaining generic traits include the expected three-poster gallery plus bottom index, Sentinel's familiar target/ring motif, and an identity scene still led by an oversized name with one featured poster. The visual system is coherent enough to test, not settled or production-ready.
- Content remains title-only. Project descriptions, personal contributions, technologies, metrics, dates, publication status, and project URLs are unverified. Résumé files, contact details, and supporting project evidence remain unavailable in this repository and unverified elsewhere.
- Typography scale, poster artwork/motifs, palette, crop geometry, overlap, index treatment, motion timing, and mobile proportions await independent visual review. M2A is not visually or production approved.

## M2B — final unified art-direction refinement (review pending)

- Continued from `feat/m2a-art-direction` at `36d091ddd9aae554a4e55d9aa8578a059c8dafbc`; `git fetch origin` confirmed that the remote feature branch was synchronized before edits. GitHub CLI confirmed the repository remains private, with `main` as the default branch. No other branch was modified.
- Refined `/lab/unified` only. The same RAG-PDF artwork now begins in a D-shaped crop aligned to the responsive identity glyph, then releases into the rectangular poster in the overlapping field. The selected poster remains the focus artwork, crossed by a large title strip with a separate design-only notice and return control. Sentinel's target motif was replaced with staggered title fragments. M1 proof routes and evidence were preserved.
- Mobile uses a smaller identity scale with a lower descriptor, a vertical three-poster field, and the persistent direct index. Focus keeps the poster/title overlap and places the notice and return control in a separate reading area. No new dependencies were added; `package.json` adds only the `record:m2b` script.
- `npm run check` passed (17 Astro files, 0 errors, warnings, or hints). `npm run build` passed with all five static routes. `npm run test:e2e` passed 21 Chromium tests after the final interaction/layout changes; coverage includes all M1/M2A routes plus unified pointer panning, index and keyboard selection, Escape/focus restoration, touch without dragging, no-JavaScript navigation, reduced motion, three viewports, overflow, and console exceptions. `node --check scripts/record-unified-m2b.mjs` passed. `npm run record:m2b` saved a 1,005,935-byte Playwright recording. `git diff --check` passed.
- Review captures live under `docs/portfolio/evidence/m2b/`: identity, field, and focused Sentinel states at 1440×900, 768×1024, and 390×844; reduced-motion equivalents at each size; five identity-to-field and five field-to-focus browser frames; and the pointer/keyboard walkthrough. The evidence index is `docs/portfolio/evidence/m2b/README.md`. M1A/B/C and M2A evidence remains unchanged.
- Compared with M2A, the identity cut reads more directly as the final D and the focused view now has a crossing editorial title band instead of a poster beside a conventional copy column. Sentinel has a title-led composition rather than a generic ring. Remaining familiar traits are the monumental wordmark, one featured project at identity, a three-poster collection, and its persistent index. The posters share colored typographic blocks; mobile has open background below the sparse identity/index content. This remains an experimental art-direction proof, not a production design.
- Content remains title-only. Project descriptions, personal contributions, technologies, metrics, dates, publication status, and URLs remain unverified. Résumé files, contact details, and supporting project evidence remain unavailable in this repository and unverified elsewhere. M2B is not visually or production approved; wait for independent GitHub review and explicit user approval.

## Identity and creative direction

- Public-facing name: Rakshak D. Confirmed descriptor: final-year B.E. AI/ML student. Rylix is optional secondary identity.
- Framebreak / The Cut (internal concept): monumental expressive typography; cropping, geometric apertures, and layout transformations; meaningful transitions between identity and project content.
- Kinetic Atlas (internal concept): spatial project discovery; overlapping editorial posters; playful exploration and selection; accessible index and deliberate mobile behavior.
- Approved creative foundation: Atlas-led spatial editorial exploration with Framebreak typography, cropping, and meaningful transformations into verified engineering case studies.
- Rejected: Signal Studio's beige ceramic machine, conventional SaaS layout, and decorative instrument metaphor.

## Content integrity and unresolved facts

- RAG-PDF, Sentinel, and SEO-Sensei are shown only as design-only project titles. Their descriptions, contributions, technologies, metrics, dates, publication status, and URLs are unverified.
- No résumé asset, contact details, project evidence, or asset provenance was present in the initial repository. Availability remains unverified.
- Do not invent achievements, contributions, stacks, metrics, dates, publication status, URLs, résumé assets, or contact details.
- The creative foundation is approved. The production homepage implementation and later M4 exploration remain subject to independent review.

## Milestones

M0 repository baseline → M1 comparable visual proofs (complete; foundation selected) → M2 unified visual foundation (approved) → M3 homepage (M3A implemented; review pending) → M4 spatial work exploration → M5 engineering case studies → M6 remaining portfolio functionality → M7 production QA and release.

Wait for independent GitHub and visual review of M3A before expanding into M4.

## M2C — approved unified visual foundation

- Continued on `feat/m2a-art-direction` from verified HEAD `40889c7c3eec6e00551a8f61d0d2f65e5bd553bc`; local branch and fetched `origin/feat/m2a-art-direction` matched before edits. The repository remained private. No other branch was changed.
- `/lab/unified` only: restored a substantial, solid `D` as part of the full `Rakshak D` identity at desktop, tablet, 390px, and 320px. The recognizable RAG-PDF poster is now a nearby interactive aperture and remains the same artwork through the existing field and focus states. M2B poster artwork and the identity → field → focus state model are retained. The narrow-mobile project index is stacked with tap targets of at least 48px. The focus header sits above the selected poster; the paper title band intersects its lower edge while the project title, design-only notice, and return control remain readable.
- No dependencies, fonts, palette, routes, project claims, or earlier proofs/evidence were changed. M3A approval selects this palette, typography, and crop/release/spatial hierarchy as the creative foundation; the M2C proof layout itself is not the production page. Familiar wordmark/gallery/index conventions persist.
- M2C checks: `npm run check`, `npm run build`, and `npm run test:e2e` (21 Chromium tests passed); `npm run record:m2c` saved a 1,029,403-byte Playwright recording; `git diff --check`; `node --check scripts/record-unified-m2c.mjs`. Evidence is in `docs/portfolio/evidence/m2c/`, including four viewports, identity/field/focus and reduced-motion states, ten transition frames, and the walkthrough.
- Project content remains title-only; descriptions, contributions, technologies, metrics, dates, publication status, and URLs are unverified. Résumé assets, email, phone, LinkedIn, and supporting project evidence are not present in this repository; availability elsewhere remains unverified. The creative foundation is approved; M2C is still only a proof.

## M3A — production homepage (review pending)

- Started from verified `feat/m2a-art-direction` HEAD `c9150a6f27ab7fb978c3242a9f89a44fb09c863c` on `feat/m3a-homepage`; the initial worktree was clean and the source branch matched origin. GitHub reported the repository private and Actions enabled.
- `/` is a noindex production shell with truthful title/description/social text and a semantic header. It contains the Rakshak D identity, confirmed descriptor, shared cropped RAG-PDF entrance, selectable overlapping Work preview, permanent project index, About section limited to confirmed interests, and Contact via the GitHub URL `https://github.com/Rakshak-D`, verified with the GitHub user API (login `Rakshak-D`, name `Rakshak D`). The former launcher moved to `/lab/`. `/lab/framebreak`, `/lab/atlas`, `/lab/bridge`, and `/lab/unified` remain available.
- Production content is separate from experimental design-only text. `ProjectPosterArtwork` is shared by `/` and `/lab/unified`; the same RAG-PDF SVG transitions between the identity aperture and the Work field. No dependencies or framework changes were made. No project claims or case-study links, résumé, email, phone, or LinkedIn were added.
- Local validation passed: `npm run check` (24 files; zero errors, warnings, or hints), `npm run build` (six static routes), and `npm run test:e2e` (28 Chromium tests, including the homepage and preserved proof routes). `node --check scripts/record-homepage-m3a.mjs` and `git diff --check` passed. `npm run record:m3a` saved a 936,309-byte Playwright walkthrough. Screenshots cover arrival, Work, and focus at 1440×900, 768×1024, 390×844, and 320×844, plus reduced-motion Work captures and five transition frames in `docs/portfolio/evidence/m3a/`.
- `.github/workflows/ci.yml` uses Node 24, npm 11.12.1, read-only repository permissions, `npm ci`, Astro check, build, Playwright Chromium system dependencies, and E2E tests. Repository Actions were enabled before the push; the workflow runs on pushes and pull requests.
- Content gaps remain: project descriptions, contributions, technologies, achievements, metrics, dates, publication state, and URLs are unverified; résumé availability and other contact channels remain unverified. Keep the site `noindex` until project evidence/content, personal contact decisions, factual review, and explicit release clearance are complete. M3A is not release-approved; await independent GitHub and visual review before M4.
