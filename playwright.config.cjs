const { defineConfig } = require('@playwright/test');

const baseURL = process.env.CAMPUS_FIX_TEST_URL
    ?? `http://127.0.0.1:4173${process.env.CAMPUS_FIX_WEB_BASE_PATH ?? ''}`;

module.exports = defineConfig({
    testDir: './tests/e2e',
    timeout: 60_000,
    retries: process.env.CI ? 1 : 0,
    use: {
        baseURL,
        browserName: 'chromium',
        channel: process.env.CAMPUS_FIX_TEST_BROWSER,
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        trace: 'retain-on-failure',
    },
    webServer: process.env.CAMPUS_FIX_TEST_URL ? undefined : {
        command: 'node scripts/serve-pages.mjs',
        url: `${baseURL}/`,
        reuseExistingServer: !process.env.CI,
    },
});
