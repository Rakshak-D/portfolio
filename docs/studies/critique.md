# Three visual studies

Open `studies.html` in a browser. The top switch changes the complete composition, artwork treatment, and discovery model. The switch is study tooling, not proposed production navigation. The file is self-contained, uses no third-party imagery or network services, and is not a public route.

## A — Afterimage

Two finely engraved blue irises emerge from almost black sclera. Thin upper/lower lid contours imply a face without drawing a character. The large cropped sans-serif name gives the eyes a typographic counterweight. Native vertical scrolling moves into an intersecting ribbon made from the same line language.

**Strength:** the most direct emotional connection; a coherent transition can carry iris fibers into the lower artwork. It remains legible when no projects are published.

**Risk:** the large name can compete with the eyes, and the cyan should be controlled carefully. A production pass should remove the instructional “Move. They notice.” once the interaction is self-evident. The lower scene currently tests a visual language, not a final content structure.

## B — Stereoscope

Two tall oblique apertures contain individual eyes and topographic contours. Warm muted olive/silver replaces blue. The split wordmark and asymmetrical aperture heights suggest an optical instrument. A native horizontal artwork rail tests spatial discovery without hijacking vertical scrolling.

**Strength:** the strongest spatial grammar for independently added exhibits; native scrolling and explicit arrow buttons work with touch and keyboard.

**Risk:** the tall housings can make the eyes feel like instruments instead of a presence. It also introduces more compositional machinery and requires a separate mobile composition. The art rail is explicitly a study and must not become invented project content.

## C — Palimpsest

Asymmetrical charcoal eyelid strokes, near-monochrome irises, a tilted eye field, and an italic serif name create a hand-drawn, quieter direction. Scroll opens two dark curtains onto a radial scratched field and identity.

**Strength:** the least technological and most tactile interpretation. It avoids the obvious anime/blue-eye association and gives stillness a larger role.

**Risk:** monochrome eye detail may disappear on dim displays. The distressed strokes can read as ornamental rather than expressive if overused. The curtain effect must never obstruct content and is removed entirely under reduced motion.

## Recommendation for production

Use **Afterimage** as the base: its pair of eyes is immediately recognizable, and the etched line language is reusable through a whole site. Borrow the deliberate asymmetry and restraint from the drawing technique of C, without combining the layouts or adding its curtain. Consider a native horizontal exhibit rail only once at least two verified projects are actually published; zero projects should yield a complete art experience rather than an empty shelf.

This is an initial design judgment, not a claim that the concepts have passed visual review. Root should inspect each in desktop/mobile, watch opening and blinking, move the pointer, use the controls, and revise the chosen design after seeing it rendered.

## Implemented prototype behavior

- Separate opening timing for the two eyes; 1.1-second ease-out opening.
- Seeded original iris fibers, crypt-like contour fragments, catchlight strokes, and layered lid lines.
- Small gaze offsets on pointer movement or touch down.
- Irregular natural-speed blinks, independently scheduled per eye for exploration (production should coordinate most blinks, leaving a small asymmetry rather than frequent apparent winking).
- Reduced motion shows the artwork immediately, stops the animation loop, and removes the curtain.
- Animation pauses while the page is hidden; inactive studies do not animate. A production implementation should also suspend its RAF fully when the eye scene is offscreen.
- B's artwork rail uses native scrolling; arrow controls invoke a bounded horizontal scroll.
- Every concept keeps ordinary navigation and factual identity/contact access.

The final site should retain the original artwork mechanism and the selected composition, not ship this three-concept switch.
