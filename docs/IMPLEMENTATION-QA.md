# Continuous factory journey — implementation review

Revised 4 December 2026 following the reel and storyboard review. The original portfolio animation remains untouched. Changes are local to the SSN Hacks frontend checkout.

## Visual sequence

1. Hero: Build the impossible, dates and venue beside a supported chandelier. Its crown, suspension rods, glass casing and city are present from the first frame. The same coil grows into the About helix.
2. About: four fact cards orbit that helix in real depth. Each has a foreground scroll stop. Date, duration, shortlist and team size live on the cards; a semantic HTML equivalent is retained for assistive technology.
3. Release: the clamps open and glass separates after the card sequence. The city contracts into a visible energy core. The casing and helix disperse into sampled particles; the core and particles converge onto the thinner cable.
4. Description: the camera stays with the cable while the national-hackathon description, screening format and brochure viewer/download are readable. The PDF is loaded only when opened.
5. Prize mechanism: the same cable terminates at the anchored metal frame. Actual extruded font outlines form INR 70,000, hanging from wires above a laurel and podium. Motion is a restrained pendulum, not a timed gate.

The glow is intentionally restrained: bloom strength 0.055, threshold 2.6, capped pixel ratio and reduced floor-reflection opacity. Initial hidden helix branches do not write invisible depth. The smaller phone layout uses the top navbar rather than a duplicate menu over the cards. A short render settling period after scroll prevents first-use material/reflection frames remaining incomplete when ambient motion is paused.

## Verification

The browser suite checks nine representative viewports: 1920 × 1080, 1440 × 900, 1280 × 720, 1024 × 768, 768 × 1024, 390 × 844, 360 × 800, 320 × 568 and 844 × 390. It traverses every fact stop, the description/brochure stage, prize navigation and reverse scroll. Separate checks cover keyboard/focus restoration, the PDF, reduced motion, WebGL fallback, accessibility and absence of initial PDF requests.

Unit checks cover continuous stage coverage, each card's foreground orbit stop, reversible trajectories and frame-rate-independent springs. TypeScript strict compilation, ESLint, formatting, repository checks and the production build are required. Final results: all nine viewport journeys passed, including a targeted rerun after correcting the 320 px header. Brochure/focus/accessibility, reduced-motion and WebGL-fallback checks passed. Five unit tests, strict types, lint, formatting, repository validation and the production build passed. Final desktop and three phone journeys plus the brochure/accessibility check were rerun after typography and mobile-navigation refinements.

The source recording was reviewed as video frames, and the earlier approved prototype was reopened at its original scroll checkpoints. Production screenshots are reviewed by stage, rather than using only DOM element bounds as a visual-quality proxy.

## Performance scope

The shared spatial runtime is approximately 255 KB gzip and scene code approximately 12 KB gzip. Two self-hosted WOFF2 fonts total 110 KB. The optional 4.7 MB sponsorship PDF is excluded from initial loading. Shared geometry/materials, instancing, a 768 × 512 reflection target, GPU particles and demand rendering constrain cost.

Local production rendering was checked through Chromium's ANGLE Metal renderer on Apple M5; CI defaults to software WebGL. These are browser and representative layout checks, not physical-mobile frame-rate guarantees or a claim of matching an offline rendered image pixel for pixel. Reduced-motion and WebGL fallback preserve the information and actions.
