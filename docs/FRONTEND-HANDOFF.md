# SSN Hacks 1.0: frontend team handoff

Originally prepared 4 December 2026; reconciled with the implementation on 5 December 2026. Read the [canonical animation build specification](ANIMATION-BUILD-SPEC.md) first for exact construction, current timings and section status. Hero, About, brochure, Prizes, Tracks and Timeline are implemented in this repository; Registration and Contact remain planned. The original Word copy is a historical planning artifact, not the current implementation contract.

## 1. Selected frontend stack

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Application | React 19 and TypeScript 5.9, strict mode | Semantic sections, navigation, forms and discrete UI state. |
| Build | Vite 8, Node.js 24 LTS and pnpm 10 | Development, code splitting and production static build. |
| 3D | Three.js 0.187.0 baseline and React Three Fiber 9 | One shared WebGL2 canvas, scene and camera. |
| Motion | GSAP 3.14.0, ScrollTrigger and @gsap/react 2 | Reversible scroll choreography and short interactions. |
| Styling | Global CSS, CSS custom properties and SVG | Responsive layouts, shared visual tokens and small effects. |
| Forms | Native labelled HTML inputs, React state and typed validators | Planned demo form; no form-library dependency is currently installed. |
| UI state | React Context/useReducer and mutable motion refs | Discrete controls separately from per-frame motion. |
| Testing | Vitest, Playwright and axe | Logic, interactions, accessibility and browser acceptance. |
| Repository checks | GitHub Actions, ESLint and Prettier | Required PR checks before merging into main. |

React Three Fiber 9 pairs with React 19. See the [official compatibility guidance](https://r3f.docs.pmnd.rs/getting-started/installation). Vite 8 is the selected build family; see the [Vite guide](https://vite.dev/guide/).

The scaffold is installed and validated. Use the exact versions in package.json and the committed pnpm-lock.yaml; packageManager pins pnpm 10.24.0. Do not upgrade or add dependencies merely to implement an animation. The canonical build specification lists installed versions and file ownership.

## 2. Frontend-only boundary

All event facts, track descriptions and milestones come from a typed local content file. No API, server, database, cloud account, payment SDK or hosting provider is required for this phase.

Registration is a clearly labelled local demo. Validation drives ink fill and the mock receipt preview. A demo save triggers an approximately one-second print animation and reveals a disabled or demonstrative Continue to payment action. Do not collect real registrations, issue authentic IDs, take payments or imply the team is registered. A later integration can replace a small mock adapter without changing the scene choreography.

Use bundled mock records, not real participant data. Keep form values in memory by default. Do not store personal details in browser storage without a later deliberate requirement. Deployment and a real payment destination are separate decisions, not prerequisites for frontend work.

## 3. Shared scene and motion architecture

Use one persistent Fiber Canvas with one Three.js scene and camera. Each section contributes a group. HTML sections remain in native document flow; information, links and form fields must remain usable before the optional 3D chunk loads or if WebGL fails.

Separate three sources of progress:

- Scroll: ScrollTrigger maps native scroll into named ranges. A MotionDirector computes deterministic object poses, materials and shader values from progress. Reverse scroll restores the same states.
- Ambient time: visible objects drift, signals pulse and particles move while motion is enabled. Ambient motion must never advance the visitor to another section.
- Real time: Date.now() drives clock hands and the countdown. Deadlines use explicit timezone-aware timestamps and display Asia/Kolkata. Missing times show a pending state, not an invented midnight.

GSAP writes a shared mutable motion model. Fiber reads it and applies transforms. React state holds only discrete selections and form values; avoid setState on every frame. Pointer springs add small offsets after the scroll pose. Give every animated property one owner and clean up GSAP contexts on unmount.

Use damped springs, analytic pendulums and seeded fragment paths instead of a full physics engine. Scroll-driven glass separation interpolates stored transforms and quaternions so it remains reversible. Curved tube meshes and shader displacement handle the thread and flexible sheet. Create geometry, materials and particle buffers once; instance repeated parts and dispose resources appropriately.

Use demand rendering when resting or paused, invalidate for scroll/interaction/ambient ticks, and suspend rendering offscreen or when the tab is hidden. Refer to [GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) and [Fiber performance guidance](https://r3f.docs.pmnd.rs/advanced/scaling-performance).

## 4. Per-section implementation

### Hero and cage release

Build chrome arms from closed curved meshes and visible attachment tubes. The cage exists inside the spiral from the first frame. A clear globe shell surrounds procedural terraces. The current opening is a skippable 2.4-second wand/weave with text appearing after formation. Scroll gently flares ribs and later erodes the helix, retaining the glass world in the background; do not add shattering or remove the source unexpectedly.

### About: four floating facts

Four independent landscape glass meshes move around the connecting thread at different depths, heights, radii and yaw angles. One comes forward while others remain visible; they are not a rigid row. Depth testing lets the thread pass in front of and behind them. Gentle drift continues at rest, and hover/focus/tap turns the active card toward the viewer.

Show 9–10 January 2027, 24 hours, 30 finalist teams and up to four members per team. Explain PPT screening, the shortlist, fresh offline problem statements and the build sprint. Mirror facts in semantic HTML and provide a steady mobile/reduced-motion view. The latest brochure is a large scroll-opening book with stable HTML controls and two visible connections to the conduit.

### Prizes, immediately after About

Use extruded text geometry or a small prepared mesh for the INR 70,000 sculpture. Each numeral hangs from a visible wire. Scroll drops the glyphs into place, the base opens and a fixed-step contact solver transfers motion between adjacent pendants. Currency emerges from the pedestal and responds to scroll/cursor; no background particle trail remains in Prizes. Keep a stable HTML prize-pool label. Do not invent a prize-tier split.

### Tracks: the curved wall

Tracks is implemented as a real semicircular tiled wall with five numbered bays and varying depth. Scroll follows the incoming cable and focuses the regions; persistent HTML selectors, arrow keys, focus and pointer hover select a region, which moves slightly forward while remaining part of the wall. The wall uses chrome rails, cyan trim and a local wire mesh threshold.

Each specimen has distinct geometry: crystals, nested rings, a flowing knot, unfolding cubes and a seeded spiral galaxy. Local ambient movement pauses under reduced motion. The readable HTML panel states that official names and descriptions are to be announced; the specimen forms do not imply official track categories. A WebGL fallback retains the heading, pending description and selectors. The outgoing cable port connects to the implemented Timeline; its exit conduit leads toward the planned Registration printer.

### Timeline and live clock

Three chrome calendar rollers share an axle. Use cylinder/torus geometry and generated label textures. Scroll aligns each confirmed milestone with the pointer; reverse scroll reverses alignment. Direct milestone buttons offer the same access. A thin nested-cube tesseract turns slowly behind the mechanism. Analogue hands and an upright HTML countdown continue independently of scroll. Mock countdowns must be labelled illustrative until exact hours are supplied.

### Registration, ink and printing

Native labelled HTML fields use React state and typed validation; no form package is required for the current planned demo. A subdivided sheet animates at its edges while the central typing surface remains flat. Validated completion fills the reservoir and drives ink-flow uniforms. The demo adapter returns a sample saved record; rollers feed a curved registration-slip mesh in about one second. The slip says Demo and Payment pending. The payment button must not initiate a real transaction in this phase.

### Brochure and Contact

Use a native dialog with an iframe/object for the supplied PDF, close/download controls and an open-in-new-tab fallback. Restore focus when closed. The supplied file is a sponsorship brochure and must be labelled accordingly; avoid a heavy PDF renderer unless native viewing fails requirements.

The Contact sculpture is a chrome loop and glowing hub terminating the cable. Animate thin signal rings and subtle pointer response. Organiser names, email, venue and contact actions stay ordinary HTML.

## 5. Content and asset contracts

Keep confirmed facts, contacts, five track slots and milestones in src/content/event.ts. Unknown values remain null with intentional pending copy. Include an explicit demo flag for registration and countdown fixtures.

Self-host licensed fonts, the brochure and fallback artwork. Use Syne/Space Grotesk, converted to WOFF2 for production. Generated storyboard images are design references, never substitutes for live geometry. Geometry tools include TubeGeometry, CatmullRomCurve3, BufferGeometry, InstancedMesh and selected Three.js addons. Use GLSL only where it adds value: particles, plasma, light flow and flexible edges.

The brochure confirms the dates, 24-hour format, five tracks, 30 finalists, team maximum and INR 70,000 pool. Exact start time, deadlines, track names, final registration fields, eligibility, judging rules and practical arrangements still need organiser confirmation.

## 6. Performance and accessibility targets

These are acceptance targets, not measurements already achieved by a production build.

| Area | Initial budget or rule |
| --- | --- |
| Initial UI JavaScript | At most 200 KiB compressed; content before 3D. |
| Lazy 3D chunk | At most 350 KiB compressed, to be profiled after the port. |
| First useful transfer | At most 1.2 MB excluding user-opened PDFs. |
| Frame rate | Target 60 fps on a representative laptop and 30 fps on a mid-range phone; test actual devices. |
| Low-tier scene | Approximately 120 draw calls, 200k triangles and 2k particles maximum, subject to profiling. |
| Quality | Cap DPR near 1–1.25 on phones and 1.5 on laptops; reduce transmission, reflections and bloom on lower tiers. |
| Page quality | Target LCP at most 2.5s, INP at most 200ms and CLS at most 0.1. |

Keep native scroll and direct section links. Respect prefers-reduced-motion and offer Pause motion. Make all information and demo form actions work with WebGL unavailable. Test focus, contrast, keyboard/touch equivalents and 200% zoom. Keep errors linked to fields, text front-facing and brochure actions stable. Check 390×844, 768×1024, 1440×900, landscape and real low-power devices.

## 7. Frontend repository shape

- src/app/: page, navigation, error boundary and UI context.
- src/content/: confirmed event content and explicit demo fixtures.
- src/scene/: shared Canvas, camera, materials, quality tiers and section groups.
- src/motion/: MotionDirector, deterministic poses, spring offsets and scroll ranges.
- src/features/registration/: HTML form, validation, mock adapter and slip UI.
- src/styles/: shared tokens, responsive CSS and reduced-motion styles.
- public/: fonts, brochure and fallback artwork.
- tests/: logic, interaction and browser acceptance checks.
- docs/: handoff, approved storyboard and motion specification.

The implementation currently uses src/App.tsx, src/styles.css, src/scene, src/motion and src/content. The package manifest, lockfile, Node engines and real lint/type/test/build/browser scripts are present. The directory outline above is a possible future organisation, not a claim those folders already exist; preserve the current file layout unless a scoped refactor is necessary.

## 8. Collaboration and acceptance

Scene/motion owns geometry, shaders, camera poses and quality tiers. UI/content owns semantic layout, facts, brochure, track descriptions and responsive controls. Registration owns client validation, demo state and printed-slip UI. Integration/QA checks visual checkpoints, reverse scroll, device performance and accessibility.

Use feature branches and PRs into main. Require the PR checks status and resolved conversations. Contributors need one approving peer review; the lead repository admin is exempt from that review requirement. CI remains required for everyone. PRs must state what changed, how it was checked, and any visual or accessibility effect. A green docs-only check is not evidence that a frontend build exists; the workflow explicitly reports the current mode.

Before merging app work, verify the visual checkpoints against storyboard v3, reverse-scroll continuity, independent ticking/countdown, stable inputs, equivalent keyboard/touch actions and graceful low-motion/WebGL-off behaviour. Test the demo save and printing error/retry paths. Keep real data submission and payment outside frontend acceptance.
