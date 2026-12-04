import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  timeout: 90000,
  expect: { timeout: 15000 },
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:4193",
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
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4193",
    url: "http://127.0.0.1:4193",
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});
