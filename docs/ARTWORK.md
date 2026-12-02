# Artwork and motion

## Original assets

The paired eyes are assembled from independent SVG eyelid masks, shadow layers, gaze groups, pupils and highlights. Their left/right resting geometry differs slightly; most blinks are coordinated with a 19 ms offset. The iris texture is reused at different rotations and clipped into each independent eye.

`public/art/iris.webp` was generated during this session with the built-in image-generation tool, without reference images. It is not an anime screenshot, character illustration, copied asset, or application demonstration. The original generation was optimized to 640×640 WebP at quality 84 for public delivery. The delivered asset is 90,758 bytes.

Generation prompt, preserved for repeatability of direction (generation is not deterministic):

> Single centered circular iris viewed straight-on; black pupil approximately 28% of iris diameter; black exterior; no face, skin, eyelids, lashes, text or symbols. Pale glacial blue and pearl-white, dense irregular organic radial fibers, dark grooves, branching filaments, uneven inner collar, darker limbal ring. Macro detail with an etched quality. Restrained silver and steel-blue; no glow, galaxy, anime character or large white pupil reflection. Original artwork intended to be clipped into two separately animated eyes.

`src/scripts/ribbon.ts` generates the original parametric line drawing. It renders into the initial HTML and changes shape through a labelled native range control. Its two folds repeat the paired visual rhythm of the opening. It is artwork, not a simulated project feature.

The favicon and interface symbols are original SVG paths. Drawing the arrows and pause symbol explicitly avoids missing Unicode glyphs in browsers with different fallback fonts.

## Motion constraints

- First opening: approximately 1.2 seconds, with an 85 ms left/right opening offset.
- Blink: approximately 370 ms, with a 19 ms offset; irregular idle interval of 5.1–9.4 seconds.
- Gaze: bounded to 15 SVG units horizontally and 9 vertically, eased until it settles.
- No continuous idle animation loop. Offscreen/hidden-page work is suspended.
- First-paint concealment has a bounded static fallback. Late enhancement skips the introduction.
- Reduced motion and manual pause remove autonomous animation; direct Focus input still works.
- Native scrolling remains intact, including hash links, refresh and browser Back.

## Fonts

Bricolage Grotesque is used for large identity type. IBM Plex Sans is used for controls and concise factual text. Both were already self-hosted in the original repository; the original OFL license texts are retained. The old Fraunces font is no longer used and was removed from the active tree.
