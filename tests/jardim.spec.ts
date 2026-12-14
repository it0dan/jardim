import { test, expect } from '@playwright/test';

// O teste de vazamento (publicar: false) está em tests/vazamento.spec.ts, com notas de teste.

test('home: "Regados por último" em ordem de regado, e toda nota mostra estágio e datas', async ({ page }) => {
  for (const idioma of ['pt', 'es']) {
    await page.goto(`/${idioma}/`);
    const secao = page.locator('section[aria-labelledby="recentes-titulo"]');
    await expect(secao.getByRole('heading', { level: 2 })).toHaveText('Regados por último');
    const regados = await secao.locator('.meta-nota time').evaluateAll((els) =>
      els.filter((_, i) => i % 2 === 1).map((e) => e.getAttribute('datetime')!));
    expect(regados.length).toBeGreaterThan(0);
    expect([...regados].sort().reverse()).toEqual(regados);
    await expect(secao.locator('.estagio').first()).toBeVisible();
  }
});

test('Textos (geral, galho e pilar) em ordem de regado', async ({ page }) => {
  for (const url of ['/pt/textos/', '/es/textos/', '/pt/textos/raiz/', '/es/textos/raiz/agentes/']) {
    await page.goto(url);
    const regados = await page.locator('.cartao .meta-nota time').evaluateAll((els) =>
      els.filter((_, i) => i % 2 === 1).map((e) => e.getAttribute('datetime')!));
    expect(regados.length, url).toBeGreaterThan(0);
    expect([...regados].sort().reverse(), url).toEqual(regados);
  }
});

test('primeira tela da home diz a profissão (saída do whoami)', async ({ page }, info) => {
  if (info.project.name === 'celular') await page.setViewportSize({ width: 390, height: 844 });
  for (const [idioma, texto] of [['pt', 'Arquitetura de Soluções · APIs e Integrações · Arquitetura Agêntica · Filosofia e Vida'], ['es', 'Arquitectura de Soluciones · APIs e Integraciones · Arquitectura Agéntica · Filosofía y Vida']]) {
    await page.goto(`/${idioma}/`);
    const saida = page.locator('.whoami');
    await expect(saida).toHaveText(texto);
    await expect(saida).toBeInViewport();
  }
});
