# Continuous factory journey — implementation review

Revised 4 December 2026 following the reel and storyboard review. The original portfolio animation remains untouched. Changes are local to the SSN Hacks frontend checkout.

## Visual sequence

1. Hero: Build the impossible, dates and venue beside a supported chandelier. A wand with a visible luminous tip and wake leads a 2.4-second active-motion GPU particle weave that reveals its crown, suspension rods, glass casing and city; scrolling immediately completes the entrance, so it never gates navigation. All page copy, navigation and controls stay visually hidden during assembly; the hero text appears after the structure is complete. Hero statistic callouts have been removed. The first-render shader warm-up completes before that entrance starts; rendered frame steps are capped so compilation cannot skip it. No purple geometry placeholder is shown. The same coil grows into a longer, 12.8-unit About helix; rear cards shrink to keep each foreground fact distinct. Ribbon radii taper into axial sockets at both ends of a continuous suspension spine. A tiered crown, petal ribs, hanging crystals and a shaped lower mount support the glass world.
2. About: four fact cards travel a pitched helical path in real depth, rising and descending by 2.25 world units per quarter-turn. The ribbon rotates by the same quarter-turn per fact as the cards while the camera and foreground card descend 1.05 world units per fact. Each has a foreground scroll stop. Date, duration, shortlist and team size live on the cards; a semantic HTML equivalent is retained for assistive technology.
3. Handoff: the clamps loosen after the cards and particles peel from the helix into the cable. Scroll erodes the helix into spatial chips and sampled particles; the glass globe and its city stay intact in the distance. The outgoing conduit transfers from the dissolving ribbon into the globe base.
4. Description: the camera stays with the cable while the national-hackathon description, screening format and brochure viewer/download are readable. The PDF is loaded only when opened.
5. Prize mechanism: the same cable terminates at the anchored metal frame. Actual extruded font outlines form INR 70,000, hanging from wires above a laurel and podium. A silver/chrome chassis supports champagne-yellow numerals with warm extruded edges. Recessed amber strips, the lit central drum, shoulder socket, continuous back rail, laurel and pedestal match the reference material arrangement rather than tinting the whole mechanism gold. A 120 Hz fixed-step angular solver applies gravity, damping, contact separation and restitution impulses between adjacent numerals; the outer weights receive a small sustaining drive. Before that simulation starts, scroll opens two pedestal lids and unfolds the laurel, then staggers the numeral drops with a quadratic fall and brief settling rebound. Reverse scroll reverses the assembly; repeated entry resets the suspended motion after leaving the reveal.

Bloom is removed. Softer studio reflections, increased metal roughness, capped emissive output and lower direct-light intensity replace the harsh highlights; lighting has no blinking or periodic brightness modulation. Layered GPU motes and curved wakes rise at different depths, the cloud field drifts, and the cursor displaces nearby particles. Cable collars acquire amber highlights near the prize. Pixel ratio and floor-reflection opacity remain capped. Initial hidden helix branches do not write invisible depth. The smaller phone layout uses the top navbar rather than a duplicate menu over the cards. A short render settling period after scroll prevents first-use material/reflection frames remaining incomplete when ambient motion is paused.

## Inspection and camera

The intake cable reaches into the crown from above the viewport. An animated umbilical attaches the primary helix’s actual lower terminal to the master cable; that cable ends at the prize frame. The travel camera samples this actual cable curve by arc length, with a framing offset, rather than an unrelated camera spline. Native wheel scrolling remains available. Drag orbits, Shift/right-drag pans, modified-wheel/pinch zooms, and compact buttons provide zoom/reset. The touch Inspect toggle enables one-finger rotation; normal one-finger scrolling is retained by default. Keyboard arrows, Shift+arrows, plus/minus and Home provide equivalent inspection. Reduced motion bypasses the entrance and stops ambient/pendulum motion.

## Verification

The browser suite checks nine representative viewports: 1920 × 1080, 1440 × 900, 1280 × 720, 1024 × 768, 768 × 1024, 390 × 844, 360 × 800, 320 × 568 and 844 × 390. It traverses every fact stop, the description/brochure stage, prize navigation and reverse scroll. Separate checks cover keyboard/focus restoration, the PDF, reduced motion, WebGL fallback, accessibility and absence of initial PDF requests.

Unit checks cover continuous stage coverage, each card's foreground orbit stop, reversible trajectories and frame-rate-independent springs. TypeScript strict compilation, ESLint, formatting, repository checks and the production build are required. Final results: all nine viewport journeys passed, including a targeted rerun after correcting the 320 px header. Brochure/focus/accessibility, reduced-motion and WebGL-fallback checks passed. Twelve unit tests, strict types, lint, formatting, repository validation and the production build passed. Final desktop and three phone journeys plus the brochure/accessibility check were rerun after typography and mobile-navigation refinements.

The source recording was reviewed as video frames, and the earlier approved prototype was reopened at its original scroll checkpoints. Production screenshots are reviewed by stage, rather than using only DOM element bounds as a visual-quality proxy.

## Performance scope

The shared spatial runtime is approximately 255 KB gzip and scene code approximately 19.5 KB gzip. Two self-hosted WOFF2 fonts total 110 KB. The optional 4.7 MB sponsorship PDF is excluded from initial loading. Shared geometry/materials, instancing, a 768 × 512 reflection target, GPU particles and demand rendering constrain cost.

Local production rendering was checked through Chromium's ANGLE Metal renderer on Apple M5; CI defaults to software WebGL. These are browser and representative layout checks, not physical-mobile frame-rate guarantees or a claim of matching an offline rendered image pixel for pixel. Reduced-motion and WebGL fallback preserve the information and actions.

The revised motion checks additionally verify numeric contact transfer, fixed-step frame-rate agreement, damping without drive, drag/pan/zoom/reset, native wheel scrolling and runtime contacts in the actual prize mechanism.

The updated browser suite has 18 checks, including a first-load wand capture with no geometry placeholder and an onscreen, connected source at the description stage in every viewport. The prize contact simulation and inspection controls remain covered.

## Scroll-built path and background sequence

The master conduit begins with zero drawn geometry. Between scroll progress 0.76 and 0.925, its tube indices, collars, particle stream and leading tip are revealed together, ahead of the travel camera. The source connector is also drawn progressively. Reverse scroll retracts the same geometry. Dissolved helix particles follow only the already drawn portion of the path.

Background phases: rising motes and wakes during assembly; broad rotating particle currents around the About helix; lateral particle rivers during the breakup/description handoff; warm circular currents progressively give way to minted, rotating 3D rupee coins around the prize. Amber blending starts at progress 0.77 and finishes at 0.955, before the prize section finishes entering. Cursor displacement acts on the field throughout. Positions move continuously while brightness stays steady; pause/reduced-motion stops ambient movement.

The prize coin field uses 24 phone / 42 desktop instances, sharing cylinder, rim and embossed-rupee geometry across three draws. It stops updating while hidden. Coin depth and softly reflective materials preserve the restrained lighting; no bloom or brightness pulses are introduced.

The travel camera settles into the prize framing by progress 0.935, before the pedestal opening completes and the falling numerals become visible. The pedestal petals retract into the base as the laurel opens. Phone foreground cards retain the same descent offset as the camera rather than overriding it during layout.

## Card ink bounds and cold-scroll warm-up

The four canvas card faces place value, unit and detail rows from measured `actualBoundingBoxAscent` / `actualBoundingBoxDescent`, with explicit gaps and a wrapped description region. Card artwork occupies the upper-right area. The browser suite verifies the measured bounds as well as capturing each foreground layout.

The prize's lights now live in the always-present lighting group. Revealing the prize therefore does not change the shader light count and trigger recompilation across the scene. Shader compilation, canvas texture upload and a small offscreen draw of later-revealed objects happen during initial assembly; the already-visible chandelier is excluded from that extra draw. Font fitting uses a direct measured scale rather than measuring every intermediate point size. The PDF is not requested while scrolling. A cold Chromium/Metal profile on this machine held 69 shader programs across all sampled scroll stops; the brochure sample had a maximum frame interval of about 34 ms. These are local observations, not physical-device frame-rate guarantees.

## Section boundaries and currency source

Three scroll-reversible portal membranes provide a frontal About threshold, a tilted horizontal brochure threshold, and a sideways amber prize threshold. Their shallow grid deformation and tunnel ribs are driven by crossing progress, not flashing brightness. The conduit warps gently during crossings; its camera anchor receives the same deformation. Reduced motion disables the portal surfaces and that deformation.

Coins now emerge from the pedestal during its opening rather than appearing as an unrelated background field. Delayed groups rise into orbit; leading coins follow a camera-projected cursor target with damping while the others remain around the stand. The prize numerals use silvery faces and warm copper edges. The atmosphere transitions across the whole canvas into dark gold, yellow and orange.

After reducing the warm-up work, the same local cold profile completed load plus the opening in about 7.4 seconds. That is a measured local startup, not a network or hardware guarantee. No PDF was fetched and no shader programs were added from the fact cards through the prize samples.

Decorative scene objects no longer participate in pointer raycasts; only the fact-card subtrees do. Mobile/browser-chrome resize no longer rebuilds an unused 5,000–9,500-point CPU path array, and the master cable geometry is rebuilt only if its actual endpoint changes. Production viewport checks can be run with `E2E_PRODUCTION=1`; local timing runs disable trace recording to avoid recording overhead.


## Currency-only prizes, legible facts and the mounted brochure

The opening atmosphere now uses 1,800 GPU motes organized into five rising strands (1,000 in efficient mode), instead of 6,400 scattered points. Wisp lanes are reduced from 32 to 12. All atmospheric particles, stars and thread dust stop before the prize stage; only instanced currency remains. Scrolling bends the coin orbit and briefly stretches its formation, while pointer attraction and the pedestal launch remain active.

Fact textures contain an opaque dark reading bed behind every value, label and explanation. The header also has an opaque backing. This keeps the animated color artwork above the information rather than shining through it. The enlarged, scroll-opening book has two projected conduit mounts; mounts select visible wire samples, so they stay connected during camera inspection without reaching toward undrawn wire. DOM mount geometry is refreshed only when the scroll/view/viewport changes.

Efficient rendering is selected for reported 2–4-core or 2–4 GB devices, or after sustained slow frames. It lowers DPR to 0.85, reduces motes and disables the extra floor-reflection render while retaining geometry, cards, scroll animations and actions. Full rendering is capped at DPR 1.25 on desktop and 1 on narrower viewports. Static palace geometry was already batched; the currency uses three instanced draw calls. No new runtime dependency was added.

## Throttled production profile — 5 December 2026

See `performance-profile.json` for measured output and `scripts/profile-performance.mjs` for the reproducible Chromium/CDP procedure. The isolated run used ANGLE Metal on the development Apple M5; lower-end CPU/memory reports were emulated for the constrained scenarios. Network cache was disabled. Times include the opening animation, font loading and shader warm-up.

| Scenario | CPU slowdown | Network | Document ready | Scene + opening ready | Steady median / worst sampled p95 |
| --- | --- | --- | --- | --- | --- |
| Baseline | 1× | 10 Mbps, 40 ms | 0.6 s | 4.4 s | 17 / 18 ms |
| Constrained 4G | 4× | 1.6 Mbps, 150 ms | 3.0 s | 7.2 s | 17 / 18 ms |
| Slow 3G | 6× | 400 Kbps, 400 ms | 11.0 s | 16.4 s | 17 / 34 ms |

Initial transferred resources were about 514 KB; the PDF was not requested. There were no online runtime/shader errors. After disconnecting the network, already-loaded navigation and animation still worked; only a nonessential favicon revalidation failed. A fresh offline visit and opening an uncached PDF still require connectivity. These tests do not emulate an old GPU, guarantee every network condition, or establish physical-phone battery/RAM behavior. The maximum observed startup long task at 6× slowdown was 1.23 s, so cold startup on very old devices still has a practical limit. Reduced-motion and the readable WebGL fallback remain available.

All 18 browser checks passed across nine viewports after the currency/book/quality changes; the final compact-phone mount correction and brochure accessibility were rerun separately. Twelve unit tests, strict type checking, lint, repository validation and the production build passed.
