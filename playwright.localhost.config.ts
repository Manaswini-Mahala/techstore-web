import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/localhost',
  testMatch: '**/*.spec.mjs',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  reporter: 'list',
  outputDir: './tests/localhost/.results',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:4191',
    serviceWorkers: 'block',
    // Authentication secrets must not enter traces, recordings or failure attachments.
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
  webServer: {
    command: 'npm run dev -- --host localhost --port 4191 --strictPort',
    url: 'http://localhost:4191',
    reuseExistingServer: true,
    timeout: 120000,
  },
})
