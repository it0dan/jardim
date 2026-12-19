import { test, expect } from '@playwright/test';

/**
 * Nada pode passar da largura da tela em celulares estreitos (ex.: Galaxy A24 ≈ 412px, A0x ≈ 360px).
 * Conteúdo cortado por overflow: clip também conta: por isso medimos cada elemento, não só a página.
 */
const paginas = ['/pt/', '/es/', '/pt/sobre/', '/es/sobre-mi/', '/pt/textos/', '/es/textos/raiz/agentes/', '/pt/textos/man-mcp/', '/es/textos/toda-arquitectura-es-una-decision/', '/pt/palestras/', '/pt/history/', '/es/contacto/', '/es/privacidad/', '/pt/acessibilidade/', '/pt/jardim/', '/es/jardin/', '/404.html'];

for (const largura of [360, 393, 412]) {
  test(`sem conteúdo fora da tela em ${largura}px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'celular', 'só no projeto celular');
    await page.setViewportSize({ width: largura, height: 860 });
    for (const url of paginas) {
      await page.goto(url);
      const fora = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const rolaveis = (el: Element) => {
          for (let a = el.parentElement; a; a = a.parentElement) {
            const ox = getComputedStyle(a).overflowX;
            if ((ox === 'auto' || ox === 'scroll') && a.getBoundingClientRect().right <= vw + 1) return true;
          }
          return false;
        };
        return [...document.querySelectorAll('body *')]
          .filter((el) => !el.closest('[data-chuva], dialog:not([open]), [aria-hidden="true"]'))
          .filter((el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.right > vw + 1 && !rolaveis(el); })
          .slice(0, 5)
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`);
      });
      expect(fora, `${url} @ ${largura}px`).toEqual([]);
    }
  });
}

test('zoom permitido (sem maximum-scale/user-scalable=no)', async ({ page }) => {
  await page.goto('/pt/');
  const viewport = await page.locator('meta[name="viewport"]').getAttribute('content');
  expect(viewport).not.toMatch(/maximum-scale|user-scalable\s*=\s*no/);
});
