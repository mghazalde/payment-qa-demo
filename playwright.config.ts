import { defineConfig } from '@playwright/test';
const baseURL = 'http://127.0.0.1:4178';
export default defineConfig({
  testDir: './tests',
  outputDir: 'artifacts/test-output',
  fullyParallel: true,
  workers: 2,
  reporter: [['list'], ['json', {outputFile: 'artifacts/results.json'}], ['allure-playwright', {resultsDir: 'allure-results', detail: true}]],
  use: { baseURL, browserName: 'chromium', trace: 'retain-on-failure', screenshot: 'only-on-failure', launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined } },
  webServer: { command: 'npm start', url: baseURL, reuseExistingServer: false, env: { PORT: '4178' }, stdout: 'ignore' },
});
