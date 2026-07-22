import { defineConfig, devices } from '@playwright/test';
import dotEnv from 'dotenv';

dotEnv.config();

const baseURL = process.env.UASK_BASE_URL || 'http://localhost:3000';

export default defineConfig({
  testDir: 'src/tests',
  outputDir: 'reports/test-results',
  timeout: 30_000,
  expect: { timeout: 5000 },
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: [
    ['list'],
    ['allure-playwright'],
  ],
  use: {
    baseURL,
    headless: process.env.HEADLESS !== 'false',
    actionTimeout: 10_000,
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'Chromium Desktop',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'Mobile - iPhone 13',
      use: { ...devices['iPhone 13'] },
    },
  ],
});
