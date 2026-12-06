# SSN Hacks animation build specification

This is the canonical construction guide for the Impossible Factory frontend. Read it before changing a scene or adding a section. It records the selected experience directly, without requiring the conversation or rejected experiments. The goal is a usable, modern, sculptural website: each section has its own convincing mechanism, joined by one visible, scroll-revealed energy conduit.

**Authority:** a newer explicit organiser/user instruction wins. Otherwise, use this specification for behavior, the existing implementation for the shipped baseline, and the storyboard images for composition and materials. Images are references, never runtime backgrounds or flattened replacements for geometry. Older handoff documents contain earlier proposals; where they differ, this document governs. Do not claim a planned section already exists.

## 1. Read this first

1. Read [AGENTS.md](../AGENTS.md) for branch, commit and merge rules.
2. Read this whole document once, then the requested section in detail.
3. Inspect [event content](../src/content/event.ts), [choreography](../src/motion/choreography.ts), [scene director](../src/scene/Experience.tsx), and the relevant builders before editing.
4. Open the corresponding [storyboard](storyboard/README.md) and run the current site. Compare readable resting poses as well as the transition between them.
5. Preserve already working scenes. Add the requested mechanism to the same journey; do not rebuild the website in a new style or replace the current scene with a generic landing page.

The runtime baseline documented here is the `main` implementation at `8a64542`. Paths and package versions below describe that baseline. When implementation changes, update the affected parts of this guide in the same focused commit.

### What exists and what comes next

| Area | Status | Visual identity |
| --- | --- | --- |
| Hero | Implemented | Suspended chrome helix around an ornate chandelier and glass city globe. |
| About facts | Implemented | Four independent landscape cards moving down a pitched helical path. |
| Description and brochure | Implemented | Readable pitch, receding source globe, large scroll-opening book mounted to the conduit at both ends. |
| Prizes | Implemented | Silver/copper apparatus, falling suspended ₹70,000 numerals, contacting pendulums and cursor-responsive coins. |
| Tracks | Implemented | A curved, physically connected gallery wall with five independently animated specimens and pending official labels. |
| Timeline and live clock | Implemented | Three calendar rollers, an independent Asia/Kolkata clock, pending-aware event countdown, projected tesseract and connected axle conduits. |
| Registration | Planned construction below | Stable form on a flexible sheet, filling ink reservoir and a physical one-second receipt feed. |
| Submission | Implemented | The Uplink forge: a glass capsule charged by a frontend-only form, four step plates riding the conduit's spiral and a transmit launch. Nothing is uploaded. |
| FAQ | Implemented | The Oracle: a plasma core in an armillary with every question riding the conduit's spiral as a glass card, in step with the readable HTML answer. |
| Contact | Implemented | A grounded chrome signal-loop sculpture terminating the cable, organiser tags circulating the loop, and a closing pull-back along the whole second conduit. |

Do not bring the earlier black-hole movie back into this version. The current experience begins with a short wand/weave assembly and is then driven by native scroll. The original portfolio experiment is separate and must remain untouched.

## 2. The visual contract

Keep a dark, spacious environment, silver/champagne chrome, restrained glass, soft reflections, readable typography and local accent lighting. The accent changes along the journey; the material language does not. Hero/About are lavender with a little teal, Prizes amber/orange, Tracks cyan, Timeline coral/pink, Registration mint/teal, and Contact electric blue with lavender reflections.

Every section must read at a glance. Sculpture supports the information rather than replacing it with instructions to explore. Do not put all facts into decorative microtext or require a full rotation before a visitor can read a value. Keep the main mechanism large enough to identify on desktop, tablet and phone, with deliberate space for HTML copy.

Use steady shine and spatial light flow. Do not blink the entire scene, animate exposure, oscillate text opacity, add harsh bloom, or turn every reflective surface into a white hotspot. Reflection is a surface property; flashing is not an acceptable substitute for motion. No second custom cursor is needed: use restrained pointer influence on the existing field/coins and native controls.

Use floating fact cards specifically in About. Do not repeat that same card orbit for Tracks, Timeline, Registration and Contact. Their wall, rollers, sheet/printer and signal loop provide different silhouettes and interactions. Do not add a new full-screen tunnel for every subsection just because the section boundary supports one.

### Content that is confirmed

SSN Hacks 1.0; 9–10 January 2027; SSN College of Engineering; 24 hours; 30 finalist teams; up to four members per team; ₹70,000 total prize pool. Explain the online PPT screening, shortlist, fresh offline problem statements and 24-hour build. The supplied PDF is a **sponsorship brochure**.

Five track slots are planned. Official track names/descriptions, PPT deadline, shortlist date, exact start/end hours, final registration fields and payment link remain unconfirmed. Keep unknown values explicitly pending. Do not infer official categories from specimen geometry, manufacture deadline timestamps, split the prize pool into invented tiers or copy generated-image text as event data.

## 3. Exact stack and ownership

Use the installed packages and frozen lockfile; no framework migration or package upgrades are part of constructing a scene.

| Layer | Installed version | Use it for |
| --- | --- | --- |
| React / React DOM | 19.3.1 | Semantic UI, forms, dialogs and discrete selection state. |
| TypeScript | 5.9.3, strict | Typed content, scene inputs and deterministic motion functions. |
| Vite | 8.4.1 | Static build and lazy scene/runtime chunks. |
| Three.js | 0.187.0 | Real geometry, materials, camera, instancing, textures and GLSL. |
| React Three Fiber | 9.8.2 | One persistent Canvas and render-loop integration. |
| GSAP / ScrollTrigger | 3.14.0 | Native-scroll scrubbing, short navigation transitions and action timelines. |
| @gsap/react | 2.1.2 | Scoped GSAP lifecycle and cleanup. |
| CSS and SVG | Native | Stable layout, the lightweight 3D book, conduit mounts, labels and small interface effects. |
| Vitest / Playwright / axe | 4.1.12 / 1.65.2 / 4.14.1 | Motion logic, browser acceptance and accessibility. |
| Node / pnpm | Node 24; pnpm 10.24.0 | Reproducible development and CI. |

[package.json](../package.json) and `pnpm-lock.yaml` are the version authority. The current application uses [global CSS](../src/styles.css), not a CSS Modules migration. Syne and Space Grotesk are self-hosted WOFF2 fonts. Standard Three.js addons already provide SVG extrusion, geometry merging, reflections and the output pass. Do not add a physics engine, a paid GSAP plugin, a PDF renderer or another animation library for effects already covered here.

For the planned registration demo, use React state, native labelled inputs and a typed validation function. React Hook Form/Zod were mentioned in an earlier proposal but are not installed and are not prerequisites. Reassess a form dependency only if later confirmed requirements justify it. No Cloudflare API, backend, database, payment SDK or real registration integration is needed for this frontend stage.

### Runtime owners

- **React:** selected track/milestone, form values/errors, dialog state and accessible content. Do not call `setState` for every particle or per-frame transform.
- **GSAP:** writes scroll progress into the mutable motion model and runs bounded action timelines. Use `useGSAP` cleanup and revert contexts on unmount.
- **Scene director:** computes the base pose from scroll; applies ambient time and damped interaction offsets; renders once. It owns the final camera pose.
- **GLSL:** parallel motes, coherent wisps, reveal/erosion and small surface deformation. Allocate buffers/uniform objects once, then update values.
- **CSS/SVG:** the opening book and its projected connections, stable HTML layout and controls. Do not deform a focused text input with a vertex shader.

Each property gets one final owner. In particular, GSAP and OrbitControls must not both write the camera. Preserve [SceneInput.ts](../src/scene/SceneInput.ts): base scroll pose first, inspection offsets second. Keep drag/orbit, Shift/right-drag pan, pinch or modified-wheel zoom, reset, keyboard equivalents and the touch Inspect toggle. Normal touch scrolling must stay available.

## 4. The continuous conduit and camera

The pipe is an actual relationship between mechanisms. It does not end in empty space and reappear beside the next component.

### Construct the connection

1. Every section exposes a visible inlet and outlet on its actual model: a crown socket, base connector, wall rail, roller axle, printer fitting or Contact pedestal.
2. Store these attachment points in the section's local coordinate system. Each frame in which the section moves, transform them with `localToWorld()` after updating matrices. Do not hardcode unrelated world endpoints.
3. Join adjacent ports with a `CatmullRomCurve3` or cubic Bézier centerline. Match endpoint direction as well as position. A join must not have a visible kink, disconnected cap or discontinuous luminous core.
4. Build a narrow silver outer tube and a slightly smaller/adjacent emissive core on that centerline. Use shader flow along its length, not a row of detached glowing spheres. Reuse materials and geometry where possible.
5. Reveal only the portion the visitor has reached. The current `createThread().setReveal()` changes draw ranges, markers and its leading head. Never reveal the whole future route on first load.
6. Keep completed cable behind the camera visible when it lies in the frustum. Keep the previous mechanism secondary in the distance during the handoff; do not make it vanish to conceal a bad join.

The current master thread is in [builders.ts](../src/scene/builders.ts), with shader-deformed `umbilical()` inlet/outlet connectors in [Magic.ts](../src/scene/Magic.ts). Keep the existing helix/crown/base attachment chain. The brochure's SVG mounts project real, already-revealed wire samples into screen space and connect to the book's top/bottom spine clasps. Recompute their layout only when progress, viewport or inspection changes. Choose nearby visible samples; a mount must not reach to undrawn wire or cross the paragraph on a phone.

### Follow the same route

Use arc-length sampling, such as `curve.getPointAt(s)`, rather than treating Catmull-Rom's raw parameter as equal distance. The current `pointAt()` also applies the same barrier deformation as the visible cable. Sample the very same path for the camera anchor. Add a modest composition offset to place readable HTML and the mechanism; do not use a visually unrelated camera spline.

Look toward a short distance ahead on the path, blending toward a readable section target at its resting pose. Smooth position and orientation together. Transport the camera's up vector continuously or constrain roll; do not allow a Frenet-frame sign flip to cause a sudden 180-degree rotation. Do not tween through quaternion discontinuities or insert a blackout to hide one. Inspection offsets are additive to this deterministic base and reset predictably.

For a new section, define its in/out ports and the camera's entry, reading and exit targets before detailing the sculpture. Verify the cable and framing with simple geometry first. Then replace the placeholders with the actual mechanism without changing the route.

### Extending the current progress map

Hero through Tracks retain their existing global landmarks. Timeline continues from 1.58 to 2.14; the progress mapping adds physical scroll after the former Tracks endpoint so existing scroll distances remain intact. New sections use named ranges and local progress deliberately.

Suggested contract for that migration (a design contract, not an existing exported API):

```ts
interface SectionFrame {
  entry: number; // 0..1 while crossing this section's entrance
  local: number; // 0..1 within this section, reversible
  exit: number;  // 0..1 during handoff to the next section
  ambientSeconds: number;
  realNowMs: number;
  reducedMotion: boolean;
}
// Each section exposes: root, inlet, outlet, update(frame), dispose().
// The director owns registration, route construction and the single final camera.
```

Keep three clocks separate: scroll chooses position/state, ambient elapsed time moves decorative mechanisms, and `Date.now()` drives actual deadlines. Ambient time never advances the visitor to another section. Reverse scroll must reconstruct the same base scene without replaying a timed intro.

## 5. Implemented baseline: exact scroll landmarks

These values come from [choreography.ts](../src/motion/choreography.ts) and [Experience.tsx](../src/scene/Experience.tsx). They document the shipped sequence, not a second competing timeline.

| Global progress | Required behavior |
| --- | --- |
| Load, at the top | Up to 2.4 active animation seconds for the wand/weave, after scene preparation. No hero text or fake purple geometry placeholder during assembly. Scrolling early completes assembly immediately. Pause/reduced motion skips it. |
| 0.045–0.17 | Hero copy recedes as the camera enters the About volume. |
| 0.075–0.22 | Four fact cards enter; the first woven membrane crosses at 0.075–0.215. |
| 0.28 / 0.393333 / 0.506667 / 0.62 | Date / duration / finalists / team size reach readable foreground stops. |
| 0.28–0.62 | Helix rotates with the cards and the camera descends with their pitched path. |
| 0.64–0.72 | Cage ribs gently flare. Retain the glass world; do not shatter/remove it unexpectedly. |
| 0.70–0.84 | Helix surface erodes into particles while the globe recedes and stays visible. |
| 0.76–0.925 | The thinner master conduit draws forward progressively. |
| 0.775–0.935 | Description/brochure visibility envelope; fully readable around 0.82–0.89. |
| 0.80–0.865 | Book opens with scroll. Its action label rises/fades in as it opens. |
| 0.77–0.955 | Environment gradually changes from lavender/teal to amber/orange before arrival. |
| 0.84–0.935 | Camera follows the master cable toward the prize apparatus. |
| 0.855–0.95 | Sideways amber pixel-grid threshold. |
| 0.875–0.925 | Atmospheric motes/wisps and thread dust fade away; stars also stop before Prizes. |
| 0.918 + 0.004 × numeral index | Each prize glyph begins its staggered drop, over a 0.043 progress span. |
| 0.935–0.955 | Pedestal lids open/retract and the laurel unfolds. |
| 0.94–0.975 | Instanced coins emerge from the pedestal and spread into their field. |
| About 0.985 | Prize reading stop; numerals have landed and the contact pendulums run. |

Use `smooth()`/clamp and continuous interpolation at range boundaries. The main scroll scrub is 0.3 seconds of catch-up, not a long cinematic playback. Current journey height is 550svh, with a responsive 540svh override. Keep scroll distance proportional to the number of useful reading states rather than adding empty scrolling.

Navbar clicks currently enter the destination threshold and travel to the readable stop in about 1.05 seconds. Wheel/touch input cancels that short travel. Retain this principle for new sections: quickly show that section's own entry, then its usable content; do not fly through every preceding section. Reduced motion goes directly to the readable state.

## 6. Hero: weave the supported world

Reference: [hero composition](storyboard/01-hero.png). Reuse `createEngine()`, `createCity()` and `weaveEntrance()` rather than rebuilding them from a picture.

### Build

The centerpiece is an elongated chrome helix enclosing a chandelier/globe. Its top and bottom taper into actual axial fittings. The crown is a tiered machined cap with curved struts, visible suspension cables and small crystal details. The lower globe has a complete glass-like shell, ribs, a base and a socket. Inside are terraced platforms, palace spires, modern towers, greenery, waterfalls and a few small flying vehicles. Keep this intricate silhouette; do not substitute a handful of cones in an empty ball.

Use closed, smoothly shaded `BufferGeometry` ribbon surfaces with UVs and morph targets, lathed/cylindrical fittings, low-segment tubes, shared chrome/pearl/glass materials, batched static architecture and instanced repeated windows/trees. Preserve visible physical support above the crown and the outgoing cable below it. Do not suspend a disconnected sculpture in blank space.

### Animate

Start with the dark environment and a moving wand head tracing a rising curved trajectory. Seed particles gather along the same spatial structure and reveal its surfaces by height/formation. Geometry is revealed where the wand has passed; do not merely scale the entire sculpture from zero or fade a complete premade object over a flash. The final few moments settle the sculpture into its readable composition; only then reveal “Build the impossible”, date, venue and CTA.

The opening must be brief and skippable by scrolling. Do not delay navigation on slow loading or hold people for a fixed movie. All ambient effects respect Pause motion and reduced motion. Background motion is coherent: approximately five gently rising particle strands, small cross-section scatter and a few curved wakes. The current field uses 1,800 motes and 12 wisp lanes, not a screen-sized random star blizzard.

### Accept

At the hero stop, crown, helix, complete globe, architecture and continuous support are distinguishable. Text is readable and unoccluded. The next frame never introduces an unexplained cage. Initial geometry preparation does not display three purple placeholder shapes. No global blink, exaggerated bloom or forced replay on reverse scroll.

## 7. About: descend through four facts

Reference: [floating cards](storyboard/02-about-fact-cards.png). Use `createCard()`, `cardPhase()`, `orbitPose()`, `helixTravel()` and the existing fact-selection handlers.

Each card is a landscape panel with a metal rim, a controlled colored illustration area, an opaque dark reading bed and real white text. In the current 1200×760 texture, the value starts at ink-top 340 with at most 180 px ink height; the unit starts at 550; description starts at 620 in 53 px rows. Keep measured ink gaps and fit widths from `measureText()` bounds. Do not return to overlapping baselines, translucent text beds or bright lightning behind the numbers. The typography is the primary layer, not the background nebula.

Give each card its own pitched path. The current construction is:

```text
phase = clamp((p - 0.28) / 0.34) * 3
angle = i * PI/2 - phase * PI/2
x = sin(angle) * (3.85 + (i % 2) * 0.18)
y = -0.5 + (i - phase) * 2.25 + sin(angle) * 0.22
z = cos(angle) * 2.65
```

This changes height and depth together; it is not four plaques on one flat circle. Foreground emphasis eases the active card toward a readable yaw and slightly larger scale. Other cards remain discoverable in depth without covering the active fact. Helix rotation follows `-phase * PI/2` simultaneously, with about 1.05 units of camera descent per fact. Do not wait until the last card to rotate the helix.

Small clock/crystal/knot/ring specimens provide local motion above the reading bed. Keep active typography unobstructed by the thread, sculpture or specimen. Hover, focus or tap selects/emphasizes a card with damped settling; direct fact controls jump to the same readable stops. Semantic HTML contains the same four facts. Phone layouts emphasize one foreground card without deleting access to the other three.

On exit, the helix—not the whole source globe—spatially erodes into seeded particles. Its fragments gather into the thinner conduit while the globe recedes into the background. Keep that cause-and-effect visible. Do not simply set the source group invisible or introduce a blank cut.

## 8. Brochure: a book mounted into the route

The latest implementation intentionally replaces the older storyboard's loose buttons with a larger book station. Use `.folio-shell`, `.folio-object`, covers, pages, spine, clasps and `.brochure-mounts` in the existing UI/CSS. This is simulated 3D for efficiency; it does not need another WebGL canvas or a heavy page-turn library.

At entry the book is closed. Scroll rotates its cover about the actual spine, revealing a pale inner page and a second page/cover. Use perspective, `preserve-3d`, explicit transform origins and back-face treatment. The top and bottom spine clasps connect to nearby visible positions on the real conduit. The pipe continues toward Prizes on the other side. It must read as a connected appliance, not an unrelated PDF icon floating beside the route.

The book opens during the description reading window, then “View brochure” appears. Keep View and Download real HTML controls with stable hit areas and accessible names. The page's decorative lettering is not the button's accessible label. Keep the opening reversible with scroll. Do not make a hover animation compete with the scroll rotation.

Project the existing wire into screen coordinates for its two mount curves. Choose samples that have already been drawn and keep those curves out of the description. On small screens, place the book below the paragraph, leave room for its open cover, and preserve controls above the motion/inspection bar. Do not only check the closed shell's bounds; inspect the fully opened silhouette too.

Clicking opens a native dialog containing the real PDF, labelled sponsorship brochure. Fetch it only after the explicit View/Download action. Offer close, download and new-tab alternatives; Escape closes and focus returns to the opening control. Scrolling through this section must never fetch or rasterize the 4.7 MB PDF. Reduced-motion/WebGL-off users still get usable links.

## 9. Prizes: assemble the reward and release currency

Reference: [prize materials/composition](storyboard/03-prizes.png). Use `prizeMechanism()`, the SVG-extruded glyphs, `prizeArrival()`, [pendulums.ts](../src/motion/pendulums.ts) and [Coins.ts](../src/scene/Coins.ts).

The apparatus has a silver/champagne chassis, hanging suspension wires, warm copper numeral edges, bright but restrained amber recesses, an opening lower pedestal and an unfolding laurel. The whole model must not be solid gold. Keep the metallic frame and pale faces visible against the warm environment. “₹70,000 total prize pool” stays readable in HTML, regardless of pendulum pose.

As the visitor approaches, warm the entire environment before the reading stop. Open the base, unfold the laurel, stagger the falling glyphs, let them settle onto their visible suspension, then run contact motion. This is a quick scroll assembly, not a timed wait. The current digit-drop formula uses a quadratic fall followed by a small damped overshoot. Keep glyph order, spacing and the comma correct.

The pendant glyphs exchange angular impulses when adjacent shapes touch. The existing solver uses a 1/120-second fixed step, gravity, damping, bounded angles, shape overlap/contact resolution and restitution. Only the outer ends receive a restrained drive to sustain the apparatus. Do not replace the whole mechanism with unrelated sine waves that pass through each other. Freeze it while paused/reduced; reset consistently when scrolling back before assembly.

**Prize background is currency only.** Before arrival, fade/disable motes, wisps, stars and conduit dust. Keep the silver cable and its steady amber core, but no yellow glitter field or particle trail. Coins rise from the opening pedestal, then spread around the stand. Use the current three instanced meshes for bodies, rims and rupee marks, 42 desktop/24 phone coins, shared materials and seeded positions.

Scroll changes the coin field's phase and transient curvature/stretch, so the field bends with the travel rather than remaining a rigid ring. Damp the impulse and clamp it; scroll must not explode or permanently scatter the coins. Pointer attraction affects the leading group more strongly and follows with a lag; other coins continue their surrounding field. Never attach every coin exactly to the cursor. On touch, scroll and direct controls are sufficient.

## 10. Tracks: build a curved specimen gallery

Reference: [Tracks wall](storyboard/04-tracks-wall.png). Implemented in `src/scene/Tracks.ts`, `src/motion/choreography.ts` and the Tracks UI in `src/App.tsx`. This section's identity is the real curved wall, not floating About cards with renamed text.

### Geometry and arrangement

Use five regions along a shallow semicircular scaffold. Start with a radius around 5.5 scene units and an angular spread around 1.6 radians, then fit the actual viewport. For region `i`, use `theta = (i - 2) * spread / 4`, `x = R * sin(theta)`, `z = R * (1 - cos(theta))`, and rotate the region to face into the curve. Continuous upper/lower chrome rails and feet make the wall feel like one device. Glass/dark panels sit between the rails; the active region moves slightly forward while retaining its place in the wall.

Connect the incoming cable to the lower inlet fitting and route the outgoing cable through the opposite lower rail socket. Keep part of the preceding prize device visible while crossing the new threshold. Turn amber into cyan across the approach, not after the wall has already arrived.

The shipped wall uses this radius and angle formula, five individually framed regions, cyan edge lighting and chrome rails. Its specimens are faceted crystals, nested rings, a flowing wire knot, an unfolding cube and a seeded three-arm galaxy. Scroll brings the wall in and chooses a focus; the five persistent HTML selectors, arrow keys, focus and pointer hover choose the active region. The readable detail panel states that the official name and description are to be announced. Its outgoing conduit feeds the implemented Timeline axle. WebGL failure keeps the heading, pending description and selectors in page flow.

Build five local specimens: faceted crystals, nested/precessing rings, a flowing wireframe knot, an unfolding cube and an abstract spiral galaxy. These are visual placeholders for five official slots, not official track names. Store labels/descriptions separately. Use one readable HTML detail area and a five-button selector.

### Scroll and interaction

Recommended local phases: entry and rail reveal from 0 to 0.18; inspect the five regions from 0.18 to 0.82; exit and cable handoff from 0.82 to 1. Tracks remains at global progress 1.02 to 1.58. Timeline adds scroll after that endpoint while preserving the earlier absolute scroll distances. Divide the middle range into four continuous intervals so each of five choices gets a readable front pose. Scroll shifts the wall yaw and camera target a little, not through dizzying full rotations. Direct buttons, keyboard arrows and touch selection target the same five stops.

Hover/focus/tap activates the specimen, not the entire site. Crystals separate a little along their local axes and settle; ring normals precess; knot amplitude breathes gently; cube faces hinge about their edges; galaxy arms make a continuous rotation while small particles move within those arms. Derive galaxy points from a seeded logarithmic/spiral distribution with a dense center and controlled arm scatter, not five opaque planet spheres. Instance repeated pieces; one small Points buffer is enough for the galaxy.

Selecting a region keeps its text upright and still. The other regions remain part of the wall. On phones, frame one active region with neighboring edges visible and persistent selectors; do not shrink all five descriptions into illegible miniatures. Reduced motion gives five selectable steady regions and ordinary text.

### Distinct threshold

Use a side-entering web/mesh curtain aligned to the wall's curvature. It stretches as the conduit crosses it, opens locally around the pipe, then settles behind the wall. The current threshold is a curved wireframe mesh behind the gallery, with a fixed local aperture around the cable crossing; it fades as the conduit enters. It does not reuse the full About ring tunnel or become another independent loading screen.

## 11. Timeline: rollers, live time and the tesseract

Reference: [Timeline/clock](storyboard/05-timeline-clock.png). Implemented in `src/scene/Timeline.ts`, `src/motion/choreography.ts`, `src/content/event.ts` and the Timeline UI in `src/App.tsx`. This is one grounded machine: three chrome calendar drums share an axle; a thick, inspectable analog clock sits at the end; a thin projected tesseract occupies the background volume. Geometry has front and rear clock details, a gear train, frame depth, feet and both conduit ports. Shared drag/orbit, pan, pinch/modified-wheel zoom, keyboard, reset and Pause controls apply to it; inspection offsets remain additive to the scroll camera.

### Calendar rollers follow milestones

Use cylinders with controlled normals/UVs and shared torus end rings. Generate an atlas of confirmed milestone labels once after fonts load. Put labels on a dark or pale high-contrast strip with a fixed readable marker; do not continuously rotate readable text while idle. A roller face must physically align to the marker when that milestone is selected.

Represent each milestone as typed content with `id`, `label`, `dateLabel`, `at: string | null` and `status`. Null timestamps display Date/time to be announced. The three drums can show start day, end day and month/year for the event; for earlier milestones, all three derive their labels from the selected milestone rather than hardcoding the event date into every state.

Timeline occupies global progress 1.58 to 2.14. Local phases: 0–0.18 axle/face reveal; 0.18–0.82 scroll-select six typed milestones; 0.82–1 exit cable. Readable stops are evenly spaced from local 0.18 through 0.82. Scroll rotates all three drums through the same deterministic target; reverse scroll restores the prior labels. Direct HTML milestone buttons and arrow keys navigate to those same stops. The camera follows the Tracks outlet into the Timeline inlet, focuses the rollers/clock, then follows the outlet cable toward the planned printer. The previous Tracks camera eases onto its outlet during the last 18% to keep the axle connection in frame.

### The live clock is independent

Drive analog hour/minute/second angles from actual time in Asia/Kolkata, not from scroll or accumulated frame counts. Render digital remaining days/hours/minutes/seconds in HTML and update the local clock/countdown once per second, including after a hidden tab returns. Use explicit timezone-aware timestamps such as an organiser-confirmed ISO string with `+05:30`.

Do not invent a midnight start just to make a countdown run. The hackathon start date is confirmed as 9 January 2027, but its exact time is not; `eventStartAt` remains `null`, so the live page shows “Start time pending” rather than a false countdown. `countdownTo()` handles pending/invalid, counting and started states, clamps expired values at zero, and can use an organiser-confirmed timestamp when supplied. The start and other milestone timestamps remain pending until confirmed. No illustrative countdown is shown.

### Tesseract construction

Generate the 16 vertices with coordinates ±1 in four dimensions and the 32 edges between vertices differing in one coordinate. Apply slow rotations in two 4D planes, then perspective-project using a denominator such as `4 - w`. Keep scale bounded so the denominator never approaches zero. Feed projected endpoints to a single `LineSegments` buffer; use small instanced joints only if needed. Thin silver/pink lines and low-intensity edge light should sit behind the mechanism, not form a bright cage over the labels.

The tesseract reacts subtly to scroll compression and pointer offsets. Do not model 16 cubes with transmissive materials or add expensive volumetrics. Reduced motion freezes its decorative rotation while the real-time numeric countdown remains correct.

### Transition into and out of time

At entry, the cyan cable narrows into the roller axle; the real cable joins align at the shared port, and the machine scales into its reading pose. Pink edge light and the projected lattice resolve with the drums. Keep HTML sharp. On exit the cable leaves the opposite axle fitting and camera follows it toward the still-planned printer; Registration geometry is not part of this implementation.

## 12. Registration: flexible form, ink reservoir and receipt

**Planned, not implemented.** Reference: [registration printer](storyboard/06-registration.png). The current Register dialog collects nothing. Do not quietly turn it into a live registration service while implementing this visual demo.

### Structure

Place a broad flexible sheet on one side and a small chrome printer/reservoir assembly on the other. The conduit physically feeds the sheet/printer and exits from a visible fitting. The sheet is the magic-carpet idea: animated perimeter and curled corners, but a stable, flat center holding ordinary HTML form fields. Build a subdivided edge mesh or CSS/SVG boundary around that center; never put actual typing, labels or errors on a rotating texture.

The printer uses shared cylinders for rollers, a rounded housing, a narrow output slot, a transparent reservoir with a colored inner fill volume, and one tube carrying the ink/light. Use clipping or a fill-height uniform to move the visible liquid level. Do not require physical fluid simulation. Give the paper a shallow curved profile at the output slot, with one controllable feed/reveal parameter.

### Field-to-ink behavior

Use only agreed fields; the storyboard's team name, lead email, college and member count are layout examples until requirements are confirmed. Keep values/errors in React. Compute completion as validated required fields divided by required fields, not characters typed. Smooth the displayed fill amount toward that fraction. Empty/invalid fields do not falsely fill the reservoir. Update the receipt preview text only when its inputs change; regenerate one small CanvasTexture or use a stable HTML preview, not one texture per frame.

The ink tube gets a restrained moving core and its reservoir rises with valid completion. This is the visual explanation of the user's progress. There is no need to cover the form with particles or spawn another orbit of glossy panels.

### Submit and print in about one second

Model explicit states: editing → validating → printing → demo-ready, with an error/retry path. On an invalid submission, focus the first invalid field, retain values, and do not print. On valid local demo submission, freeze a snapshot of the preview, disable duplicate submit and feed the slip out in roughly 0.9–1.1 seconds.

Use a short GSAP action timeline: rollers begin turning; the slip's leading edge appears through the slot; its printed area reveals progressively as paper feeds; the sheet settles into its curved hanging pose; the result action appears. The paper must emerge from the slot, not fade in already hanging below the machine. Match roller rotation to feed distance (`angle = distance / radius`) and reuse one mesh/texture. Focus the resulting status/action without scrolling the user away from it.

The slip prominently says Demo, Application preview and Payment pending. A sample identifier, if present, is explicitly a demo identifier, not a real bill or registration ID. Continue to payment stays disabled or clearly describes that integration is pending. Future real payment behavior is a separate authorised integration: preview/slip first, explicit payment action second. Printing does not mean paid or registered. Do not add a payment SDK, send personal data, persist it in localStorage or invent a payment URL.

### Responsive entry and exit

Use mint/teal accents with small amber roller lights. At entry, the thread flattens into the sheet's leading edge and the sheet unfurls once with scroll. On phones, use a vertical form-first composition with the printer below/adjacent to its result; stable typing and readable validation take priority over simultaneous side-by-side scenery. On exit, the printer's outgoing conduit carries the signal toward Contact. Form values, validation and print state must not be erased by reverse scrolling. Scroll state and form state are different owners.

## 13. Contact: terminate the signal

Implemented in `src/scene/Continuation.ts`, `src/scene/WorkshopParts.ts`, `src/scene/RideCards.ts`, `src/motion/workshop.ts` and `src/features/{Submission,Faq,Contact}.tsx`, together with Submission and FAQ, as described in [13.1](#131-the-second-conduit-submission-faq-and-contact). Reference: [Contact sculpture](storyboard/07-contact.png). Build a low chrome plinth attached to the incoming pipe, a supported central glass/glowing hub and an interwoven silver ribbon loop around it. Three thin blue signal arcs rise from the hub. This is a visible end to the factory, not another floating-card gallery.

Use lathed/stacked cylinders for the plinth, a closed ribbon/tube curve for the loop and a single restrained transparent sphere for the hub. Animate the loop with very slow precession. Signal arcs travel outward with smooth spatial falloff; stagger their phase so the entire light does not blink on/off together. Pointer input gives a small damped tilt; a keyboard focus response can provide the same local emphasis without requiring a mouse.

During entry the mint conduit curves into the plinth and changes to blue; a few line segments resolve into the loop's final contour. Keep the previous device in peripheral distance until this loop is established. End with a grounded resting pose, not a sudden camera cut or infinite extension of the wire.

Display confirmed organiser names, email, venue and brochure actions as ordinary HTML. Verify contacts from the actual supplied brochure/organisers before publishing; generated-image lettering is not a data source. Mail links must be real `mailto:` actions. Contact reuses the existing brochure dialog instead of loading a second PDF subsystem. Reduced motion retains the sculpture silhouette and every contact action.

### 13.1 The second conduit: Submission, FAQ and Contact

A second conduit, built like the first (chrome tube, additive signal sleeve, collars, travelling sparks), leaves Registration's outgoing socket and falls vertically down a shaft. It spirals 1.25 turns around each of three stations, leaves through each pedestal and ends in the Contact plinth. The camera rides it at the prize shot's distance and height relation, so the stations read at the same size as the earlier sculptures. The stations are placed from `SECTION_ANCHORS.registration` (2.8 right, 0.9 down and 1.5 forward of it on landscape screens), and the first leg starts from Registration's live camera shot, so moving Registration moves the whole continuation with it.

Scroll: `.journey-split` sits at 912svh, where Registration's range ends, so every earlier scroll distance is unchanged. A second ScrollTrigger drives `after` (0..1) over the next 600svh. `afterChapter(after)` returns `travel` (0 Registration, 1 Submission, 2 FAQ, 3 Contact), each stop's `dwell` and the closing `finale`; stops are Submission 0.18, FAQ 0.44 to 0.64, Contact 0.9. No stretch of scroll is idle: between stops the camera travels while a comet head draws the conduit ahead of it; within a stop the camera circles the station and the station turns. A unit test enforces this.

- **Submission (the Uplink forge).** The first step is a demo “Sign in with Google” for the team lead: the button, account chooser and signed-in card mirror Google's flow, but no Google service is contacted and the name and email stay in page state. The forge assembles on arrival (gyros drop in, arms close, the capsule settles). Valid form completion fills the capsule and docks shards onto its crystal; the chosen track tints the core. Four step plates ride the spiral; the current step swings to the front. Transmit is a local demo: it launches the capsule and shows a receipt. Nothing is uploaded and no registration or payment service is called.
- **FAQ (the Oracle).** Every question is a glass card riding the spiral; scroll brings each to the front beside its readable HTML answer, and a beam joins the core to it. Search, categories, arrows and the pager target the same stops. These cards deliberately echo the About cards at the request of the section owner; they ride the conduit itself rather than a separate orbit.
- **Contact (the signal loop).** The conduit ends in the plinth. Email, both organisers and the venue circulate the loop as small tags; the readable details, `mailto:` action and the existing brochure dialog stay in HTML. The finale pulls the camera up and back to show the whole second conduit while a signal runs back up it.

Reduced motion shows every station in its finished pose with the conduit fully drawn. Without WebGL the three sections fall into page flow.

## 14. Shared transitions: different thresholds, one journey

A threshold is a short scroll-driven deformation, not a mandatory waiting room. It is oriented to the direction of the next camera move: frontal for the About descent, tilted/horizontal near the brochure, sideways into Prizes. The current [SectionGates.ts](../src/scene/SectionGates.ts) uses a woven membrane, a soft mist/dissolve and an amber pixel grid respectively; the geometry moves through the camera path as progress advances.

Use this pattern for new boundaries:

| Boundary | Visible cause and transition | What stays continuous |
| --- | --- | --- |
| Hero → About | Camera descends; helix and cards turn together through a woven membrane. | Supported source, helix axis, first outgoing connector. |
| Facts → Brochure | Helix erodes into particles; thinner wire is drawn; book unfolds at its mount. | Glass world recedes, paragraph is readable, wire never jumps. |
| Brochure → Prizes | Camera follows revealed cable through a sideways pixel threshold; amber warms early. | Book completes its exit; cable meets prize fitting; particles cease before coin field. |
| Prizes → Tracks, planned | Coin field bends/settles back to the prize volume; curved web opens around the wall inlet. | Conduit and two grounded mechanisms; no coins copied into every later section. |
| Tracks → Timeline | Gallery outlet feeds the roller axle; the frame resolves around the rollers and clock. | Matched cable ports, eased exit camera, scroll state and cyan-to-coral color interpolation. |
| Timeline → Registration, planned | Axle outlet flows into tube; lattice resolves and flexible sheet unfurls. | Actual tube connection, no blackout, calm color shift to mint. |
| Registration → Submission | The printer's outgoing socket feeds a second conduit; a comet head draws it down the shaft and the mint shifts to violet and teal. | Registration result stays valid; the camera rides the wire with no cut. |
| Submission → FAQ → Contact | The conduit leaves each pedestal and spirals around the next station; the finale pulls back along it. | One wire throughout, ending in the Contact plinth. |

Do not apply every possible effect at every boundary. Use one primary transition per boundary plus the common pipe movement. Pixelation can use deterministic cell hashes and a progress threshold; web deformation uses a low-resolution membrane and a masked local opening; erosion uses seeded surface samples. Do not use nondeterministic randomness on each frame or swap to a screenshot for the transition.

At any checkpoint during a handoff, at least one mechanism plus its connection is identifiable. Reverse scroll restores the same path, material state and layout. Scroll may retrace assembly; it must not rerun an action such as form submission or automatically reopen the PDF.

## 15. Performance and usability are part of the construction

The requirement is convincing live motion on varied hardware, not an offline cinematic render. Use the current efficient mode instead of stripping the design to unrelated static rectangles.

- Keep one Canvas, one scene director, shared materials, instanced repeaters and batched architecture. Do not create a Canvas for each card or scene.
- Allocate geometry, material programs and buffers outside the frame loop. Reuse temporary vectors/matrices. Do not rebuild a tube for each wheel event or rerasterize text every frame.
- Maintain a fixed scene light count. Intensity/color may change; do not introduce a new light count at the brochure boundary and trigger scene-wide shader recompilation.
- Warm shaders/textures and later-revealed geometry during preparation, with a small offscreen target. Do not perform the first expensive upload exactly when a new section becomes visible. Exclude already-rendered expensive groups from redundant warm draws.
- Cap full DPR at 1.25 desktop / 1 on narrow viewports. Efficient mode uses 0.85, fewer motes and no extra floor-reflection render. Reported ≤4-core/≤4 GB devices begin efficiently; sustained slow frames can downgrade once. Avoid quality oscillation.
- Only active and neighboring scene mechanisms need ambient updates. Keep visible prior silhouettes, but stop distant detailed simulations and hide unneeded particle passes.
- The full registration sheet, galaxy and tesseract must each be inexpensive buffers, not thousands of individual React mesh components.
- Keep HTML controls stable, native scroll usable and section navigation direct. No time gate before a user can act. Offscreen/hidden tabs suspend decorative work; Pause motion freezes ambient animation without breaking scrolling or content.
- Do not raycast every decorative object. Only interactive cards/specimens need hit testing. Background pointer influence can use one normalized pointer vector.
- Keep PDF loading explicit. Reuse font/atlas assets. No enormous uncompressed external texture libraries, background videos or required network model downloads.
- As future sections grow, prepare only the active and next mechanism in bounded work during the preceding readable state; do not build all seven detailed scenes in one long startup task. Lazy-load optional section code ahead of its threshold, preserving HTML and a complete current scene if that fetch is late. Reuse a fixed pool of global lights rather than adding point lights when a lazy group arrives.
- Handle WebGL context loss with the same readable HTML fallback/error boundary. Do not leave an empty canvas and hidden controls after a shader/context failure. Memory-constrained mode reduces repeaters/reflections/resolution first; it does not remove information or strand the user behind a loader.

The recorded [profile](performance-profile.json) is a measurement on the development machine using CPU/network emulation, not proof of old-GPU or all-phone performance. It measured about 514 KB initial transfer; scene-plus-opening readiness around 4.4 s baseline, 7.2 s at 4× CPU/constrained 4G and 16.4 s at 6× CPU/slow 3G. Maximum sampled steady p95 was 34 ms in the slow case. A fresh offline visit still needs connectivity; already-loaded navigation/animation worked offline. See [QA notes](IMPLEMENTATION-QA.md) and `scripts/profile-performance.mjs` for method and limits.

For every new section, profile before adding another expensive visual pass. The earlier low-tier 120-draw-call target is not a measured guarantee: current prize measurements are around 194 calls in efficient mode. Treat that as a reason to batch the next mechanism and unload distant work, not permission to add another 200 calls. Do not claim “runs on every CPU/network” from desktop emulation.

## 16. Build and acceptance procedure

Implement one requested section at a time. First place its mechanism, two connection ports, readable HTML and entry/exit camera targets. Check the route and reverse scroll. Then add surface/material detail, local interactivity and its one distinctive threshold. Optimise, verify, update this guide and commit the completed change with the required prefix.

### Required visual checkpoints

For every section, inspect entry 0%, 25%, readable middle, 75% and exit; inspect each boundary at both sides and midpoint. Capture the same checkpoints in reverse. Verify continuous ports, no disappearing source, no blank flash, no camera snap, no unintended overlap and readable foreground information. Test navbar arrival as well as scroll arrival.

Inspect at 1920×1080, 1440×900, 1280×720, 1024×768, 768×1024, 390×844, 360×800, 320×568 and 844×390. Do not infer tablet framing from desktop. Check the open book, full-width numerals and rotated wall specimens—not only their parent boxes. Check keyboard focus, touch selectors, ordinary page scroll, 200% text zoom, reduced motion, Pause motion and WebGL failure.

### Automated checks

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test:ci
pnpm build
pnpm exec playwright install --with-deps chromium
pnpm test:e2e
node scripts/check-repository.mjs
```

Use unit tests for deterministic interpolation, boundary continuity, contact/spring behavior, milestone timestamp handling and form validation. Browser tests should check actual user behavior, text/viewport bounds, reverse scroll, direct selection, focus and fallbacks. Collect **console errors as well as page exceptions**: a GLSL compile failure can silently remove the entire particle field without crashing React. Never use a reserved GLSL identifier or assume TypeScript compilation validates a shader.

Throttling command, with a supported browser executable supplied by the developer:

```sh
BROWSER_EXECUTABLE=/path/to/chromium BROWSER_ANGLE=metal node scripts/profile-performance.mjs
```

Use an appropriate ANGLE backend for the host; do not copy Metal onto Linux/Windows. The script expects the production preview at port 4194. Local output goes under ignored `artifacts/`; commit only a reviewed, portable report under `docs/`. Do not commit machine paths, traces, node_modules, dist or secrets.

### Completion means

- The requested scene and its two handoffs match this guide's specific mechanism, not just its accent color.
- Readable content, known/unknown event data and accessible controls are correct.
- The pipe is physically connected and camera sampling follows it.
- Scroll, reverse scroll, navbar, touch and keyboard all reach usable states without a timed wait.
- Performance was measured appropriately and its actual limits are stated.
- Relevant checks pass; scene status and documentation are updated; intended finished changes are committed.
- Push or merge only when authorised. Use section branch names and `feat:`, `fix:` or `remove:` commit subjects per [the team guide](../CONTRIBUTING.md).

## 17. Prompt a coding assistant with this

> Read AGENTS.md and docs/ANIMATION-BUILD-SPEC.md first. Inspect the existing scene director, choreography, content and the storyboard image for the section I name. Implement only that requested section and its continuous inlet/outlet handoffs, preserving the shipped Hero/About/Brochure/Prizes sequence. Follow the exact mechanism, scroll phases, camera/pipe ownership, readable HTML, interactions and quality rules in the spec. Do not replace the scene with a generic layout, use the concept image as a runtime layer, add an unneeded framework/physics engine, invent event data or turn the frontend demo into a real payment flow. Verify intermediate and reverse-scroll states on desktop, tablet and phone, including shader console errors, reduced motion and WebGL fallback. Report what exists versus what remains planned, update the relevant documentation, and commit each completed verified change with feat:, fix: or remove:. The section to implement is: [name the section].
