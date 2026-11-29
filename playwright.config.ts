import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: 0,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "output/browser-report" }],
  ],
  outputDir: "output/browser-results",
  use: {
    locale: "es-ES",
    launchOptions: { args: ["--lang=es-ES"] },
    actionTimeout: 10_000,
    baseURL: "http://localhost:3320",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // All specs share one disposable installation. journeys.spec reads the example
  // business as setup left it and then adds a second one, so it runs first by
  // declaration rather than by file name; every other spec depends on it.
  projects: [
    {
      name: "example",
      testMatch: /journeys\.spec\.ts$/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "chromium",
      testIgnore: /journeys\.spec\.ts$/,
      dependencies: ["example"],
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "node --import tsx scripts/browser-server.ts",
    url: "http://localhost:3320/login",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
