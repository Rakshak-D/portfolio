# Rylix — Afterimage

Rakshak D's personal digital space. Two eyes open in darkness, respond to the visitor, and give way to an interactive silver-line drawing. Contact stays a single quiet ending. Project exhibits appear only when their content is ready.

## Run

Node **24.x** and npm **11.12.1** are recorded in the project configuration.

```sh
npm ci
npm run dev
```

```sh
npm run check
npm run test:content
npm run build
npx playwright install chromium
npm run test:e2e
npm run review
```

`npm run preview` serves the production output at `http://127.0.0.1:4321`. `npm run review` starts its own local server, scans actual browser states with axe, checks motion/focus behavior, captures review images, and records a clearly labelled throttled loading observation. Close an existing preview before running either automated server. Set `PORTFOLIO_BASE_URL` to check a deployed site instead. The optional `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` selects an installed test browser.

## Structure

- `src/components/Eyes.astro` — independent eye layers and original iris texture.
- `src/scripts/eye-shape.ts` — shared static and animated eyelid geometry.
- `src/scripts/experience.ts` — entrance, gaze, blinking, visibility suspension, Index and motion preference.
- `src/scripts/ribbon.ts` — original interactive line drawing, also rendered statically.
- `src/content/projects.ts` — build-time catalogue and publication validation.
- `src/pages/work/[slug].astro` — generated exhibits for published entries only.
- `public/art/iris.webp` — optimized original iris asset.
- `docs/studies/` — three original interactive studies and the selection record.
- `docs/evidence/rylix/` — actual browser screenshots, motion samples, accessibility and loading observations.

Astro generates static pages. The browser receives a small TypeScript-built motion module, SVG/CSS, and self-hosted fonts. There is no React runtime, WebGL, AI inference, analytics, external font service, or required backend. Source and development dependencies are pinned in the lockfile.

## Publishing a project

Follow [docs/ADDING_PROJECTS.md](docs/ADDING_PROJECTS.md). RAG-PDF, SEO-Sensei, and Dock are presently drafts because the specific requested versions have not been verified as ready. Their names, content and routes do not enter the public build. A draft is not a public placeholder.

To publish, capture the actual application at a verified commit, add local media and its provenance, replace the draft record with a valid published record, and run the normal verification commands. The shared exhibit layout and tests adapt to publication state. `order` controls placement. Returning an entry to draft removes its route; remove its public media too.

## Motion and access

First visits get a short asynchronous eye opening. Returning visitors, reduced-motion visitors and delayed enhancement get immediate artwork. Ordinary scrolling always works. The motion control persists a manual pause. Eye animation runs only for an entrance, a short blink, or a gaze adjustment; it stops offscreen and in hidden tabs. Native links, a native dialog, native range input, keyboard focus, and a no-JavaScript version preserve navigation.

## Release and recovery

The original main implementation is preserved at `checkpoint/pre-rylix-2026-12-02`, commit `572fd1c331850920efe3ecdec147e277f1d4213a`. The existing Vercel project is `rakshak-portfolio-preview`; its historical READY preview is retained because it predates main and has no verified Git SHA. See [docs/DEPLOYMENT_BASELINE.md](docs/DEPLOYMENT_BASELINE.md) and [docs/RELEASE.md](docs/RELEASE.md) for deployment evidence, publication status, and limitations.

The portfolio is intended for public production. Preview/local builds retain `noindex`; Vercel production builds allow indexing. The repository's `private` package setting prevents accidental npm publication and does not describe GitHub visibility.

## Artwork and fonts

See [docs/ARTWORK.md](docs/ARTWORK.md). No artwork or code was copied from the reference website. The self-hosted Bricolage Grotesque and IBM Plex Sans files retain their SIL Open Font License texts in `public/fonts/`. No repository-wide source-code license is added by this redesign.

The fresh cloud run and its committed browser evidence are documented in [docs/CLOUD_VERIFICATION.md](docs/CLOUD_VERIFICATION.md). The existing Vercel project currently requires explicit deployments from a verified commit; it is not configured for automatic Git pushes.
