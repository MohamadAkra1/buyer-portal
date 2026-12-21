import { defineConfig, devices } from "@playwright/test";

/**
 * E2E запускаются против production-сборки (static export) с basePath
 * /buyer-portal — так же, как приложение публикуется на GitHub Pages.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL: "http://127.0.0.1:4173/buyer-portal",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  webServer: {
    command:
      "NEXT_PUBLIC_BASE_PATH=/buyer-portal pnpm build && node scripts/serve-static.mjs",
    url: "http://127.0.0.1:4173/buyer-portal/",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 } },
    },
    // WebKit требует системных библиотек (libwoff2 и др.). На машине
    // разработчика их нет, в CI (ubuntu-latest) он ставится с --with-deps.
    ...(process.env.CI || process.env.PW_INCLUDE_WEBKIT
      ? [
          {
            name: "webkit",
            use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } },
          },
        ]
      : []),
  ],
});
