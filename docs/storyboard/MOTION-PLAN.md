# SSN Hacks 1.0 — Full storyboard v3

Historical storyboard summary. The [animation build specification](../ANIMATION-BUILD-SPEC.md) is the current construction authority, including exact shipped timings, the retained glass world, mounted brochure book, coin-only prizes and the planned remaining mechanisms. Where this older summary differs, follow the specification.

Concept targets, not implemented screens. All previews generated with the built-in image generator. Retained screens come from the preceding Impossible Factory set. The frontend handoff governs implementation scope.

Order: Hero → About → Prizes → Tracks → Timeline → Registration → Contact. Brochure viewer branches from About and Contact; it is an overlay, not another step in the scroll journey.

1. Hero: suspended spiral/chandelier frames the globe. An immediate readable title and date. Brief assembly, then native scroll takes control.
2. About: the same visible cage joints open; glass separates. FOUR INDEPENDENT LANDSCAPE GLASS FACT CARDS float around the luminous connecting thread at staggered depths, heights, radii and gentle yaw angles, matching the supplied live-site screenshot. They are not a fixed row, a wall or rigidly attached plaques. Their facts remain 9–10 January 2027, 24 hours, 30 finalist teams and up to four members per team. Scroll advances the loose orbit: date → duration → finalists → team size, bringing each card slightly forward and briefly front-facing; other cards stay visible behind/beside it. The thread weaves in front of some card edges and behind others. A visible opened globe/chandelier stays secondary in the background. Explain online PPT screening, shortlist, fresh offline problem statements and the 24-hour sprint. View brochure and Download PDF remain steady, readily accessible HTML controls outside the moving cluster.
3. Prizes: directly after About. ₹70,000 numerals hang from suspension cables, gently swinging front/back with staggered spring settling. Hover/focus gives a restrained light response; readable total prize pool text remains steady.
4. Tracks: one real curved/tiled 3D wall, with five purposeful track regions and independently animated specimens. Scroll changes the wall/camera pose; drag, direct selection or keyboard changes the active region. Hover/focus makes galaxy complete continuous rotations, crystals open, rings precess, wireframe breathe, cube unfold. Touch selection triggers the same response. Names are pending; geometry illustrations do not imply official subjects.
5. Timeline: scrolling forward aligns calendar rollers to the next milestone; reverse scroll reverses the alignment. Direct milestone selection also works. Analog hands and digital countdown run independently from scroll using actual time. Tesseract projection slowly rotates behind the mechanism. PPT deadline, shortlist date and exact event hours remain pending. Mock countdown values are illustrative.
6. Registration: a flexible sheet with animated edges and stable HTML fields. Ink reservoir/progress corresponds to form completion. After client-side demo validation, a clearly labelled demo registration slip prints in about one second. It shows Payment pending. No registration is saved or payment processed in this frontend phase; the payment control stays disabled or explicitly demonstrates the pending integration.
7. Contact: a signal-loop sculpture terminates the shared energy cable; subtle wave pulses and pointer response. Clearly readable organiser names, official email, venue and brochure link.

Shared chrome/glass treatment, typography and dark environment. Accent lighting shifts, without changing the visual style. The connector stays secondary to each unique mechanism. No timed gates; direct navigation and reduced-motion equivalents remain available.

The supplied PDF is a sponsorship brochure, and the viewer labels it accordingly. Final implementation must embed the real source PDF; the generated viewer is only a visual preview. Contact information is sourced from page 10 of that brochure. Exact hours and track names must not be inferred from concept images.

## About orbit choreography — v3 revision

- Entry: retain the existing continuous camera/spiral movement. The connecting thread sweeps diagonally through the About composition; the opened globe remains in the upper/background volume. Four translucent fact cards arrive independently from different depths, without an extra timed intro.
- Scroll scrub: one reversible GSAP/ScrollTrigger timeline moves the cards along separate smooth 3D curves around the same thread. Offset phase, height and orbit radius so they never form a rigid wheel or row. Bring the currently emphasized fact closer and ease its yaw toward camera; gently retreat the preceding card. Date, 24 hours, 30 finalists and up to 4 members all remain discoverable without waiting.
- Depth: use actual 3D positions and depth testing so thread and cards correctly pass in front of/behind one another. Keep large numbers unobstructed at readable poses. Avoid glass layers obscuring the active fact.
- Idle: slow independent small vertical drift and rotation continue while the visitor stops scrolling. Do not spin readable typography continuously or impose a complete orbit before information appears.
- Hover/focus/tap: a card eases toward a front-facing readable pose, its border brightens and its small specimen responds subtly. Use damped settling on release; do not move the brochure buttons or page layout. Keyboard focus and touch selection receive equivalent emphasis.
- Exit: cards recede along the thread as the camera follows it into the immediately adjacent prize mechanism. Reverse scroll restores the same states continuously.
- Accessibility: factual content remains in semantic HTML. Maintain direct navigation; reduced motion presents four steady readable facts plus brochure controls. Small viewports can present fewer foreground cards while preserving direct access to all four, with no forced camera journey.

This changes the About image, About storyboard frame and corresponding motion specification only. Other sections and their sequence remain approved and unchanged.
