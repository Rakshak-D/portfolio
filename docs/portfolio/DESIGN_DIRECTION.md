# Unified Art Direction — approved foundation (M3A accepted; release pending)

## Hypothesis

Let Kinetic Atlas establish the spatial editorial world, while Framebreak contributes expressive typography and one crop/release/focus grammar. The same RAG-PDF artwork begins as a cut beside the identity, releases into an overlapping project field, and can be selected for a title-led opening. The M2C creative foundation and M3A homepage foundation are accepted; the M4A content extension and release readiness still require review.

## Selected visual foundation

- **Palette:** aubergine `#24162E` anchors the page; paper `#F1ECE4` is reserved for poster surfaces and readable contrast; coral `#FF7067` marks the cut and active navigation; lilac `#CAB0FA` and mint `#B6E7CC` distinguish poster compositions. Paper remains an artwork material, not a general beige page surface.
- **Typography:** Bricolage Grotesque carries the expressive identity and project titles; Fraunces Italic supplies selective editorial contrast; IBM Plex Sans handles reading and controls. M3A uses these existing, locally hosted fonts.
- **Licenses/loading:** each family is SIL Open Font License 1.1, verified against its Google Fonts source license: [Bricolage Grotesque](https://github.com/google/fonts/blob/main/ofl/bricolagegrotesque/OFL.txt), [Fraunces](https://github.com/google/fonts/blob/main/ofl/fraunces/OFL.txt), and [IBM Plex Sans](https://github.com/google/fonts/blob/main/ofl/ibmplexsans/OFL.txt). Latin WOFF2 subsets and the corresponding license texts are stored in `public/fonts/` (~199 KiB combined font data). Fonts use `font-display: swap`; only Bricolage is preloaded.

## Graphic and interaction rules

- Rectangular paper boundaries establish a shared crop. Coral marks where content releases or receives focus; poster edges and alignment provide the other recurring geometry.
- RAG-PDF uses separated title fragments and a diagonal recombination cut; Sentinel uses staggered title fragments; SEO-Sensei uses stepped typographic rhythm. The M2A Sentinel ring was removed in M2B. These are abstract title-inspired studies, not diagrams of actual project behavior.
- Keep the index present and usable throughout. The same poster element moves from aperture to field to focus; selecting a project enlarges that artwork and pairs it with only the title and a design-only notice.
- Desktop permits small bounded panning on the open stage. Poster controls and the index provide direct selection without dragging. Escape restores the prior view and focus. Reduced motion removes state transitions.

## Mobile strategy

Mobile gets a shorter identity scene with the RAG-PDF cut kept prominent, a vertical composition for overlapping artwork, and a three-item index below the stage. The focus layout stacks the selected poster above its text and return control. Tap and index navigation remain sufficient; spatial dragging is not required.

## M1 reuse and approval

M2A reuses the shared truthful identity, title-only project data, design-only notice, React state approach, and original inline SVG artwork conventions established in M1. The M1 routes `/lab/framebreak`, `/lab/atlas`, and `/lab/bridge` and their committed evidence are preserved. No application dependency was added.

## M2B refinement

- The identity aperture now uses the same RAG-PDF poster as the field, clipped to a D-shaped boundary sized from the responsive identity type scale. The crop expands to the poster's rectangular boundary with a matching 12-point path; the compact “Explore” tab sits on the aperture edge. This makes the poster cut part of the name's final initial instead of a separate slash-like mark.
- The focused state keeps the selected poster large, then crosses its edge with a paper title band. The design-only notice and return control occupy a separate reading area below; no case-study claims were added.
- Sentinel now breaks its title into three staggered typographic blocks. It no longer uses the familiar target/ring motif and does not imply project functionality.
- Mobile reduces the identity type scale, aligns the aperture to the D, moves the descriptor lower in the frame, stacks the spatial posters, and retains the three-link index. Focus stays poster-led with a full-width title band and a separate notice/return area.
- M2B improves the letter-to-aperture relationship and gives the focus state a clearer editorial identity than M2A. The large wordmark, one featured poster, three-poster field, and persistent bottom index remain familiar portfolio-gallery conventions. The posters share a typographic-block vocabulary, and the sparse mobile identity still leaves open background below the index. These are review limitations, not resolved design decisions.

M2B retains the M2A fonts, provisional palette, shared title-only data, React state model, and original inline SVG artwork. It adds no dependencies. The exact type scale, palette, poster motifs, overlap, index treatment, transition timing, and mobile proportions remain subject to independent visual review. Neither M2A nor M2B is production-approved.

## M2C — approved unified visual foundation

- M2B's D-shaped crop weakened recognition of the final initial, especially on mobile. M2C restores a full, solid coral `D` in the identity wordmark and moves the same RAG-PDF poster into a nearby, independently readable and operable aperture. This preserves the crop/release relationship without making the letter depend on artwork or animation.
- The project index stacks under 430px; the 320px field keeps its three posters and direct links usable without horizontal overflow. In focus, the compact identity header stays above the selected poster. A paper title band crosses the poster's lower edge; title lettering remains visible, with the design-only notice and return control in a separate reading area.
- The M2C result is more legible than M2B and retains its editorial overlap, but still carries conventional portfolio cues: oversized identity type, one featured poster, a three-poster gallery, and a persistent index. The identity-to-poster relationship is adjacency and a shared crop/release boundary rather than a letter-shaped aperture. The palette, typography, spatial editorial hierarchy, and crop/release interaction are the approved foundation for production exploration. M3A's page composition remains subject to review.
- Existing poster illustrations, including M2B's Sentinel, were retained. No project claims or new artwork were added. No dependencies were added.
- Browser evidence lives under `docs/portfolio/evidence/m2c/`: identity, field, focus, and reduced-motion screenshots at 1440×900, 768×1024, 390×844, and 320×844; five intermediate frames for each transition; and a Playwright walkthrough showing pointer and keyboard operation with Escape returns.

## M3A — production homepage implementation (accepted foundation)

- `/` is now the real portfolio homepage. It uses a production layout and content module, keeps the M2 visual foundation, and separates the Work/identity scene from concise About and Contact content. `/lab/` holds the historical proof launcher; all four proof routes remain available.
- The RAG-PDF artwork is one shared SVG component used by both `/` and `/lab/unified`. On the homepage the same poster expands from a cropped identity entrance into an overlapping, selectable Work preview. A permanent project index selects a focused title-art state; Escape and the return control restore the prior view and focus. There are no case-study links.
- The production content module contains the confirmed name, descriptor, stated interests, candidate titles only, and the GitHub URL verified as `https://github.com/Rakshak-D`. No project descriptions, contributions, stacks, metrics, dates, publication claims, résumé links, email, phone, LinkedIn, or contact form were added.
- The public homepage uses the existing local Bricolage Grotesque, Fraunces, and IBM Plex Sans fonts and M2C palette. `PortfolioLayout.astro` provides semantic metadata and explicit `noindex, nofollow, noarchive`; no domain, social image, or canonical URL is asserted. A minimal GitHub Actions workflow runs npm install/check/build and Chromium browser tests.
- Homepage screenshots cover arrival, Work, and focus at 1440×900, 768×1024, 390×844, and 320×844, plus reduced-motion Work states. Five real transition frames and a browser walkthrough are in `docs/portfolio/evidence/m3a/`. Compared with M2C, actual navigation and concise personal sections make it a portfolio shell, while the large wordmark, featured poster, spatial trio, and title index remain familiar portfolio patterns. The art is not technical evidence; content is intentionally sparse. Review the mobile stage height and focus-panel relationship before further work.
- The site is not cleared for public release. Keep it non-indexable until project evidence and content, résumé/contact decisions, factual review, and an explicit release decision are complete.

## M4A — evidence-backed project introductions (review pending)

- Project summaries and details now come from the read-only source review pinned in `PROJECT_EVIDENCE.md`. The project art and crop/release/selection system are unchanged; a paper reading sheet follows the bounded scene in normal document flow so it can grow without clipping.
- The reading sheet stacks on mobile, keeps the index below the selected introduction, and links to each public source repository. Its evidence is code behavior, not proof of individual contribution or project outcomes.
- The homepage remains `noindex`; the M4A content and visual treatment await independent review. This does not approve full case studies or release.
