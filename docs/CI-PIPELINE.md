# What the CI pipeline does

The pipeline is a merge-time quality check for this frontend. It does not host the site, deploy a server, process payments or prove performance on every device. Its one required result is named **PR checks**, matching main's branch protection.

## When it runs

- A pull request into main.
- A push to main, to verify the merged state.
- A merge-queue group, if the repository later uses a merge queue.
- A manual workflow run.

A newer commit cancels an older in-progress run for the same PR/ref. It does not cancel unrelated teammates' PRs. Runs have read-only repository-content permissions, use pinned action revisions and do not retain checkout credentials.

## Every change gets the fast checks

1. Check required repository files, local Markdown links and JSON syntax.
2. Reject tracked dependency/build/report folders and local environment files covered by the repository checker. This is repository hygiene, not a comprehensive secret scanner.
3. Validate the frontend manifest, lockfile and real required scripts when a frontend exists.
4. Run seven tests for the CI scope classifier.
5. Compare the actual changed paths with the PR base/head, push before/after or merge-group base/head.

Root README.md, CONTRIBUTING.md and AGENTS.md, plus recognised documentation files under docs/, take the documentation-only path. Documentation extensions are md, docx, pdf, png, jpg/jpeg, webp, svg, json and txt. All other paths require full frontend checks. Keep docs/ assets as non-runtime references; if a file becomes an application dependency, move it under src/ or public/ so changes trigger frontend checks. Runtime files renamed into documentation still require full checks because the diff includes the deleted source path.

Unknown history, an empty/invalid diff, initial-branch events, missing event data and manual runs take the full path when a frontend exists. A failed comparison never guesses that a change is documentation-only. The workflow itself is not filtered out at the trigger level, so the required PR checks result is still reported on documentation changes.

## Frontend, assets, dependencies, tests and CI changes get the full checks

| Check | What it catches |
| --- | --- |
| Frozen pnpm install | A missing or inconsistent lockfile; a non-reproducible dependency change. |
| ESLint | Invalid or suspicious code patterns covered by our rules. |
| Prettier | Inconsistent formatting in the configured source/test/config scope. |
| TypeScript | Incorrect types, incompatible calls and unused symbols under strict settings. |
| Vitest | Deterministic choreography, springs and prize contact behavior; currently 12 tests. |
| Production build | A frontend that cannot compile/bundle for delivery. |
| Playwright and axe | Nine viewport journeys, reverse scrolling, selection, inspection, brochure/focus, reduced motion, WebGL fallback and accessibility; currently 18 browser checks. |

Browser acceptance runs against the built production preview, not only the development server. It uses software WebGL on GitHub's Linux runner; that is why a full run can take several minutes. It is a correctness/layout test, not a physical-phone GPU benchmark.

CI permits one retry for a failing browser test. Trace recording starts on that retry rather than recording every passing WebGL test. A deterministic bug still fails after retry. Local default behavior stays unchanged; no existing browser assertion or viewport is removed. Failed full-check runs upload available screenshots/traces for five days, so a runner-only failure can be inspected after the job ends.

## How main is protected

- PR checks must pass, including for the lead/admin.
- The branch must be current with main and conversations must be resolved.
- Contributors need one approving peer review.
- The lead repository admin is exempt from peer approval through a separate review ruleset.
- Force pushes and deletion of main remain blocked.

The lead exemption concerns review, not removal of CI. The current rules were checked through GitHub's API; update this document when those live rules change.

## AI instructions and Git conventions

AGENTS.md contains the core branch/commit rules directly and requires reading CONTRIBUTING.md at the start of a task. Those are plain text so an agent need not parse a Word file. docs/TEAM-GIT-GUIDE.docx is the human-readable companion.

Use section names for branches, and feat:, fix: or remove: for every new commit. Commit each completed, verified set of intended changes; stage carefully and preserve unrelated work. Pushing/merging still requires user authorisation.

These are explicit instructions to an agent that reads the repository. They are not a guarantee that every arbitrary AI tool automatically loads every file. The README points to the same guides, and the animation specification includes a ready-to-use prompt. GitHub currently does not reject a commit solely because its subject/branch naming violates this convention; no commit-message hook or title-lint service is installed. Review the proposed commits as part of a PR.

## Is this overkill?

The full suite is appropriate for our animation-heavy frontend: layout bounds, focus and shader errors have already exposed real bugs. Running that suite for a README/Word-guide edit was unnecessary. Change classification fixes that duplication while retaining the same required status and complete checks whenever executable code, assets, dependencies or pipeline configuration changes.

We intentionally keep one job and one browser engine. There is no deployment matrix, cloud-account setup, backend test environment, paid visual-regression service or always-on network benchmark. Optional performance profiling remains a separate explicit exercise using scripts/profile-performance.mjs.

## Files to inspect or change

- [Workflow](../.github/workflows/ci.yml): triggers, permissions and steps.
- [Repository validator](../scripts/check-repository.mjs): links, JSON, file hygiene and required scripts.
- [Scope classifier](../scripts/ci-scope.mjs) and [its tests](../scripts/ci-scope.test.mjs): documentation/full-check decision.
- [Browser configuration](../playwright.config.ts) and [acceptance suite](../tests/browser/experience.spec.ts): browser behavior and coverage.
- [Contribution rules](../CONTRIBUTING.md) and [AI instructions](../AGENTS.md): team workflow.

For changes to this pipeline, run node --test scripts/ci-scope.test.mjs, node scripts/check-repository.mjs and the affected frontend checks. Verify a real full-check PR and a real documentation-only run. Do not accept a skipped required job or silently loosen a failed check to make a PR green.


## Hosted verification

The revised workflow's full-check path passed in [PR #7](https://github.com/Isha666/ssn-hacks1.0-frontend/pull/7), including the production browser suite. This documentation-only follow-up exercises the fast path on the actual hosted runner: repository validation and the seven classifier tests must run, while dependency installation, frontend build and browser steps must be skipped. The required PR checks job must still report success.

The full run reported 17 first-attempt passes and one successful retry: the 1920 px journey exceeded its 90-second total test budget while taking a prize screenshot after its application assertions had passed. This remains a hosted-rendering timing flake to monitor; passing CI does not imply every browser test passed on its first attempt. A repeated failure still blocks the merge.
