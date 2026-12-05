import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const sha = /^[a-f0-9]{40}$/i;
const zero = /^0{40}$/;
export function isDocumentation(path) {
  return (
    /^(README|CONTRIBUTING|AGENTS)\.md$/.test(path) ||
    /^docs\/.+\.(md|docx|pdf|png|jpe?g|webp|svg|json|txt)$/i.test(path)
  );
}
export function selectScope(paths, frontend = true) {
  const docsOnly =
    Array.isArray(paths) && paths.length > 0 && paths.every(isDocumentation);
  return {
    runFrontend: frontend && !docsOnly,
    docsOnly,
    reason: docsOnly
      ? "Documentation-only diff; repository validation still runs."
      : "Runtime, tooling, assets, CI, or uncertain diff; full frontend checks required.",
  };
}
export function changedPaths(
  eventName,
  event,
  diff = (base, head) =>
    execFileSync(
      "git",
      ["diff", "--name-only", "--no-renames", "-z", base, head],
      { encoding: "utf8" },
    ),
) {
  let base, head;
  if (eventName === "pull_request") {
    base = event.pull_request?.base?.sha;
    head = event.pull_request?.head?.sha;
  } else if (eventName === "push") {
    base = event.before;
    head = event.after;
  } else if (eventName === "merge_group") {
    base = event.merge_group?.base_sha;
    head = event.merge_group?.head_sha;
  }
  if (
    !sha.test(base ?? "") ||
    !sha.test(head ?? "") ||
    zero.test(base) ||
    zero.test(head)
  )
    return null;
  try {
    return diff(base, head).split("\0").filter(Boolean);
  } catch {
    // Unavailable history must never silently skip application checks.
    return null;
  }
}
export function run() {
  let event = {};
  try {
    if (process.env.GITHUB_EVENT_PATH)
      event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
  } catch {
    // Malformed/missing event data takes the full-check path below.
  }
  const scope = selectScope(
    changedPaths(process.env.GITHUB_EVENT_NAME, event),
    existsSync("package.json"),
  );
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `run_frontend=${scope.runFrontend}\ndocs_only=${scope.docsOnly}\n`,
    );
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Change scope\n${scope.reason}\n`,
    );
  console.log(scope.reason);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  run();
