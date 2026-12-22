import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';

/**
 * Real-browser tests. Chromium always; set WIN_BROWSERS=chromium,firefox,webkit (or
 * use the test:all script) to add the others once their Playwright builds are installed.
 */
const browsers = (process.env.WIN_BROWSERS ?? 'chromium,firefox,webkit')
  .split(',')
  .map((b) => b.trim())
  .filter(Boolean) as Array<'chromium' | 'firefox' | 'webkit'>;

export default defineConfig({
  // An explicit IPv4 host for the browser-test server: on `localhost` it can come up on
  // ::1 alone, and Firefox then fails to connect (NS_ERROR_CONNECTION_REFUSED).
  server: { host: '127.0.0.1' },
  test: {
    include: ['test/**/*.test.ts'],
    setupFiles: ['test/setup.ts'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: browsers.map((browser) => ({ browser })),
      screenshotFailures: false,
    },
  },
});
