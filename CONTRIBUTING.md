# Team Git workflow

Use section names for branches: `hero-about`, `prizes`, `brochure`, `timeline`, `registration` or `contact`. Use lowercase words separated by hyphens, with no agent names or branch prefixes. Coordinate before sharing an existing section branch.

Every new commit starts with one of these prefixes:

- `feat:` adds a capability, section, test or document.
- `fix:` corrects behavior, readability, accessibility or performance.
- `remove:` intentionally deletes a feature, asset or effect.

Examples: `feat: add the scroll-opening brochure`, `fix: improve fact card contrast`, `remove: drop prize particle trails`.

Start from an updated `main`, make a section branch, and commit each completed, verified change. Stage only intended files and review `git diff --cached` before committing. Commit all finished work; exclude secrets, node_modules, dist, traces and temporary artifacts. Do not rewrite published history just to rename old commit subjects.

For documentation-only changes, run `node scripts/check-repository.mjs` and check the document content/layout. CI validates those changes without reinstalling or rerunning the frontend. See [the pipeline guide](docs/CI-PIPELINE.md).

Before a frontend PR, run `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:ci`, `pnpm build` and `pnpm test:e2e`. Check the changed scene at desktop, tablet and phone sizes, keyboard access and reduced motion. Keep the local browser checks appropriate to the change and report any untested hardware limits.

Push the section branch and open a PR into `main`. The PR title also uses `feat:`, `fix:` or `remove:`. Explain the change, validation and material limits. Required CI and resolved conversations apply to everyone. Contributors need one approving review. The lead repository admin can merge without peer approval after checks pass. Do not force-push `main` or disable checks.

The command-by-command Word guide is [Team Git guide](docs/TEAM-GIT-GUIDE.docx).

## Design and scope

Read [the animation build specification](docs/ANIMATION-BUILD-SPEC.md) before changing a scene. Follow its construction details and linked storyboard; it supersedes stale implementation assumptions in earlier handoffs. Preserve readable semantic HTML, native scrolling, reversible choreography and a usable low-motion/WebGL fallback. Confirm uncertain event details with organisers. Do not add real payment or registration services during this frontend stage. Keep shared animation changes reviewable and include performance evidence when GPU work increases. Keep the unrelated coding-club repository and its Git history separate.
