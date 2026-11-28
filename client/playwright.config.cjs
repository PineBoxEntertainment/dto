const path = require('node:path');
const { defineConfig, devices } = require('@playwright/test');

const baseURL = process.env.TOWNSQUARE_E2E_URL;
if(!baseURL || new URL(baseURL).hostname !== '127.0.0.1') {
    throw new Error('Use npm run test:e2e to start an isolated local test environment');
}

module.exports = defineConfig({
    testDir: './e2e',
    testMatch: '**/*.spec.cjs',
    fullyParallel: false,
    workers: 1,
    retries: 0,
    timeout: 60000,
    expect: { timeout: 15000 },
    outputDir: path.join(process.env.TOWNSQUARE_E2E_RUN_DIR, 'results'),
    reporter: [['list'], ['html', { outputFolder: 'out/e2e-report', open: 'never' }]],
    use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
