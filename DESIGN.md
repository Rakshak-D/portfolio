# Paper Trail · design system

One idea: the site is a roll of punched paper that cites its sources. Everything else follows from taking that literally.

## Material
- **Paper** `#e9e7de` with a fine grain, and **ink** `#14151a`. These carry the page. Everything else is an accent with one job.
- **One family of project colours.** Each project keeps an identity, but six of the seven are cut from the same OKLCH slice (lightness 0.40, chroma 0.09) and differ only in hue, so they read as siblings and not as unrelated themes. NORTH POLE's seal red `#9a1f2e` (hue 20) is the one deliberate exception: a little more chroma, so it cannot be mistaken for Punctum's oxide beside it, and cream text on it still clears 7:1. The six: RAG-PDF ink blue `#234877` (hue 255), CORTEX plum `#603562` (325), SEO-Sensei umber `#614100` (80), Punctum oxide `#703324` (35), AURA deep teal `#00555f` (205), Slate green `#1b552c` (150). Each is dark enough that cream text on it is 7.5 to 8.5:1 (6.6:1 for the lime highlighter on the lightest, AURA).
- **The holes always show their own project colour.** A title card has a local background in its project colour, so a half-open card can never show the previous chapter's colour or bare paper. The fixed substrate now only shows in the side margins, as a deep tint (38% of the chapter colour over near-black), so a chapter change moves a quiet edge and never a band across the content.
- **Highlighter** `#d4f03a` (a hit, a focus, the one phrase worth underlining) and **stamp red** `#a62a13` (status stamps with a rough SVG filter, 5.7:1 on paper). Secondary text is `#4a4b52` (7.0:1).
- **Type**: Newsreader (variable weight, serif, for statements, prose and the 250 px title cards, weight 800) and IBM Plex Mono 400/500 (labels, data, sources). Both are local.

## Structure
- A sticky punched **track** on the left carries the feed holes, one marker per chapter and a lime notch for the reading position. Drag it to scrub. On a phone it narrows to 26px and a bottom bar takes over (previous, chapter chip with the Index, next, Ask).
- Every sentence is a **claim**. A numbered chip opens its **source** as a sidenote in the right margin (≥1100px), or inline on narrow screens and in dense areas. The Ask dialog and the RAG-PDF lab rank these same claims.
- One chapter per project (the list lives in `src/data/content.ts`; numbers, nav, rail, Chad and the commit chart derive from it), each opened by a monumental punched title card (every dot is always present at about 58% of its size, so the name reads in any scroll state, and the dots grow to full as the card rises; reduced motion shows it fully open). Compositions: RAG-PDF sets prose over a wide plate with the limit beside the screenshot; SEO-Sensei sets its text in a narrow column beside a wide lab (a single column below 1100px); Punctum leads with the ember plate; AURA sets text beside a machine; Slate puts a ledger plate under the headline. About is voice first, then the commit tape and a timeline.

## Interaction
- Focus is a highlighter box: 2px ink outline plus a lime halo (white outline on coloured plates).
- Motion is always tied to content: the intro punch-in, the ripple under the pointer and the falling chads exist only on the hero, and reduced motion removes them without removing any function.
- Labs mount lazily as separate chunks, but `nav.ts` mounts all of them before any in-page jump, so a link never lands short because the page grew during the scroll.
- Targets are at least 24px (44px on the main controls); text is at least 4.5:1 against its background (checked by axe and by eye).

## Honest labelling (part of the design)
A demonstration says what it is: the Ask engine is not RAG-PDF's engine and uses no embeddings; the SEO fix-and-recheck is a simulation; the Punctum tape and the AURA instructions are examples; Slate's layout is illustrative and only "the engineer never sees wage amounts" comes from the handbook. There is no Slate screenshot because none existed.

## Chad (the signature interaction)
The disc a punch removes, kept alive. Chad is the reading position: it replaces the lime notch and rides the track, and the track is a metro-style map (every chapter top sits on its marker, markers keep a minimum gap, Chad is interpolated between them, so labels never collide on a short landscape screen).
- **Eyes are punched holes.** They show the current chapter's colour, so Chad is made of the same material as the site and changes with it.
- **One prop per chapter, each a small picture of that project's idea:** RAG-PDF a page whose lines are ranked by a highlighter; CORTEX bars held under a ceiling; SEO-Sensei a crawl of squares with one failed page; Punctum a clock hand lighting the ring of holes, clockwise; AURA a hopper that passes some slips and turns the rest away; Slate a hard hat and a redaction bar over the eyes; About a highlighter. Props arrive only when the page has settled, and fold away the moment the chapter changes, so a fast scroll never flickers through eight of them. On a wide rail Chad holds the prop beside it; on a phone the rail has no room, so the prop hangs under the disc on a string, drawn behind it. **Chad never paints into the text column** (the one exception is a deliberate excursion to a title).
- **It reacts to what the visitor does:** rolls with the scroll, stretches with speed, looks at the pointer or the last touch, hops when a demonstration is first operated, recognises a returning visit, and nudges toward a demonstration that has been left alone for a while. Idle: blinks, glances about, yawns, sleeps (and is startled awake). Drag it to scrub the roll; press it (Enter on the keyboard) for a note. Six quick presses shower chads.
- **Memory:** visited chapters wear a lime ring on the track, operated demonstrations a lime dot. Kept in sessionStorage only.
- **Honest by construction:** every line Chad says repeats something the page already says. Reduced motion keeps its position and props but stops every autonomous movement; with no script the old notch is simply not replaced (the notch is drawn unless `has-chad` is set).
- **Cost:** one 120×100 canvas; about 4% of a core while a prop animates, 15 frames a second when quiet, nothing when the tab is hidden or (under reduced motion) when nothing changes.

Other alive details: the hero name is scanned by a reader lamp when the visitor has been still; a title card drops a few discs as it finishes punching.

## Scale and zoom
The page is built in rem, and the root font size grows gently above 1500 CSS px of width (capped at 145%), so a large monitor gets a larger roll and larger type rather than wide gutters. The roll is 77.5rem wide; text keeps its reading measure and artwork and labs use the extra width. The numbered top navigation stays down to 821 CSS px (with labels hidden to numbers where tight); below that the Index button takes over. The track, Chad, the title dots and the hero dots all scale with the root size (`S()` in `trail.ts`). The track markers are evenly spaced between the top and bottom clearances, and the clearances include the header, so an anchor jump never lands under it.

## Address bar
The hash follows the chapter being read (`history.replaceState`, never a new history entry, removed at the top). Loading a URL with a hash scrolls to that chapter, unless the page is already inside it (a refresh keeps the reader's place).

## Titles (halftone)
Each title is still the project's name punched at monumental size, and still scroll-driven until it is open. Wherever it is on screen (how far the scroll has grown it does not matter) it answers a pointer or tap with a behaviour taken from its project, only ever by changing hole sizes (`titlefx.ts`): RAG-PDF retrieves in score tiers; CORTEX grows the area under the pointer and normalises the total, so the rest gives way; SEO-Sensei scans a band; Punctum pulses its rows in sequence; AURA holds size inside a boundary that follows the pointer and shrinks outside it; Slate lifts rows into place. The light on the rims follows the pointer. A tap or click punches the nearest hole out (a chad falls, a ring of larger holes spreads). If left alone, an open title performs its behaviour once for under two seconds, then rests for 11–17 s. A card that is off screen does nothing; reduced motion keeps taps and removes the idle moment and the easing.

## Chad v2
Chad may leave the rail once in a while (not before 14 s, then 30–50 s apart), walk to a title that is plainly on screen (the active chapter's if it is, otherwise whichever is), poke a hole, and return. Any scroll, drag or tab change sends it straight home. It is silent by design: notes still appear on a click, but nothing speaks unasked except the first hello and the quiet nudge toward an unexplored demonstration, and on a phone not even those: a bubble there could only cover the text, so Chad just hops.

## Title geometry
The punched name is fitted by its ink to the same left and right edges as the chapter's text and perforation line (a phone keeps 14px on the right instead of the column's 20). Phones set two-word and hyphenated names on two lines. Never size a title from the window width alone.

## Title input
A title's input is gated on visibility, never on scroll progress or the active chapter. The pointer is stored in the viewport and converted to card pixels every frame (a title that scrolls under a still mouse follows it and lets go of it when it has gone). Idle moments need the card at least 85% inside the part of the window the reader can see (below the top bar, above the phone bottom bar). A frame is drawn only when the picture would change: a resting pointer on a quiet title costs nothing, and the loop stops until the next input. Under reduced motion nothing animates by itself and touch gives no hover.

## Commit activity (About)
`src/data/rhythm.json` is a dated snapshot of default-branch Git history, not live GitHub data, and says so in its own `source` block and on the page. Counted: every commit on the default branch of rag-pdf, CORTEX, SEO-Sensei, Punctum, AURA and SixSeven whose author is Rakshak (name "Rakshak D" or "Rakshak-D", or his GitHub no-reply address), merge commits included, other contributors excluded, each SHA once. Time: the author date converted to India Standard Time (UTC+05:30, fixed, no DST), then a calendar day and one of eight three-hour rows. Repositories are identified by registry id, never by list position: `SixSeven` is displayed as Slate, and an unknown identifier stops the build. A hole is one (day, row); it is split into sectors when several repositories share it, sized by total count (1, 2, 3, 4, 5+). The legend buttons filter. Checked against the GitHub API's own per-account attribution (352, 2, 130, 59, 87, 144 = 774).

## Mark
A punch card with a cut corner holding an R punched as dots that swell toward the stem. The R's top-right dot is missing: it is the lime chad, still in its hole. In the header, pointing at or focusing the name pops the chad out; it falls and drops back (1.5 s, once, not under reduced motion). `favicon.svg` is a chunkier 4x5 variant for 16 to 48 px, always still. Everything is generated by `scripts/logo.mjs`.


## NORTH POLE (chapter 02)
Post-box red `#9a1f2e`, no snow and no festive decoration: the idea is a letter and three slips of paper. The lab replays the repository's own recorded debate (13 Dec 2026) and says so; it calls no model. A letter has numbered lines (L1 to L3). Hovering or focusing a pitch lights the line it cites and punches its price into a 40-hole budget ruler (one hole per dollar). The visitor backs a gift, reads the challenges (each stamped CONCEDED or HELD) and breaks the seal to see Santa's verdict, which does not depend on the visitor's pick. The title opens like a letter unfolding from its centre crease, and under the pointer a V-shaped fold follows it. Chad carries an envelope whose flap opens and a slip rises out.

## Margin notes are measured
A source note hangs in the right margin only while the lane it needs is free. After layout, fonts, images and every lab mount, `stage.ts` measures each note against screenshots, plates, phone frames and tapes; a note that would touch one opens inline instead (`.cite.inl`). A source repeated in one chapter is printed once in the margin; the repeats (`.cite.dup`) point back at the first. `tests/visual/layout-checks.mjs` re-measures this independently and is proven against broken fixtures.

## Competitions (About)
Podium finishes are punched tickets with an embossed place number in the project's ink (readable first, raised second), bites centred on the tear line, lifting slightly under the pointer or focus. The HackerRank rank in the CORTEX chapter is set as a ledger figure in ink, never larger than a podium numeral; participation is a flat dashed slip with no number, in its own row, so a participation certificate can never read as a placing. Certifications are a separate list.

## Footer
A strip of 8-level paper tape spells SHOW YOUR SOURCE and then runs off the right-hand edge as blank leader, so the width the footer leaves free is part of the idea. The colophon and the tape's explanation sit side by side beneath it. The first time the reader reaches it, the line is punched in front of them, column by column, each dropping its chads, and Chad hops when it is done (once; reduced motion shows the finished tape).
