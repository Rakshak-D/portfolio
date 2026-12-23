# Design and architecture

## The idea

What these projects have in common is a refusal, enforced in their code: no answer without a page, no spending without proof, no orders from a document. So the site is built from one word. Rakshak also means *guard* in Kannada.

The first edition said so with toys. This one also has to prove it. Every refusal now leads to the lines of code that refuse, at a fixed commit, and the site has a refusal of its own: ask it something it has no source for and it says no.

## Rules

1. **Four shapes.** Three strokes and a ring draw everything: the word, all eight machines, the menu, the icons. If a machine needs a fifth shape, find a better drawing. Small marks that carry data (dots, stripes, holes, teeth) are allowed.
2. **The visitor causes the no.** It is never played at them. Each machine also has something it does happily.
3. **The toy obeys the real rule.** RAG-PDF's toy refuses only what the real check was seen to refuse. If the code doesn't enforce it, the toy doesn't claim it.
4. **One screen.** Nothing scrolls on anything from 320 × 568 up. Detail lives in "How it really works" and on `/plain`.
5. **Flat overprint colour.** Each poster has one ground and two to four inks, and overlaps get their own ink. No gradients, shadows or rounded cards.
6. **One typeface.** Anek Latin, an Indian family, with Anek Kannada for the name. Nothing a visitor reads is under 11 px.
7. **Who comes first.** The name, the subject and the kind of work wanted are on the first screen. The metaphor waits its turn.
8. **A picture always has its name.** Being told no adds "said no" beside a pictogram. It never replaces it.
9. **Say what is a toy.** Every notes panel has "On this poster", which separates real data from invented data. Taking part is never shown as a placing.

## Where things are

| File | Job |
| --- | --- |
| `src/data/content.ts` | All project words, results and quoted code |
| `src/data/sources.ts` | Evidence links, downloads, and the commit each project was read at |
| `src/data/facts.ts` | The facts the site's search may answer from, built from the two files above |
| `src/data/day.json` | The 24 real commits on Punctum's disc |
| `src/lib/ask.ts` | BM25 ranking, project filters and evidence checks |
| `src/lib/score.ts`, `src/scripts/comb.ts` | Punctum's music, worked out as the app does it, and the sound itself |
| `src/lib/shapes.ts` | Shapes as loops of 128 points, so any shape can become any other. `no()` fits the word to a box, `overlap()` finds where two inks cross |
| `src/lib/poses.ts`, `scenes.ts` | Where the four shapes sit for each machine, the order and the inks |
| `src/scripts/stage.ts` | Springs on every point, colours, drawing. Sleeps when nothing moves |
| `src/scripts/machines.ts` | The eight machines: input, rule, what they say |
| `src/scripts/main.ts` | Moving between posters, the refusal, the phone bar and index, the notes panel |
| `src/pages/index.astro`, `plain.astro` | Markup |

A machine calls `c.refuse(reason)` for a no and `c.say(text)` for anything else. `main.ts` does the rest: the slam, the announcement for screen readers, the menu and the tally (kept in the tab only).

## Speed

Turning a page used to restyle the whole document on every frame. Four decisions keep it quick on a weak phone. Undoing any of them will show in `tests/deploy.mjs`.

- Each poster carries its own colours and never changes them. Only the header, the menu and six drawn paths are recoloured.
- Overlaps are calculated as shapes. Clip paths cost more than everything else on the page together.
- Only the poster on screen is laid out at first. The others are made ready one by one while nothing is happening.
- Springs follow the clock, not the frame count. A slow device draws fewer frames of the same movement, not a slower one.

## The search

The search normalizes spelling, project names and synonyms. BM25 weights the words on a card at 1.4 and aliases at 1, with k1 = 1.2 and b = 0.75. Project questions use the named project’s evidence. Counts require the requested quantity, and team size includes the author. Tool comparisons intersect the listed stacks. A closest card after a refusal is labelled separately. No question leaves the browser.

Run `npm run evaluate` for the [evaluation protocol](EVALUATION.md). New performance claims need a new set written independently of the engine and locked before scoring. Keep earlier sets as regression tests.

## Adding a machine

1. Add it to `machines` in `content.ts`, with its sources and the lines of code that say no. Pin the commit in `sources.ts`.
2. Add a pose to `poses.ts`, and inks and a place in the order to `scenes.ts`.
3. Add the toy to `machines.ts` and its labels to `index.astro`. Every drag needs a button or a key that does the same.
4. Add its refusal to `tests/site.mjs`. Run all the tests, then `npm run test:links`.

## Kept on purpose

- Arrow keys, wheel, swipe, menu and browser history all move between posters. Old links such as `#about` still land.
- On the big letters a slow finger pulls and a quick one turns the page. The browser's own back swipe is off, because it used to skip posters.
- A NO lasts 1.9 seconds across a resize. After 0.45 seconds a key or tap can end it. Cancelled gestures release the active handle. A later action supersedes pending results.
- With reduced motion, the shapes jump into place and the no stands still.
- Without script, the posters stack into a normal page.
- Nothing is inlined as data, because the security policy blocks it (`assetsInlineLimit: 0`).
- `npm run fonts` cuts the fonts down to the characters in use. Run it if new text needs a new character. `npm run images` redraws the icons, the social card and the lighter screenshots.

## Limits

Automated browser tests exercise Chromium, Firefox and WebKit with simulated windows and touch. Physical phones, the Safari app, operating-system scaling and spoken screen-reader output need separate human checks.
