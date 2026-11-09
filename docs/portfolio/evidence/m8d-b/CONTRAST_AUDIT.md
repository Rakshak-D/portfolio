# M8D-B contrast audit

## Scope and method

Reviewed the rendered homepage and the RAG-PDF, Sentinel, and SEO-Sensei case-study routes at 1440×900 and 390×844, with focused visual checks at 320px and the existing 200% root-text tests. The local static preview was built from the M8D-A base plus this branch's uncommitted changes. Chromium computed styles, foreground alpha, ancestor background alpha, and SVG paint values were measured in-browser; the affected screenshots were inspected at their original resolution.

The comparison targets are WCAG 2.2 AA: [1.4.3 Contrast (Minimum)](https://www.w3.org/TR/WCAG22/#contrast-minimum) (4.5:1 for ordinary text and 3:1 for large text), [1.4.11 Non-text Contrast](https://www.w3.org/TR/WCAG22/#non-text-contrast) (3:1 for applicable control/state graphics), and visible focus under [2.4.7 Focus Visible](https://www.w3.org/TR/WCAG22/#focus-visible). These targeted measurements do not establish overall WCAG conformance.

## Reproduced failures and corrections

| Rendered element and surface | Before | Target | Correction | After |
| --- | ---: | ---: | --- | ---: |
| Coral focus outline against paper About content | 2.30:1 | 3:1 non-text | Replaced the single coral outline with an ink outline and paper outer ring. The Work field uses a paper ring against the dark field. | Ink/paper edge: 14.53:1 on paper; paper edge: 14.53:1 on aubergine. |
| Homepage identity RAG-PDF aperture focus cue against aubergine | 6.32:1 for coral `#ff7067` against ink `#24162e` | 3:1 non-text | Preserved the existing coral drop-shadow cue; it already exceeds the non-text contrast target on the dark identity surface. | 6.32:1; this specific rule is checked in the focus regression. |
| RAG-PDF `PDF` and Sentinel `TI` poster lettering on coral | 2.30:1 (paper on coral) | 3:1 at their displayed large sizes; the regression guard uses 4.5:1 | Changed the letters to ink. Shifted the RAG-PDF diagonal cut's lower edge from x=190 to x=206 in the 420-unit SVG viewBox so the title's measured right edge (x=200.7) no longer overlaps the same-ink cut. | Ink on coral: 6.32:1; no title/cut bounding-box overlap. |
| RAG-PDF and Sentinel diagram flow strokes/boundaries on paper and warm beige | 2.30:1 on paper; 1.99:1 on beige | 3:1 non-text | Changed only the connector/boundary paint to dark coral `#a84540`. | 4.97:1 on paper; 4.31:1 on beige. |
| RAG-PDF title slash, opening separators, retrieval arrow, evidence `≠` mark, and generated `01–04` diagram counters on paper | 2.30:1 for bright coral `#ff7067` | 4.5:1 for small text/separators and generated counters; 3:1 for the large slash, arrow, and mark | Changed these paper-surface marks to dark coral `#a84540`; the coral accent remains in the artwork on dark fields. | 4.97:1 on paper for all five mark groups. |
| SEO-Sensei weight bars against the actual translucent track composited over paper | 1.89:1 (bright coral) | 3:1 non-text | Changed coral bar fill to `#a84540`; the alternating lilac bar remains. The track is `rgba(36,22,46,.1)` composited over paper. | 4.09:1 for dark coral; 4.54:1 for lilac. |
| Small hovered “Read case study” and source-link text on warm beige | 4.31:1 for `#a84540` | 4.5:1 ordinary text | Changed the three failing paper-surface hover text rules to `#a23f3b`. Bright coral remains on dark surfaces. | 4.67:1 on beige; 5.39:1 on paper. |

The hover correction covers the About case-study labels, Sentinel entry references, and SEO-Sensei references/verification links. A decorative arrow remains `#a84540`; it is a graphic accent rather than the link name and measures 4.31:1 on beige, above the 3:1 non-text target. The focus outline and shadow form a two-color edge: the color that contrasts with the adjacent surface remains visible. The identity aperture retains its separate coral drop-shadow cue, measured at 6.32:1 against aubergine. The CSS tests inspect the rendered focus state on paper, the dark Work scene, and the identity aperture.

A follow-up DOM text scan checked the homepage Identity, Work, selected-project, About, and Contact states and all three case-study routes at 1440×900 and 390×844 after fonts loaded. It found the four regular RAG-PDF mark groups above. Reviewing its pseudo-element exclusions then exposed the generated `01–04` diagram counters, also at 2.30:1 before correction. The dark accent now measures 4.97:1 for those small generated text markers as well. The scan found no other failures among text whose solid-color surfaces could be composited directly. It intentionally excludes SVG text, pseudo-element overlays, image/gradient backgrounds, and blend modes; the relevant poster/diagram SVG paint and generated counters are checked separately, and layered artwork remains a manual visual check. This scan is targeted evidence, not an exhaustive pixel audit.

## Passing rendered text samples

These are representative computed foreground/background results after alpha composition, not the lowest ratio on every page:

| Route and sample | Effective foreground/background | Ratio |
| --- | --- | ---: |
| Home About descriptor | `#24162e` / `#f1ece4` | 14.53:1 |
| Home Contact intro paragraph | composited `rgb(204,197,195)` / `#24162e` | 10.08:1 |
| RAG-PDF scope note | `rgb(87,77,91)` / `#f1ece4` | 6.82:1 |
| Sentinel authorship note | composited `rgb(215,202,220)` / `#24162e` | 10.88:1 |
| SEO-Sensei verification note | `rgb(93,76,98)` / `#f1ece4` | 6.67:1 |

Other checked pairings include `#68527f` on beige at 4.98:1 and on paper at 5.76:1, the skip-to-content scene outline and identity aperture cue in coral `#ff7067` on aubergine at 6.32:1, and ink on warm beige at 12.57:1. Coral used as a decorative line on light paper is not relied upon as the sole label or control boundary.

## Screenshot evidence

- Poster lettering before/after: [home identity before](before/home-desktop-1440x900.png), [home identity after, desktop](after/home-identity-desktop-poster-contrast.png), [home identity after, mobile](after/home-identity-mobile-poster-contrast.png), [settled Work after, desktop](after/home-work-desktop-poster-contrast.png), [settled Work after, mobile](after/home-work-mobile-poster-contrast.png), [Sentinel poster before, desktop](before/sentinel-desktop-1440x900.png), [Sentinel poster after, desktop](after/sentinel-case-poster-desktop.png), [Sentinel poster before, mobile detail](before/sentinel-poster-mobile-detail-baseline-fill-replayed.png), [Sentinel poster after, mobile detail](after/sentinel-poster-mobile-detail.png).
- Focus indicator before/after: [About focus before, desktop](before/home-about-focus-desktop-1440x900.png), [About focus after, desktop](after/home-about-focus-desktop.png), [About focus after, mobile](after/home-about-focus-mobile.png), [case-study link focus examples](after/rag-paper-link-focus-desktop.png), [Sentinel](after/sentinel-paper-link-focus-desktop.png), [SEO-Sensei](after/seo-paper-link-focus-desktop.png).
- Additional current keyboard-focus captures: [main navigation, desktop](after/home-nav-focus-desktop.png) and [mobile](after/home-nav-focus-mobile.png); [Work poster, desktop](after/home-work-poster-keyboard-focus-desktop.png) and [mobile](after/home-work-poster-keyboard-focus-mobile.png); [SEO-Sensei source link, mobile](after/seo-sensei-paper-link-focus-mobile.png). These show a keyboard-visible ring on the actual focused control.
- SVG diagram connectors: [RAG-PDF before](before/rag-pdf-diagram-desktop-1440x900.png), [RAG-PDF after](after/rag-diagram-desktop.png), [Sentinel before](before/sentinel-diagram-desktop-1440x900.png), [Sentinel after](after/sentinel-diagram-desktop.png); mobile captures are in the same folders.
- RAG-PDF paper marks: [title slash before, bright-coral color replay](before/rag-title-marks-desktop-baseline-color-replayed.png) and [after](after/rag-title-dark-coral-desktop.png); [retrieval arrow before replay](before/rag-retrieval-marks-mobile-baseline-color-replayed.png) and [after](after/rag-retrieval-marks-mobile.png); [evidence mark before replay](before/rag-evidence-mark-mobile-baseline-color-replayed.png) and [after](after/rag-evidence-mark-mobile.png); [generated diagram counters before replay](before/rag-map-note-mark-mobile-baseline-color-replayed.png) and [after](after/rag-map-note-mark-mobile.png). Desktop and mobile counterparts are stored beside each image. The “before” captures replay the exact previous CSS color `#ff7067` on the same browser-rendered composition; they are not screenshots from a separate pre-fix build.
- Paper-surface hover labels: [About before color replay](before/home-about-work-link-hover-desktop-baseline-hover-color-replayed.png), [About after](after/home-about-work-link-hover-desktop.png), [Sentinel before replay](before/sentinel-paper-hover-desktop-baseline-hover-color-replayed.png), [Sentinel after](after/sentinel-paper-hover-desktop-after.png), [SEO-Sensei before replay](before/seo-paper-hover-desktop-baseline-hover-color-replayed.png), [SEO-Sensei after](after/seo-paper-hover-desktop-after.png).
- SEO-Sensei bars: [before route view](before/seo-sensei-desktop-1440x900.png), [after weight chart](after/seo-weight-chart-desktop.png), with corresponding mobile captures beside each image.
- Reduced-motion poster view: [desktop](after/home-work-reduced-motion-desktop-poster-contrast.png) and [mobile](after/home-work-reduced-motion-mobile-poster-contrast.png).

The “baseline hover replay” captures were produced in Chromium by applying the exact pre-correction hover color to the current page; the corresponding focus, poster, diagram, and route screenshots are actual captures from the M8D-A source before changes. No contact section or private résumé material is included in the retained screenshots.

The poster review checks SVG text paint against its intended flat field and confirms the RAG-PDF title no longer crosses the dark cut. This was a targeted rendered-color audit, not an exhaustive pixel-by-pixel scan of every anti-aliased edge, shadow, or possible browser color profile. No blanket compliance claim is made.
