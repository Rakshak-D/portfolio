# Paper Trail · design freeze handoff

For the engineer who optimises and ships this site next. **The design is approved and frozen. Optimise underneath it; do not restyle it.** `DESIGN.md` is the full design system, `REDESIGN.md` and `VISUAL-REVIEW.md` are the history.

- Branch: `paper-trail-v3-alive`
- Final design and code commit: `e8a293c`. The tag `recovery/paper-trail-design-complete-*` marks it together with this document (`git tag -l 'recovery/*'`)
- Previous reviewed state: `fda072b`
- Preview: `npm run build && npm run preview -- --host 127.0.0.1 --port 4322`

## What changed in the last visual pass
| Area | Change | Why |
|---|---|---|
| Titles | Fitted by their ink to the text column (phones keep 14 px on the right) | They ran to within 0–11 px of the screen edge at every width, and under Chad's props on phones |
| Chad on phones | The prop hangs under the disc on a string, behind it; Chad never clips at the screen edge | A side-held prop reached about 45–51 px; the text starts at 46 px |
| Chad motion | The time step is clamped at zero; the clock is not reset while a frame is pending | Smooth scrolls produced negative steps and threw Chad up to 2,200 px off the sheet |
| Chad speech | No unprompted bubbles on phones (it hops; a tap still speaks) | A phone bubble can only sit on the text |
| SEO-Sensei | The header spans the chapter; headings break between sentences | The heading stacked into four short lines |
| Kickers, stamps | Tagline and stamp halves take their own lines on phones | Mid-phrase breaks and a half-empty stamp box |
| Tickets | Numerals in project ink with an emboss; bites on the tear line; links wrap as sentences; lift on hover/focus | Numerals were nearly invisible; arrows detached on phones |
| CORTEX rank | A ledger figure, not a headline number | It outshone the two podium finishes |
| Footer | The last line punches itself once on first arrival | The one added creative touch |
| Folded demos | The fade is solid before the button starts; RAG-PDF and Punctum teasers are taller on narrow phones | Half-visible text sat against the button, and their intro sentence was cut |
| Forced colours | Titles and the hero name show as plain text in system colours; the punched canvas is hidden | The system replaces the colour behind the holes, so the names vanished |
| Text fallback | The hero name is sized from its own box | The "D" was clipped by up to 185 px without JavaScript |
| Reduced motion | The frame that brings a prop also draws it, and a chapter change wakes Chad | Props were often recorded as arrived but never painted |
| Copy | Repeated disclaimers removed; CORTEX "My part" in first person | Read like audit notes |

## Visual invariants (keep these true)
1. A title's left and right ink edges match the chapter's text and perforation line. Fit from ink (`actualBoundingBox*`), not advance width or window width (`titles.ts`, `layout()`).
2. Chad's painted pixels never enter the text column at any viewport, and never leave the screen. Excursions (`wrap.dataset.trip === '1'`) are the only deliberate overlap with a title.
3. Phone rail (26 px track plus 20 px pad): props are centred under the disc (`HANG` in `companion.ts`). A new chapter prop needs a `HANG` entry. `bottomPad()` in `trail.ts` reserves room for it above the bottom bar.
4. Every title stays interactive wherever it is visible, whatever chapter is "active".
5. Animation loops compute `dt` as `clamp(now - last, 0, cap)`. Frame timestamps can be older than `performance.now()` read in an input handler.
6. Nothing autonomous moves under `prefers-reduced-motion`; the footer tape is then already punched.
7. Podium finishes (SEO-Sensei second, NORTH POLE third) outrank the HackerRank participation rank (1,411 of 4,459) visually. It is never presented as a placing.
8. Ticket bites are centred on the dashed tear line at every stub width (`--stub`).
9. Every punched name has a real text fallback that fits its box (no JavaScript, forced colours).
10. Hide canvases with `visibility`, not `display`: a zero-size canvas makes the title and hero code throw.

## Animation behaviour
- **Titles:** grow with scroll from 58% dot size; pointer or tap answers with the project's behaviour (rank, envelope fold, redistribution, scan, pulse, boundary, assembly); one idle moment under 2 s every 11–17 s when left alone; nothing runs off screen.
- **Chad:** arrives after the hero punches, one prop per settled chapter, blinks and sleeps when idle, occasional excursion to a title, drag to scrub, six presses for the easter egg.
- **Footer tape:** 16 columns, 70 ms apart, once (`decode.ts`); fires `tape:punched`, which makes Chad hop.

## Responsive behaviour
- ≤640 px: two-line titles for two-word and hyphenated names, kicker and stamp on separate lines, sentences of a heading break as units.
- ≤820 px: bottom bar, folded demonstrations, hung props, no unprompted speech.
- 821–1099 px: top navigation shows numbers; SEO-Sensei and AURA are single column.
- ≥1100 px: margin source notes (measured; they open inline if they would touch media).
- Above 1500 px the root size grows to 145%; Chad and the dots scale with it.

## Protecting the design while optimising
Run these after any change to scripts or CSS. All need the preview on :4322.

```
node tests/visual/clearance.mjs            # titles vs Chad vs text column, from pixels, 19 viewports
node tests/visual/layout-checks.mjs        # and --fixtures
BROWSERS=chromium,firefox,webkit node tests/regression/chad.mjs
BROWSERS=chromium,firefox,webkit node tests/regression/title-probe.mjs   # run one engine at a time if on a time limit
npm test                                   # unit + browser QA
node tests/regression/interactions.mjs
```

These take several minutes each and drive a real browser; on this laptop, run them one at a time.

Also look at the pages. Most defects in this pass passed every check that existed at the time.

## Outstanding engineering issues (yours)
- **Cold LCP** is about 1.1 s in the lab, up from about 0.7 s: the price of preloading three fonts to remove a 0.046 layout shift.
- **Startup blocking time** was noisy between runs and has not been investigated.
- **Canvas cost:** a moving pointer over a title uses about half a core in the lab; the renderer redraws every dot.
- **Git history privacy:** local commits `7ec3ed7`, `5615ada` and `9a86511` contain the owner's email in résumé sources. Decide before any push.
- **Deployment and DNS:** not done. See `DEPLOY.md`; write the is-a.dev request by hand.
- **Unverified content:** HackAbhigna date (omitted), third place (Devpost blocks scripts), DataCamp and LinkedIn links (bot-blocked).
- **Flaky once:** `tests/qa.mjs` Firefox phone-320, the Index jump to Slate, landed 3 px outside its 160 px tolerance in one of four runs.
- **Tooling:** `tests/visual/audit.mjs` crashes Firefox and WebKit at one screenshot; no `.gitattributes`, so Windows warns about line endings.
- **Not tested:** physical phones, real Safari, screen readers, slow networks, the production domain.

Do not touch in an engineering pass without asking: résumé sources and PDFs, other project repositories, the copy's claims and numbers.
