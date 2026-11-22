# M10-E3A Accessibility Validation

**Status: M10_E3A_PARTIAL**
**Audit date:** 2026-11-22
**Baseline:** `de60da445b4ed42a3e443dd112938282d60be27e` (`origin/main`)
**Audit branch:** `audit/m10-e3a-native-zoom-at`

This audit records actual Edge desktop browser zoom, automated browser checks, and a limited Windows UI Automation tree inspection. It makes no production changes. Native browser zoom at 400% exposed a shared minimum-width reflow issue. A real screen-reader traversal was not completed, so this audit is partial and does not close accessibility or release gates.

## Baseline and environment

- `origin/main` was verified at the baseline above. Required post-merge Actions run [45043559378](https://github.com/Rakshak-D/portfolio/actions/runs/45043559378) succeeded on that SHA; PR #14 was merged.
- The repository remained private. `origin/dev/portfolio` remained `089ed859bcfdd77857683c263383e439aa44985c`.
- The audit branch was created from the verified baseline. No production source, CSS, JavaScript, tests, dependency files, or indexing metadata were changed.
- Browser: Microsoft Edge `157.0.4341.60` on Windows, headed desktop session, static Astro preview at `http://127.0.0.1:4323/`.
- Actual zoom was selected and visually confirmed in Edge's browser Zoom menu at 100%, 200%, and 400%. It was not simulated with CSS, viewport emulation, page scale, or screenshot scaling.
- Browser outer window: 1281 × 882 device pixels. At 100%, the CSS viewport was 1258 × 791 (`devicePixelRatio=1.25`); at 200%, 629 × 395 (`devicePixelRatio=2.5`); at 400%, 314 × 197 (`devicePixelRatio=5`). The exact viewport varied with native zoom as the same browser window was used.
- A separate native browser window sized to exactly 320px or 390px CSS width was not tested. Existing Playwright narrow-width/root-text tests are automated CSS viewport tests, not native browser zoom evidence.

## Native zoom matrix

All five routes were opened and inspected at each actual Edge zoom level. 100% captures are full-page; 200% and 400% route captures are viewport screenshots. Browser-window captures at 400% document key interaction and the RAG-PDF disclosure.

| Route | 100% | 200% | 400% | Finding |
|---|---|---|---|---|
| `/` | Inspected | Inspected | Inspected; skip link focused; native Chapters disclosure and Work navigation exercised | The page inherits the 320px minimum-width issue at 400%. Focused skip link is visible; chapter links remain reachable. With JavaScript enabled, selecting Work closes the menu and reaches `#work`. |
| `/work/rag-pdf` | Inspected; technical disclosure opened in full-page capture | Inspected | Inspected; technical disclosure opened | The page inherits the 320px minimum-width issue at 400%. The corrected image-retrieval paragraph wraps to five lines and is not clipped. |
| `/work/seo-sensei` | Inspected | Inspected | Inspected; technical disclosure opened | The page inherits the 320px minimum-width issue at 400%. No separate route-specific clipped text was observed in the inspected capture. |
| `/work/aura` | Inspected | Inspected | Inspected; technical disclosure opened | The page inherits the 320px minimum-width issue at 400%. Some text range fragments extend to about x=318.8 CSS px, beyond the 314px viewport; they remain reachable by horizontal scrolling rather than being clipped by an overflow ancestor. |
| `/work/sentinel` | Inspected | Inspected | Inspected; technical disclosure opened | The page inherits the 320px minimum-width issue at 400%. Its project-specific composition remains present. |

At 100% and 200%, the inspected routes had no document-level horizontal overflow. At 400%, each route measured `window.innerWidth=314`, `documentElement.clientWidth=310`, and `documentElement.scrollWidth=320`. The document's computed minimum width was 320px. Thus each page overflows the available client width by 10 CSS pixels (6px relative to `innerWidth`).

### RAG-PDF paragraph geometry at 400%

The native 400% zoom view of `/work/rag-pdf` was opened to the technical-evidence disclosure and `.rag-study__retrieval-note--image`. The paragraph's computed font size was 16 CSS px (64px at the 400% browser scale) and line-height was 26.4 CSS px. Its five text-range line rectangles began at x=16px and ended at approximately x=281.8, 266.2, 284.0, 295.2, and 299.0px. The containing retrieval spread had a single 288px grid track; the paragraph and its text ranges did not cross the viewport or a clipping ancestor. The paragraph remained readable without shrinking or horizontal scrolling. This verifies that the M10-E2A paragraph correction holds in this tested native zoom view; it does not negate the shared page-level 320px minimum-width overflow.

## Findings

### CONFIRMED BLOCKER — 400% reflow is wider than the available viewport

- **Routes:** `/`, `/work/rag-pdf`, `/work/seo-sensei`, `/work/aura`, `/work/sentinel`.
- **Environment:** Edge `157.0.4341.60`, Windows, 1281 × 882 outer window, actual browser zoom 400%, CSS viewport 314 × 197.
- **Reproduction:** Open any route at 100%, set Edge Zoom to 400% using the browser menu, then inspect the page's horizontal extent or attempt to read across the viewport. The page remains at a minimum width of 320px while only 310px is available to the document client area. On AURA, text range fragments end around x=318.8px.
- **Expected:** Content reflows to the narrow viewport without page-level horizontal scrolling or loss of readable text.
- **Observed:** A horizontal scrollbar is required to reach the full 320px layout. The inspected AURA text extends past the 314px viewport, though no clipping ancestor hid it.
- **Likely cause:** Unconditional `min-width: 320px` declarations at `src/styles/global.css:9`, `src/styles/press-room.css:7`, `src/styles/case-study.css:8,16`, and `src/styles/site.css:3`. The shared root minimum is sufficient to reproduce the route-wide overflow; the narrower page-specific declarations reinforce it.
- **Smallest proposed correction:** In a separately authorized implementation task, remove or relax the unconditional 320px minimum-width constraints and verify the existing 320px layouts and all five pages at actual 400% zoom. No correction was made in this audit.

### CONFIRMED NON-BLOCKER — RAG-PDF retrieval paragraph does not clip at 400%

The previously corrected paragraph wraps within its containing grid and actual viewport; its last recorded text rectangle ends at about x=299.0px. The disclosure is operable and its visible reading content remains present. See `browser-rag-retrieval-400.jpg` and `route-rag-pdf-400.png` in the evidence directory below.

### CONFIRMED NON-BLOCKER — focused skip link remains visible at 400%

At 400%, keyboard focus reveals “Skip to content” above the header. Its measured target height was 44 CSS px and its focus outline was visible. The off-screen, unfocused skip link is intentional and is not treated as hidden focusable content. See `browser-home-skip-focus-400.jpg`.

### CONFIRMED NON-BLOCKER — chapter selection at 400% with JavaScript enabled

The homepage native Chapters disclosure opened with the keyboard. Its summary measured 44 CSS px high and its chapter-link rows 48 CSS px. Enter on Work updated the fragment to `#work`; the existing progressive enhancement closed the disclosure and native scrolling reached Work. No focus-stealing or persistent menu overlay was observed. A manual no-JavaScript open-menu-then-select interaction was not separately completed; automated no-JavaScript navigation tests passed.

### NEEDS INVESTIGATION — route-specific AURA long-text wrapping

At the 400% capture width, some AURA paragraph line rectangles reached x≈318.8px. They were not clipped by an ancestor and the page's horizontal overflow permits reaching them, but the shared 320px min-width issue prevents clean reflow. Recheck this content after any future minimum-width correction.

### NOT TESTED — real screen-reader traversal

NVDA was not found in the checked standard installation locations or uninstall registry entries. Narrator was present, but no reliable speech viewer or observable spoken output was established; no real assistive-technology traversal was performed. Do not interpret the UI Automation tree or browser accessibility semantics as screen-reader evidence.

## Semantic, keyboard, and automated checks

Separate from screen-reader testing, an Edge/Windows UI Automation tree inspection was performed at 100% for the homepage and RAG-PDF route. The homepage tree exposed the skip link, named chapter navigation, main landmark, chapter headings, individual project case-study/source links, contact links, and the “Copy email” button. The RAG-PDF tree exposed the main landmark, six narrative sections, pinned source links, and the named native technical-evidence disclosure; opening it made its technical content visible in the tree. The tree did not provide observable spoken output or a verified expanded/collapsed announcement, and this limited inspection was not repeated on all five routes.

`npm run test:e2e -- --workers=2 --retries=0` passed **130/130** Chromium tests. Relevant existing coverage includes skip-link/focus behavior, keyboard and touch navigation, browser Back/Forward, reduced motion, no-JavaScript reading, copy-email success/failure, disclosure fragments, 200% CSS-root-text reflow, contrast, 320/390/768/1024/1440 CSS viewport checks, and route metadata. These automated checks do not constitute actual native zoom or screen-reader testing.

The first E2E invocation could not start its configured preview because the audit's own preview process was still listening on port 4323. Its command line identified it as Astro preview from this repository; that owned process was stopped by its exact PID. The clean rerun completed all 130 tests with zero retries.

`npm run check` passed: 36 Astro files, zero errors, warnings, or hints. `npm run build` passed and generated exactly five static routes. The quality-audit test passed and verified the five intended routes and non-indexable policy. `git diff --check` passed before this document was added and must be rerun on the final diff.

### Automated versus manual evidence

| Capability | Result | Evidence type |
|---|---|---|
| Actual Edge zoom at 100%, 200%, and 400% | Tested | Headed browser, native browser Zoom menu |
| Native zoom at separately sized 320px/390px desktop windows | Not tested | No such window was configured |
| 320–1440 viewport and 200% root-text reflow | Covered | Playwright/CSS viewport automation; not native zoom |
| Keyboard skip link and homepage chapter navigation | Tested | Automated suite; skip-link visibility and Work activation also observed at native 400% |
| Browser Back/Forward | Passed | Automated suite; no manual assistive-technology traversal |
| Reduced motion and no-JavaScript operation | Passed | Automated suite |
| Contrast, focus styles, copy-email behavior, disclosure fragments | Passed existing assertions | Automated browser assertions |
| Accessibility semantics | Partially inspected | Windows UI Automation tree: homepage and RAG-PDF only |
| Real screen-reader announcement and traversal | **NOT_TESTED** | No operable speech output verified |
| Native screen magnification/assistive zoom other than Edge zoom | **NOT_TESTED** | Not available in this audit |

## Reproducible NVDA procedure for a later manual session

1. On Windows with NVDA installed and its Speech Viewer open, start the local static preview and open `/` in Edge at 100% zoom.
2. Use `NVDA+F7` to inspect elements, then navigate by landmarks and headings. Record the actual spoken labels for the homepage chapters, project links, and contact controls.
3. Tab from the browser chrome through Skip to content, chapter navigation, project actions, and contact controls; record focus order and visible focus.
4. Open each featured case study. Use heading navigation to review all six sections, then focus and expand/collapse the native technical disclosure with Space or Enter. Record the spoken name and state.
5. On RAG-PDF, traverse the diagram's text equivalent and image-retrieval explanation. On Contact, activate Copy email with clipboard access enabled and unavailable/rejected in separate runs; record the live feedback actually spoken.
6. Repeat critical pages at 200% and 400% Edge zoom. Save the Speech Viewer transcript and browser screenshots only in approved, ignored local evidence storage; do not include private speech content.

## Evidence and preservation

Local screenshots are ignored review evidence and are not included in the documentation PR. They are under:

`playwright-report/m10-e3a-native-zoom-at/`

Key files:

- `native-zoom-control-100.jpg`, `native-zoom-control-200.jpg`, `native-zoom-control-400.jpg` — Edge's native Zoom menu showing each tested level.
- `route-home-100.png`, `route-rag-pdf-100.png`, `route-seo-sensei-100.png`, `route-aura-100.png`, `route-sentinel-100.png` — 100% full-page captures.
- `route-{home,rag-pdf,seo-sensei,aura,sentinel}-{200,400}.png` — route captures at native zoom levels.
- `browser-home-skip-focus-400.jpg`, `browser-home-nav-expanded-400.jpg`, `browser-home-work-nav-open-400.jpg` — 400% keyboard/Chapter navigation states.
- `browser-rag-retrieval-400.jpg` — corrected RAG-PDF retrieval paragraph at 400%.
- `browser-{home,rag-pdf,seo-sensei,aura,sentinel}-top-400.jpg` and `browser-{seo,aura,sentinel}-details-400.jpg` — 400% browser-window and disclosure captures; RAG-PDF's open disclosure is `browser-rag-retrieval-400.jpg` above.
- `tracked-image-baseline.json` — pre-test SHA-256 inventory for 318 tracked screenshot files.

The full Playwright run regenerated six tracked M10-A screenshots. Each was restored from a preserved copy after its backup hash matched the pre-test manifest; a final check found **0 mismatches across all 318 tracked screenshots**. Existing historical worktrees and ignored evidence were preserved. The original M10-E1 and M10-E2C reports remain unchanged.

## Release-gate status and next steps

- **CONFIRMED BLOCKER:** native 400% zoom still requires horizontal scrolling because the shared CSS minimum width is 320px while the available page width is 310 CSS px.
- **NOT TESTED:** real NVDA or other screen-reader traversal, speech output, native browser zoom on a separately configured 320px/390px desktop window, and native browser zoom on another platform/browser.
- **CONFIRMED NON-BLOCKER for this audit:** the M10-E2A RAG-PDF paragraph is readable and unclipped in the tested 400% Edge view; this does not clear its page's separate minimum-width overflow.
- Automated keyboard, reduced-motion, copy-email, contrast, no-JavaScript, fragment, Back/Forward, and test coverage remain as verified by the passing suite; they do not close manual assistive-technology gates.
- Five static routes and `noindex, nofollow, noarchive` remain intact. No deployment, public launch, merge, or indexing change occurred.

The next focused accessibility correction should address only the confirmed minimum-width constraint, then repeat actual 400% zoom on all five routes and recheck the AURA text ranges. A separate manual NVDA session is still required before claiming real screen-reader validation. This audit does not authorize either production correction or launch.
