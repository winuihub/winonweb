import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';

/** The built package in real browsers: build the components and this package first. */
const browsers = (process.env.WIN_BROWSERS ?? 'chromium,firefox,webkit')
  .split(',')
  .map((b) => b.trim())
  .filter(Boolean) as Array<'chromium' | 'firefox' | 'webkit'>;

export default defineConfig({
  server: { host: '127.0.0.1' },
  test: {
    include: ['test/**/*.test.tsx'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: browsers.map((browser) => ({ browser })),
      screenshotFailures: false,
    },
  },
});
