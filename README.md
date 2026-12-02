# RYLIX — Afterimage

A dark personal archive built around an original pair of illustrated, interactive eyes. The illustration is authored in SVG; iris fibers are deterministic. Native scrolling, keyboard navigation, a motion toggle, system reduced motion and a no-script fallback are retained. No runtime dependencies, external assets or inference services.

## Run

Node 22+; `npm run build` generates `dist/`. Serve that directory using a static HTTP server. `npm test` checks publication gates; `node --check site/motion.js` checks the motion script.

## Publish an exhibit

Edit `content/projects.json`, leaving `published: false` until the real project version is ready. Provide a factual one- or two-sentence `summary`, the 40-character `evidenceCommit` of the verified repository revision, `source` GitHub URL, `image` basename, `alt`, and positive integer `width` and `height`. Put a real, approved application capture in `content/media/`. Set `published: true`, run the tests/build, verify the generated exhibit, then deploy. Only published entries and their actual captures are included in `dist/`. Use `order` to reorder, `published: false` to unpublish. Draft source data is visible to repository readers, but not in generated HTML or media.

RAG-PDF, SEO-Sensei and Dock are intentionally drafts. No claims about their updated features are made.

## Motion and design

The arrival uses SVG clipping and 520 original radial fibers, restrained highlights, unequal eyelid timing, idle blinks and bounded pointer response. The second scene echoes the iris as a contour photogram. All essential content is visible without JavaScript. The animated loop runs only during movement; off-screen and hidden-tab updates are stopped. Session storage is optional.

## Release safeguards

Retain existing `noindex` behavior and Vercel Authentication. The pre-reinvention remote `main` commit is retained by `checkpoint/pre-rylix-2026-12-02`; previous audit reports, assets, source, and screenshots remain recoverable from that branch and Git history. Do not delete it or overwrite any local-only work. Do not merge or promote this branch until release checks pass.
