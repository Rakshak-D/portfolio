import { defineConfig } from '@playwright/test';

const externalURL = process.env.PORTFOLIO_BASE_URL;
const baseURL = externalURL ?? 'http://127.0.0.1:4321';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: './tests',
  testMatch: 'experience.spec.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [['list'], ['json', { outputFile: 'test-results/experience-results.json' }]],
  outputDir: 'test-results/browser',
  use: {
    baseURL,
    browserName: 'chromium',
    headless: true,
    viewport: { width: 1366, height: 900 },
    reducedMotion: 'no-preference',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: {
      ...(executablePath ? { executablePath } : {}),
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote'],
    },
  },
  projects: [{ name: 'chromium' }],
  ...(externalURL ? {} : {
    webServer: {
      command: 'node scripts/serve.mjs',
      url: baseURL,
      reuseExistingServer: false,
      timeout: 15_000,
      stdout: 'pipe' as const,
      stderr: 'pipe' as const,
    },
  }),
});
