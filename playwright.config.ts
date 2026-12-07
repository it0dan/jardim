import { defineConfig, devices } from '@playwright/test';

/** Testa o build de produção (pnpm build antes) em celular, tablet e desktop. */
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4321', channel: 'chrome', trace: 'retain-on-failure' },
  webServer: { command: 'pnpm exec astro preview --port 4321', url: 'http://localhost:4321/pt/', reuseExistingServer: true },
  projects: [
    { name: 'celular', use: { ...devices['Pixel 7'], channel: 'chrome' } },
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
});
