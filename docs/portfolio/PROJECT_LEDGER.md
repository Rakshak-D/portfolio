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

## Identity and creative direction

- Public-facing name: Rakshak D. Confirmed descriptor: final-year B.E. AI/ML student. Rylix is optional secondary identity.
- Framebreak / The Cut (internal concept): monumental expressive typography; cropping, geometric apertures, and layout transformations; meaningful transitions between identity and project content.
- Kinetic Atlas (internal concept): spatial project discovery; overlapping editorial posters; playful exploration and selection; accessible index and deliberate mobile behavior.
- Proposed combination: one cohesive portfolio with typographic identity, spatial project exploration, and meaningful transitions into verified engineering case studies.
- Rejected: Signal Studio's beige ceramic machine, conventional SaaS layout, and decorative instrument metaphor.

## Content integrity and unresolved facts

- RAG-PDF, Sentinel, and SEO-Sensei are shown only as design-only project titles. Their descriptions, contributions, technologies, metrics, dates, publication status, and URLs are unverified.
- No résumé asset, contact details, project evidence, or asset provenance was present in the initial repository. Availability remains unverified.
- Do not invent achievements, contributions, stacks, metrics, dates, publication status, URLs, résumé assets, or contact details.
- Visual decisions still awaiting approval include typographic treatment, aperture geometry, poster hierarchy/overlap, and the balance between spatial exploration and direct index navigation.

## Milestones

M0 repository baseline → M1 comparable visual proofs (implemented; approval pending) → M2 approved unified visual direction → M3 homepage → M4 spatial work exploration → M5 engineering case studies → M6 remaining portfolio functionality → M7 production QA and release.

Wait for independent GitHub review and explicit visual approval before M2 or any production-site expansion.
