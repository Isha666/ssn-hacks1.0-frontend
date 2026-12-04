# Continuous factory journey — implementation review

Revised 4 December 2026 following the reel and storyboard review. The original portfolio animation remains untouched. Changes are local to the SSN Hacks frontend checkout.

## Visual sequence

1. Hero: Build the impossible, dates and venue beside a supported chandelier. A wand with a visible luminous tip and wake leads a 2.4-second active-motion GPU particle weave that reveals its crown, suspension rods, glass casing and city; scrolling immediately completes the entrance, so it never gates navigation. Hero statistic callouts have been removed. The first-render shader warm-up completes before that entrance starts; rendered frame steps are capped so compilation cannot skip it. No purple geometry placeholder is shown. The same coil grows into the About helix.
2. About: four fact cards travel a pitched helical path in real depth, rising and descending by 1.16 world units per quarter-turn. Each has a foreground scroll stop. Date, duration, shortlist and team size live on the cards; a semantic HTML equivalent is retained for assistive technology.
3. Handoff: the clamps loosen after the cards and particles peel from the helix into the cable. The intact city and supported chandelier recede into the background, remaining visibly connected through a curved umbilical; the source no longer disappears and leaves a bare wire end.
4. Description: the camera stays with the cable while the national-hackathon description, screening format and brochure viewer/download are readable. The PDF is loaded only when opened.
5. Prize mechanism: the same cable terminates at the anchored metal frame. Actual extruded font outlines form INR 70,000, hanging from wires above a laurel and podium. A silver/chrome chassis supports champagne-yellow numerals with warm extruded edges. Recessed amber strips, the lit central drum, shoulder socket, continuous back rail, laurel and pedestal match the reference material arrangement rather than tinting the whole mechanism gold. A 120 Hz fixed-step angular solver applies gravity, damping, contact separation and restitution impulses between adjacent numerals; the outer weights receive a small sustaining drive.

Bloom has a fixed, restrained strength of 0.16; lighting has no blinking or periodic brightness modulation. Layered GPU motes and curved wakes rise at different depths, the cloud field drifts, and the cursor displaces nearby particles. Cable collars acquire amber highlights near the prize. Pixel ratio and floor-reflection opacity remain capped. Initial hidden helix branches do not write invisible depth. The smaller phone layout uses the top navbar rather than a duplicate menu over the cards. A short render settling period after scroll prevents first-use material/reflection frames remaining incomplete when ambient motion is paused.

## Inspection and camera

The intake cable reaches into the crown from above the viewport. An animated umbilical attaches the primary helix’s actual lower terminal to the master cable; that cable ends at the prize frame. The travel camera samples this actual cable curve by arc length, with a framing offset, rather than an unrelated camera spline. Native wheel scrolling remains available. Drag orbits, Shift/right-drag pans, modified-wheel/pinch zooms, and compact buttons provide zoom/reset. The touch Inspect toggle enables one-finger rotation; normal one-finger scrolling is retained by default. Keyboard arrows, Shift+arrows, plus/minus and Home provide equivalent inspection. Reduced motion bypasses the entrance and stops ambient/pendulum motion.

## Verification

The browser suite checks nine representative viewports: 1920 × 1080, 1440 × 900, 1280 × 720, 1024 × 768, 768 × 1024, 390 × 844, 360 × 800, 320 × 568 and 844 × 390. It traverses every fact stop, the description/brochure stage, prize navigation and reverse scroll. Separate checks cover keyboard/focus restoration, the PDF, reduced motion, WebGL fallback, accessibility and absence of initial PDF requests.

Unit checks cover continuous stage coverage, each card's foreground orbit stop, reversible trajectories and frame-rate-independent springs. TypeScript strict compilation, ESLint, formatting, repository checks and the production build are required. Final results: all nine viewport journeys passed, including a targeted rerun after correcting the 320 px header. Brochure/focus/accessibility, reduced-motion and WebGL-fallback checks passed. Nine unit tests, strict types, lint, formatting, repository validation and the production build passed. Final desktop and three phone journeys plus the brochure/accessibility check were rerun after typography and mobile-navigation refinements.

The source recording was reviewed as video frames, and the earlier approved prototype was reopened at its original scroll checkpoints. Production screenshots are reviewed by stage, rather than using only DOM element bounds as a visual-quality proxy.

## Performance scope

The shared spatial runtime is approximately 255 KB gzip and scene code approximately 15 KB gzip. Two self-hosted WOFF2 fonts total 110 KB. The optional 4.7 MB sponsorship PDF is excluded from initial loading. Shared geometry/materials, instancing, a 768 × 512 reflection target, GPU particles and demand rendering constrain cost.

Local production rendering was checked through Chromium's ANGLE Metal renderer on Apple M5; CI defaults to software WebGL. These are browser and representative layout checks, not physical-mobile frame-rate guarantees or a claim of matching an offline rendered image pixel for pixel. Reduced-motion and WebGL fallback preserve the information and actions.

The revised motion checks additionally verify numeric contact transfer, fixed-step frame-rate agreement, damping without drive, drag/pan/zoom/reset, native wheel scrolling and runtime contacts in the actual prize mechanism.

The updated browser suite has 14 checks, including a first-load wand capture with no geometry placeholder and an onscreen, connected source at the description stage in every viewport. The prize contact simulation and inspection controls remain covered.
