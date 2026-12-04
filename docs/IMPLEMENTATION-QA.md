# Hero and About implementation checks

Checked 4 December 2026. Scope: the new React/Vite hero and About only. The previous portfolio animation and coding-club implementation were not changed or imported.

## Automated checks

- TypeScript strict compilation, ESLint, Prettier and repository validation pass.
- Four unit tests cover scene endpoints, continuous handover, fact emphasis and frame-rate-independent spring stepping.
- The twelve-test Chromium suite passes, covering nine viewports plus brochure/keyboard/accessibility, reduced motion and WebGL failure.
- The final landscape composition adjustment was followed by two passing targeted viewport checks.
- A frozen-lockfile installation with pnpm 10.24.0 succeeds.
- The built production files pass a separate smoke check at desktop, tablet and phone widths, including live resizing: no page errors, two WOFF2 font requests and no initial PDF request.

| Viewport | Dimensions | Checks |
| --- | --- | --- |
| Wide desktop | 1920 × 1080 | Hero, About, all fact controls, end state, reverse scroll |
| Desktop | 1440 × 900 | Same |
| Laptop | 1280 × 720 | Same |
| Tablet landscape | 1024 × 768 | Same, with final copy/card separation adjustment |
| Tablet portrait | 768 × 1024 | Same |
| Phone | 390 × 844 | Same |
| Small phone | 360 × 800 | Same |
| Compact phone | 320 × 568 | Same |
| Phone landscape | 844 × 390 | Same, with final composition adjustment |

The suite checks horizontal overflow, primary control bounds, native fact selection and reverse scroll. The PDF viewer opens and closes with Escape and restores focus. The About view passes the axe accessibility scan. Reduced-motion controls remain available, and factual content and brochure access remain usable without WebGL. Tests also assert that no PDF is requested during the initial hero/About journey.

## Visual review and scope

Desktop, tablet and phone screenshots were reviewed. This caught mobile header crowding, model/copy overlap and tablet landscape card overlap that bounds tests alone did not detect; those compositions were corrected.

The opening has a visible suspended cage, glass segments and city from its first rendered frame. Scroll drives the ribs, separating glass, seeded fragments and fact-card reveal continuously. Four cards remain separate 3D objects around the luminous cable; selecting a fact brings it toward a readable pose with critically damped settling. Interaction settling continues with ambient motion paused, and reduced motion applies the pose directly. HTML controls and brochure buttons remain steady.

The production build separates the optional spatial runtime from the page. Its shared Three.js/Fiber chunk is approximately 241 KB gzip, with approximately 7 KB gzip of scene code; both self-hosted WOFF2 fonts total 110 KB. The 4.7 MB brochure is requested only when opened or downloaded.

These checks use desktop Chromium with software WebGL. They establish functional behaviour and representative layout coverage, not frame-rate guarantees on physical devices or certification of every browser. Performance budgets in the handoff remain targets until measured on representative hardware. There is no deployment or backend in this work.
