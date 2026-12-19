import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const paginas = ['/pt/', '/es/', '/pt/sobre/', '/es/textos/', '/pt/textos/raiz/agentes/', '/pt/textos/man-mcp/', '/es/charlas/', '/pt/history/', '/es/history/', '/pt/contato/', '/pt/privacidade/', '/es/accesibilidad/', '/pt/jardim/', '/es/jardin/', '/404.html'];

for (const tema of ['dark', 'light'] as const) {
  for (const url of paginas) {
    test(`axe ${tema} ${url}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
      await page.goto(url);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
    });
  }
}

test('sem animações com movimento reduzido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/pt/');
  const rodando = await page.evaluate(() => document.getAnimations().filter((a) => a instanceof CSSAnimation && a.playState === 'running').map((a) => (a as CSSAnimation).animationName));
  expect(rodando).toEqual([]);
});
