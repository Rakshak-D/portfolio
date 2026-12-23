# NO · Second Edition

[Rakshak D’s portfolio](https://rakshak-d-portfolio.vercel.app/) · [Facts and sources](https://rakshak-d-portfolio.vercel.app/plain) · [Public résumé](https://rakshak-d-portfolio.vercel.app/Rakshak-D-AI-ML.pdf)

Ten posters share four shapes. Seven projects invite you to break one rule each. The shapes turn into NO, the poster explains the refusal, and the notes show the lines of code behind it. Ask me is the eighth machine. At the end the letters turn over and read ON.

## Run locally

Use Node 24 and npm. The static site needs no keys, model, backend or private files.

```sh
npm ci
npm run dev
npm run check
npm run build
npm run preview
```

Open the local URL printed by Astro. Leave `SITE_URL` unset outside production. The built site is in `dist/`.

## How it fits together

- Astro renders the posters, the script-free facts page and the missing-page response. TypeScript drives the interactions without a client framework. Anek Latin and Kannada are served locally.
- `src/lib/` contains SVG geometry, poses, palettes, music and search. `src/scripts/` handles input, springs, history, the machines and Web Audio. [Design and architecture](DESIGN.md) describes the interaction rules.
- `src/data/content.ts` holds the copy. `sources.ts` pins project evidence. `facts.ts` builds answer cards. Ask me searches in the browser. A tab-local tally stores only poster IDs.
- Direct links include `#rag`, `#north`, `#cortex`, `#seo`, `#punctum`, `#aura`, `#slate`, `#ask` and `#on`. Use the index, arrow keys, wheel or swipe to navigate.

## Verify

Run `npm run build` first. Browser tests use installed Google Chrome and Playwright’s Firefox and WebKit. Install the latter with `npx playwright install firefox webkit`.

| Command | What it checks |
| --- | --- |
| `npm run test:unit` | Data, evidence, résumé consistency, contrast, geometry and Ask regressions |
| `npm run evaluate` | [First-card results and refusal counts](EVALUATION.md) on two fixed sets |
| `npm test` | Unit tests, then Chromium, Firefox, WebKit and production simulation in sequence |
| `node tests/site.mjs chromium notes` | One group. Others include layout, buttons, hands, moving, touch, resize, cards, interrupt, quiet and access |
| `node tests/deploy.mjs` | Local and production indexing, CSP, payload, throttled loading and frame times |
| `node tests/live.mjs` | After deployment, compare public routes, assets, headers and script bytes to the local production build |
| `npm run test:links` | Online checks of evidence excerpts, links and release hashes. Gated links are reported separately |

The two history checks are optional. Set `REPOS_DIR` to a folder containing full Git histories named rag-pdf, NORTH-POLE, CORTEX, SEO-Sensei, Punctum, AURA, SixSeven and deep-ml. The build uses committed data. To refresh the activity data after updating pins, run `npm run data -- --repos <folder>`. Pass `--crawl <saltmarsh.json>` to update the example report.

## Publish

Run the checks above, review the [public résumé](resume/AUDIT.md) and push the reviewed public tree to `main`. The existing GitHub integration builds the production site on Vercel. See [deployment and rollback](DEPLOY.md) for origin settings, verification and privacy checks.
