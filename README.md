# SSN Hacks 1.0 — frontend

The hero and About experience for SSN Hacks 1.0: a suspended chrome spiral and glass world, opening into four independent fact cards around a continuous luminous thread. This is the new React implementation; the unrelated coding-club website and portfolio animation are excluded.

## Before building or prompting an AI

Read the [animation build specification](docs/ANIMATION-BUILD-SPEC.md). It explains the intended experience and how to construct every mechanism, continuous pipe/camera handoff, interaction and responsive fallback. Its final section contains a ready-to-use coding-assistant prompt. [AGENTS.md](AGENTS.md) makes it the required starting point for animation work. Implemented scenes and future plans are explicitly separated.

## Run locally

Use Node 24 and pnpm 10.24.0, matching packageManager and the committed lockfile.

```sh
pnpm install --frozen-lockfile

pnpm dev
```

Open the Local URL printed by Vite. Native scroll unfolds the cage and moves through the four facts; the About link jumps directly to them. Pause motion and reduced-motion preferences retain all content and controls. The brochure opens in a native dialog with PDF download and new-tab alternatives.

## Implemented

- One persistent React Three Fiber scene, optional and loaded separately from the readable HTML.
- A visible wand-led particle entrance, layered rising motes and curved wakes, cursor-reactive background magic, and a cable drawn progressively by scroll whose path also guides the travel camera. The glass globe remains visible behind the description after the helix dissolves into particles. Hero text arrives only after the structure forms.
- Drag/orbit, Shift-drag/pan, pinch/modified-wheel zoom, keyboard inspection and compact zoom/reset/touch controls.
- A silver prize chassis with opening pedestal lids, staggered falling champagne/yellow numerals, recessed amber lighting and a fixed-step pendulum/contact simulation. The approach gradually warms before arrival, with instanced minted rupee coins emerging from the pedestal and following the cursor into orbit. Silver numeral faces have warm copper edges. Lights remain steady; bloom is disabled and softer reflections prevent harsh highlights.
- Procedural chrome ribbons, visible suspension and cage joints, six glass segments, a terraced palace/city, instanced trees/windows, waterfalls and flying vehicles.
- Deterministic reversible helix erosion, particle handoff and progressively drawn conduit driven by GSAP ScrollTrigger.
- Scroll-synchronized helix rotation and descending camera travel, continuous axial end connections, a tiered chandelier crown and crystal details.
- Four real 3D cards following a pitched helical path, individual live specimens, shader clouds, metallic frames and matching semantic HTML fact controls.
- An opening brochure folio with stationary controls, the supplied sponsorship PDF, keyboard focus handling and a registration-information dialog.
- Reversible portal membranes at section boundaries, with gentle conduit deformation and a matching camera anchor.
- A fixed light count, upfront shader/texture/geometry warm-up, and measured card ink bounds.
- Submission, FAQ and Contact continue the same journey in the shared scene: a second conduit, built like the first, leaves Registration's outgoing socket and spirals down a vertical shaft around three stations while the camera rides it at the prize framing. Every stretch of scroll moves the scene: the forge assembles and its four step plates ride the wire (the submission is a demo; nothing is uploaded), every FAQ question rides the oracle's spiral in step with its answer, and the conduit ends in the Contact signal loop before a closing pull-back shows the whole wire.
- Self-hosted fonts, shared materials, batched architecture, capped pixel ratio and paused/offscreen rendering suspension.

Hero, the orbital About journey, the description/brochure handoff and the connected prize mechanism are implemented. Tracks, timeline, registration form, real payment and deployment remain outside this implementation. The registration control announces that details are pending and collects no data.

## Checks

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test:ci
pnpm build
pnpm exec playwright install --with-deps chromium
pnpm test:e2e
node scripts/check-repository.mjs
```

Browser checks cover desktop, laptop, portrait/landscape tablet, phone and phone landscape; they also exercise reverse scroll, fact selection, brochure viewing, reduced motion, keyboard focus and WebGL fallback. Performance budgets in the handoff are targets, not a claim of measured hardware frame rates. Browser checks cannot establish performance on every physical device.

## Team references

- [Canonical animation construction guide](docs/ANIMATION-BUILD-SPEC.md)
- [Frontend stack and implementation handoff](docs/FRONTEND-HANDOFF.md)
- [Original planning Word handoff](docs/SSN-Hacks-Frontend-Handoff.docx) — historical; the canonical build specification governs current implementation.
- [Approved storyboard and motion plan](docs/storyboard/README.md)
- [Contribution and merge guide](CONTRIBUTING.md)

Confirmed event facts: 9–10 January 2027, 24 hours, 30 finalist teams and up to four members per team. The ₹70,000 prize pool follows the About handoff along the same cable. Unconfirmed deadlines and track names must remain pending. This frontend needs no Cloudflare API, server, database or payment integration.

## Team commits and branches

Use section names for branches and `feat:`, `fix:` or `remove:` for commits. See [the contribution workflow](CONTRIBUTING.md) and [the Word guide](docs/TEAM-GIT-GUIDE.docx).

## CI and merge protection

[The CI guide](docs/CI-PIPELINE.md) explains the required PR checks, documentation-only fast path, full frontend/browser checks, and lead/admin review exemption. CI validates changes; it does not deploy the site.
