import { defineConfig, devices } from "@playwright/test";

import {
  API_PORT,
  API_URL,
  CLOSED_PORT,
  WEB_NO_API_PORT,
  WEB_NO_API_URL,
  WEB_PORT,
  WEB_URL,
} from "./e2e/env";

/**
 * Browser tests against the real services: FastAPI (Uvicorn) and the production Next.js
 * build (`next start`), as the bundled Next.js testing guide recommends. Run with
 * `npm run test:e2e`, which builds first. See docs/TESTING.md.
 *
 * Ports are dedicated to the suite and never reused: if one is taken, Playwright fails
 * instead of silently testing whatever is already running there.
 */

const NEXT = "node_modules/.bin/next";
const shutdown = { signal: "SIGTERM" as const, timeout: 5_000 };

export default defineConfig({
  testDir: "./e2e",
  // Fails the run early if the "closed" API port is actually in use.
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  // Every test creates its own strategic context, so tests can run side by side.
  workers: 2,
  // No retries: a flaky test should fail visibly, not pass on a second try.
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: WEB_URL,
    // Synthetic data only, but keep form contents out of artifacts all the same.
    trace: "off",
    screenshot: "off",
    video: "off",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      name: "api",
      cwd: "../../services/api",
      command: `.venv/bin/uvicorn anti_roadmap_api.main:app --host 127.0.0.1 --port ${API_PORT} --log-level warning`,
      url: `${API_URL}/health`,
      // Never a real model in browser tests, even if the shell or .env has a key for any
      // provider: the AI review answers "not configured", which is what the suite checks.
      env: { OPENAI_API_KEY: "", GROQ_API_KEY: "", GEMINI_API_KEY: "", AI_PROVIDER: "", AI_MODEL: "" },
      reuseExistingServer: false,
      timeout: 30_000,
      gracefulShutdown: shutdown,
    },
    {
      name: "web",
      command: `${NEXT} start -H 127.0.0.1 -p ${WEB_PORT}`,
      env: { API_BASE_URL: API_URL },
      url: `${WEB_URL}/intake`,
      reuseExistingServer: false,
      timeout: 60_000,
      gracefulShutdown: shutdown,
    },
    {
      name: "web-no-api",
      command: `${NEXT} start -H 127.0.0.1 -p ${WEB_NO_API_PORT}`,
      env: { API_BASE_URL: `http://127.0.0.1:${CLOSED_PORT}` },
      url: `${WEB_NO_API_URL}/intake`,
      reuseExistingServer: false,
      timeout: 60_000,
      gracefulShutdown: shutdown,
    },
  ],
});
