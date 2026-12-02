# Independent technical review

Review snapshot: 2026-12-02, after the first 17-test browser pass and before the
author's final refinement. Scope: `src/scripts/experience.ts`, the eye artwork,
shared layout/navigation, CSS, project rendering, publication guards and tests.
This is a findings record, not a claim that these issues remain after subsequent
fixes. The reviewer changed no application code.

Evidence consisted of source inspection, the existing recorded browser samples,
and one isolated execution of the actual interaction script with a small DOM
stub. The reviewer did not rerun a browser or claim additional viewport coverage.
The icon, sclera, eye spacing and typography changes already in progress were
excluded from this review.

## Follow-up status

The author applied fixes during review. A subsequent source read confirmed the
following state; browser retesting belongs to the release verification run.

| Finding | Follow-up state |
| --- | --- |
| T1 | Addressed in source: independent draft fixtures and publication-dependent route expectations. Content/browser retest pending. |
| T2 | Addressed in source: `motionChoice` is retained when the system preference changes. The same isolated logic reproduction now passes; browser lifecycle retest pending. |
| T3 | Pre-paint concealment and a bounded 1.8-second static fallback added. Verify late-loading enhancement also skips a now-visible entrance, then browser-retest first paint and failure. |
| T4 | Addressed in source: Index selection retains its destination for focus; dismissal retains opener restoration. Keyboard navigation retest pending. |
| T5 | Addressed in source: entrance animations now use backwards fill. Intermediate-scroll opacity retest pending. |
| T6 | Addressed in source: the shared fallback links to `/#contact`. Published-page no-JavaScript retest remains a future exhibit check. |

## Original findings and evidence

### T1 — Publishing a valid project breaks the documented verification workflow

`tests/project-publication.test.ts` asserts that the live catalogue contains
exactly the three draft slugs, that every item is draft, and that
`publishedProjects` is empty. Other fixture tests spread that live catalogue
while expecting only their synthetic published entries. The last browser test
also hardcodes all three names as absent and all three routes as 404.

Consequently, following `docs/ADDING_PROJECTS.md` to publish a verified RAG-PDF
record makes the required tests fail even if its route and media are correct.
Removal and reordering also conflict with the exact-slug-list assertion. Keep
validation fixtures independent of the live catalogue. Derive the live-site
expectations from draft/published records, including real 200/404 assertions.
This fixes a concrete maintenance gate; it does not require a new content system.

### T2 — An explicit motion pause is overridden by a system preference change

The `systemMotion` change listener calls `setMotion(!event.matches, false)`
without considering the user's saved or current manual choice. Reproduction:
pause motion, switch the system preference to reduced motion, then switch it
back. The eyes resume even though storage still records the explicit pause.

Executing the actual transpiled script with a DOM stub produced:

```text
After explicit pause: motion=reduced, stored=reduced, label=Motion off
After OS preference cycle: motion=full, stored=reduced, label=Motion on
```

Track the explicit user choice separately from the system preference and apply
their intended precedence consistently. Add one targeted lifecycle assertion;
the existing pause-and-reload test cannot catch this event sequence.

### T3 — First-visit sampling starts open, snaps shut, then opens

`Eyes.astro` emits fully open aperture paths. The module closes them only at the
end of initialization, with no preceding first-visit concealment or closed state.
The existing `docs/evidence/rylix/first-opening-samples.json` records both fully
open paths at elapsed 0 and nearly closed paths at elapsed 32 ms, followed by the
intended opening. This establishes the incorrect state sequence; the trace alone
does not establish exactly which frames were painted on a physical display.

Provide a first-visit treatment before the initial paint and retain a bounded
failure fallback to the static artwork if enhancement does not finish. Returning
visitors and reduced-motion visitors should retain their immediate static state.
The present test's count of distinct paths accepts an open-close-open sequence.
For the new bounded fallback, also skip the entrance if the enhancement arrives
after the fallback has already revealed the static eyes; otherwise a slow module
can produce the same reversal later in the load.

### T4 — Index navigation unconditionally restores focus to the opener

Every dialog anchor closes the dialog, and the shared `close` handler always
focuses the Index button. That restoration is correct for Escape/Close, but a
section selection needs a different destination: its target in the document.
The queued close callback can restore focus to the offscreen header after a
fragment navigation, so the next Tab returns the keyboard user toward the hero.

Differentiate dismissal from navigation. Restore the opener on dismissal; move
focus to the selected destination on same-page navigation without another scroll
jump. Verify this with the keyboard by selecting Afterimage and then pressing
Tab. Existing browser coverage tests cancellation but not selecting Index links.

### T5 — Entrance fill masks the first visitor's scroll fade

The first-visit `.hero-ident` animation uses `animation-fill-mode: both` and
finishes at `opacity: 1`. That retained animation value overrides the regular
`.hero-ident` opacity expression based on `--departure`. Returning visits do not
apply that animation, so the two visits have different departure fades.

Stop retaining the final entrance opacity after the entrance completes, or clear
the entrance state. Keep the scroll transform/fade and entrance properties from
competing. The supplied browser tests do not inspect computed title opacity
after the entrance at an intermediate scroll position.

### T6 — Project pages have a broken no-JavaScript Contact link

`Navigation.astro` uses `<noscript><a href="#contact">Contact</a></noscript>`.
The shared navigation appears on `/work/[slug]/`, but those pages have no
`id="contact"`. Use `/#contact` for this shared fallback. This becomes visible
when the first real exhibit is published; the zero-project launch cannot expose
it through an existing project route.

## Checks that did not warrant architectural changes

- The idle eye behavior uses one randomized timeout and short animation bursts;
  there is no continuously running idle animation frame loop.
- The intersection and visibility handlers stop eye work when it is offscreen or
  the document is hidden. The `pageshow` handler resets pending scroll state.
- Blocked local storage is caught, and essential home content has static HTML.
- Published routes, home exhibits and Index availability share one filtered
  build-time catalogue. Drafts are not imported by the client script.
- The postbuild guard verifies actual route/media presence. It does not claim to
  establish that a screenshot or application claim is truthful.

No additional dependencies or broad refactor are needed for the findings above.
Recheck only the affected behaviors after fixes, then continue release work.

## Final root verification

All six findings were addressed. The late-enhancement entrance now skips replay after 1.6 seconds. The rebuilt site passed 19 browser tests, including observed autonomous blinking, pre-paint visibility sampling, native navigation and blocked-module fallback. The separate review runner verified Index destination focus, first-visit scroll opacity, and preservation of manual pause through an OS preference cycle.
