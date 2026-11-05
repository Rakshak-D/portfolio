# Production release-readiness audit

**Recommendation: NOT READY.** The current private, non-indexable build is functional for review, but it is not cleared for public release. Final publication approval is outstanding, the build still includes the internal `/lab/` routes, and no hosting/deployment configuration or security-header policy exists.

## Audit basis

- Portfolio repository: `Rakshak-D/portfolio`, private GitHub repository.
- Audited source baseline: `feat/m6a-personal-sections` at `5c1c692c80d84043e9e1ede74bcf0e0f982e787f`. This M7A work was based on that exact head; prior branches and evidence were preserved.
- Audit environment: Windows 11, Node `v24.14.0`, npm `11.12.1`, Astro `7.4.5`, React `19.3.1`, Playwright `1.64.1`; static Astro output.
- Browser versions: Chromium `156.0.8078.4`, Firefox `157.0`, WebKit `27.2`. Lighthouse `13.6.0`; axe-core `4.14.0` was injected from a temporary tool directory and was not added as a dependency.
- `npm ci` completed successfully (278 packages installed; audit reported 0 vulnerabilities). No dependency or lockfile changes were made for M7A.
- Production routes audited: `/`, `/work/seo-sensei`, `/work/rag-pdf`, `/work/sentinel`. The build also emits `/lab/`, `/lab/atlas`, `/lab/bridge`, `/lab/framebreak`, and `/lab/unified`.

## Visitor journey and behavior

Direct loading and refresh worked for all production routes. The homepage's identity aperture opens Work; bounded poster movement, keyboard selection, the permanent index, project reading, Escape, return-to-Work, and About/Contact anchors were exercised. Browser back/forward over homepage hash sections returned to the expected anchor while preserving the active Work scene. Existing Playwright tests verified touch selection without dragging, reduced motion, no-JavaScript reading, source links, case-study navigation, and focus restoration.

All current section links resolve. Internal hash targets exist, external links opened in new tabs include `noopener noreferrer`, and the checked pages produced no browser console exceptions or horizontal overflow. No incorrect persistent section highlight was found: the header does not currently maintain an active-section marker (`aria-current`); its coral hover treatment clears on pointer exit. This avoids a stale marker but leaves the current section unannounced in the navigation.

One context loss remains: returning from a case study to `/#work-index` remounts the homepage in Work but selects the default RAG-PDF poster, not the project that opened the case study. Reproduction: select Sentinel or SEO-Sensei, open its case study, activate Work in the case-study navigation. This is P2 and does not break the route or reading content.

## Accessibility

- axe-core reported **0 violations** in 20 scans: each production route at 1440×900, 768×1024, 390×844, and 320×844, plus homepage Work and focused-project states at 1440px and 390px. Two follow-up scans after adding named-group semantics to the SEO-Sensei and RAG-PDF snippets also reported zero violations. One or two manual-review items per scan remained, mainly contrast sampling for layered SVG artwork and decorative-only glyphs; automated scans do not establish contrast for these overlapping pixels.
- The audit fixed accessible-name mismatches on the visible `RD` mark, artwork links, project source links, and About/Contact links; a low-contrast coral RAG-PDF caption now uses ink. SEO-Sensei's fixture excerpt and RAG-PDF's retrieval relationship now expose valid named groups instead of labels on unnamed generic elements.
- Existing keyboard tests confirmed visible focus, selection, Escape and focus restoration. Existing Chromium touch tests confirmed index-led operation. Case-study content and primary navigation remain present without JavaScript. Reduced-motion checks removed the large transitions in all three browser engines.
- A 200% root-text enlargement diagnostic at 320 CSS pixels produced no document-width overflow on the homepage and all three case studies. Zoom/reflow was not exhaustively assessed with assistive technology.
- No physical screen-reader session or user test was performed. Manual contrast review of the complex posters/diagrams remains necessary. This is not a WCAG conformance claim.

## Responsive and cross-browser results

Chromium, Firefox, and WebKit each loaded all four production routes at 1440×900, 768×1024, 390×844, and 320×844 (48 route/viewport loads total). No horizontal document overflow or console exceptions were observed. The same engines completed pointer and keyboard entry, poster selection, Escape/focus restoration, case-study navigation/return, and reduced-motion checks. Touch interaction was tested in Chromium mobile emulation, not on physical devices or in Firefox/WebKit touch mode.

The clearest visual defect was SEO-Sensei's 320px cover, where the explanatory text was squeezed beside the poster. It now uses a single-column mobile order: readable full-width lead, recognizable poster, then links. Fresh captures are in `docs/portfolio/evidence/m7a/`: `seo-sensei-before-320x844.png`, `seo-sensei-320x844.png`, `seo-sensei-full-320x844.png`, `seo-sensei-390x844.png`, and `seo-sensei-reduced-motion-390x844.png`. The 320px CTA remains below the artwork in normal page flow; it is not clipped or hidden.

The current homepage and case studies retain the approved editorial identity. No broader redesign was warranted. The homepage's measured CLS is close to the 0.1 threshold and is called out below for follow-up.

## Performance measurements

Lighthouse ran against the local Astro production preview with its simulated mobile profile (150ms RTT, approximately 1.6Mbps downstream, 4× CPU slowdown). These are laboratory observations from one local environment, not field/Core Web Vitals data.

| Route | Performance | Accessibility | Best practices | FCP | LCP | CLS | TBT | Transfer / requests |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `/` | 0.98 | 1.00 | 1.00 | 0.8s | 0.8s | 0.097 | 0ms | 292,623 B / 11 |
| `/work/seo-sensei` | 1.00 | 1.00 | 1.00 | 0.9s | 0.9s | 0.000 | 0ms | 219,895 B / 6 |

On the homepage, transferred assets included about 205KB across three self-hosted fonts, 76KB across six script files, 5.3KB CSS, and a 6KB document. SEO-Sensei requested no JavaScript; its initial transfer was almost entirely the same font set. Only the homepage hydrates the React interaction island. The poster illustrations are inline SVG rather than raster files. Main-thread blocking was 0ms in these two runs; Lighthouse estimated 0.1s JavaScript execution on the homepage. The homepage CLS value (0.097) is borderline and should be checked again after any release-shell changes. No optimization was made because LCP and blocking time were already low, and the three licensed fonts support the approved design.

## Content integrity, sources, and privacy

The public copy was reviewed against `PROJECT_EVIDENCE.md` and the pinned project sources. RAG-PDF `main` remained at `7e9522618296af6a7f25652cc8161009d9a92685`; SEO-Sensei remained at `eefd2393cb3447d15e4068159b5c1bdd6dd1605c`. Sentinel advanced from the case-study pin `63b8e3450e7837be02a77dc10bdf036487753d29` to current `main` `2c044aaf3fd8fe334bbf6875a51dfc0843a58084`. The portfolio evidence inventory and Sentinel page now identify the older snapshot and link to the newer deterministic triage/evaluation code. The current CR1 matrix still marks row D `PARTIAL`; the case study does not claim that gated model-mediated work is complete. No upstream project test suite was run as part of this audit.

No new achievements, metrics, personal contribution claims, deployment claims, or live project screenshots were added. The only new factual detail is a clearly separated Sentinel freshness note describing current source code; it is not folded into the older pinned case-study test/results claims. The repository and project illustrations are identified as illustrations where relevant. External links checked for the portfolio content point to the verified GitHub repositories/profile and immutable source references. All three included font families have local SIL Open Font License files. A scoped search of tracked source/configuration found no credential files or private keys; no unrelated personal directories were scanned. The site has no backend or contact form, and no direct email was present or inferred.

## Corrections made

1. Reflowed the SEO-Sensei cover at narrow mobile widths so the lead text and poster have usable width.
2. Corrected accessible names on production controls and fixed the RAG-PDF caption contrast.
3. Gave two case-study snippets valid named group semantics and added a regression assertion.
4. Added `noindex, nofollow, noarchive` directives to both internal lab layouts; added a test that all nine generated routes retain the robots/Googlebot release gate.
5. Rechecked Sentinel source freshness and updated its page and evidence inventory without silently replacing the pinned case-study claims.

No framework, dependencies, package lockfile, or project data model changed.

## Remaining defects and release gates

### P0

- None identified in the tested local build.

### P1 — resolve before public hosting

- **Publication/release approval:** the site is private and this audit does not grant public-release approval. Confirm final personal-copy and portfolio publication intent before launch.
- **Internal routes:** the five `/lab/` routes are still emitted into the static build. The new robots directives are indexing guidance, not access control. Before public hosting, either remove/exclude them from the production build or explicitly decide to publish them.
- **Deployment:** no host, domain, deployment pipeline, security headers, or production error/redirect behavior has been configured or measured. Decide and test those on the chosen host before release.

### P2 — track or resolve as appropriate

- No verified résumé file was found in the portfolio repository or supplied project materials. A verified asset and explicit publication approval are required before adding a résumé link; no placeholder was created.
- GitHub is the only verified professional contact destination. No direct email or other contact channel was supplied and approved.
- Case-study return resets the selected Work poster to RAG-PDF, as described above.
- Header navigation does not indicate the current section with an active state or `aria-current`.
- Homepage CLS measured 0.097 in the local Lighthouse run, near 0.1; remeasure after the eventual production shell and investigate if it rises or remains unstable.
- Manual screen-reader traversal and contrast review of layered artwork/diagrams remain outstanding. Lighthouse/axe scores do not substitute for this review.
- Current upstream sources should be rechecked at the release review; Sentinel was newer at this audit and is explicitly annotated, while the RAG-PDF and SEO-Sensei pins had not changed.

## Release prerequisites

1. Confirm public-use approval for personal content and the selected projects; supply an approved résumé only if it is to be published.
2. Decide whether internal `/lab/` routes and historical evidence should be omitted or deliberately hosted.
3. Select hosting/domain, configure and verify headers, redirects, canonical/social metadata and HTTPS on the actual host.
4. Recheck upstream source heads, links, the noindex policy, performance, and manual assistive-technology behavior against the release candidate.
5. Remove `noindex` only after explicit launch approval; never treat the directive as a privacy boundary.

The site remains private, `noindex`, and unreleased. This audit does not perform cleanup, merge branches, configure hosting, or deploy.
