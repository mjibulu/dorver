import { defineConfig, devices } from "@playwright/test";

const port = 5189;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 8,
  timeout: 30_000,
  expect: { timeout: 8_000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: "line",
  use: { ...devices["Desktop Chrome"], baseURL: `http://127.0.0.1:${port}/dorver/`, viewport: { width: 1440, height: 900 }, trace: "retain-on-failure" },
  webServer: { command: "node e2e/pages-server.mjs", env: { PORT: String(port) }, url: `http://127.0.0.1:${port}/dorver/`, reuseExistingServer: false },
});
