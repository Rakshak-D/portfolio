# Unified Art Direction — M2A

## Hypothesis

Let Kinetic Atlas establish the spatial editorial world, while Framebreak contributes expressive typography and one crop/release/focus grammar. The identity aperture begins as a cut through the RAG-PDF poster; it opens into the same poster in a three-piece field, then the selected artwork enlarges into a readable project opening. This route is an art-direction proof, not an approved public homepage.

## Trial system

- **Palette:** aubergine `#24162E` anchors the stage; paper `#F1ECE4` is reserved for poster surfaces and clear contrast; coral `#FF7067` marks the cut and active navigation; lilac `#CAB0FA` and mint `#B6E7CC` distinguish poster compositions. The paper is an artwork material, not a general beige page surface.
- **Typography:** Bricolage Grotesque provides the expressive identity and titles; Fraunces Italic supplies selective editorial contrast; IBM Plex Sans handles reading and controls. The browser result gives Bricolage a compact, distinctive display voice while Plex keeps small navigation clear; the balance remains open to review.
- **Licenses/loading:** each family is SIL Open Font License 1.1, verified against its Google Fonts source license: [Bricolage Grotesque](https://github.com/google/fonts/blob/main/ofl/bricolagegrotesque/OFL.txt), [Fraunces](https://github.com/google/fonts/blob/main/ofl/fraunces/OFL.txt), and [IBM Plex Sans](https://github.com/google/fonts/blob/main/ofl/ibmplexsans/OFL.txt). Latin WOFF2 subsets and the corresponding license texts are stored in `public/fonts/` (~199 KiB combined font data). Fonts use `font-display: swap`; only Bricolage is preloaded.

## Graphic and interaction rules

- Rectangular paper boundaries establish a shared crop. Coral marks where content releases or receives focus; poster edges and alignment provide the other recurring geometry.
- RAG-PDF uses separated title fragments and a diagonal recombination cut; Sentinel uses a title-only focal ring; SEO-Sensei uses stepped typographic rhythm. These are abstract title-inspired studies, not diagrams of actual project behavior.
- Keep the index present and usable throughout. The same poster element moves from aperture to field to focus; selecting a project enlarges that artwork and pairs it with only the title and a design-only notice.
- Desktop permits small bounded panning on the open stage. Poster controls and the index provide direct selection without dragging. Escape restores the prior view and focus. Reduced motion removes state transitions.

## Mobile strategy

Mobile gets a shorter identity scene with the RAG-PDF cut kept prominent, a vertical composition for overlapping artwork, and a three-item index below the stage. The focus layout stacks the selected poster above its text and return control. Tap and index navigation remain sufficient; spatial dragging is not required.

## M1 reuse and approval

M2A reuses the shared truthful identity, title-only project data, design-only notice, React state approach, and original inline SVG artwork conventions established in M1. The M1 routes `/lab/framebreak`, `/lab/atlas`, and `/lab/bridge` and their committed evidence are preserved. No application dependency was added.

The exact type scale, palette, poster motifs, overlap, index treatment, transition timing, desktop field bounds, and mobile proportions remain subject to independent visual review. No production design or visual direction has been approved.
