import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4175/sharing-is-cooking/";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 2,
  timeout: 60000,
  use: { baseURL, locale: "fr-FR" },
  webServer: {
    command: "npm run preview -- --port 4175 --strictPort --host 127.0.0.1",
    url: baseURL,
  },
  projects: [
    { name: "ordinateur", use: { viewport: { width: 1366, height: 900 } } },
    {
      name: "mobile",
      use: {
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
});
