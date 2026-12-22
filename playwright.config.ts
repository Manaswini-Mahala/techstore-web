import { defineConfig, devices } from '@playwright/test'

const reuseExistingServer = process.env.PLAYWRIGHT_REUSE_SERVER === '1'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  workers: 2,
  forbidOnly: true,
  retries: 0,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:4191',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'npm run dev',
      url: 'http://localhost:4191',
      reuseExistingServer,
      timeout: 120000,
    },
    {
      command: 'npm run preview',
      url: 'http://localhost:4173',
      reuseExistingServer,
      timeout: 120000,
    },
    {
      command: 'npm run storybook -- --ci',
      url: 'http://127.0.0.1:6006/index.json',
      reuseExistingServer,
      timeout: 120000,
    },
  ],
})
