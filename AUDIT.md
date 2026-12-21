> **Baseline document.** This describes the Kinetic Index build preserved on branch `kinetic-index-baseline` (tag `kinetic-index-qualified`). The current build is "Paper Trail"; see [REDESIGN.md](REDESIGN.md). Selectors, counts and file names below refer to the baseline.

# Kinetic Index • final audit

18 December 2026 · Local Astro static preview · Google Chrome on Windows

## Review the work

[Desktop recording](output/playwright/audit/after/desktop.webm) · [Touch emulation recording](output/playwright/audit/after/phone.webm) · [Desktop full page](output/playwright/audit/after/1440-full.png) · [Phone full page](output/playwright/audit/after/390-full.png)

The recordings capture browser frames during scripted native smooth scrolls, interaction and navigation. The desktop walkthrough includes wheel reversal, document drag, all five project dialogs, the five dial positions and contact. The phone walkthrough includes taps, all five examples and Punctum details. The automated suite separately sends a touch swipe and exercises reduced motion. Full-page screenshots show layout, while the recordings show scroll-driven positions and fixed bars.

| Stage | Desktop | Phone |
| --- | --- | --- |
| Opening | [Folio](output/playwright/audit/after/desktop-home.png) · [Crossing](output/playwright/audit/after/desktop-crossing.png) | [Opening](output/playwright/audit/after/phone-home.png) · [Landscape](output/playwright/audit/after/667-home.png) |
| RAG-PDF | [Source selection](output/playwright/audit/after/desktop-rag-sample.png) | [Citation](output/playwright/audit/after/phone-rag-sample.png) |
| SEO-Sensei | [Report](output/playwright/audit/after/desktop-seo.png) · [Notes](output/playwright/audit/after/desktop-seo-detail.png) | [Redirect](output/playwright/audit/after/phone-seo-sample.png) |
| Punctum | [Register](output/playwright/audit/after/desktop-punctum.png) | [Seven commits](output/playwright/audit/after/phone-punctum-sample.png) |
| AURA | [Archived workspace](output/playwright/audit/after/desktop-aura.png) | [Confirmation](output/playwright/audit/after/phone-aura-sample.png) |
| Slate | [Building](output/playwright/audit/after/desktop-slate.png) | [Owner](output/playwright/audit/after/phone-slate-sample.png) |
| About | [Project dial](output/playwright/audit/after/desktop-dial.png) · [Journey](output/playwright/audit/after/desktop-journey.png) | [Résumé action](output/playwright/audit/after/phone-about.png) · [Contact](output/playwright/audit/after/phone-contact.png) |

## Creative and interaction findings

- The original shutter moved during transitions but had no function at either end. It now opens Work on the title and becomes a five-link dial at About. Each socket previews a name and turns the blades on hover or focus. Left and Right wrap locally, Enter follows the link, and the centre opens the directory. On touch each symbol jumps directly. The opening orbital movement plays once. There is no continuous idle loop or scroll capture.
- A quick pair of Right presses from RAG-PDF originally landed on SEO-Sensei. The second step now uses the requested destination. Chrome also applied a residual scroll delta after interruption, so alignment is checked when programmatic movement settles. Wheel, touch, manual scrolling keys and other pointer input relinquish that target. A regression test requires the correct project and top position. Drag cancellation, capture loss and window blur restore the last committed state.
- The expanded magnifier used to force 404 regardless of the finding. The lens now follows the shared selection in both views. Chrome showed the redirect at the intended −272px offset while expanded.
- The old landscape opening left the project below the fold. [Compare the original](output/playwright/audit/before/667-home.png) with the compact layout above. The mobile poster width rule also stretched the incoming shutter across the preceding finding. It now excludes the transition, background and punched edge. The tests check shutter dimensions. Tall scenes still scroll past the fixed bars. The entire scene will not fit in a short viewport.
- The original [orange field](output/playwright/audit/before/punctum.png) competed with the screenshots. [Light Ember](output/playwright/audit/before/ember.png) and [dark Ember](output/playwright/audit/before/dark.png) used the Android design values in Chrome. The lighter surround matches the example account’s paper and keeps the dark disc base clear. The final register uses the fired accent for selection, punch and phone edges. The dark trial lost the base against its background.
- Repeated numbering and generic drag prompts gave way to project-specific verbs. Captions identify recorded material. Inline resources share a component with project notes. All three synthetic citations link into the repository PDF. Only the 184-watt response is a captured run. The other choices are local illustrations.

## Content checks

[Repository revisions, evidence paths and contribution commits](README.md#evidence-and-attribution) are retained with the project. The approved AI/ML PDF and TeX update the older master’s research dates. The page uses January 2026 to present for RAG-PDF and shared credit on SEO-Sensei. The ten-query comparison is historical. No generalized quality score is presented on the site. The résumé’s research metrics and unreleased build claims are author-supplied and were not independently reproduced.

- RAG-PDF has a hosted reader with a local engine requirement and a beta release. The three quotations match extracted PDF text.
- The 53-page SEO example, noindex route, broken link and redirect match the Saltmarsh fixture. The recorded report opened after an initial 503. The v2.0.2 release and v2.0.1 extension ZIP are distinct destinations.
- Punctum’s Android release includes the APK. The sample models a time interval, separate from the illustrative disc. Partial sync limits remain explicit.
- Original AURA team work used llama.cpp and ChromaDB. The SQLite and Ollama edition is archived. Slate remains attributed to SixSeven. Specific individual work is supported by commits for original photo times, owner notes and role checks. No invented Slate screenshot or hosted demo.
- Education, hackathon placing, credentials and skills were cross-checked with résumé records. IBM’s credential displayed the recipient and date. DataCamp challenged automated access, LinkedIn gated the profile and NPTEL returned certificate landing pages. Issuer-level confirmation of all credentials was unavailable.
- The approved PDF’s combined email and location line and mail link were removed from the portfolio copy. The original files were left in place. Text comparison preserved every other word and all nine HTTPS links. Two PDF readers, an object scan and a rendered page review checked the result. SHA-256 of the served copy matches the local asset. Print profile is supplemental.

## Technical checks

- Astro check on 20 files returned zero errors, warnings or hints. Static build and npm test passed. The browser suite checked dialogs, escape and focus restoration, swipe, drag, keyboard navigation, examples in both views, internal requests, image decoding, reduced motion and axe. No axe violations were reported in scanned states. Both WebMs were opened and decoded in Chrome.
- An independent focus sweep checked visible main controls smaller than the available reading area at 320×568, 390×844, 667×375, 820×1180, 915×412, 1024×640, 1280×720 and 1440×900. No obscured eligible controls, horizontal body overflow or unresolved hash targets were found. Additional suite layouts included 320×640, 820×800 and 1024×768. Reviewed both full-page captures and individual stages.
- Before the change all five PNGs loaded on entry, totalling 720,387 bytes. Both final recordings requested only the 102,351-byte reader image on entry. The remaining 618,036 bytes are deferred. Images keep intrinsic dimensions and original resolution for inspection. The final build has one 6,861-byte JS bundle and 28,572 bytes of CSS before compression. Fonts are local. The résumé downloads on demand.
- Four moderate npm audit entries traced to the same build dependency. A scoped SVGO override resolves css-what 8.1.0. A selector-based SVG optimization smoke test, the production build and npm audit passed. Audit reported zero known vulnerabilities. Revisit the override on the next Astro or SVGO update. This was a dependency and static output review, not a penetration test.
- Compared the source and lockfile with a local pre-audit snapshot because this folder had no Git history. Only dist is intended for static hosting. No publication, push or old portfolio changes.

## Remaining boundaries

Chrome touch emulation does not cover physical iOS or Android browser chrome, Safari, Firefox, hardware screen readers or spoken navigation. PDF page fragments depend on the viewer. Hosted services can sleep or require a login. There was no fresh AI inference, APK installation, production network benchmark or host-header assessment. No public deployment was performed.
