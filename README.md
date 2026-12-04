# SSN Hacks 1.0 — frontend

Frontend planning and collaboration baseline for the SSN Hacks website. No website source code has been imported into this repository yet.

## Start here

- [Frontend stack and implementation handoff](docs/FRONTEND-HANDOFF.md)
- [Word handoff](docs/SSN-Hacks-Frontend-Handoff.docx)
- [Storyboard and motion plan](docs/storyboard/README.md)
- [Contribution and merge guide](CONTRIBUTING.md)

The confirmed event facts are 9–10 January 2027, 24 hours, ₹70,000 prize pool, 30 finalist teams and up to four members per team. Unconfirmed deadlines, track names and links must remain pending.

## Scope

React, TypeScript, Vite, Three.js/React Three Fiber and GSAP power the planned frontend. Registration and receipt printing are client-side demonstrations for now. No Cloudflare API, server, database, payment integration or deployment is required for this stage.

## Repository status

This initial commit contains documentation, design references and repository checks only. The existing prototype and portfolio animation are intentionally excluded. There is no runnable app or package manifest yet.

Use Node 24. Run the current checks with:

```sh
node scripts/check-repository.mjs
```

The first scaffold PR must add exact dependency versions, a pnpm 10 packageManager declaration, pnpm-lock.yaml and the scripts documented in the handoff. CI then automatically requires formatting, lint, types, unit tests, production build and Chromium acceptance tests. Hosting and deployment will be selected separately.
