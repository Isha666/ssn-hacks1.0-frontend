import test from "node:test";
import assert from "node:assert/strict";
import { changedPaths, selectScope } from "./ci-scope.mjs";
const base = "a".repeat(40),
  head = "b".repeat(40);

test("plain-text instructions and documentation use the fast validation path", () => {
  const scope = selectScope([
    "AGENTS.md",
    "README.md",
    "CONTRIBUTING.md",
    "docs/TEAM-GIT-GUIDE.docx",
    "docs/storyboard/01-hero.png",
    "docs/performance-profile.json",
  ]);
  assert.equal(scope.docsOnly, true);
  assert.equal(scope.runFrontend, false);
});
test("source, public assets, dependencies, tests, tooling and workflow changes require full checks", () => {
  for (const path of [
    "src/App.tsx",
    "public/fonts/syne.woff2",
    "public/brochure.pdf",
    "package.json",
    "pnpm-lock.yaml",
    "tests/browser/experience.spec.ts",
    "scripts/ci-scope.mjs",
    ".github/workflows/ci.yml",
    "playwright.config.ts",
    "docs/build.js",
    ".env.example",
  ]) {
    assert.equal(selectScope(["README.md", path]).runFrontend, true, path);
  }
});
test("empty or unknown change scope fails closed to full frontend validation", () => {
  for (const paths of [null, [], undefined])
    assert.equal(selectScope(paths).runFrontend, true);
  assert.equal(selectScope(null, false).runFrontend, false);
});
test("PR comparison uses base/head SHAs and preserves deleted paths in the diff", () => {
  const files = changedPaths(
    "pull_request",
    { pull_request: { base: { sha: base }, head: { sha: head } } },
    (from, to) => {
      assert.equal(from, base);
      assert.equal(to, head);
      return "src/deleted.ts\0docs/renamed.md\0";
    },
  );
  assert.equal(selectScope(files).runFrontend, true);
});
test("push and merge queue ranges are handled; manual runs require full checks", () => {
  const diff = () => "docs/guide.md\0";
  assert.deepEqual(changedPaths("push", { before: base, after: head }, diff), [
    "docs/guide.md",
  ]);
  assert.deepEqual(
    changedPaths(
      "merge_group",
      { merge_group: { base_sha: base, head_sha: head } },
      diff,
    ),
    ["docs/guide.md"],
  );
  assert.equal(changedPaths("workflow_dispatch", {}, diff), null);
});
test("missing, zero and invalid SHAs never call git or skip frontend checks", () => {
  const unexpectedDiff = () => {
    assert.fail("invalid range called git");
  };
  for (const before of [undefined, "0".repeat(40), "main; exit 0", "abcd"]) {
    assert.equal(
      changedPaths("push", { before, after: head }, unexpectedDiff),
      null,
    );
  }
});
test("unavailable history requires full checks instead of guessing documentation-only", () => {
  const paths = changedPaths("push", { before: base, after: head }, () => {
    throw new Error("missing object");
  });
  assert.equal(selectScope(paths).runFrontend, true);
});
