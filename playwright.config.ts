import { defineConfig } from "@playwright/test";
const production = process.env.E2E_PRODUCTION === "1";
const address = `http://127.0.0.1:${production ? 4194 : 4193}`;
export default defineConfig({
  testDir: "./tests/browser",
  timeout: 90000,
  expect: { timeout: 15000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: address,
    browserName: "chromium",
    launchOptions: {
      executablePath: process.env.BROWSER_EXECUTABLE,
      args: [
        "--enable-webgl",
        "--use-gl=angle",
        `--use-angle=${process.env.BROWSER_ANGLE ?? "swiftshader"}`,
        ...(process.env.BROWSER_ANGLE === "metal"
          ? ["--ignore-gpu-blocklist"]
          : ["--enable-unsafe-swiftshader"]),
      ],
    },
    trace: process.env.CI ? "on-first-retry" : "retain-on-failure",
  },
  webServer: {
    command: production
      ? "node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4194"
      : "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4193",
    url: address,
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});
