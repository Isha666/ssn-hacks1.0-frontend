# Animation implementation instructions

Before any visual, scene, scroll, interaction or new-section work, read [the animation build specification](docs/ANIMATION-BUILD-SPEC.md). It is the canonical construction contract, including shipped behavior, planned sections, shared pipe/camera ownership, exact stack, accessibility and acceptance checks. Then inspect the relevant existing implementation and linked storyboard before editing. Preserve the existing journey; do not substitute a generic layout, flatten a concept image into the scene, invent event details or treat planned mechanisms as implemented. Update the specification when the authorised implementation changes.

# Team workflow

- Name branches after the section being changed, such as `hero-about`, `prizes`, `timeline`, `brochure`, `registration`, or `contact`. Do not add agent names, `codex/`, or task-type prefixes to branch names.
- Start every new commit subject with `feat:`, `fix:`, or `remove:`. Use `feat:` for additions, including new documentation; `fix:` for corrections and performance fixes; `remove:` for intentional deletions.
- Commit each completed, verified set of authorized changes. Include the intended source, documentation and relevant tests; leave no intended finished work uncommitted. Never stage secrets, dependencies, build output or unrelated user changes.
- Preserve published history unless the user explicitly requests rewriting it. These naming rules apply to new commits and branches.
- Use PRs into `main`. Required CI remains mandatory. Contributors need one approving review; the lead repository admin is exempt from peer review.
- Follow `CONTRIBUTING.md` and `docs/TEAM-GIT-GUIDE.docx`. Push or merge when authorized by the user.
