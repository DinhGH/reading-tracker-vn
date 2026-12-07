import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  retries: 0,
  workers: 1,
  timeout: 60000,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL: "http://127.0.0.1:4173",
    headless: true,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: "node src/index.js",
      cwd: "./server",
      url: "http://127.0.0.1:5055/",
      env: {
        PORT: "5055",
      },
      reuseExistingServer: false,
      timeout: 60000,
    },
    {
      command: "npx vite --host 127.0.0.1 --port 4173 --strictPort",
      cwd: "./client",
      url: "http://127.0.0.1:4173",
      env: {
        VITE_API_PROXY_TARGET: "http://127.0.0.1:5055",
        VITE_SERVER_URL: "http://127.0.0.1:5055",
      },
      reuseExistingServer: false,
      timeout: 90000,
    },
  ],
});
