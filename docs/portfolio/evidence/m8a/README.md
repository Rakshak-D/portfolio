# M8A — Atlas Ink Registration evidence

The before/ captures show the approved source at 656f3f4385a7cd474ba334b96582f681b4121594 before implementation. The after/ captures show the same local production routes after the M8A change. Both sets use the built Astro site in Chromium at 1440×900 for desktop and 390×844 / 320×844 for mobile.

Evidence was captured with Playwright 1.64.1 and Chromium 156.0.8078.4 from Node 24.14.0 / npm 11.12.1. No generated mockups are included.

- The baseline desktop files prefixed desktop-1440x900- capture identity, Work entry, settled Work, each poster hover, keyboard focus, selected Sentinel, and reduced motion.
- ../m8d-b/before/home-desktop-1440x900.png and work-settled-1440x900.png show the composition before and after the change.
- after/desktop/work-entry-*.png are real transition frames. registration-*.png crop the named poster at a separate point during the same entry sequence; the millisecond suffix is the browser-clock capture target measured from immediately before the activation click.
- after/desktop/hover-*.png and keyboard-focus-sentinel-1440x900.png show the smaller exploration response and visible keyboard state. selected-sentinel-1440x900.png shows the settled project opening.
- after/mobile/ contains the 390px and 320px Work fields and the reduced-motion equivalent.
- after/recording/work-entry-and-poster-interaction.webm records entering Work, exploring all three posters, selecting Sentinel by keyboard, and returning with Escape.

All artwork, text, palette, and layout remain the existing portfolio design. The M8A changes move only existing SVG groups. This evidence is for independent review; it does not authorize deployment or publication.
