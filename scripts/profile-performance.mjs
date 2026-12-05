import { chromium } from "@playwright/test";
import { writeFile, mkdir } from "node:fs/promises";
const executablePath = process.env.BROWSER_EXECUTABLE;
const scenarios = [
  { name: "baseline", cpu: 1, latency: 40, down: 10000, low: false },
  { name: "constrained-4g", cpu: 4, latency: 150, down: 1600, low: true },
  { name: "slow-3g", cpu: 6, latency: 400, down: 400, low: true },
];
const results = [];
const browser = await chromium.launch({
  executablePath,
  args: [
    "--enable-webgl",
    "--use-gl=angle",
    `--use-angle=${process.env.BROWSER_ANGLE ?? "metal"}`,
    "--ignore-gpu-blocklist",
  ],
});
try {
  for (const scenario of scenarios.filter(
    (item) =>
      !process.env.PROFILE_SCENARIO ||
      process.env.PROFILE_SCENARIO === item.name,
  )) {
    const context = await browser.newContext({
      viewport: {
        width: scenario.low ? 390 : 1440,
        height: scenario.low ? 844 : 900,
      },
    });
    const page = await context.newPage(),
      errors = [],
      failedRequests = [];
    page.on("requestfailed", (request) =>
      failedRequests.push({
        url: request.url(),
        error: request.failure()?.errorText,
      }),
    );
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    if (scenario.low)
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "hardwareConcurrency", {
          get: () => 2,
        });
        Object.defineProperty(navigator, "deviceMemory", { get: () => 2 });
      });
    await page.addInitScript(() => {
      window.__longTasks = [];
      new PerformanceObserver((list) => {
        window.__longTasks.push(
          ...list.getEntries().map((entry) => entry.duration),
        );
      }).observe({ type: "longtask", buffered: true });
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: scenario.latency,
      downloadThroughput: (scenario.down * 1000) / 8,
      uploadThroughput: 200000,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: scenario.cpu });
    const start = Date.now();
    await page.goto("http://127.0.0.1:4194/?profile=" + scenario.name, {
      waitUntil: "domcontentloaded",
      timeout: 180000,
    });
    const documentMs = Date.now() - start;
    await page.waitForFunction(
      () => document.documentElement.dataset.sceneIntro === "ready",
      undefined,
      { timeout: 180000 },
    );
    const readyMs = Date.now() - start;
    const stages = [];
    for (const progress of [0.28, 0.845, 0.985]) {
      await page.evaluate((p) => {
        const el = document.querySelector(".journey");
        scrollTo({
          top: (el.offsetHeight - innerHeight) * p,
          behavior: "instant",
        });
      }, progress);
      await page.waitForFunction(
        (p) =>
          Math.abs(
            Number(document.querySelector(".stage").dataset.progress) - p,
          ) < 0.002,
        progress,
      );
      const sample = await page.evaluate(
        () =>
          new Promise((resolve) => {
            const values = [];
            let last = performance.now();
            const begin = last;
            function sample(now) {
              values.push(now - last);
              last = now;
              if (now - begin < 1800) requestAnimationFrame(sample);
              else {
                values.sort((a, b) => a - b);
                const canvas = document.querySelector(".webgl canvas");
                resolve({
                  medianMs: Math.round(values[Math.floor(values.length * 0.5)]),
                  p95Ms: Math.round(values[Math.floor(values.length * 0.95)]),
                  ...canvas.dataset,
                });
              }
            }
            requestAnimationFrame(sample);
          }),
      );
      stages.push({ progress, ...sample });
    }
    const resources = await page.evaluate(() => ({
      bytes: performance
        .getEntriesByType("resource")
        .reduce((sum, entry) => sum + entry.transferSize, 0),
      pdfRequested: performance
        .getEntriesByType("resource")
        .some((entry) => entry.name.includes(".pdf")),
      longTasks: window.__longTasks.length,
      maxLongTaskMs: Math.round(Math.max(0, ...window.__longTasks)),
    }));
    await page.waitForLoadState("networkidle");
    const beforeOfflineErrors = [...errors];
    await cdp.send("Network.emulateNetworkConditions", {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0,
    });
    await page.getByRole("link", { name: "About", exact: true }).click();
    await page.waitForFunction(
      () =>
        Math.abs(
          Number(document.querySelector(".stage").dataset.progress) - 0.24,
        ) < 0.01,
    );
    const result = {
      ...scenario,
      documentMs,
      readyMs,
      stages,
      ...resources,
      offlineScrollWorks: true,
      errors: beforeOfflineErrors,
      offlineErrors: errors.slice(beforeOfflineErrors.length),
      failedRequests,
    };
    results.push(result);
    console.log(JSON.stringify(result));
    await context.close();
  }
} finally {
  await browser.close();
}
await mkdir("artifacts", { recursive: true });
await writeFile(
  "artifacts/performance-profile.json",
  JSON.stringify(results, null, 2),
);
if (
  results.some(
    (result) =>
      result.errors.length ||
      result.pdfRequested ||
      result.stages.at(-1).moneyOnly !== "true",
  )
)
  process.exitCode = 1;
