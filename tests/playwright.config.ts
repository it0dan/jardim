import { defineConfig, devices } from '@playwright/test';

/**
 * Testa o site em celular, tablet e desktop, com as notas de exemplo de tests/fixtures/exemplos
 * (build em dist-testes/): assim os testes não dependem das notas do Dan, que mudam o tempo todo.
 * O site que vai ao ar (dist/, `pnpm build` antes) é conferido por tests/site/publicado.spec.ts.
 */
export default defineConfig({
  testDir: '.',
  outputDir: '../test-results',
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4321', channel: 'chrome', trace: 'retain-on-failure' },
  webServer: { command: 'pnpm build:testes && JARDIM_SAIDA=dist-testes pnpm exec astro preview --port 4321', timeout: 240_000, cwd: '..', url: 'http://localhost:4321/pt/', reuseExistingServer: true },
  projects: [
    { name: 'celular', use: { ...devices['Pixel 7'], channel: 'chrome' } },
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
});
