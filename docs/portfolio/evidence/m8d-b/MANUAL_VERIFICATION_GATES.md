# M8D-B manual verification gates

## Status

- **`NATIVE_ZOOM_UNVERIFIED`** — no native Chrome 200%/400% zoom result is claimed. This M8D-B session checked the available interactive browser inventory: Chrome was open on an unrelated GitHub page and the connected in-app browser had no tabs. Selecting the Chrome window ended Computer Use because it could not determine the active URL safely. No zoom setting was changed, and no second control path was attempted after that stop. Playwright viewport changes and 200% root-font CSS checks are different tests and are not substitutes for browser page zoom.
- **`SCREEN_READER_UNVERIFIED`** — Windows `Narrator.exe` is present, but no Narrator/NVDA/JAWS process was running and this session has no safe spoken-output observation path for a genuine traversal. NVDA is not installed. No screen reader was started or installed and no system accessibility setting was changed.

## Chrome on Windows: native zoom checklist

Run this locally from the review branch. This is a manual owner checklist; none of the steps below is reported as completed.

1. Start the local static preview from a clean build (`npm run build`, then `npm run preview`) and open `http://127.0.0.1:4321/` in Chrome. Record the exact Chrome version from **Help → About Google Chrome**, the Windows display scale, browser-window dimensions, and CSS `window.innerWidth`.
2. At **100% Page zoom**, check the homepage arrival, enter Work, select each project, return with Escape, use the About and Contact anchors, and follow each case-study route.
3. Set Chrome's native **Page zoom** to **200%** from the browser menu/settings. Repeat the route and keyboard checks for `/`, `/work/rag-pdf`, `/work/sentinel`, and `/work/seo-sensei`.
4. Set Chrome's native **Page zoom** to **400%**. Adjust the physical window width so `window.innerWidth` is approximately 320 CSS px, then check the same routes. Record both physical viewport dimensions and CSS `innerWidth`; do not simulate this by changing root font size or screenshot scale.
5. At each zoom, verify the full navigation, identity/descriptor, Explore Work control, project index and selected-project Back control; title bands, technical diagrams, long text, About/Contact links and source navigation must remain visible by normal scrolling. Check keyboard focus, the sticky-header anchor offset, Escape return and browser Back/Forward. Record any clipping, overlap, hidden labels, document overflow or control whose focus is obscured.
6. Capture screenshots locally for the actual failing/passing states. Avoid publishing a Contact capture unless the owner has separately approved those private contact values.

Report browser version, zoom percentage, physical viewport, CSS viewport, route, keyboard path and screenshot filename for each check. A `window.devicePixelRatio` change or a resized viewport alone is not proof that native page zoom was used.

## Screen-reader walkthrough checklist

Use only an already available assistive technology; do not install software for this check.

1. Record the product/version and browser/version. On the homepage, traverse landmarks and headings, activate Skip to content, and traverse Main navigation and the project index.
2. Activate the RAG-PDF aperture, listen for the Work announcement, select each poster with the keyboard, and check that the title/summary announcement matches the selection. Press Escape and confirm the selected index link receives focus.
3. Open `/work/sentinel` directly. Traverse the named navigation, heading hierarchy, poster caption, technical diagram's text equivalent, evidence/links and Work return.
4. Note duplicated or missing speech, controls announced as disabled/links/buttons, focus that becomes silent/off-screen, or reading order that does not match the visual order.

Attach only concise observations and sanitized screenshots. Do not interpret Playwright `ariaSnapshot()` output as actual screen-reader compatibility evidence.
