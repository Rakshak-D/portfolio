# M4B browser evidence

Captured from the production homepage with Playwright Chromium. The screen captures use the listed CSS viewport dimensions; the walkthrough is an actual Playwright browser recording.

## Work field

- [Initial overlapping arrangement — 1440×900](work-initial-1440x900.png)
- [Sentinel raised by hover — 1440×900](work-hover-1440x900.png)
- [Poster movement, intermediate frame 1](exploration-frame-01.png)
- [Poster movement, intermediate frame 2](exploration-frame-02.png)
- [Field after moving SEO-Sensei — 1440×900](work-explored-1440x900.png)
- [SEO-Sensei focused opening — 1440×900](project-seo-sensei-1440x900.png)
- [Work field after returning — 1440×900](work-return-context-1440x900.png)
- [Reduced-motion Work field — 390×844](work-390x844-reduced-motion.png)
- [Browser walkthrough: explore, select, return, and use the keyboard](work-exploration-walkthrough.webm)

## Mobile and tablet reading continuity

- [RAG-PDF focus and project notes — 390×844](focused-rag-pdf-390x844.png)
- [RAG-PDF focus and project notes — 320×844](focused-rag-pdf-320x844.png)
- [Sentinel focus regression — 768×1024](focused-sentinel-768x1024.png)
- [SEO-Sensei focus with reduced motion — 390×844](focused-seo-sensei-390x844-reduced-motion.png)

## M4A comparison

M4A's [390×844 RAG-PDF introduction](../m4a/project-rag-pdf-390x844-full.png) used a 610px focused scene; the paper explanation began below a large empty section and outside the initial viewport. M4B reduces that scene to 464px at 390px and 430px at 320px, so the “Project notes” label and full verified summary are visible after the artwork without an inner scroller or scripted jump.

M4A had selectable, overlapping posters but no spatial response. M4B's [hover capture](work-hover-1440x900.png) raises the partly obscured Sentinel poster over SEO-Sensei; moving SEO-Sensei then [exposes more of the Sentinel layer](work-explored-1440x900.png). The change gives the overlap a discovery purpose and preserves the moved position on return. The collection is still a fixed three-poster composition with a direct index; this is restrained exploration, not a freeform canvas. Mobile remains index-led and uses native scrolling.
