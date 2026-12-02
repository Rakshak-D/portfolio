# Independent visual review

This document records the original local design iterations. Current files in `docs/evidence/rylix` were regenerated from the recovered implementation by the cloud run linked in that directory's README. Fresh cloud results are recorded in `docs/CLOUD_VERIFICATION.md`.

## Review scope

Reviewed the actual first-production screenshots under `docs/evidence/rylix/`: desktop opening and returning state, mobile opening at 390 px, tablet opening at 768 px, mobile Afterimage, mobile contact, and the keyboard-focused desktop Index. Also read the corresponding components and motion code to distinguish a visual finding from a source-level observation.

The mobile and tablet opening images capture the opening in progress. They show the staggered eyelid state but cannot establish the settled composition. Static screenshots do not establish the naturalness of blinking or pointer response.

## What the rendered site establishes

- The generated iris texture is a substantial improvement over the study's thin regular strokes. Irregular pale fibers, dark cavities, and partial shadow remain visible at desktop size.
- The first screen is an encounter with two eyes. It does not read as a résumé or a project-card grid. Factual identity and ordinary navigation remain discreet.
- Gray typography and low-saturation illumination keep the palette coherent. The site does not depend on colored neon borders or particle effects.
- The Afterimage scene introduces a different scale and a direct manipulation control. The empty publication state is visually occupied by original artwork rather than unfinished project tiles.
- The Index has large clear destinations and a strong visible keyboard focus outline. It provides a conventional route through an otherwise unusual composition.
- Contact remains short and actionable. The two-eye return mark reconnects the ending to the opening.

## First-pass issues and bounded refinements

| Observation from evidence | Required or suggested refinement |
| --- | --- |
| Several arrow/pause glyphs render as empty boxes in the screenshots. | Replace these glyphs with small inline SVG icons. This affects visible polish and meaning. |
| `RYLIX` letters overlap enough to lose individual forms. The contact name is similarly compressed. | Loosen tracking while retaining the oversized typographic mass. The name must remain readable. |
| The mobile opening places the outer eye corners at the viewport edges. | Bring the pair closer together and leave intentional side margin; verify the fully open state. |
| The sclera is a bright, exact wedge around a richly organic iris. The two outer contours are nearly identical. | Darken the sclera and refine the corner curves. A small difference in the right lid's resting height/curvature would further reduce the polished-lens appearance. |
| The mobile Afterimage crop loses part of the left return of the folded line field. | Reduce the resting artwork scale modestly so the entire fold can be understood. An interaction can still expand it. |
| The contact eyebrow reads “On the other side” in the first screenshot. | Use the factual `Contact` label. This was already changed in the source at review time. |
| Afterimage is numbered `01` in the scene and `02` in the Index. | Align or remove the numbering. Do not retain inconsistent numbers merely for atmosphere. |
| Focus help says “Drag to refocus,” although the range input also supports keyboard operation. | Prefer `Adjust focus`, or omit the help if the label and control communicate enough. |

The first four issues were already identified by the implementation owner; the review confirms them from the rendered evidence. The remaining points are limited refinements, not a request for additional sections or effects.

## Final review conditions

Before visual signoff, inspect the refreshed settled mobile and tablet images, confirm icon rendering and readable spacing, and view the second scene after any scale change. Keep the original scope: no unpublished projects, no added slogans, no decorative metrics, and no extra interface panels to fill space.

No numerical design rating is assigned. The evidence supports a coherent direction with specific correctable shortcomings, rather than a claim of universal design quality.

## Second pass — corrected production evidence

Re-opened the regenerated mobile (390 px), tablet (768 px), and desktop opening screenshots, both Afterimage compositions, mobile contact, and the keyboard-focused desktop Index.

### Corrections verified visually

- All previously missing pause and arrow icons now render as deliberate line icons. The Index arrows, external links, email, and return control no longer contain empty boxes.
- The mobile opening now contains both full outer eye corners. The smaller bridge reads as a pair belonging to one presence rather than two objects at opposite screen edges.
- The regenerated mobile and tablet captures show open eyes, so their settled composition can now be judged. Iris fibers remain visible on the small screen, and the tablet pair has sufficient side margin.
- The sclera is less prominent. The attention remains on the textured iris rather than a bright wedge surrounding it.
- `RYLIX` retains a compact graphic silhouette but its letterforms are more distinguishable. `Rakshak D.` is also less compressed.
- The complete mobile ribbon fold is now visible. The left return no longer disappears beyond the viewport, and the native Focus control has comfortable room beneath it.
- The contact eyebrow reads `Contact`; the focus helper reads `Adjust focus`; Afterimage is consistently numbered `02` in the scene and Index.
- The Index still has a clear, unobscured keyboard focus rectangle after the icon change.

### Remaining critique

The desktop Afterimage capture includes roughly the preceding hero's bottom control row at the top, while part of the Focus control is below the screenshot's lower edge. This is a framing issue rather than an overflow or access failure: the section's 100 px anchor margin reserves space for a header that is not fixed. A smaller margin on this scene, or a slight height reduction, would present the artwork and its control together more cleanly on the tested 900 px-tall desktop viewport.

The eyes remain stylized: exact pointed outer corners and very dark sclera create a graphic, slightly inhuman presence. The richer iris and small lid asymmetry keep this deliberate rather than a pair of simple animated circles. Further realism is an artistic alternative, not a release requirement; adding skin, lashes, or character details would risk the fan-art direction the owner explicitly rejected.

The final composition is intentionally sparse. The next published exhibit should use genuine application media and keep this negative space, rather than adding panels, slogans, or a list of unfinished projects. The current zero-project state contains an opening, an interactive artwork, and a factual endpoint; it does not present an empty project shelf.

No remaining material visual defect was found in these corrected captures beyond the bounded desktop anchor framing refinement. Motion timing, live deployment, failure behavior, and accessibility assertions remain separate verification responsibilities; this visual review does not substitute for them.

## Final evidence pass

Inspected `final-desktop.png`, `final-afterimage.png`, `final-mobile.png`, `final-mobile-afterimage.png`, and `final-mobile-contact.png`. The final desktop Afterimage view now contains the complete artwork and Focus control without retaining the previous hero's controls above it. This resolves the second-pass anchor-framing issue.

The final mobile opening is deliberately captured with motion paused. It retains open, detailed eyes and a visible `Enable motion` control; it must not be described as a broken or incomplete entrance. The final affordance refinement pairs `Enable motion` with a play icon and `Pause motion` with pause bars. Both visibility states were asserted in the actual browser; the mobile image was recaptured after the change.

Also decoded representative frames across the actual `world-tour.webm` recording. The sequence matches the inspected application: opening, gaze change, blink, scrolling, Focus manipulation, contact, return, and Index. Runtime JSON separately records first-opening, autonomous idle-blink, and offscreen behavior. This is stronger evidence than isolated screenshots, while still not a claim about smoothness on untested physical devices.

The curated evidence index and precise limitations are in [evidence/rylix/README.md](evidence/rylix/README.md). At the implementation owner's request, the reviewer made only the bounded final icon refinement in `Icon.astro` and `Navigation.astro`. Astro diagnostics, the build/publication check, and the targeted motion-persistence test passed after that change. Performance and accessibility captures were not overwritten.

## Anchor refinement

The Afterimage anchor margin was reduced from 100 px to 24 px after the second critique. Final review captures show the artwork and its Focus control together.
