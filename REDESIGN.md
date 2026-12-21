# Paper Trail: creative concept, comparison, verification

Scope: a full rethink of the Kinetic Index portfolio. Kinetic Index is preserved untouched on branch `kinetic-index-baseline` (tag `kinetic-index-qualified`, commit `d3936f3`). This work lives on `exhibit-redesign`. Nothing was deployed or pushed.

## 1. Concept and why

Rakshak's own About text says: *"When a model gives me a number, I want to see the sentence it came from. When an agent puts something on my calendar, I want to know who asked it to."* All six projects are about provenance, authority or honest limits: RAG-PDF shows the page behind an answer, AURA decides who may ask, SEO-Sensei turns a pile of warnings into causes, Punctum refuses to let a partial sync look like a quiet week, Slate never overwrites the entry it corrects.

So the site is **one long roll of punched paper that cites its sources.**
- The paper is real: holes are cut out of the sheet and the colour behind them changes per project. The name in the hero is a halftone of holes; click it and you punch one.
- Every sentence on the page is a **claim** with a numbered source in the margin, and the page can be questioned: `/` opens a small hybrid retrieval engine (BM25 + character trigrams + reciprocal rank fusion, about 135 lines) that runs on the page's own claims and jumps to the sentence it found.
- Each project is a working demonstration of its real engineering decision, in its own composition. They share a material, not a template.
- About shows his real working rhythm: 774 commits he authored on the default branch of the six repositories on 79 days (4 Nov 2025 to 18 Dec 2026), as punched tape, 50% of them between 18:00 and midnight IST. (An earlier snapshot said 762 on 78 days: it had missed 12 SEO-Sensei commits. See DESIGN.md, Commit activity.) Counts only, no messages or repository detail.
- The footer spells SHOW YOUR SOURCE in 8-bit paper tape with parity.

Mobile is its own medium: a narrow track, a bottom bar (previous, chapter chip with the Index, next, Ask), tap-to-open sources, a two-line halftone name, and labs re-laid out for a thumb. Tap the sheet and chads fall (with a short vibration on Android).

## 2. Comparison with Kinetic Index

| | Kinetic Index (baseline) | Paper Trail |
|---|---|---|
| Metaphor | Orbiting, unfolding 3D-style panels and an aperture | One punched roll that cites its sources, taken from the About text |
| Project pages | One shared case-study layout with swapped content | Six compositions, each with a working demo of its decision |
| Evidence | Captures plus illustrations | Captures plus numbered sources on every claim, an Ask engine over the page, honest labels on each demo |
| About | Printable summary, dial of projects | A voice, a question table, the commit tape, timeline, education and skills |
| Navigation | Page-turn gestures, dial, shutter | Native scroll, the punched track (drag to scrub), topbar, bottom bar on phones, `/` |
| Script | 8.5 KB (initial 188 KB incl. fonts and images) | 78 KB raw / 28 KB gzipped in nine chunks; core 6.5 KB gz; each lab loads on approach (143 KB transferred on first load, incl. fonts) |
| Build | 1.65 MB | 1.49 MB (dist, incl. résumé PDF and captures) |
| Local LCP | about 540 ms desktop, 476 ms mobile (baseline report) | about 150-160 ms warm, 944 ms on a cold first run (desktop); about 145 ms phone; CLS 0.03-0.05 on desktop, 0 on phone |
| Dropped | | The printable HTML profile and the 3D orbit imagery. The résumé PDF remains the printable artifact. |

Screenshots: `output/paper-trail/final/` (desktop and phone, every chapter and lab), baseline in `output/paper-trail/baseline/`. Walkthroughs: `output/paper-trail/video/paper-trail-desktop.webm` and `paper-trail-phone.webm`. These folders are git-ignored.

## 3. Verification (what was actually run)

- `astro check`: 0 errors, 0 warnings, 0 hints. `npm run build` succeeds.
- `npm run test:unit`: 8 retrieval tests pass against the claims in the built page (stemming, exact names, "Which project placed second?", "who confirms before deleting", misspelling recovery via trigrams, fusion ordering, empty queries).
- `npm test` browser suite, last full run: **330 checks, 0 failures**, in Chrome 159, Firefox 162 and WebKit 27.2 (Playwright engines). Per engine it covers six viewports (1440, 1024, 820, 390, 320, 667 landscape): no console or page errors, no external requests, no failed responses, no horizontal overflow after every lab has mounted, the mobile bar present only where intended, 24px minimum targets, Index and Next on phones, topbar link, active chapter and Back on desktop; Ask opens with `/` and closes with Esc; every lab (ranked lists, 17 SEO jobs and recheck, Punctum slider, AURA gate with Undo, Slate correction rows and the engineer's wage redaction, commit tape keys and table twin); axe (WCAG 2 A/AA, 2.1 A/AA and best practice) with zero violations at desktop and phone; focus never hidden behind a fixed bar and always outlined; reduced motion (hero punched at once, no running animations); missing captures fall back to repository links; the résumé PDF is served as a PDF; external links are https; no mailto or tel.
- Local lab-condition measurements (Chrome, loopback, no throttling): see the table above.

Bugs the checks and screenshots caught and that were fixed: an unclipped hero label widening the page (it pushed the fixed mobile bar off-screen), the Slate ledger and its role switch overflowing at 320px, in-page links landing short because labs mounted during the scroll, a footer rendered pale on pale, the Ask field needing two Esc presses, a skipped heading level, SVG tapes without names, a contrast miss, and a stemmer that could not connect "confirms" to "confirmation".

## 4. Limits, stated plainly

- Not tested on a physical phone or tablet. The phone runs are emulation (Chrome mobile emulation, Firefox and WebKit viewports), so touch feel, safe-area insets, vibration and real scroll physics are unverified.
- WebKit here is Playwright's engine, not the Safari application. Nothing was run on macOS or iOS.
- No spoken screen-reader test (NVDA, JAWS, VoiceOver, TalkBack). Axe and keyboard checks catch structure, not what is announced. The drag gestures have keyboard equivalents, but the click-to-punch on Punctum's first tape and the hero sheet are pointer-only extras.
- No production network measurements: numbers are loopback, unthrottled, one machine.
- The Ask engine is lexical and character-based, not semantic. "ChromaDB" ranks the About skills line above the AURA sentence because BM25 favours the shorter passage. It is labelled as not RAG-PDF's engine.
- Print: only a basic stylesheet that hides the chrome. The printable profile of the baseline was not carried over.
- The Slate demonstration is illustrative apart from the handbook rule, and no Slate screenshot exists.
- The Chrome run used the installed Chrome channel; Firefox and WebKit needed `npx playwright install firefox webkit`.

## 5. For the owner to check before publishing
- "Looking for AI/ML engineering roles in LLM applications, retrieval and agent systems" is inferred from the résumé headline.
- The commit-rhythm tape is derived from public commit timestamps (counts per day and three-hour row, IST). Remove the `data-rhythm` block in About if you would rather not show it.
- Slate commit counts are deliberately not displayed to avoid overclaiming attribution.
- The LinkedIn, NPTEL and DataCamp links could not be independently verified from here.
- Set the real origin at build time (`astro build --site https://…`) so canonical URLs and indexing switch on.

## 6. Is it better?

**Better, in specific ways.** It has an idea that comes from Rakshak's own work rather than from decoration, so the visual language (holes, tape, margin sources) explains the projects instead of sitting beside them. It lets a technical reader test real decisions in under a minute each, and every demo says what is simulated. It is lighter to read: native scrolling, no gesture vocabulary to learn, a recruiter finds name, role sought, résumé, GitHub and LinkedIn in the first screen. The mobile version is designed rather than reduced. It is also lighter than Kinetic Index to scan and heavier only in lazy JS (28 KB gzipped, loaded on approach).

**Not better, or a trade.** Kinetic Index's illustrations were more glossy and immediately "premium"; Paper Trail is quieter, more typographic and asks to be played with, which a hurried recruiter may skip (the hero, résumé links and Runner-up line are therefore in the first screen). It carries more JavaScript and more surface area to maintain. It loses the printable profile. Several claims in this assessment rest on emulation and local measurements, so treat the accessibility and mobile conclusions as "no failures found", not as proof of fitness on real devices.


---

# Second iteration: from Paper Trail to six projects

Brief: an independent review found Paper Trail's engineering demos stronger than Kinetic Index's but its presentation less cinematic and its type less monumental. Goal: surpass both. This section records what I investigated, what I changed and why, and what I deliberately did not do. Paper Trail itself is preserved at commits `4a7e004` and `d7af237`.

## What I investigated and decided

| Observation | Finding | Decision |
|---|---|---|
| Awkward mobile hero wrapping and whitespace | Real. "Rakshak / D" left a blank right half and a tall empty box. | The box is cut to the letters' height and the education line now sits in the space beside the "D" (positioned by `hero.ts`). The whole hero plus the first facts fit one 390x844 screen. |
| Heavy paper grain | Real: two noise layers and a coarse hole-grain tile. | SVG noise alpha .55 to .2, canvas grain 26 to 14, and the chapter paper starts below the title card. |
| Not memorable scroll transformations | Real. The roll changed colour but nothing transformed. | **Title cards:** each project's name is a monumental halftone punched into the sheet at up to 250 px. The holes open as the card rises, each project with a different punch order (sweep, rows, scatter, radial, rise), and the colour of that project shows through the letters. Reduced motion shows it fully punched. |
| Repeated project compositions | Partly. With six projects the structure repeated. | The title cards give each chapter a different entrance. CORTEX is a fourth composition (intro, wide board, evidence ledger). I did not invent six unrelated layouts: the shared material is the point. |
| Lengthy mobile demos | Real: RAG 2,932 px, CORTEX 2,308, Punctum 1,906 on a phone. | They fold to a 430 px teaser with an "Open the demonstration" button. The content stays mounted, but is `inert` while folded so no hidden control takes focus. Phone page height 27,528 px to 21,337 px (before the CORTEX evidence block). |
| Navigation scalability | Seven topbar labels would not fit at 1100 px. | Numbers only, the current chapter expands to its name, the full list lives in Index and the bottom bar. |
| Weak or duplicate search results | Real: the About timeline repeats project sentences, and trigram noise returned weak matches. | Near-duplicate passages (Jaccard >= 0.6 or 85% contained) are dropped, trigram-only matches need a cosine of at least 0.24, and an unanswerable question now says nothing matches. Unit tests cover it. |
| Deeper personal storytelling | Fair. About was a voice and a table. | A "Notes from the work" block built only from his documented words (CORTEX engineering notes) and limits the page already states. I did not invent anecdotes. |
| Typography/colour balance | Mostly fine. The new type scale is the title cards. | No palette rewrite. CORTEX adds one colour, deep plum. |

## CORTEX: design and honesty

CORTEX is a campaign allocation system that recommends only. The chapter is built around its most interesting decision, that *unknown is not zero*. The allocation board is a synthetic budget laboratory: six invented placements, a decision date that turns unresolved outcomes into pending ones, a worst-case failure limit, exclusive booking weeks, a shared ceiling and a budget treated as a maximum. A greedy plan (outcomes per dollar) sits beside an exact search over every combination in whole cents, with each broken rule named and the arithmetic shown as exact fractions. It re-implements the idea, not the CORTEX code, and says so.

A five-way evidence ledger separates actual competition results, historical local verification, public source-only reproduction, the synthetic illustration, and what needs the excluded competition inputs. Each button marks only its own lines. The certificate sits in that ledger as an exhibit beside the rank set in plum type, labelled a certificate of participation.
Hard rules kept: the 24.6/30 is described as the output file's share of output points, not accuracy; no win is claimed; CORTEX is said to recommend and never execute; CORTEX's tests were not re-run by me.
The rank is 1,411 of 4,459 from the certificate, the authority you named. The repository notes give a slightly different count and the page says so.

## Résumé

See `resume/AUDIT.md`. Original preserved byte for byte, three projects (RAG-PDF, CORTEX, SEO-Sensei), skills without evidence removed, the Gemini/Groq/Android bullet removed because the current repository has none of it, and the HackerRank rank mentioned once inside the CORTEX bullet, because a second certification line would repeat it and cost space.

## Chronology and corpus

`rhythm.json` now includes CORTEX's two commits. The timeline gains "Dec 2026 · CORTEX". Chapters renumbered 01 RAG-PDF, 02 CORTEX, 03 SEO-Sensei, 04 Punctum, 05 AURA, 06 Slate, 07 About. Source list gains the CORTEX revision and the HackerRank challenge page.

## Verification of the second iteration (actually run)

- `astro check`: 0 errors, 0 warnings. `npm run build` succeeds.
- `npm run test:unit`: 12 retrieval tests pass (8 earlier plus: CORTEX corpus and queries, the 24.6 claim always carries its caveat, no near-duplicate results, no weak matches for unrelated questions).
- Full browser suite, Chrome 159 + Firefox 162 + WebKit 27.2, six viewports each, reduced motion and image-fallback runs: **456 checks, 0 failures.** New checks: the CORTEX board (exact plan always passes its rules; the greedy plan breaks one at the default setting; tightening the limit and moving the decision date keep the exact plan valid; arithmetic panel), five evidence classes with a working filter, certificate served at 1440 px with no win implied, six title cards ready and punched, folded-and-inert phone demos that open and fold again, unrelated questions returning nothing, no email anywhere in the page, plus axe at 1440 and 390.
- `npm audit`: 0 vulnerabilities.
- Privacy: no email or phone in the built page or the public résumé source; the one third-party host the page links to is only ever a link; no request leaves the origin (checked on every viewport).
- Local lab-condition performance (Chrome, loopback, unthrottled; three runs each): desktop LCP 1.4 to 1.5 s on the first cold run and 260 to 370 ms warm; total blocking time 180 to 420 ms warm (1.3 s cold); CLS 0.04 to 0.06. Phone: LCP 290 to 380 ms, CLS 0, TBT 260 to 350 ms. First-load transfer 154 KB; whole page with every lab and image 1.66 MB. Script: 92 KB raw, about 34 KB gzipped in ten chunks (core 8.2 KB gz). The cold first run is slower than Paper Trail's 944 ms and the title cards cost main-thread time while they rasterise; I judged it acceptable but did not optimise further.

# Third iteration: from V2 to V3 (visual correction pass)

V2 (commit `7ec3ed7`, branch `paper-trail-v2`, tag `paper-trail-v2-reviewed`) passed 456 functional checks and was **not approved**: an independent review found defects that those checks cannot see. V3 is one correction pass plus a visual test layer. The full list of defects, root causes and fixes is in [VISUAL-REVIEW.md](VISUAL-REVIEW.md); this is the summary.

## What was wrong, in one paragraph

Most of it was one idea applied in three places: the title cards, the chapters and the footer let a transparent layer reveal whatever was behind it, and what was behind was a fixed, saturated, chapter-coloured substrate that switched at a probe point partway down the screen. A card with no dots drawn, a chapter whose paper was a pseudo-element, a grid that pushed the SEO card 1,100 px down and a footer whose ink background lost a specificity contest all showed the same way: a band of the wrong colour, or text on the wrong ground.

## What changed

- **Opaque by construction.** Chapters, the sources block and the footer have real backgrounds. A title card has its own background in its project colour. The substrate remains only as a deep tint in the side margins.
- **Title cards have no empty state.** Every dot exists at 58% of its size from the first frame and grows with scroll. Finer, relatively larger dots on a phone.
- **SEO-Sensei is wide again.** The title card is the first child of the chapter; the text and lab sit in a `.ch-body` grid below it.
- **One colour family.** Six project colours at one lightness and chroma, differing by hue; deeper margins; secondary text and the stamp red darkened to pass 4.5:1 everywhere.
- **Mobile hero on one line.** AURA's sent slips leave the list on a phone and its plate no longer overflows; the CORTEX board is lighter; the footer is tighter; Slate's hint is legible; the header is opaque.
- **The résumé and the site agree.** The "352 of 355 commits" line is gone, the HackAbhigna date is pending on both, and skills the repositories do not show sit on a separate "Coursework and hands-on learning" line. The résumé was not compiled (see `resume/AUDIT.md`).

## What was added to the tests

`tests/visual/` (see the README): rendered-contrast sampling, structure and state checks, overflow and flat-band detection, scroll sweeps in three engines and four viewports, an animation stress sequence, and every lab operated and judged. Each check was run against V2 to make sure it fails there. The functional suite is unchanged apart from keeping it green.

## What it still does not prove

Real devices and real Safari, a screen reader, a production network, the résumé layout and the HackAbhigna date. Whether the palette and the halftone titles are *good* is a judgement for the owner; the screenshots and videos in the review package are there for that.

---

# Third iteration: release pass (NORTH POLE, deployment preparation)

Seven projects, in the order RAG-PDF, NORTH POLE, CORTEX, SEO-Sensei, Punctum, AURA, Slate. NORTH POLE is a solo project that placed third at the AI Sprouts Winter Hackathon (December 2026; stated by the owner and the repository's README, the Devpost page is closed to automated clients). Its chapter replays the repository's recorded run (13 December 2026) as a paper letter, three elf slips and a budget ruler, with an original envelope-flap title effect and a Chad envelope prop; it calls no model and says so.

Other changes: chapters, colours, navigation, Ask index and commit chart are all derived from one list (`src/data/content.ts`, `scripts/lib/commits.mjs`); sources are keyed by id; a Competitions section separates the two podium finishes from HackerRank participation; the commit snapshot (810 commits, 80 active days, 20 Dec 2026) was regenerated with NORTH-POLE; the résumé is two pages; `SITE_URL`-driven canonical, sitemap, robots, 404 and security headers were added (see DEPLOY.md). Defects and root causes: VISUAL-REVIEW.md, last section. The design language was kept.
