# Contributing

Branch from main using a short feature branch, for example feat/about-orbits or fix/mobile-layout. Open a pull request into main and describe the result, validation and any visual or accessibility changes. Attach desktop and mobile evidence for animation changes. Keep pull requests focused.

## Merge requirements

Main requires the PR checks status, one approving peer review and resolved conversations. Branches must be current with main. Squash merge after review; force pushes and deletion of main are blocked. The empty-repository bootstrap is the only direct initial commit. Administrators follow the same protection rules after setup. Invite at least one collaborator with review access before merging app work: authors cannot approve their own PRs.

## Checks

Run node scripts/check-repository.mjs for documentation and repository validation. In docs-only mode CI explicitly says no app exists. When package.json is introduced, the same required status also installs the frozen pnpm lockfile and runs:

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test:ci
pnpm build
pnpm exec playwright install --with-deps chromium
pnpm test:e2e
```

These scripts must perform real checks. Do not use no-op commands or pass-with-no-tests flags. Add meaningful unit tests for state/validation and browser checks for navigation, reduced motion, responsive layout and keyboard use. Keep frontend source out of this initial planning PR/commit.

## Design and scope

Follow the storyboard and handoff. Preserve readable semantic HTML, native scrolling, reversible choreography and a usable low-motion/WebGL fallback. Confirm uncertain event details with organisers. Do not add real payment or registration services in this frontend stage.

Never commit secrets, local environment files, dependency folders, build output, test reports or personal paths. Do not copy the unrelated coding-club repository or its Git history. Keep changes to shared animation code reviewable and include performance evidence for increased GPU work.
