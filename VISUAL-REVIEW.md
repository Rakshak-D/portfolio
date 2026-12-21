# Visual review: defects, root causes, corrections

Reviewed build: **Paper Trail V2** (commit `7ec3ed7`, preserved as branch `paper-trail-v2` and tag `paper-trail-v2-reviewed`). Its 456 functional checks passed and it was still not fit to release. An independent review found visible defects, and reproducing them showed the checks could not have caught them: they assert that things work, never that they look right.

This document lists what was wrong, why, what changed, how each fix was checked, and what is still not verified. Everything here was reproduced on the V2 build first. Nothing was fixed from the review's description alone.

## 1. Method

1. Reproduce on V2 with real screenshots at many scroll positions (`tests/visual/sweep.mjs`), and read the images.
2. Find the cause in CSS and script, not the symptom.
3. Fix the cause, then add a check that fails on V2 and passes now (`tests/visual/audit.mjs`, described in section 5). A check that cannot fail on the old build proves nothing, so each one was run against V2 as well.
4. Look at the result by eye. A screenshot that was captured is not evidence that it is right; the contact sheets, title-card filmstrips and before/after pairs in this package were all opened and read.

## 2. Defects, root causes and corrections

| # | What was seen | Root cause | Correction | Where checked |
|---|---|---|---|---|
| 1 | Footer heading nearly invisible (desktop and phone) | `.paper > :not(.hero):not(.chapter)` has specificity 0,3,0 and beat `.paper > .foot`, so the footer lost its ink background and cream text sat on paper. | The paper rule now names only chapters and the sources block; the footer has its own rule. | Rendered contrast of every text box; the V2 footer heading measured 1.04:1. |
| 2 | SEO-Sensei: a flat yellow slab, a lot of empty screen, the lab squeezed into a narrow column | `.ch-seo` was a grid and the text was placed explicitly on rows 1-2, so the automatically placed title card fell **1,103 px below the chapter top**. The top of the chapter was an empty transparent band showing the fixed yellow substrate. The same grid is why the lab got a narrow track. | The title card is always the first child, flush with the chapter top. The grid lives in a `.ch-body` wrapper below it. Single column under 1,100 px. | Structural check: the title card must be the first child at offset 0 (fails on V2 at 1,103 px for SEO-Sensei and 115 px for Punctum). |
| 3 | Punctum's title fragmented or invisible, worst on a phone | The holes revealed the **global** substrate, whose colour switches at a probe point 40% down the screen. At the title's position it showed the previous chapter's colour or bare paper. At progress 0 no dot existed, so the word was blank. On narrow screens the dots were also too small to carry thin serifs. | The card has its own background in its project colour, so its holes always show that colour. Every dot is present from the start at 58% of its size and grows to full as the card rises. Narrow cards use a finer grid with larger relative dots. | Per-state checks (holes cover 3-50% of the card at every scroll position) and eight stills of every card (`title-strips/`). |
| 4 | Unexplained horizontal colour bands during chapter transitions | Same family as 2 and 3: a card showing the substrate, plus a `.chapter::after` paper layer inset by the card height that left full-width strips of substrate. The substrate was full-bleed and saturated. | Chapters and the sources block have opaque paper backgrounds. The substrate is limited to the 1,240 px roll's side margins and is a deep tint (38% of the chapter colour over near-black), so a chapter change moves a quiet edge. | Flat-band detector over every screenshot, plus the transparent-background structural check (13 findings on V2, 0 now). |
| 5 | Halftone titles hard to read | Dots at 47% of pitch, unopened states empty, global substrate behind. | See 3. Also the card is clipped to its own box. | Filmstrips and the contrast audit. |
| 6 | Mobile hero wrapped the "D" onto a second line, with the eyebrow beside it | A stacked two-line layout computed in `hero.ts`, with the eyebrow positioned absolutely beside the D. | One line, "Rakshak D", scaled to the width; the box height comes from the cap height; the eyebrow is back in normal flow. | Screenshots at 390 and 320. |
| 7 | Excess empty space in the footer | Footer padding up to 100 px plus an 80 px gap above the tape, below a chapter that already ended with padding. | Padding and the tape gap reduced (72 px and 56 px at most). | Sweep screenshots. |
| 8 | AURA on a phone: large vertical gaps | A sent slip is faded out and moved to the hopper but keeps its place in the single-column list, so two sent slips leave two empty blocks. | A sent slip leaves the list on a phone and returns on reset. Hopper and gate are smaller up to tablet width. | Lab-state check: no spent slip may hold height on a phone. |
| 9 | (found while fixing 8) AURA content wider than its plate on a phone | The `.au` grid had no `minmax(0, 1fr)` column, so the Confirm/Dismiss buttons set the minimum width and the whole stage grew 15 px past the plate. | `minmax(0, 1fr)` column; cards wrap their buttons onto their own row. | Sideways-overflow check (fails on V2: `ul.au-slips pokes 15px out of its plate`). |
| 10 | CORTEX lab visually dense | Every row packed five columns and two tags into one line. | Rows have one clear job each: name and weeks, week strip, risk bar, one-line status. The greedy and exact tags sit under the status, not beside it. More space between rows, lighter dividers. | Screenshots. |
| 11 | Six unrelated colours | Navy, plum, mustard, red, teal and cobalt were chosen separately, and the SEO yellow was saturated while the others were dark. | One OKLCH slice (see section 4). | Contrast table and screenshots. |
| 12 | (new) Slate hint text unreadable | `.sl-hint` was styled for AURA's cream slips (dark grey) and the class name was reused in Slate on green. | The slip hint rule is scoped to `.slip`. | Lab-state contrast check. |
| 13 | (new) Text scrolling under the header was visible | The header was 94% opaque. | Opaque paper. | Header opacity check (fails on V2 at every position). |
| 14 | (new) Secondary text, stamp red and nav numerals under 4.5:1 | `--ink-3` `#5a5b62` measured 3.98:1 on tinted paper, stamp `#c4321a` 4.44:1, nav numerals at 55% opacity 2.8-3.8:1. | `#4a4b52` (7.0:1), `#a62a13` (5.7:1), numerals use the secondary colour. | Rendered contrast audit. |
| 15 | (new) SEO lab built for a yellow ground | Dark text, white halos and tiles tuned to mustard. | Restyled for the dark umber plate: cream tiles and rules, lime focus halo. | Lab-state contrast check. |
| 16 | (new) Disabled Slate buttons at 2.97:1 | Opacity 0.4. | Transparent with a dashed border and 82% cream text. | Lab-state contrast check. |

## 3. Animation engineering

The title card is the only scroll-driven effect on the page that carries meaning, so its design rules now are:

1. **No state is empty.** The card's own background is the project colour and every dot exists from the first frame at 58% of its size. Scroll progress only *grows* dots, in the order its mode sets (sweep, rows, scatter, radial, rise). Interrupting the scroll anywhere leaves a readable name.
2. **State is a pure function of position.** `progress()` is computed from the card's own rectangle against the viewport on every draw, so fast scrolling, reversal, a jump to a chapter, back and forward, a reload midway and a resize all land on the same picture for the same position. Nothing accumulates between frames.
3. **Drawing is redrawn on the three events that can change it:** scroll (one `requestAnimationFrame` per frame, only for visible cards), resize (after 120 ms) and font readiness. Cards outside the viewport are not drawn; an `IntersectionObserver` with a 10% margin draws them as they approach.
4. **Reduced motion draws every card fully open** and removes the intro and the ripple without removing any function.
5. **Content never depends on the canvas.** The title text is in the DOM (`aria-hidden` because the heading follows it) and shows as a fallback until fonts and canvas are ready, so slow assets cannot leave a blank block.
6. **Backgrounds are ordinary opaque CSS**, not pseudo-element tricks, so a transparent layer can no longer expose whatever is behind it.

The effects that were unreliable were not removed: they were rebuilt on those rules. The fixed substrate stays, but it is now only the side margins.

## 4. Colour system

Paper `#e9e7de` and ink `#14151a` carry the page. Each project keeps an identity through hue only; lightness (0.40) and chroma (0.09) are shared, in OKLCH.

| Project | Plate | Cream text on plate | Lime highlight on plate |
|---|---|---|---|
| RAG-PDF | `#234877` | 8.19:1 | 7.21:1 |
| CORTEX | `#603562` | 8.50:1 | 7.48:1 |
| SEO-Sensei | `#614100` | 8.20:1 | 7.21:1 |
| Punctum | `#703324` | 8.48:1 | 7.46:1 |
| AURA | `#00555f` | 7.53:1 | 6.62:1 |
| Slate | `#1b552c` | 7.79:1 | 6.85:1 |

Ink on paper is 14.7:1; secondary text on paper 7.0:1; stamp red on paper 5.7:1; ink on the lime highlighter 14.2:1. The side margins use a deep tint of the active colour. The lime highlighter and the stamp red are the only accents outside the family, each with one job (a hit or focus; a status stamp).

The earlier set mixed a saturated yellow, a saturated cobalt and darker hues; the new one removes that mismatch while keeping each project recognisable. Whether it is *beautiful* is a judgement the owner should make by looking at `screenshots/` and `before-after/`.

## 5. What the tests judge now

`tests/visual/audit.mjs` (Chrome, Firefox, WebKit):

* **Rendered contrast:** every visible text box, with glyphs hidden and the screenshot sampled behind it (median of 21 points), against WCAG AA (4.5:1, or 3:1 for large text). Computed styles alone were not enough: on V2 they produced false alarms because backgrounds are painted by pseudo-elements.
* **Header opacity**, **title-card state** (holes cover 3-50% at every position, drawn, not blank), **structure** (title card first child at offset 0, opaque chapter and card backgrounds), **flat colour bands** of 120 px or more, **blank screens** (90% one colour), **sideways overflow** out of a plate or the page.
* **Scroll sweeps** at 1440, 820, 390 and an 844 x 390 landscape phone (204 positions per engine).
* **Stress:** fast scroll, rapid reversal over every title card, direct jumps to each chapter, back and forward, resize and reload mid-transition, touch gestures (Chrome) or wheel/scroll bursts, delayed font files (the hero name must stay readable), reduced motion.
* **Lab states:** every demonstration opened and every control operated (segmented controls, tabs, board rows and sliders, tiles and recheck, AURA slips on a phone), each state judged.

Run against the V2 build the same audit reports 754 problems in its first pass (header ghosting, nav numerals, the footer heading, status stamps, the SEO title card 1,103 px low, Punctum 115 px low, 13 transparent chapter or card backgrounds) and the AURA overflow in the lab pass. Run against the current build it reports none. Its band detector does not reliably catch V2's yellow slab at a partial-screen scroll position (88 px visible at the step used); the structural check catches that defect's cause directly.

## 6. Test results

See `logs/`. Final run on the build in this package:

* **Visual audit, final run, Chrome 159 + Firefox 162 + WebKit 27.2: 0 problems.** That is 204 scroll positions per engine across four viewports, the stress sequence at 1440 and 390, 24 lab control states at each of those two sizes, delayed fonts, and reduced motion. An earlier run of the same build with a looser probe reported 27 findings. I inspected each: three were a text box half under the header on the landscape phone and 24 were WebKit and Firefox sampling the CORTEX slider labels wrongly (the labels are plainly readable in the screenshots). They were probe errors, not defects, so the probe was tightened (all five points of a text box must be uncovered, and a finding must also fail a check against the normal screenshot) and the audit re-run. With the tightened probe the V2 build still fails (495 problems on its desktop and phone sweeps), so the tightening did not blunt it. `logs/audit-run1-looser-probe.log` keeps the earlier run.
* Functional suite (Chrome 159, Firefox 162, WebKit 27.2, six viewports each, reduced motion and image fallback): **456 checks, 0 failures.**
* Retrieval unit tests: 12 of 12 pass.
* `astro check`: 0 errors. `npm audit`: 0 vulnerabilities (re-run before release; it needs the network).
* Local performance (Chrome, loopback, unthrottled, three runs): desktop LCP 1.6 s cold and about 0.34 s warm, CLS 0.03-0.05; phone LCP 0.17-0.34 s, CLS 0. Total blocking time is higher than V2 in the warm desktop runs (about 0.47-0.48 s against 0.18-0.42 s) because the title cards now draw every dot at all times. It is not a field measurement.

## 7. What is not verified

* **No physical devices.** Phones were emulated in Chrome, and Firefox and WebKit were run at phone sizes with touch emulation. Real iOS Safari and real Android Chrome were not used, nor was a real GPU or a real touch screen. The Playwright WebKit build is not the Safari application.
* **No screen reader** (NVDA, VoiceOver, TalkBack) was run. Accessibility is checked with axe and by keyboard, not by listening.
* **No production network.** Timings are loopback, unthrottled.
* **The contrast audit judges text, not graphics.** The dot grids, the halftone name and the SVG diagrams were judged by eye.
* **The résumé was not compiled.** No LaTeX engine is installed here, and the one that could be fetched was blocked from being downloaded and run. Page fit and text extraction are unverified. See `resume/AUDIT.md`.
* **The résumé PDF on the site (`public/Rakshak-D-AI-ML.pdf`) is the earlier one**, not the revised version.
* **The HackAbhigna date is pending.** It has been removed from the site and the résumé source until it is read from the original certificate.
* The CORTEX repository's tests were not re-run, and the research-phase figures on the résumé were not reproduced.
* The recorded videos show the interaction sequences scripted in `tests/visual/transitions.mjs` and `tests/record.mjs`. They are not a user test.
* Visual judgement is mine. The owner should look at `screenshots/` and the videos before this is approved.

## Release pass (21 Dec 2026): what an independent look found after the checks passed

The V3 checks (hundreds of functional checks, zero visual problems) had again missed visible defects. This pass added `tests/visual/layout-checks.mjs`, whose detectors were each proven on a deliberately broken fixture (`--fixtures`: nine broken pages, nine caught), and it found the following that the earlier suites did not.

| Defect | Root cause | Fix | Guard |
|---|---|---|---|
| Source note over a screenshot, notes repeating in a margin | margin notes floated with no knowledge of the media beside them | `layoutNotes()` measures; a note that would touch media opens inline, repeats within a chapter are folded | `note-collision`, `duplicate-note` |
| Perforation through the About label | the first-child margin collapsed through the section | padding on a chapter without a title card | `perforation-text` |
| Timeline arrow and source marks alone on a line | an inline-block mark can wrap away from its word | last word and mark share a no-wrap span; the link sits on the date line | `orphan-mark`, `arrow-alone` |
| Page 144 px wider at 125% zoom (1138 px CSS width) | the no-wrap span above was inherited by the margin note inside it, so an unbreakable path overflowed | `white-space: normal` on `.sn` | `page-overflow`, and the zoom matrix |
| NORTH POLE slips unreadable (cream on cream) | `all: unset` on the slip button came after the colour rule | colour declared after the reset | the contrast audit (1.02:1), not axe |
| URL flickered back to the old chapter after Back | a hash sync already waiting wrote over the restored entry | `popstate` cancels it and waits for the restored chapter to arrive | `tests/qa.mjs` now holds the URL for 700 ms |
| Cold layout shift 0.100 (hero and top bar moved on font swap) | first-screen fonts requested late | `<link rel=preload>` for the three faces used above the fold | `tests/perf/profile.mjs` |
| Chapter and timeline links 15 px tall | inline-block links with no minimum target | 24 px minimum | `tests/regression/interactions.mjs` |

Not proven here: the Firefox and WebKit runs of `tests/visual/audit.mjs` crash their browser at the same screenshot (the c699ba4 build crashes Firefox too), so the screenshot audit is Chromium only; the other engines are covered by QA, layout-checks, the matrix and the title probe. Firefox shows a few short last lines (no `text-wrap: pretty`). No real device, Safari app or screen reader was used.
